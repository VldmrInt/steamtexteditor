export type BbcodeWarning = {
  message: string;
  index: number;
};

export type PublicationType = "discussion" | "guide";

export type BbcodeRenderResult = {
  html: string;
  warnings: BbcodeWarning[];
};

const pairedTags = new Set([
  "b",
  "i",
  "u",
  "strike",
  "spoiler",
  "noparse",
  "code",
  "url",
  "quote",
  "list",
  "olist",
  "table",
  "tr",
  "th",
  "td",
  "h1",
  "h2",
  "h3",
]);

const discussionUnsupportedTags = new Set([
  "previewimg",
  "previewicon",
  "screenshot",
  "previewyoutube",
  "img",
  "video",
  "pullquote",
  "p",
  "color",
]);

const tagLabels: Record<string, string> = {
  b: "жирный",
  i: "курсив",
  u: "подчеркивание",
  strike: "зачеркивание",
  spoiler: "спойлер",
  noparse: "noparse",
  code: "код",
  url: "ссылка",
  quote: "цитата",
  list: "список",
  olist: "нумерованный список",
  table: "таблица",
  tr: "строка таблицы",
  th: "заголовок таблицы",
  td: "ячейка таблицы",
  h1: "заголовок H1",
  h2: "заголовок H2",
  h3: "заголовок H3",
};

const discussionUnsupportedLabels: Record<string, string> = {
  previewimg: "изображение руководства",
  previewicon: "иконка руководства",
  screenshot: "скриншот",
  previewyoutube: "YouTube BBCode",
  img: "изображение",
  video: "видео",
  pullquote: "выносная цитата",
  p: "абзац",
  color: "цветной текст",
};

const inlineTags: Array<[string, string, string]> = [
  ["b", "<strong>", "</strong>"],
  ["i", "<em>", "</em>"],
  ["u", '<span class="bb-u">', "</span>"],
  ["strike", "<s>", "</s>"],
  ["spoiler", '<span class="bb-spoiler" tabindex="0">', "</span>"],
  ["h1", "<h1>", "</h1>"],
  ["h2", "<h2>", "</h2>"],
  ["h3", "<h3>", "</h3>"],
];

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function decodeBasicEntities(value: string) {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#039;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");
}

function safeUrl(value: string) {
  const decoded = decodeBasicEntities(value.trim());

  try {
    const parsed = new URL(decoded);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return escapeHtml(parsed.toString());
    }
  } catch {
    return "";
  }

  return "";
}

function protectLiteralBlocks(input: string) {
  const blocks: string[] = [];
  const protectedText = input.replace(
    /\[(code|noparse)]([\s\S]*?)\[\/\1]/gi,
    (_match, tag: string, content: string) => {
      const index = blocks.length;
      const html =
        tag.toLowerCase() === "code"
          ? `<pre><code>${escapeHtml(content.trim())}</code></pre>`
          : `<code class="bb-noparse">${escapeHtml(content)}</code>`;

      blocks.push(html);
      return `\uE000${index}\uE001`;
    },
  );

  return { protectedText, blocks };
}

function restoreLiteralBlocks(input: string, blocks: string[]) {
  return input.replace(/\uE000(\d+)\uE001/g, (_match, index: string) => {
    return blocks[Number(index)] ?? "";
  });
}

function replaceRepeatedly(
  input: string,
  pattern: RegExp,
  replacement: string | ((...args: string[]) => string),
) {
  let output = input;

  for (let index = 0; index < 12; index += 1) {
    const next = output.replace(pattern, replacement as string);
    if (next === output) {
      return output;
    }
    output = next;
  }

  return output;
}

function renderTables(input: string) {
  let output = replaceRepeatedly(
    input,
    /\[table]([\s\S]*?)\[\/table]/gi,
    (_match, content: string) => `<table>${content}</table>`,
  );

  output = replaceRepeatedly(
    output,
    /\[tr]([\s\S]*?)\[\/tr]/gi,
    (_match, content: string) => `<tr>${content}</tr>`,
  );

  output = replaceRepeatedly(
    output,
    /\[th]([\s\S]*?)\[\/th]/gi,
    (_match, content: string) => `<th>${content}</th>`,
  );

  output = replaceRepeatedly(
    output,
    /\[td]([\s\S]*?)\[\/td]/gi,
    (_match, content: string) => `<td>${content}</td>`,
  );

  return output;
}

function renderLists(input: string) {
  return replaceRepeatedly(
    input,
    /\[(o?list)]([\s\S]*?)\[\/\1]/gi,
    (_match, tag: string, content: string) => {
      const items = content
        .split(/\[\*]/g)
        .map((item) => item.trim())
        .filter(Boolean)
        .map((item) => `<li>${item}</li>`)
        .join("");
      const listTag = tag.toLowerCase() === "olist" ? "ol" : "ul";

      return `<${listTag}>${items}</${listTag}>`;
    },
  );
}

function renderQuotes(input: string) {
  let output = replaceRepeatedly(
    input,
    /\[quote=([^\]]+)]([\s\S]*?)\[\/quote]/gi,
    (_match, author: string, content: string) =>
      `<blockquote><cite>${author}</cite>${content}</blockquote>`,
  );

  output = replaceRepeatedly(
    output,
    /\[quote]([\s\S]*?)\[\/quote]/gi,
    (_match, content: string) => `<blockquote>${content}</blockquote>`,
  );

  return output;
}

