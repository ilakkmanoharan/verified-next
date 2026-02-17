"use client";

/**
 * Minimal Markdown renderer for problem statements.
 * Handles: headings (h1–h3), paragraphs, bold, italic, inline code,
 * fenced code blocks, unordered/ordered lists, and horizontal rules.
 * Uses dangerouslySetInnerHTML — content must come from a trusted source
 * (our own GitHub repo loaded via the admin load script).
 */

interface MarkdownRendererProps {
  markdown: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/** Allow only relative paths or https. Used for image src. */
function safeImageSrc(href: string): string {
  const t = href.trim();
  if (t.startsWith("/") || t.startsWith("https://") || t.startsWith("http://"))
    return escapeHtml(t);
  return "";
}

function inlineMarkdown(text: string): string {
  let s = escapeHtml(text);
  // Bold + italic ***text***
  s = s.replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>");
  // Bold **text**
  s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  // Italic *text*
  s = s.replace(/\*([^*\n]+?)\*/g, "<em>$1</em>");
  // Inline code `code`
  s = s.replace(/`([^`\n]+)`/g, '<code class="rounded bg-zinc-800 px-1 py-0.5 font-mono text-sm text-blue-300">$1</code>');
  // Inline image ![alt](url)
  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, href) => {
    const src = safeImageSrc(href);
    return src ? `<img src="${src}" alt="${escapeHtml(alt)}" class="inline-block max-h-24 rounded border border-zinc-700 align-middle" loading="lazy" />` : "";
  });
  return s;
}

function parseMarkdown(md: string): string {
  const lines = md.split("\n");
  const html: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.startsWith("```")) {
      const lang = escapeHtml(line.slice(3).trim());
      i++;
      const codeLines: string[] = [];
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(escapeHtml(lines[i]));
        i++;
      }
      i++; // consume closing ```
      const langAttr = lang ? ` class="language-${lang}"` : "";
      html.push(
        `<pre class="my-3 overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-900 p-4"><code${langAttr} class="font-mono text-sm text-zinc-300">${codeLines.join("\n")}</code></pre>`
      );
      continue;
    }

    // h3
    const h3 = line.match(/^### (.+)/);
    if (h3) {
      html.push(`<h3 class="mb-2 mt-4 text-base font-semibold text-white">${inlineMarkdown(h3[1])}</h3>`);
      i++;
      continue;
    }

    // h2
    const h2 = line.match(/^## (.+)/);
    if (h2) {
      html.push(`<h2 class="mb-2 mt-5 text-lg font-semibold text-white">${inlineMarkdown(h2[1])}</h2>`);
      i++;
      continue;
    }

    // h1
    const h1 = line.match(/^# (.+)/);
    if (h1) {
      html.push(`<h1 class="mb-3 mt-6 text-xl font-bold text-white">${inlineMarkdown(h1[1])}</h1>`);
      i++;
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) {
      html.push('<hr class="my-4 border-zinc-700" />');
      i++;
      continue;
    }

    // Block image: ![alt](url) on its own line
    const imgBlock = line.match(/^!\[([^\]]*)\]\(([^)]+)\)\s*$/);
    if (imgBlock) {
      const alt = escapeHtml(imgBlock[1]);
      const src = safeImageSrc(imgBlock[2]);
      if (src) {
        html.push(
          `<figure class="my-4"><img src="${src}" alt="${alt}" class="max-h-80 rounded-lg border border-zinc-700 object-contain" loading="lazy" /><figcaption class="mt-1 text-center text-xs text-zinc-500">${alt || ""}</figcaption></figure>`
        );
      }
      i++;
      continue;
    }

    // Unordered list
    if (/^[-*+] /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+] /.test(lines[i])) {
        items.push(`<li class="text-zinc-300">${inlineMarkdown(lines[i].slice(2))}</li>`);
        i++;
      }
      html.push(`<ul class="mb-3 list-inside list-disc space-y-1">${items.join("")}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\. /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\. /.test(lines[i])) {
        items.push(`<li class="text-zinc-300">${inlineMarkdown(lines[i].replace(/^\d+\. /, ""))}</li>`);
        i++;
      }
      html.push(`<ol class="mb-3 list-inside list-decimal space-y-1">${items.join("")}</ol>`);
      continue;
    }

    // Blank line
    if (line.trim() === "") {
      i++;
      continue;
    }

    // Paragraph (accumulate until blank line or block-level element)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].startsWith("#") &&
      !lines[i].startsWith("```") &&
      !/^[-*+] /.test(lines[i]) &&
      !/^\d+\. /.test(lines[i]) &&
      !/^---+$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    if (paraLines.length > 0) {
      html.push(`<p class="mb-3 leading-relaxed text-zinc-300">${inlineMarkdown(paraLines.join(" "))}</p>`);
    }
  }

  return html.join("\n");
}

export function MarkdownRenderer({ markdown }: MarkdownRendererProps) {
  const html = parseMarkdown(markdown);
  return (
    <div
      className="text-sm"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
