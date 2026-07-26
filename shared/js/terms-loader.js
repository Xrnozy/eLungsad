/** @type {string | null} */
let cache = null;

/**
 * Load full eLunsad terms markdown (fetch first, fallback to bundled copy).
 * @returns {Promise<string>}
 */
export async function loadTermsMarkdown() {
  if (cache) return cache;
  try {
    const res = await fetch("/eLunsad-terms-and-conditions.md");
    if (res.ok) {
      cache = await res.text();
      return cache;
    }
  } catch {
    /* fetch unavailable — use bundled fallback */
  }
  const { TERMS_MARKDOWN } = await import("./terms-content.js");
  cache = TERMS_MARKDOWN;
  return cache;
}

/**
 * Minimal markdown → HTML for terms display (headings, lists, blockquotes).
 * @param {string} md
 */
export function markdownToHtml(md) {
  const lines = md.split("\n");
  const out = [];
  let inList = false;
  let inBlockquote = false;

  const closeList = () => {
    if (inList) {
      out.push("</ul>");
      inList = false;
    }
  };
  const closeBlockquote = () => {
    if (inBlockquote) {
      out.push("</blockquote>");
      inBlockquote = false;
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const trimmed = line.trim();

    if (trimmed === "---") {
      closeList();
      closeBlockquote();
      out.push("<hr>");
      continue;
    }

    if (trimmed.startsWith("> ")) {
      closeList();
      if (!inBlockquote) {
        out.push("<blockquote>");
        inBlockquote = true;
      }
      out.push(`<p>${inlineMd(trimmed.slice(2))}</p>`);
      continue;
    }
    closeBlockquote();

    if (trimmed.startsWith("# ")) {
      closeList();
      out.push(`<h2>${inlineMd(trimmed.slice(2))}</h2>`);
      continue;
    }
    if (trimmed.startsWith("## ")) {
      closeList();
      out.push(`<h3>${inlineMd(trimmed.slice(3))}</h3>`);
      continue;
    }
    if (trimmed.startsWith("### ")) {
      closeList();
      out.push(`<h4>${inlineMd(trimmed.slice(4))}</h4>`);
      continue;
    }
    if (trimmed.startsWith("- ")) {
      if (!inList) {
        out.push("<ul>");
        inList = true;
      }
      out.push(`<li>${inlineMd(trimmed.slice(2))}</li>`);
      continue;
    }
    if (/^\d+\.\s/.test(trimmed)) {
      if (!inList) {
        out.push("<ul>");
        inList = true;
      }
      out.push(`<li>${inlineMd(trimmed.replace(/^\d+\.\s/, ""))}</li>`);
      continue;
    }

    closeList();
    if (!trimmed) continue;
    out.push(`<p>${inlineMd(trimmed)}</p>`);
  }

  closeList();
  closeBlockquote();
  return out.join("\n");
}

/**
 * @param {string} text
 */
function inlineMd(text) {
  const div = document.createElement("div");
  div.textContent = text;
  let html = div.innerHTML;
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/`(.+?)`/g, "<code>$1</code>");
  html = html.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  );
  return html;
}