function renderLinks(input: string) {
  let output = input.replace(
    /\[url=([^\]]+)]([\s\S]*?)\[\/url]/gi,
    (_match, url: string, label: string) => {
      const href = safeUrl(url);
      if (!href) {
        return `<span class="bb-broken-link">${label}</span>`;
      }

      return `<a href="${href}" target="_blank" rel="noreferrer">${label}</a>`;
    },
  );

  output = output.replace(
    /\[url]([\s\S]*?)\[\/url]/gi,
    (_match, url: string) => {
      const href = safeUrl(url);
      if (!href) {
        return `<span class="bb-broken-link">${url}</span>`;
      }

      return `<a href="${href}" target="_blank" rel="noreferrer">${url}</a>`;
    },
  );

  return output;
}

function renderInline(input: string) {
  let output = input;

  for (const [tag, open, close] of inlineTags) {
    output = replaceRepeatedly(
      output,
      new RegExp(`\\[${tag}]([\\s\\S]*?)\\[\\/${tag}]`, "gi"),
      (_match, content: string) => `${open}${content}${close}`,
    );
  }

  output = output.replace(/\[hr]\s*\[\/hr]/gi, "<hr>");
  output = output.replace(
    /(^|[\s>])(:[a-z0-9_]+:)/gi,
    (_match, prefix: string, emoticon: string) =>
      `${prefix}<span class="bb-emoticon">${emoticon}</span>`,
  );

  return output;
}

function normalizeWhitespace(input: string) {
  return input
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/\n/g, "<br>");
}

function tightenBlockSpacing(input: string) {
  return input
    .replace(/(?:<br>){1,2}<(h[1-3]|ul|ol|blockquote|pre|table|hr)/g, "<$1")
    .replace(/<\/(h[1-3]|ul|ol|blockquote|pre|table)>(?:<br>){1,2}/g, "</$1>")
    .replace(/<hr>(?:<br>){1,2}/g, "<hr>")
    .replace(/<\/li><br><li>/g, "</li><li>")
    .replace(/<br><\/(ul|ol|blockquote|table)>/g, "</$1>");
}

export function renderSteamBbcode(
  input: string,
  publicationType: PublicationType = "discussion",
): BbcodeRenderResult {
  const { protectedText, blocks } = protectLiteralBlocks(input);
  let html = escapeHtml(protectedText);

  html = renderTables(html);
  html = renderLists(html);
  html = renderQuotes(html);
  html = renderLinks(html);
  html = renderInline(html);
  html = normalizeWhitespace(html);
  html = tightenBlockSpacing(html);
  html = restoreLiteralBlocks(html, blocks);

  return {
    html,
    warnings: validateSteamBbcode(input, publicationType),
  };
}

export function validateSteamBbcode(
  input: string,
  publicationType: PublicationType = "discussion",
): BbcodeWarning[] {
  const warnings: BbcodeWarning[] = [];
  const stack: Array<{ tag: string; index: number }> = [];
  const regex = /\[([/])?([a-z0-9*]+)(?:[=\s][^\]]*)?]/gi;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input))) {
    const isClosing = Boolean(match[1]);
    const tag = match[2].toLowerCase();

    if (tag === "*" || tag === "hr") {
      continue;
    }

    if (publicationType === "discussion" && discussionUnsupportedTags.has(tag)) {
      if (!isClosing) {
        warnings.push({
          index: match.index,
          message: `[${tag}] не работает в обсуждениях Steam (${discussionUnsupportedLabels[tag] ?? "тег"}).`,
        });
      }
      continue;
    }

    if (
      publicationType === "discussion" &&
      tag === "table" &&
      /\[table\s+(?:noborder|equalcells)=/i.test(match[0])
    ) {
      warnings.push({
        index: match.index,
        message: "Параметры [table noborder=1] и [table equalcells=1] в обсуждениях не работают.",
      });
      continue;
    }

    if (!pairedTags.has(tag)) {
      if (!isClosing) {
        warnings.push({
          index: match.index,
          message: `Тег [${tag}] может не поддерживаться Steam.`,
        });
      }
      continue;
    }

    if (!isClosing) {
      stack.push({ tag, index: match.index });
      continue;
    }

    const last = stack.pop();
    if (!last) {
      warnings.push({
        index: match.index,
        message: `Лишний закрывающий тег [/${tag}].`,
      });
      continue;
    }

    if (last.tag !== tag) {
      warnings.push({
        index: match.index,
        message: `Ожидался [/${last.tag}], найден [/${tag}].`,
      });
    }
  }

  for (const item of stack.reverse()) {
    warnings.push({
      index: item.index,
      message: `Не закрыт тег [${item.tag}] (${tagLabels[item.tag] ?? item.tag}).`,
    });
  }

  if (publicationType === "discussion" && /\[url=[^\]]*#|id=anchor/i.test(input)) {
    warnings.push({
      index: input.search(/\[url=[^\]]*#|id=anchor/i),
      message: "Якоря и id=anchor в ссылках Steam Community недоступны.",
    });
  }

  return warnings;
}
