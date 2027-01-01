# Mermaid editor

A free editor for [Mermaid](https://mermaid.js.org) diagrams that works with files on your own computer. There is no account, and your diagrams are never sent to a server.

I built it because the free online editors all had too many restrictions, and I wanted to edit the diagram files I already had.

## What it does

- **Opens and saves real files.** Open a `.mmd`, `.md` or `.txt` file containing one diagram, edit it, and changes save to that file as you type.
- **Shows the diagram as you write.** Mistakes in the syntax appear under the editor.
- **Exports.** Download the diagram as SVG or PNG, or copy the SVG.
- **Remembers your work.** Unsaved text is kept in your browser, and the last 10 files are listed under Open.

If another program changes the open file, the editor picks up the change.

## Browsers

Opening and saving files needs Chrome or Edge on a computer. Safari and Firefox don't let web pages do it. You can still write and export diagrams in them.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `⌘S` or `Ctrl+S` | Save |
| `C` | Show or hide the editor |
| `F` | Fit the diagram to the window |
| `Space` and drag | Move around the diagram |
| Scroll | Zoom |

`C`, `F` and `Space` work when you aren't typing in the editor.

## Privacy

Everything runs in your browser. The rules in `public/_headers` also tell the browser to block requests to other servers, so images from the web don't load inside diagrams.

## Run it yourself

Needs Node 22.12 or later.

```bash
npm install
npm run dev
```

Then open `http://localhost:5173`. `npm run build` writes the finished site to `dist`.

Built with React, TypeScript, Vite, Tailwind CSS, CodeMirror and Mermaid.

## Licence

[MIT](LICENSE): free to use, change and share.
