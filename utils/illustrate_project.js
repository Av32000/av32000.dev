import fs from "fs/promises";
import path from "path";
import puppeteer from "puppeteer";
import { fileURLToPath } from "url";
import { preview } from "astro";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const projectsDir = path.join(projectRoot, "src/content/projects");
const outputDir = path.join(projectRoot, "out/illustrations");

const PAGE_WIDTH = 1280;
const SCALE = 1000 / PAGE_WIDTH;
const CODE_WIDTH = 47; // Characters per line
const MAX_STRING = 32;
const REST = Symbol("…");

// ---- JSON snippets ----

function shorten(text, max) {
  if (/^\.\.\//.test(text)) text = `…/${path.basename(text)}`;
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).trimEnd() || cut}…`;
}

// Compact JSON where long strings and lists are shortened
function format(value, width = CODE_WIDTH) {
  if (value === REST) return "…";
  if (typeof value === "string")
    return JSON.stringify(shorten(value, Math.min(MAX_STRING, width - 2)));
  if (typeof value !== "object" || value === null) return JSON.stringify(value);

  const isArray = Array.isArray(value);
  const [open, close] = isArray ? ["[", "]"] : ["{ ", " }"];
  const items = isArray
    ? (value.length > 2 ? [value[0], REST, value.at(-1)] : value).map((v) =>
        format(v, width - 2),
      )
    : Object.entries(value).map(([key, v]) =>
        v === REST
          ? "…"
          : `"${key}": ${format(v, Math.max(width - key.length - 7, 12))}`,
      );

  const inline = open + items.join(", ") + close;
  if (inline.length <= width && !inline.includes("\n")) return inline;

  const lines = items.join(",\n").replace(/\n/g, "\n  ");
  return isArray ? `[\n  ${lines}\n]` : `{ ${lines} }`;
}

const formatFields = (fields) =>
  Object.entries(fields)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `"${key}": ${format(value, CODE_WIDTH - key.length - 5)}`)
    .join(",\n");

const formatBlock = ({ type, value, ...others }) =>
  format({ type, value, ...(Object.keys(others).length > 0 && { others: REST }) });

function getSections({ cover, name, description, link, cardFields, contentBlocks = [] }) {
  const sections = [
    { label: "cover", selector: "#project-header", code: formatFields({ cover }) },
    {
      label: "card",
      selector: "#project-card",
      code: formatFields({
        name,
        description,
        link: link && { text: link.text, others: REST },
        cardFields:
          cardFields?.length > 1 ? [cardFields[0], REST] : cardFields,
      }),
    },
  ];

  // Consecutive blocks of the same type share a section
  contentBlocks.forEach((block, i) => {
    if (block.tags?.includes("printOnly")) return;
    const last = sections.at(-1);
    if (last.blocks && last.label === block.type) last.blocks.push(i);
    else sections.push({ label: block.type, blocks: [i], code: formatBlock(block) });
  });

  for (const section of sections) {
    const more = (section.blocks?.length ?? 1) - 1;
    if (more > 0) {
      section.code += `,\n… ${more} more`;
      section.label += ` ×${more + 1}`;
    }
  }
  return sections;
}

// ---- Page capture ----

async function getThumbnail(videoId) {
  for (const quality of ["maxresdefault", "hqdefault"]) {
    const url = `https://i.ytimg.com/vi/${videoId}/${quality}.jpg`;
    if ((await fetch(url, { method: "HEAD" })).ok) return url;
  }
}

