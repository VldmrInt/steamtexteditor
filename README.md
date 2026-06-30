# Steam BBCode Editor

Client-side editor for preparing Steam discussions and guides with BBCode.

Steam's built-in editor is limited and hard to preview. This app gives you a compact two-pane workflow: write BBCode on the left, see a Steam-like preview on the right, then copy the final markup back to Steam.

Production: https://steamtexteditor.vercel.app

## Features

- Live BBCode preview for Steam-style posts.
- Toolbar for common tags: headings, bold, italic, underline, strike, link, quote, code, spoiler, lists, horizontal rule, and table.
- Publication mode switch: `Discussion` / `Guide`.
- Discussion-mode warnings for tags that do not work in Steam discussions.
- Highlighting for editor lines with formatting warnings.
- Draft storage in the current browser only. The app does not send drafts to a server.
- Static Next.js app, ready for Vercel.

## Supported BBCode Preview

The renderer currently handles the common Steam tags used in discussions and guides:

- `[h1]`, `[h2]`, `[h3]`
- `[b]`, `[i]`, `[u]`, `[strike]`
- `[spoiler]`
- `[noparse]`
- `[hr][/hr]`
- `[url=...]...[/url]`
- `[list]`, `[olist]`, `[*]`
- `[quote]`, `[quote=Author]`
- `[code]`
- `[table]`, `[tr]`, `[th]`, `[td]`
- Steam-style emoticon text such as `:steamthumbsup:`

This is a practical preview, not an official Steam renderer.

## Local Development

```bash
npm install
npm run dev
```

Open http://127.0.0.1:3000.

## Checks

```bash
npm run lint
npm run build
npm run test:e2e
```

The e2e test uses Playwright Chromium.

## Deployment

The app is a standard Next.js App Router project and can be deployed to Vercel without server-side storage.

```bash
npx vercel deploy --prod
```

## Privacy

Draft text is stored only in the browser's local storage. There is no database and no server-side draft saving.

## Disclaimer

This is an unofficial tool and is not affiliated with Valve Corporation. Steam and the Steam logo are trademarks and/or registered trademarks of Valve Corporation.
