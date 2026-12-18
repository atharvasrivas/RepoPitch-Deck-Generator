const API = "https://api.github.com";

/** An error that is safe to show to the user, with a suitable HTTP status. */
export class RepoError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "RepoError";
    this.status = status;
  }
}

export interface RepoRef {
  owner: string;
  repo: string;
}

export interface RepoData extends RepoRef {
  url: string;
  name: string;
  description: string | null;
  defaultBranch: string;
  stars: number;
  language: string | null;
  homepage: string | null;
  topics: string[];
  /** Filtered file paths (max 3 levels deep). Directories end with "/". */
  tree: string[];
  readme: string;
  latestCommitSha: string;
  pushedAt: string;
  manifests: { path: string; content: string }[];
}

const MAX_README_CHARS = 8000;
const MAX_MANIFEST_CHARS = 3000;
const MAX_MANIFESTS = 2;
const MAX_TREE_DEPTH = 3;
const MAX_TREE_ENTRIES = 150;

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  ".github",
  ".next",
  ".nuxt",
  ".svelte-kit",
  ".venv",
  "venv",
  "__pycache__",
  "dist",
  "build",
  "out",
  "target",
  "vendor",
  "coverage",
  ".idea",
  ".vscode",
  ".turbo",
  ".cache",
]);

const IGNORED_FILES = new Set([
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  "bun.lockb",
  "bun.lock",
  "poetry.lock",
  "Pipfile.lock",
  "Cargo.lock",
  "composer.lock",
  "Gemfile.lock",
  "go.sum",
  ".DS_Store",
]);

const BINARY_EXT =
  /\.(png|jpe?g|gif|webp|avif|ico|bmp|svg|pdf|zip|gz|tgz|tar|rar|7z|mp3|mp4|mov|avi|wav|woff2?|ttf|otf|eot|exe|dll|so|dylib|bin|class|jar|pyc|lock|map|min\.js|min\.css)$/i;

const MANIFEST_PRIORITY = [
  "package.json",
  "requirements.txt",
  "pyproject.toml",
  "go.mod",
  "Cargo.toml",
  "pom.xml",
  "build.gradle",
  "composer.json",
  "Gemfile",
];

/**
 * Validates a GitHub repository URL and extracts owner and repo.
 * Accepts https://github.com/{owner}/{repo} with an optional .git suffix,
 * trailing slash, or a /tree/... style sub-path.
 */
export function parseRepoUrl(input: string): RepoRef {
  const raw = (input ?? "").trim();
  if (!raw) {
    throw new RepoError("Paste a GitHub repository link to get started. ℹ️");
  }

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new RepoError(
      "That doesn't look like a link yet. Try https://github.com/owner/repo. ℹ️",
    );
  }

  const host = url.hostname.toLowerCase();
  if (
    url.protocol !== "https:" ||
    (host !== "github.com" && host !== "www.github.com")
  ) {
    throw new RepoError(
      "RepoPitch works with public GitHub links, like https://github.com/owner/repo. ℹ️",
    );
  }

  const [owner, rawRepo] = url.pathname.split("/").filter(Boolean);
  const repo = rawRepo?.replace(/\.git$/i, "");

  if (
    !owner ||
    !repo ||
    !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(owner) ||
    !/^[A-Za-z0-9._-]{1,100}$/.test(repo)
  ) {
    throw new RepoError(
      "We couldn't find an owner and repository name. Try https://github.com/owner/repo. ℹ️",
    );
  }

  return { owner, repo };
}

function headers(accept = "application/vnd.github+json"): HeadersInit {
  const h: Record<string, string> = {
    Accept: accept,
    "User-Agent": "repopitch",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function gh(
  path: string,
  accept?: string,
  opts: { optional?: boolean } = {},
): Promise<Response | null> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      headers: headers(accept),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
  } catch {
    throw new RepoError(
      "GitHub is taking a little longer than usual to respond. Please try again in a moment. ⏳",
      502,
    );
  }

  if (res.ok) return res;

  if (
    (res.status === 403 || res.status === 429) &&
    (res.headers.get("x-ratelimit-remaining") === "0" ||
      res.headers.has("retry-after"))
  ) {
    throw new RepoError(
      "GitHub needs a short breather. Try again in a few minutes, or add a GITHUB_TOKEN to raise the limit. ⏳",
      429,
    );
  }

  if (opts.optional && (res.status === 404 || res.status === 403)) return null;

  if (res.status === 404) {
    throw new RepoError(
      "This repository appears to be private right now. Try a public link or check access settings. ℹ️",
      404,
    );
  }
  if (res.status === 403) {
    throw new RepoError(
      "This repository appears to be private right now. Try a public link or check access settings. ℹ️",
      403,
    );
  }
  throw new RepoError(`GitHub returned an unexpected response (${res.status}). Please try again shortly. 🔄`, 502);
}

