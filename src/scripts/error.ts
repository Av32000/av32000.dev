const byId = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;

type ErrorType = "404" | "unreachable" | "maintenance";

interface ErrorInfo {
  code: string;
  badge: string;
  title: string;
  /** HTML */
  desc: string;
  secondary: "back" | "retry";
}

const ERRORS: Record<ErrorType, ErrorInfo> = {
  404: {
    code: "404",
    badge: "Not found",
    title: "This page got lost in the void",
    desc: "The page you're looking for doesn't exist",
    secondary: "back",
  },
  unreachable: {
    code: "502",
    badge: "Homelab offline",
    title: "My homelab is taking a nap",
    desc: "The server behind this service isn't answering right now.<br/>Power cut, reboot, or me breaking something (probably that...), it should be back soon.",
    secondary: "retry",
  },
  maintenance: {
    code: "503",
    badge: "Maintenance",
    title: "Under maintenance",
    desc: "I'm upgrading things behind the scenes.<br/>Everything should be back shortly!",
    secondary: "retry",
  },
};

const TYPE_ALIASES: Record<string, ErrorType> = {
  404: "404",
  notfound: "404",
  "not-found": "404",
  unreachable: "unreachable",
  down: "unreachable",
  offline: "unreachable",
  502: "unreachable",
  maintenance: "maintenance",
  503: "maintenance",
};

const MAINTENANCE_LOG = [
  "pacman -Syu",
  "docker compose pull",
  "docker compose up -d",
  "rebooting the cluster...",
  "replacing a suspicious cable",
  "checking the backups (they exist, promise)",
  "brewing coffee",
  "using arch btw...",
];

const CONTEXT_PARAMS = ["type", "from", "eta"] as const;

type Context = Partial<Record<(typeof CONTEXT_PARAMS)[number], string | null>>;

function takeUrlContext() {
  const url = new URL(window.location.href);
  const saved: Context = window.history.state?.errorContext || {};
  const context: Context = { ...saved };
  let found = false;

  for (const key of CONTEXT_PARAMS) {
    if (url.searchParams.has(key)) {
      context[key] = url.searchParams.get(key);
      url.searchParams.delete(key);
      found = true;
    }
  }

  if (found) {
    window.history.replaceState(
      { ...window.history.state, errorContext: context },
      "",
      url.pathname + url.search + url.hash,
    );
  }
  return context;
}

async function readContext() {
  const context = takeUrlContext();
  let type = context.type;
  let from = context.from;

  if (!from && !/\/error(\.html)?$/.test(window.location.pathname)) {
    from = window.location.href;
  }

  if (!type || !from) {
    try {
      const res = await fetch(window.location.href, {
        method: "HEAD",
        cache: "no-store",
      });
      type ||= res.headers.get("X-Error-Type");
      from ||= res.headers.get("X-Original-URL");
    } catch {}
  }

  return {
    type: TYPE_ALIASES[(type || "").toLowerCase().trim()] || "404",
    from: from || "",
    eta: context.eta || "",
  };
}

function safeHttpUrl(value: string) {
  try {
    const url = new URL(value, window.location.origin);
    return ["http:", "https:"].includes(url.protocol) ? url : null;
  } catch {
    return null;
  }
}

function formatEta(eta: string) {
  if (!eta) return "";
  const date = new Date(eta);
  if (isNaN(date.getTime())) return `Expected back: ${eta}`;
  return `Expected back: ${date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  })}`;
}

function setupSecondaryButton(kind: ErrorInfo["secondary"], fromUrl: URL | null) {
  const btn = byId<HTMLAnchorElement>("error-secondary-btn");

  if (kind === "retry") {
    btn.textContent = "↻ Try again";
    btn.href = fromUrl ? fromUrl.href : window.location.href;
    return;
  }

  if (kind === "back" && window.history.length > 1) {
    btn.textContent = "← Go back";
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      window.history.back();
    });
  }
}

function startMaintenanceLog() {
  const log = byId("maintenance-log");
  let i = Math.floor(Math.random() * MAINTENANCE_LOG.length);

  const next = () => {
    const line = MAINTENANCE_LOG[i++ % MAINTENANCE_LOG.length];
    let c = 0;
    log.textContent = "";
    const typer = setInterval(() => {
      log.textContent = line.slice(0, ++c);
      if (c >= line.length) clearInterval(typer);
    }, 40);
  };

  next();
  setInterval(next, 3500);
}

async function renderError() {
  const { type, from, eta } = await readContext();
  const error = ERRORS[type];
  const fromUrl = safeHttpUrl(from);

  document.body.dataset.error = type;
  document.title = `Av32000 - ${error.code} ${error.badge}`;

  byId("error-badge-text").textContent = error.badge;
  byId("error-code").textContent = error.code;
  byId("error-title").textContent = error.title;
  byId("error-desc").innerHTML = error.desc;

  byId("error-url").textContent = from;
  if (!from) document.querySelector<HTMLElement>('.error-card[data-for="404"]')!.style.display = "none";
  byId("error-url-unreachable").textContent = from;

  if (type === "maintenance") {
    byId("maintenance-eta").textContent = formatEta(eta);
    startMaintenanceLog();
  }

  setupSecondaryButton(error.secondary, fromUrl);
}

renderError();
