// The retry-loop pipeline, expressed as a LangGraph state graph instead of
// a hand-written sequence of awaits. This is the piece that makes the
// project genuinely agentic rather than "call three prompts in a row":
//
//   research --> critique --> [rejected claims left AND iterations remain?]
//                                 |-- yes --> back to research (with feedback)
//                                 |-- no  --> write --> END
//
// A plain async function COULD do this with a for-loop. The reason a graph
// is the better tool here: state (accumulated verified claims, rejection
// feedback, iteration count) needs to persist and merge correctly across an
// unknown number of loop iterations, and LangGraph's channel/reducer model
// makes that merging explicit and testable instead of hand-tracked in
// mutable variables scattered through a loop body.

import { StateGraph, END } from "@langchain/langgraph";
import { runResearcher } from "./researcher.js";
import { runCritic } from "./critic.js";
import { runWriter } from "./writer.js";

const MAX_ITERATIONS_DEFAULT = 2;

// --- State schema ---
// Each channel defines how updates from a node get merged into the running
// state. Most fields simply get overwritten (y ?? x = "use the new value if
// given"). allVerifiedClaims is different - it ACCUMULATES across loop
// iterations via array concat, so claims verified in round 1 aren't lost
// when round 2 runs.
const graphState = {
  channels: {
    repoMap: { value: (x, y) => y ?? x, default: () => null },
    iteration: { value: (x, y) => y ?? x, default: () => 0 },
    maxIterations: { value: (x, y) => y ?? x, default: () => MAX_ITERATIONS_DEFAULT },
    pendingClaims: { value: (x, y) => y ?? x, default: () => [] },
    allVerifiedClaims: { value: (x, y) => x.concat(y), default: () => [] },
    lastRejectedFeedback: { value: (x, y) => y ?? x, default: () => [] },
    readmeMarkdown: { value: (x, y) => y ?? x, default: () => "" },
  },
};

async function researchNode(state) {
  const claims = await runResearcher(state.repoMap, state.lastRejectedFeedback);
  return { pendingClaims: claims };
}

async function critiqueNode(state) {
  const criticResult = await runCritic(state.pendingClaims, state.repoMap.raw_file_summaries);
  const verified = criticResult.claims.filter((c) => c.verified);
  const rejected = criticResult.claims.filter((c) => !c.verified);

  return {
    allVerifiedClaims: verified, // merged via concat reducer above
    lastRejectedFeedback: rejected, // REPLACES previous round's feedback - only most recent matters for the next research prompt
    iteration: state.iteration + 1,
  };
}

async function writeNode(state) {
  const readme = await runWriter(
    state.repoMap.overview,
    state.repoMap.likely_tech_stack,
    state.allVerifiedClaims
  );
  return { readmeMarkdown: readme };
}

// Conditional edge: decides whether to loop back to research or move to write.
function routeAfterCritique(state) {
  const hasUnresolvedRejections = state.lastRejectedFeedback.length > 0;
  const hasIterationsLeft = state.iteration < state.maxIterations;

  if (hasUnresolvedRejections && hasIterationsLeft) {
    return "retry";
  }
  return "finish";
}

function buildGraph() {
  const graph = new StateGraph(graphState);

  graph.addNode("research", researchNode);
  graph.addNode("critique", critiqueNode);
  graph.addNode("write", writeNode);

  graph.setEntryPoint("research");
  graph.addEdge("research", "critique");
  graph.addConditionalEdges("critique", routeAfterCritique, {
    retry: "research",
    finish: "write",
  });
  graph.addEdge("write", END);

  return graph.compile();
}

const compiledGraph = buildGraph();

/**
 * Runs the full Researcher <-> Critic retry loop, then Writer, on a given
 * repo map. Returns everything the /generate route needs to build its response.
 */
export async function runResearchCriticLoop(repoMap, maxIterations = MAX_ITERATIONS_DEFAULT) {
  const finalState = await compiledGraph.invoke({
    repoMap,
    maxIterations,
  });

  return {
    verifiedClaims: finalState.allVerifiedClaims,
    finalRejectedClaims: finalState.lastRejectedFeedback,
    iterationsUsed: finalState.iteration,
    readmeMarkdown: finalState.readmeMarkdown,
  };
}
