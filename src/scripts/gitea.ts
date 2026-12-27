const GITEA = "https://git.av32000.dev";

let giteaStatus: Promise<boolean> | undefined;

export const isGiteaAlive = () =>
  (giteaStatus ??= fetch(`${GITEA}/api/v1/version`, {
    signal: AbortSignal.timeout(3000),
  })
    .then((response) => response.ok)
    .catch((error) => {
      console.error("Error checking Gitea status:", error);
      return false;
    }));

export async function applyGitHubFallback() {
  if (await isGiteaAlive()) return;

  document
    .querySelectorAll<HTMLAnchorElement>(`a[href^="${GITEA}"]`)
    .forEach((link) => {
      link.href = link.href.replace("git.av32000.dev", "github.com");
      if (link.classList.contains("inline-link"))
        link.textContent = link.textContent!.replace(/Gitea/g, "GitHub");
    });

  document
    .querySelectorAll<HTMLImageElement>("img[data-github-icon]")
    .forEach((icon) => {
      icon.src = icon.dataset.githubIcon!;
      icon.alt = "GitHub";
    });
}

async function fetchRepoApi(repo: string, giteaPath: string, githubPath: string) {
  const url = (await isGiteaAlive())
    ? `${GITEA}/api/v1/repos/${repo}${giteaPath}`
    : `https://api.github.com/repos/${repo}${githubPath}`;

  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} on ${url}`);
  return response.json();
}

export async function getLastCommit(repo: string) {
  const data = await fetchRepoApi(repo, "/commits?limit=1", "");
  return formatDate(
    Array.isArray(data) ? data[0].commit.committer.date : data.pushed_at,
  );
}

export async function getLastRelease(repo: string) {
  const release = await fetchRepoApi(
    repo,
    "/releases/latest",
    "/releases/latest",
  );
  return `${release.tag_name} - ${formatDate(release.published_at)}`;
}

function formatDate(value: string) {
  const seconds = Math.floor(
    Math.abs(Date.now() - new Date(value).getTime()) / 1000,
  );
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const months = Math.floor(days / 30);
  const years = Math.floor(months / 12);
  const ago = (n: number, unit: string) => `${n} ${unit}${n > 1 ? "s" : ""} ago`;

  if (seconds < 10) return "just now";
  if (seconds < 60) return ago(seconds, "second");
  if (minutes < 60) return ago(minutes, "minute");
  if (hours < 24) return ago(hours, "hour");
  if (days === 1) return "yesterday";
  if (days < 30) return ago(days, "day");
  if (months < 12) return ago(months, "month");
  if (years === 1) return "last year";
  return ago(years, "year");
}
