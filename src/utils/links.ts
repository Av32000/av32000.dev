import type { CollectionEntry } from "astro:content";

export function rLink(url: string) {
  if (url.includes("://")) return url;

  const base = import.meta.env.BASE_URL.replace(/\/+$/, "");
  const cleanPath = url.replace(/^\/+/, "");

  return `${base}/${cleanPath}`;
}

export const projectLink = ({ id, data }: CollectionEntry<"projects">) =>
  rLink(data.url ?? `/projects/${id}.html`);

export const isGiteaUrl = (url: string) =>
  url.startsWith("https://git.av32000.dev");
