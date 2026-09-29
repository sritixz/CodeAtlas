// import axios from "axios";
// import { settings } from '../config.js'


// const GITHUB_BASE_URL = "https://api.github.com"

// // parseGithubUrl(repoUrl)
// // This function extracts the owner (username or organization) and the repository name from a given GitHub URL. It prepares the URL by stripping away unnecessary prefixes and suffixes so it can cleanly extract those two pieces of data.
// // It processes the input string repoUrl step-by-step:
// // Trims whitespace: Removes any leading or trailing spaces (.trim()).
// // Strips protocol: Removes http:// or https:// if present.
// // Strips domain: Removes the [github.com/](https://github.com/) domain prefix.
// // Strips trailing slash: Removes a trailing slash (/) at the end of the URL if it exists.
// // Strips file extension: Removes a trailing .git extension if the URL is a Git clone URL.
// // Extracts parts: Splits the remaining string by /.
// // Validates: If the resulting split doesn't have at least two parts (the owner and the repo), it throws an error.
// // Returns: An object containing the extracted { owner, repo }.
// // Example behavior:
// // Input: "[https://github.com/facebook/react.git](https://github.com/facebook/react.git)"
// // Step 1-5 (Cleaned): "facebook/react"
// // Step 6 (Parts): ["facebook", "react"]
// // Output: { owner: "facebook", repo: "react" }


// export function parseGithubUrl(repoUrl) {
//     let cleaned = repoUrl.trim();
//     cleaned = cleaned.replace(/^https?:\/\//, "")
//     cleaned = cleaned.replace(/^github\.com\//, "");
//     cleaned = cleaned.replace(/\/$/, "");
//     cleaned = cleaned.replace(/\.git$/, "");


//     const parts = cleaned.split('/')
//     if (parts.length < 2) {
//         throw new Error(`Invalid repository URL. ${repoUrl}`)
//     }

//     return { owner: parts[0], repo: parts[1] }

// }


// // githubHeaders()
// // This function generates the HTTP headers required to make API requests to GitHub's REST API.
// // Sets the Media Type: By default, it includes the header "Accept": "application/vnd.github+json", which is GitHub's recommended media type for its modern API.
// // Handles Authentication: It checks if a githubToken exists within a global or outer-scope settings object. If present, it appends an "Authorization" header using the Bearer token schema.

// export function githubHeaders() {
//     const headers = {
//         accept: "application/vnd.github+json"
//     }
//     if (settings.githubToken) {
//         headers["Authorization"] = `Bearer ${settings.githubToken}`
//     }
//     return headers
// }

// // fetchDefaultBranch(owner, repo)
// // This function fetches the name of a GitHub repository's main branch (like main or master) and handles errors safely.
// // Here is what happens in short:
// // Builds the API endpoint: Combines the owner and repository names into a clean URL (e.g., [api.github.com/repos/owner/repo](https://api.github.com/repos/owner/repo)).
// // Sends the request: Uses axios.get to ask GitHub for the repository's data, attaching your HTTP headers and token for authentication.
// // Extracts the answer: If successful, it grabs and returns just the default_branch field from GitHub's response.
// // Handles failures cleanly: If it fails, it checks the HTTP status code:
// // 404: Tells you the repository does not exist or is private.
// // 403: Tells you that you have made too many requests and need to add an API token to bypass the rate limit.

// export async function fetchDefaultBranch(owner, repo) {
//     const url = `${GITHUB_BASE_URL}/repos/${owner}/${repo}`
//     try {
//      const resp= await axios.get(url,{headers:githubHeaders()})
//      return resp.data.default_branch;
// }
//   catch(err){
//     if(err.response?.status===404){
//     const notFound = new Error(`Repo ${owner}/${repo} not found or {private}`)
//     notFound.statusCode=404;
//     throw notFound;
//     }
//     if(err.response?.status===403){
//     const rateLimited = new Error(`Github API rate limit exceeded. Add a Github Token.`)
//     rateLimited.statusCode=404;
//     throw rateLimited;
//     }
//     throw err;
//  }
// }
// // fetchDefaultBranch(owner, repo)
// // This function fetches the complete folder and file structure (the "file tree") of a specific GitHub repository branch.
// // Here is what happens in short:
// // Builds the URL: Targets GitHub's specific "Git Trees" API endpoint for the given owner, repository, and branch.
// // Requests the structure recursively: Sends a GET request with the parameter recursive: "1". This tells GitHub to return all files inside all folders at once, rather than just the top-level files. It attaches your headers and token for authentication.
// // Checks for size limits: If the repository is massive, GitHub might cut off the results. The code checks resp.data.truncated and prints a warning in the console if the data was cut short.
// // Returns the files: If successful, it returns the array of files and folders (resp.data.tree).
// // Handles errors: If the branch or repository doesn't exist, it catches the 404 status code and throws a clean error message.

// /**
//  * Fetches the full recursive file tree in ONE API call using ?recursive=1.
//  * Returns raw list of { path, mode, type, sha, size, url }.
//  */
// // The params block is how you pass Query Parameters—extra search filters or settings appended to the end of a URL. In a browser URL, these are the variables you see after a question mark (like ?recursive=1).

