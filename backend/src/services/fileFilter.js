// Decides which files from the raw GitHub tree are worth summarizing.
// Pure logic, no AI calls - this is what keeps the token budget sane.
// Get this wrong and the summarizer either drowns in noise or misses signal.

const EXCLUDED_DIR_SEGMENTS = new Set([
  "node_modules", "dist", "build", ".git", ".next", ".nuxt", "vendor",
  "coverage", "__pycache__", "venv", ".venv", "target", ".idea", ".vscode",
]);

const EXCLUDED_EXTENSIONS = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".svg", ".ico", ".webp", ".bmp",
  ".woff", ".woff2", ".ttf", ".eot",
  ".zip", ".tar", ".gz", ".rar", ".7z",
  ".exe", ".dll", ".so", ".dylib",
  ".pdf", ".mp4", ".mp3", ".mov", ".map",
]);

const EXCLUDED_FILENAMES = new Set([
  "package-lock.json", "yarn.lock", "pnpm-lock.yaml", "poetry.lock", "Cargo.lock",
]);

// Config files worth keeping even though they're not "source code" - this
// is exactly what tells the Researcher agent the tech stack.
const ALWAYS_KEEP_FILENAMES = new Set([
  "package.json", "requirements.txt", "pyproject.toml", "Cargo.toml",
  "go.mod", "Dockerfile", "docker-compose.yml",
]);

const SOURCE_EXTENSIONS = new Set([
  ".js", ".jsx", ".ts", ".tsx", ".py", ".go", ".rb", ".java", ".rs", ".php", ".c", ".cpp", ".cs",
]);

// Skip huge generated/minified files - near-zero understanding gained per token spent.
const MAX_FILE_SIZE_BYTES = 50_000;

function getExtension(path) {
  const i = path.lastIndexOf(".");
  return i === -1 ? "" : path.slice(i).toLowerCase();
}
function getFilename(path) {
  return path.split("/").pop();
}
function isInExcludedDir(path) {
  return path.split("/").some((seg) => EXCLUDED_DIR_SEGMENTS.has(seg));
}

export function filterRelevantFiles(treeItems) {
  return treeItems.filter((item) => {
    if (item.type !== "blob") return false;
    if (isInExcludedDir(item.path)) return false;

    const filename = getFilename(item.path);
    if (EXCLUDED_FILENAMES.has(filename)) return false;
    if (item.size && item.size > MAX_FILE_SIZE_BYTES) return false;
    if (ALWAYS_KEEP_FILENAMES.has(filename)) return true;

    const ext = getExtension(item.path);
    if (EXCLUDED_EXTENSIONS.has(ext)) return false;
    if (SOURCE_EXTENSIONS.has(ext)) return true;

    // Conservative default: skip anything not explicitly source or config,
    // rather than risk feeding noise to the agents downstream.
    return false;
  });
}
