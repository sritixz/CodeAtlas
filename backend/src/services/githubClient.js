import axios from "axios";
import { settings } from '../config.js'


const GITHUB_BASE_URL = "https://api.github.com"

// parseGithubUrl(repoUrl)
// This function extracts the owner (username or organization) and the repository name from a given GitHub URL. It prepares the URL by stripping away unnecessary prefixes and suffixes so it can cleanly extract those two pieces of data.
// It processes the input string repoUrl step-by-step:
// Trims whitespace: Removes any leading or trailing spaces (.trim()).
// Strips protocol: Removes http:// or https:// if present.
// Strips domain: Removes the [github.com/](https://github.com/) domain prefix.
// Strips trailing slash: Removes a trailing slash (/) at the end of the URL if it exists.
// Strips file extension: Removes a trailing .git extension if the URL is a Git clone URL.
// Extracts parts: Splits the remaining string by /.
// Validates: If the resulting split doesn't have at least two parts (the owner and the repo), it throws an error.
// Returns: An object containing the extracted { owner, repo }.
// Example behavior:
// Input: "[https://github.com/facebook/react.git](https://github.com/facebook/react.git)"
// Step 1-5 (Cleaned): "facebook/react"
// Step 6 (Parts): ["facebook", "react"]
// Output: { owner: "facebook", repo: "react" }


export function parseGithubUrl(repoUrl) {
    let cleaned = repoUrl.trim();
    cleaned = cleaned.replace(/^https?:\/\//, "")
    cleaned = cleaned.replace(/^github\.com\//, "");
    cleaned = cleaned.replace(/\/$/, "");
    cleaned = cleaned.replace(/\.git$/, "");


    const parts = cleaned.split('/')
    if (parts.length < 2) {
        throw new Error(`Invalid repository URL. ${repoUrl}`)
    }

    return { owner: parts[0], repo: parts[1] }

}


// githubHeaders()
// This function generates the HTTP headers required to make API requests to GitHub's REST API.
// Sets the Media Type: By default, it includes the header "Accept": "application/vnd.github+json", which is GitHub's recommended media type for its modern API.
// Handles Authentication: It checks if a githubToken exists within a global or outer-scope settings object. If present, it appends an "Authorization" header using the Bearer token schema.

export function githubHeaders() {
    const headers = {
        accept: "application/vnd.github+json"
    }
    if (settings.githubToken) {
        headers["Authorization"] = `Bearer ${settings.githubToken}`
    }
    return headers
}

// This function fetches the name of a GitHub repository's main branch (like main or master) and handles errors safely.
// Here is what happens in short:
// Builds the API endpoint: Combines the owner and repository names into a clean URL (e.g., [api.github.com/repos/owner/repo](https://api.github.com/repos/owner/repo)).
// Sends the request: Uses axios.get to ask GitHub for the repository's data, attaching your HTTP headers and token for authentication.
// Extracts the answer: If successful, it grabs and returns just the default_branch field from GitHub's response.
// Handles failures cleanly: If it fails, it checks the HTTP status code:
// 404: Tells you the repository does not exist or is private.
// 403: Tells you that you have made too many requests and need to add an API token to bypass the rate limit.

export async function fetchDefaultBranch(owner, repo) {
    const url = `${GITHUB_BASE_URL}/repos/${owner}/${repo}`
    try {
     const resp= await axios.get(url,{headers:githubHeaders()})
     return resp.data.default_branch;
}
  catch(err){
    if(err.response?.status===404){
    const notFound = new Error(`Repo ${owner}/${repo} not found or {private}`)
    notFound.statusCode=404;
    throw notFound;
    }
    if(err.response?.status===403){
    const rateLimited = new Error(`Github API rate limit exceeded. Add a Github Token.`)
    rateLimited.statusCode=404;
    throw rateLimited;
    }
      

  }

}