// // Here is exactly what that code is doing:
// // 1. The recursive: "1" setting
// // By default, if you ask GitHub for a repository's file tree, it only gives you the top level—the files sitting right in the main folder. It will show you a subfolder exists, but it won't show you what is inside that subfolder.
// // Setting recursive: "1" (which means true to GitHub's API) tells the server: "Dig all the way down. Open every single folder and subfolder, and give me a flat list of every file in the entire repository in one single go."
// // 2. Why use params: { ... } in the code?
// // Instead of manually gluing strings together to build a messy URL like this:
// // [https://api.github.com/.../trees/main?recursive=1](https://api.github.com/.../trees/main?recursive=1)
// // Without recursive: "1": You only get the top-level files. You'd have to make dozens of separate API calls to open every subfolder manually.
// // With recursive: "1": You get the entire file layout of the whole repository in a single network request.
// export async function fetchFileTree(owner,repo,branch){
//     const url = `${GITHUB_BASE_URL}/repos/${owner}/${repo}/git/trees/${branch}`

//     try{
//      const resp = await axos.get(url,{ headers: githubHeaders(),params :{recursive:"1"}})
//      if(resp.data.truncated){
//         console.log(`Warning ${owner}/${repo} was truncated by GITHUB API`)
//      }
//     }catch(err){
// if(err.response?.status==404){
//     const newError = new Error("Branch or Repo tree not found")
//     newError.statusCode=404;
//     throw newError
//     }
//     throw err;
//     }
// }
// // fetchFileTree(owner,repo,branch)
// // This function downloads the raw text content of a single specific file directly from a GitHub repository using raw.githubusercontent.com.
// // Here is what it does in short:
// // Builds the Direct File URL: Constructs a direct download link targeting the specific file path on a given branch (e.g., [raw.githubusercontent.com/facebook/react/main/package.json](https://raw.githubusercontent.com/facebook/react/main/package.json)).
// // Requests Plain Text: Sends a standard GET request, using responseType: "text" so Axios returns the raw file contents (code, plain text, JSON, etc.) directly as a string instead of trying to parse it.
// // Fails Safely (Silent Error Handling): If the file doesn't exist—for example, if it was deleted or renamed after you fetched the file tree—it catches the error and silently returns an empty string ("") rather than crashing your application.
// export async function fetchRawFileContent(owner, repo, branch, path) {
//   const url = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`;
//   try {
//     const resp = await axios.get(url, { responseType: "text" });
//     return resp.data;
//   } catch {
//     // File might have been deleted/renamed between tree fetch and now.
//     return "";
//   }
// }

// //   [User Input URL]
// //          │
// //          ▼
// //  1. parseGithubUrl()         ──► Extracts 'owner' and 'repo'
// //          │
// //          ▼
// //  2. getDefaultBranch()       ──► Finds the active branch ('main' or 'master')
// //          │
// //          ▼
// //  3. fetchFileTree()          ──► Scans full directory structure (recursive: "1")
// //          │
// //          ▼
// //  4. fetchRawFileContent()    ──► Reads key files (package.json, src/index.js, etc.)
// All GitHub API interactions live here. Routes and other services call
// these functions - nobody else talks to axios/GitHub directly. One place
// to add retry logic, one place to swap in caching, easy to test alone.

import axios from "axios";
import { settings } from "../config.js";

const GITHUB_API_BASE = "https://api.github.com";

/**
 * Extracts { owner, repo } from a GitHub URL in various formats:
 * https://github.com/owner/repo | .../repo/ | .../repo.git | github.com/owner/repo
 */
export function parseGithubUrl(repoUrl) {
  let cleaned = repoUrl.trim();
  cleaned = cleaned.replace(/^https?:\/\//, "");
  cleaned = cleaned.replace(/^github\.com\//, "");
  cleaned = cleaned.replace(/\/$/, "");
  cleaned = cleaned.replace(/\.git$/, "");

  const parts = cleaned.split("/");
  if (parts.length < 2) {
    throw new Error(`Could not parse owner/repo from: ${repoUrl}`);
  }
  return { owner: parts[0], repo: parts[1] };
}

function githubHeaders() {
  const headers = { Accept: "application/vnd.github+json" };
  if (settings.githubToken) headers["Authorization"] = `Bearer ${settings.githubToken}`;
  return headers;
}

/** Default branch is needed before the tree endpoint can be called. */
export async function getDefaultBranch(owner, repo) {
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}`;
  try {
    const resp = await axios.get(url, { headers: githubHeaders() });
    return resp.data.default_branch;
  } catch (err) {
    if (err.response?.status === 404) {
      const e = new Error(`Repo ${owner}/${repo} not found (or private)`);
      e.statusCode = 404;
      throw e;
    }
    if (err.response?.status === 403) {
      const e = new Error("GitHub API rate limit exceeded. Add a GITHUB_TOKEN to .env.");
      e.statusCode = 403;
      throw e;
    }
    throw err;
  }
}

/**
 * Fetches the full recursive file tree in ONE API call (?recursive=1).
 * Returns { sha, tree } - sha is the tree's own hash, used as our cache key
 * since it changes whenever any file in the repo changes.
 */
export async function fetchFileTree(owner, repo, branch) {
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}/git/trees/${branch}`;
  try {
    const resp = await axios.get(url, { headers: githubHeaders(), params: { recursive: "1" } });
    if (resp.data.truncated) {
      console.warn(`WARNING: tree for ${owner}/${repo} was truncated by GitHub API`);
    }
    return { sha: resp.data.sha, tree: resp.data.tree };
  } catch (err) {
    if (err.response?.status === 404) {
      const e = new Error("Branch or repo tree not found");
      e.statusCode = 404;
      throw e;
    }
    throw err;
  }
}

/** Raw text content of one file via raw.githubusercontent.com. */
export async function fetchRawFileContent(owner, repo, branch, path) {
  const url = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`;
  try {
    const resp = await axios.get(url, { responseType: "text" });
    return resp.data;
  } catch {
    return ""; // file may have been deleted/renamed between tree fetch and now
  }
}