async function capturePage(page, url, sections, contentBlocks = []) {
  await page.setViewport({ width: PAGE_WIDTH, height: 800, deviceScaleFactor: 2 });
  await page.goto(url, { waitUntil: "load" });

  // Last commit and release are loaded by the page
  await page
    .waitForFunction(
      () =>
        [...document.querySelectorAll("[data-repo]")].every(
          (elem) => elem.textContent.trim() !== "…",
        ),
      { timeout: 10000 },
    )
    .catch(() => console.warn("  Repository data not loaded"));

  const thumbnails = await Promise.all(
    contentBlocks.map(({ type, value }) => type === "youtube" && getThumbnail(value)),
  );

  const { rects, height } = await page.evaluate(
    async (sections, thumbnails) => {
      const blocks = [...document.querySelectorAll("#content > :not(script)")];

      // The player can't be captured, show the thumbnail of the video
      thumbnails.forEach((thumbnail, i) => {
        if (!thumbnail) return;
        const video = document.createElement("div");
        video.style = "position: relative; aspect-ratio: 16 / 9; display: grid; place-items: center";
        video.innerHTML = `<img src="${thumbnail}" style="position: absolute; width: 100%; height: 100%; object-fit: cover">
          <svg width="90" viewBox="0 0 68 48"><rect width="68" height="48" rx="12" fill="#f00"/><path d="M45 24 27 14v20" fill="#fff"/></svg>`;
        blocks[i].replaceWith(video);
        blocks[i] = video;
      });

      // Leave room for the labels
      document.head.insertAdjacentHTML(
        "beforeend",
        `<style>
          .layout-content { margin-top: 64px }
          #content .related-projects { margin-bottom: 0; height: auto; gap: 10px }
          #socials { display: none }
        </style>`,
      );
      const groups = sections.map(({ selector, blocks: indexes }) =>
        selector ? [document.querySelector(selector)] : indexes.map((i) => blocks[i]),
      );
      groups
        .filter((_, i) => sections[i].blocks && !sections[i].blocks.includes(0))
        .forEach(([first]) => first.style.setProperty("margin-top", "62px", "important"));

      const images = [...document.images].filter((i) => i.src && i.offsetParent);
      images.forEach((image) => (image.loading = "eager"));
      await Promise.all(images.map((image) => image.decode()));
      await document.fonts.ready;

      const rects = groups.map((elems) => {
        const boxes = elems.map((elem) => elem.getBoundingClientRect());
        const x = Math.min(...boxes.map((b) => b.left));
        const y = Math.min(...boxes.map((b) => b.top));
        return {
          x,
          y,
          width: Math.max(...boxes.map((b) => b.right)) - x,
          height: Math.max(...boxes.map((b) => b.bottom)) - y,
        };
      });
      const bottom = Math.max(...rects.map((r) => r.y + r.height));
      return { rects, height: Math.ceil(bottom + 40) };
    },
    sections,
    thumbnails,
  );

  const screenshot = await page.screenshot({
    encoding: "base64",
    clip: { x: 0, y: 0, width: PAGE_WIDTH, height },
    captureBeyondViewport: true,
  });
  return { rects, height, screenshot };
}

// ---- Illustration ----

const STYLE = `
  body { margin: 0; background: #000; color: #fff; overflow: hidden }
  .canvas { position: relative; width: 1800px; padding: 60px; display: flex; gap: 60px; align-items: center; overflow: hidden;
    background: radial-gradient(circle at 12% 12%, #00ffb238, transparent 42%), radial-gradient(circle at 92% 92%, #00ffb22e, transparent 45%), #000 }
  .json { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 14px }
  .file { font-size: 26px; margin-bottom: 8px }
  .separator { font: 19px ui-monospace, monospace; color: #ffffff80 }
  .code { display: flex; gap: 16px; align-items: center; background: #1c1f1e; border: 1px solid #ffffff1a; border-radius: 16px; padding: 16px }
  pre, pre * { font: 18px/1.5 ui-monospace, monospace; color: #ffffffa0 }
  pre i { color: #fff }
  pre b { color: #00ffb2 }
  .number { flex: none; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: #00ffb2; color: #000; font-weight: 700; font-size: 18px }
  .page { position: relative; flex: none; width: 1000px; border-radius: 16px; box-shadow: 0 0 0 1px #ffffff33, 0 30px 80px #000 }
  .page > img { width: 100%; height: 100%; border-radius: 16px; display: block }
  .box { position: absolute; border: 2px solid #00ffb2; border-radius: 10px }
  .tag { position: absolute; top: -36px; left: -2px; display: flex; align-items: center; padding-right: 16px; border-radius: 10px 10px 0 0; background: #00ffb2; color: #000; font-size: 18px; font-weight: 700; white-space: nowrap }
  .box:first-of-type .tag { top: auto; bottom: 0; left: 0; border-radius: 0 10px 0 7px }
`;

