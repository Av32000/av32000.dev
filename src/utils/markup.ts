export const renderMarkup = (text: string) =>
  text
    .replace(/\n/g, "<br>")
    .replace(/\|(.*?)\|/g, '<span class="accent">$1</span>')
    .replace(
      /\[([^\]]+)\]\(([^)]+)\)/g,
      '<a class="inline-link" href="$2" target="_blank" rel="noopener">$1</a>',
    );
