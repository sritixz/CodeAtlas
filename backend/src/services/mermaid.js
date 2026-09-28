// Builds a Mermaid.js flowchart spec from the repo map's modules. Kept
// rule-based (no extra AI call) - the module list is already structured
// data by this point, so a template is faster, cheaper, and more
// predictable than asking an LLM to format a diagram.

export function buildMermaidDiagram(repoMap) {
  const modules = repoMap.modules || [];

  if (modules.length === 0) {
    return "flowchart TD\n  A[No modules detected]";
  }

  const lines = ["flowchart TD", "  Root[Project Root]"];

  modules.forEach((mod, i) => {
    const nodeId = `M${i}`;
    // Sanitize folder name for use as a Mermaid label (escape brackets/quotes).
    const label = mod.folder.replace(/[[\]"]/g, "");
    lines.push(`  Root --> ${nodeId}["${label}"]`);
  });

  return lines.join("\n");
}