function filterTree(paths: { path: string; type: string }[]): string[] {
  const dirs = new Set<string>();
  const files: string[] = [];

  for (const { path, type } of paths) {
    const parts = path.split("/");
    if (parts.length > MAX_TREE_DEPTH) continue;
    if (parts.some((p) => IGNORED_DIRS.has(p))) continue;
    const name = parts[parts.length - 1];
    if (type === "tree") {
      dirs.add(path + "/");
    } else if (type === "blob") {
      if (IGNORED_FILES.has(name) || BINARY_EXT.test(name)) continue;
      files.push(path);
    }
  }

  // Shallow paths first so the model sees the overall layout before detail.
  const byDepth = (a: string, b: string) =>
    a.split("/").length - b.split("/").length || a.localeCompare(b);
  return [...dirs, ...files].sort(byDepth).slice(0, MAX_TREE_ENTRIES);
}

export async function fetchRepoData(repoUrl: string): Promise<RepoData> {
  const { owner, repo } = parseRepoUrl(repoUrl);

  const metaRes = await gh(`/repos/${owner}/${repo}`);
  const meta = await metaRes!.json();

  if (meta.private) {
    throw new RepoError(
      "This repository appears to be private right now. Try a public link or check access settings. ℹ️",
      403,
    );
  }

  const branch: string = meta.default_branch ?? "main";

  const [treeRes, readmeRes, shaRes] = await Promise.all([
    gh(
      `/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
      undefined,
      { optional: true },
    ),
    gh(`/repos/${owner}/${repo}/readme`, "application/vnd.github.raw+json", {
      optional: true,
    }),
    gh(
      `/repos/${owner}/${repo}/commits/${encodeURIComponent(branch)}`,
      "application/vnd.github.sha",
      { optional: true },
    ),
  ]);
  const latestCommitSha = shaRes ? (await shaRes.text()).trim() : "";

  let tree: string[] = [];
  let rootFiles: string[] = [];
  if (treeRes) {
    const treeJson = await treeRes.json();
    const entries: { path: string; type: string }[] = treeJson.tree ?? [];
    tree = filterTree(entries);
    rootFiles = entries
      .filter((e) => e.type === "blob" && !e.path.includes("/"))
      .map((e) => e.path);
  }

  const readme = readmeRes
    ? (await readmeRes.text()).slice(0, MAX_README_CHARS)
    : "";

  const manifestPaths = MANIFEST_PRIORITY.filter((p) =>
    rootFiles.includes(p),
  ).slice(0, MAX_MANIFESTS);

  const manifests = (
    await Promise.all(
      manifestPaths.map(async (path) => {
        const res = await gh(
          `/repos/${owner}/${repo}/contents/${path}?ref=${encodeURIComponent(branch)}`,
          "application/vnd.github.raw+json",
          { optional: true },
        );
        if (!res) return null;
        return {
          path,
          content: (await res.text()).slice(0, MAX_MANIFEST_CHARS),
        };
      }),
    )
  ).filter((m): m is { path: string; content: string } => m !== null);

  return {
    owner,
    repo,
    url: `https://github.com/${owner}/${repo}`,
    name: meta.name ?? repo,
    description: meta.description ?? null,
    defaultBranch: branch,
    stars: meta.stargazers_count ?? 0,
    language: meta.language ?? null,
    homepage: meta.homepage || null,
    topics: Array.isArray(meta.topics) ? meta.topics : [],
    tree,
    readme,
    latestCommitSha,
    pushedAt: meta.pushed_at ?? "",
    manifests,
  };
}

export interface RepoHead {
  repoUrl: string;
  defaultBranch: string;
  latestCommitSha: string;
  updatedAt: string;
}

/** Cheap check (2 GitHub calls) used to decide whether a deck needs regenerating. */
export async function fetchRepoHead(repoUrl: string): Promise<RepoHead> {
  const { owner, repo } = parseRepoUrl(repoUrl);
  const metaRes = await gh(`/repos/${owner}/${repo}`);
  const meta = await metaRes!.json();
  if (meta.private) {
    throw new RepoError(
      "This repository appears to be private right now. Try a public link or check access settings. ℹ️",
      403,
    );
  }
  const branch: string = meta.default_branch ?? "main";
  const shaRes = await gh(
    `/repos/${owner}/${repo}/commits/${encodeURIComponent(branch)}`,
    "application/vnd.github.sha",
    { optional: true },
  );
  return {
    repoUrl: `https://github.com/${owner}/${repo}`,
    defaultBranch: branch,
    latestCommitSha: shaRes ? (await shaRes.text()).trim() : "",
    updatedAt: meta.pushed_at ?? "",
  };
}
