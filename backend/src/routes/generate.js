// This route ORCHESTRATES the full pipeline - it contains no business logic
// itself, just calls services in sequence, then hands off to the LangGraph
// retry loop for the agentic part:
//
//   GitHub fetch -> filter -> cache check -> summarize (Flash) ->
//   synthesize (Pro) -> [Researcher <-> Critic retry loop] -> Writer -> Mermaid diagram
//
// Each stage's output feeds the next. If any stage fails, the error message
// tells you which stage broke, since each is a clearly separated call.

import { Router } from "express";
import { GenerateRequestSchema } from "../models/schemas.js";
import { parseGithubUrl, getDefaultBranch, fetchFileTree } from "../services/githubClient.js";
import { filterRelevantFiles } from "../services/fileFilter.js";
import { summarizeFiles } from "../services/summarizer.js";
import { synthesizeRepoMap } from "../services/synthesizer.js";
import { getCached, setCached, repoCacheKey } from "../services/cache.js";
import { buildMermaidDiagram } from "../services/mermaid.js";
import { runResearchCriticLoop } from "../agents/graph.js";

const router = Router();

router.post("/generate", async (req, res) => {
  const parsed = GenerateRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ detail: parsed.error.issues[0].message });
  }

  let owner, repo;
  try {
    ({ owner, repo } = parseGithubUrl(parsed.data.repo_url));
  } catch (err) {
    return res.status(400).json({ detail: err.message });
  }

  try {
    const branch = await getDefaultBranch(owner, repo);
    const { sha: treeSha, tree } = await fetchFileTree(owner, repo, branch);

    // Cache check BEFORE spending any Gemini calls - identical code (same
    // tree sha) means an instant cache hit with zero API cost.
    const cacheKey = repoCacheKey(owner, repo, treeSha);
    const cached = await getCached(cacheKey);
    if (cached) {
      return res.json({ ...cached, from_cache: true });
    }

    // Phase 2: filter down to files worth reading.
    const relevantFiles = filterRelevantFiles(tree);
    if (relevantFiles.length === 0) {
      return res.status(422).json({ detail: "No relevant source files found in this repo after filtering." });
    }

    // Phase 4: per-file summaries (Flash, many small calls, bounded concurrency).
    const fileSummaries = await summarizeFiles(owner, repo, branch, relevantFiles);

    // Phase 5: compress into a structured repo map (Pro, one call).
    const repoMap = await synthesizeRepoMap(fileSummaries);

    // Phases 6-8, as a LangGraph retry loop: Researcher proposes claims,
    // Critic verifies them, unresolved rejections loop back to Researcher
    // with feedback (up to 2 rounds), then Writer produces the README from
    // whatever ended up verified across all rounds.
    const loopResult = await runResearchCriticLoop(repoMap);

    // Phase 9: deterministic Mermaid diagram from the repo map's modules.
    const mermaidDiagram = buildMermaidDiagram(repoMap);

    // Build the verification panel's claim list: verified claims from any
    // round, plus whatever was still rejected after the final round.
    const allClaimsForDisplay = [
      ...loopResult.verifiedClaims.map((c) => ({ ...c, verified: true })),
      ...loopResult.finalRejectedClaims.map((c) => ({ ...c, verified: false })),
    ];

    const response = {
      owner,
      repo,
      branch,
      tree_sha: treeSha,
      files_processed: relevantFiles.length,
      overview: repoMap.overview,
      tech_stack: repoMap.likely_tech_stack || [],
      readme_markdown: loopResult.readmeMarkdown,
      mermaid_diagram: mermaidDiagram,
      verification: {
        verified_count: loopResult.verifiedClaims.length,
        total_count: allClaimsForDisplay.length,
        iterations_used: loopResult.iterationsUsed,
        claims: allClaimsForDisplay,
      },
      from_cache: false,
    };

    await setCached(cacheKey, response);
    return res.json(response);
  } catch (err) {
    console.error(err);
    const status = err.statusCode || 500;
    return res.status(status).json({ detail: err.message });
  }
});

export default router;
