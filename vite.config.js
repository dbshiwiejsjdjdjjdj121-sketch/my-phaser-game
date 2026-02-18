import { defineConfig } from "vite";

const isGithubActions = process.env.GITHUB_ACTIONS === "true";
const repoName = process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "";
const base = isGithubActions && repoName ? `/${repoName}/` : "/";

export default defineConfig({
  base,
});
