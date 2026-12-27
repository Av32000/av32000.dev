import fs from "fs/promises";
import path from "path";
import { PDFDocument } from "pdf-lib";
import puppeteer from "puppeteer";
import { fileURLToPath } from "url";
import { preview } from "astro";
import astroConfig from "../astro.config.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const outputPdfPath = path.join(projectRoot, "out/portfolio.pdf");
const ignoreIds = ["code-lyoko-uhc", "view-more"];

async function exportToPdf() {
  const projectsDir = path.join(projectRoot, "src/content/projects");
  const files = await fs.readdir(projectsDir);
  const projects = await Promise.all(
    files.map(async (file) => ({
      ...JSON.parse(await fs.readFile(path.join(projectsDir, file), "utf-8")),
      id: path.parse(file).name,
    })),
  );
  const exported = projects
    .filter(({ id }) => !ignoreIds.includes(id))
    .sort(
      (a, b) =>
        (a.legacyId ?? Infinity) - (b.legacyId ?? Infinity) ||
        a.id.localeCompare(b.id),
    );

  console.log("Starting preview server...");
  const server = await preview({ root: projectRoot, logLevel: "error" });
  const url = `http://localhost:${server.port}`;

  console.log(`Server listening at ${url}`);

  console.log("Launching Puppeteer...");
  const browser = await puppeteer.launch({
    headless: true,
  });

  try {
    const page = await browser.newPage();
    const mergedPdf = await PDFDocument.create();

    const routes = [
      "/",
      `/projects.html?order=${exported.map(({ id }) => id).join(",")}&ids=${ignoreIds.map((id) => `-${id}`).join(",")}`,
      ...exported.map(({ id }) => `/projects/${id}.html`),
      "/contact.html",
    ];

    for (const route of routes) {
      const pageUrl = `${url}${route}`;
      console.log(`Navigating to ${pageUrl}...`);
      await page.goto(pageUrl, { waitUntil: "networkidle0" });
      await page.evaluate((site) => {
        // Local links must target the online site
        document.querySelectorAll('a[href^="/"]').forEach((link) => {
          link.href = new URL(link.getAttribute("href"), site).href;
        });

        // Thumbnails are too small to read these images
        document.querySelectorAll(".print-uncropped img").forEach((img) => {
          img.removeAttribute("srcset");
          img.src = img.dataset.full;
        });

        return Promise.all(
          [...document.images]
            .filter((img) => img.src)
            .map((img) => {
              img.loading = "eager";
              return img.decode().catch(() => {});
            }),
        );
      }, astroConfig.site);

      console.log(`Generating PDF for ${route}...`);

      const pdfOptions = {
        format: "a3",
        printBackground: true,
        landscape: true,
      };

      if (route === "/") {
        pdfOptions.pageRanges = "1,3";
      }

      const pdfBuffer = await page.pdf(pdfOptions);

      const pagePdf = await PDFDocument.load(pdfBuffer);
      const copiedPages = await mergedPdf.copyPages(
        pagePdf,
        pagePdf.getPageIndices(),
      );
      copiedPages.forEach((page) => mergedPdf.addPage(page));
    }

    console.log("Saving merged PDF...");
    const mergedPdfBytes = await mergedPdf.save();
    await fs.mkdir(path.dirname(outputPdfPath), { recursive: true });
    await fs.writeFile(outputPdfPath, mergedPdfBytes);

    console.log("PDF exported to portfolio.pdf");
  } catch (error) {
    console.error("Error generating PDF:", error);
    process.exitCode = 1;
  } finally {
    console.log("Cleaning up...");
    await browser.close();
    await server.stop();
    process.exit();
  }
}

exportToPdf();