const highlight = (code) =>
  code
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/("(?:\\.|[^"\\])*")(:)?/g, (_, text, colon) =>
      colon ? `<i>${text}</i>:` : `<b>${text}</b>`,
    );

function renderIllustration(id, sections, { rects, height, screenshot }) {
  const number = (i) => `<span class="number">${i + 1}</span>`;
  const snippets = sections.map(
    ({ code }, i) => `<div class="code">${number(i)}<pre>${highlight(code)}</pre></div>`,
  );
  const boxes = rects.map((rect, i) => {
    const [padX, padY] = i === 0 ? [-4, -4] : [4, 10];
    const style = [
      `left: ${rect.x * SCALE - padX}px`,
      `top: ${rect.y * SCALE - padY}px`,
      `width: ${rect.width * SCALE + 2 * padX}px`,
      `height: ${rect.height * SCALE + 2 * padY}px`,
    ].join(";");
    return `<div class="box" style="${style}"><span class="tag">${number(i)}${sections[i].label}</span></div>`;
  });

  return `<style>${STYLE}</style>
    <div class="canvas">
      <div class="json">
        <p class="file">${id}<span class="accent">.json</span></p>
        ${snippets.slice(0, 2).join("")}
        <p class="separator">"contentBlocks": [</p>
        ${snippets.slice(2).join("")}
        <p class="separator">]</p>
      </div>
      <div class="page" style="height: ${height * SCALE}px">
        <img src="data:image/png;base64,${screenshot}">
        ${boxes.join("")}
      </div>
    </div>`;
}

async function illustrate(browser, url, id) {
  const project = JSON.parse(
    await fs.readFile(path.join(projectsDir, `${id}.json`), "utf-8"),
  );
  const sections = getSections(project);
  const page = await browser.newPage();

  const capture = await capturePage(
    page,
    `${url}/projects/${id}.html`,
    sections,
    project.contentBlocks,
  );

  // Rendered in the project page to reuse the font of the site
  await page.evaluate(async (html) => {
    document.body.className = "";
    document.body.innerHTML = html;
    await Promise.all([...document.images].map((image) => image.decode()));
  }, renderIllustration(id, sections, capture));
  await page.setViewport({ width: 1800, height: 1200, deviceScaleFactor: 1.5 });

  const outputPath = path.join(outputDir, `${id}.png`);
  const canvas = await page.$(".canvas");
  await canvas.screenshot({ path: outputPath });
  await page.close();
  return outputPath;
}

async function getProjectIds() {
  const files = await fs.readdir(projectsDir);
  const projects = await Promise.all(
    files.map(async (file) => ({
      id: path.parse(file).name,
      ...JSON.parse(await fs.readFile(path.join(projectsDir, file), "utf-8")),
    })),
  );
  return projects.filter(({ url }) => !url).map(({ id }) => id);
}

const ids = [...new Set(process.argv.slice(2))];
const availableIds = await getProjectIds();
const unknownIds = ids.filter((id) => !availableIds.includes(id));

if (ids.length === 0 || unknownIds.length > 0) {
  if (unknownIds.length > 0) console.error(`Unknown project: ${unknownIds.join(", ")}`);
  console.error("Usage: pnpm illustrate <project-id> [<project-id>...]");
  console.error(`Available projects: ${availableIds.join(", ")}`);
  process.exit(1);
}

await fs.mkdir(outputDir, { recursive: true });
const server = await preview({ root: projectRoot, logLevel: "error" });
const browser = await puppeteer.launch({ headless: true });

try {
  for (const id of ids) {
    console.log(`Illustrating ${id}...`);
    console.log(`  Saved ${await illustrate(browser, `http://localhost:${server.port}`, id)}`);
  }
} catch (error) {
  console.error("Error generating illustration:", error);
  process.exitCode = 1;
} finally {
  await browser.close();
  await server.stop();
}
