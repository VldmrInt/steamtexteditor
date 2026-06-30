"use client";

import {
  Bold,
  Braces,
  Check,
  Code2,
  Copy,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link,
  List,
  ListOrdered,
  MessageSquareQuote,
  PanelLeftClose,
  Save,
  SeparatorHorizontal,
  Sparkles,
  Strikethrough,
  Table2,
  Underline,
  WrapText,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { PublicationType, renderSteamBbcode } from "@/lib/steam-bbcode";

const editorLineHeight = 21.7;
const editorPaddingTop = 16;

type Tool = {
  label: string;
  title: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  wrap?: [string, string];
  insert?: string;
  block?: boolean;
};

const sampleText = `[h1]Руководство по запуску игры[/h1]

[h2]Быстрое решение[/h2]
Если игра не запускается, проверьте целостность файлов и настройки совместимости.

[olist]
[*]Откройте библиотеку Steam.
[*]Нажмите правой кнопкой по игре и выберите [b]Свойства[/b].
[*]Перейдите в [b]Установленные файлы[/b].
[*]Запустите проверку целостности.
[/olist]

[quote=Совет]Команды, пути и строки конфигов лучше оформлять через [code]code[/code].[/quote]

[spoiler]Этот блок можно использовать для необязательных подробностей.[/spoiler]`;

const tools: Tool[] = [
  { label: "H1", title: "Заголовок 1", icon: Heading1, wrap: ["[h1]", "[/h1]"], block: true },
  { label: "H2", title: "Заголовок 2", icon: Heading2, wrap: ["[h2]", "[/h2]"], block: true },
  { label: "H3", title: "Заголовок 3", icon: Heading3, wrap: ["[h3]", "[/h3]"], block: true },
  { label: "B", title: "Жирный", icon: Bold, wrap: ["[b]", "[/b]"] },
  { label: "I", title: "Курсив", icon: Italic, wrap: ["[i]", "[/i]"] },
  { label: "U", title: "Подчеркнуть", icon: Underline, wrap: ["[u]", "[/u]"] },
  { label: "S", title: "Зачеркнуть", icon: Strikethrough, wrap: ["[strike]", "[/strike]"] },
  { label: "Link", title: "Ссылка", icon: Link, wrap: ["[url=https://example.com]", "[/url]"] },
  { label: "Quote", title: "Цитата", icon: MessageSquareQuote, wrap: ["[quote]", "[/quote]"], block: true },
  { label: "Code", title: "Код", icon: Code2, wrap: ["[code]", "[/code]"], block: true },
  { label: "Spoiler", title: "Спойлер", icon: PanelLeftClose, wrap: ["[spoiler]", "[/spoiler]"] },
  { label: "List", title: "Список", icon: List, insert: "[list]\n[*]Первый пункт\n[*]Второй пункт\n[/list]", block: true },
  { label: "OList", title: "Нумерованный список", icon: ListOrdered, insert: "[olist]\n[*]Первый шаг\n[*]Второй шаг\n[/olist]", block: true },
  { label: "HR", title: "Линия", icon: SeparatorHorizontal, insert: "[hr][/hr]", block: true },
  {
    label: "Table",
    title: "Таблица",
    icon: Table2,
    insert: "[table]\n[tr][th]Параметр[/th][th]Значение[/th][/tr]\n[tr][td]Файл[/td][td]config.ini[/td][/tr]\n[/table]",
    block: true,
  },
];

export function SteamBbcodeEditor() {
  const [value, setValue] = useState(sampleText);
  const [publicationType, setPublicationType] = useState<PublicationType>("discussion");
  const [copied, setCopied] = useState(false);
  const [editorScrollTop, setEditorScrollTop] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const result = useMemo(() => renderSteamBbcode(value, publicationType), [publicationType, value]);

  useEffect(() => {
    const saved = window.localStorage.getItem("steam-bbcode-draft");
    if (saved) {
      window.requestAnimationFrame(() => setValue(saved));
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem("steam-bbcode-draft", value);
  }, [value]);

  const stats = useMemo(() => {
    const words = value.trim() ? value.trim().split(/\s+/).length : 0;
    const tags = value.match(/\[[^\]]+]/g)?.length ?? 0;

    return { chars: value.length, words, tags };
  }, [value]);

  const warningLines = useMemo(() => {
    const lines = result.warnings.map((warning) => {
      return value.slice(0, Math.max(0, warning.index)).split("\n").length;
    });

    return Array.from(new Set(lines)).slice(0, 20);
  }, [result.warnings, value]);

  function replaceSelection(nextText: string, selectOffset = 0, selectLength = nextText.length) {
    const textarea = textareaRef.current;
    if (!textarea) {
      setValue((current) => current + nextText);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const next = `${value.slice(0, start)}${nextText}${value.slice(end)}`;

    setValue(next);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + selectOffset, start + selectOffset + selectLength);
    });
  }

  function applyTool(tool: Tool) {
    const textarea = textareaRef.current;
    const selected = textarea ? value.slice(textarea.selectionStart, textarea.selectionEnd) : "";

    if (tool.wrap) {
      const [open, close] = tool.wrap;
      const fallback = tool.block ? "Текст" : selected || "текст";
      const content = selected || fallback;
      const padded = tool.block ? `${open}${content}${close}\n` : `${open}${content}${close}`;

      replaceSelection(padded, open.length, content.length);
      return;
    }

    if (tool.insert) {
      replaceSelection(`${tool.insert}\n`, 0, tool.insert.length);
    }
  }

  async function copyMarkup() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Steam BBCode</p>
          <h1>Редактор обсуждений и руководств</h1>
        </div>
        <div className="top-diagnostics" aria-live="polite">
          <span className={result.warnings.length === 0 ? "status-dot ok-dot" : "status-dot warn-dot"} />
          <strong>Проверка:</strong>
          <span className="status-message">
            {result.warnings.length === 0
              ? "ошибок в выбранном режиме не найдено"
              : `${result.warnings.length} предупрежд. · ${result.warnings[0].message}`}
          </span>
        </div>
        <div className="top-actions">
          <button className="ghost-button" onClick={() => setValue(sampleText)} type="button">
            <Sparkles size={16} />
            Пример
          </button>
          <button className="primary-button" onClick={copyMarkup} type="button">
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? "Скопировано" : "Скопировать BBCode"}
          </button>
        </div>
      </header>

      <section className="workspace">
        <aside className="sidebar">
          <div className="segmented" aria-label="Тип публикации">
            <button
              className={publicationType === "discussion" ? "active" : ""}
              onClick={() => setPublicationType("discussion")}
              type="button"
            >
              Обсуждение
            </button>
            <button
              className={publicationType === "guide" ? "active" : ""}
              onClick={() => setPublicationType("guide")}
              type="button"
            >
              Руководство
            </button>
          </div>

          <div className="tool-grid" aria-label="Форматирование">
            {tools.map((tool) => {
              const Icon = tool.icon;
              return (
                <button key={tool.label} onClick={() => applyTool(tool)} title={tool.title} type="button">
                  <Icon size={17} />
                </button>
              );
            })}
          </div>

          <div className="stats">
            <span>{stats.chars} символов</span>
            <span>{stats.words} слов</span>
            <span>{stats.tags} тегов</span>
          </div>

          <div className="notice">
            <Save size={16} />
            <span>Черновик хранится только у вас в этом браузере и не отправляется на сервер.</span>
          </div>

        </aside>

        <section className="editor-grid">
          <div className="editor-pane">
            <div className="pane-head">
              <span>Текст и оформление</span>
              <Braces size={16} />
            </div>
            <div className="editor-body">
              <div className="line-highlights" aria-hidden="true">
                {warningLines.map((line) => (
                  <span
                    key={line}
                    className="line-highlight"
                    style={{
                      top: editorPaddingTop + (line - 1) * editorLineHeight - editorScrollTop,
                    }}
                  />
                ))}
              </div>
              <textarea
                ref={textareaRef}
                spellCheck={false}
                value={value}
                onChange={(event) => setValue(event.target.value)}
                onScroll={(event) => setEditorScrollTop(event.currentTarget.scrollTop)}
              />
            </div>
          </div>

          <div className="preview-pane">
            <div className="pane-head">
              <span>Предпросмотр</span>
              <WrapText size={16} />
            </div>
            <article
              className="steam-preview"
              dangerouslySetInnerHTML={{ __html: result.html }}
            />
          </div>
        </section>
      </section>

      <footer>
        This is an unofficial tool and is not affiliated with Valve Corporation. Steam and the Steam logo
        are trademarks and/or registered trademarks of Valve Corporation.
      </footer>
    </main>
  );
}
