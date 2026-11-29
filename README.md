# HTML5 Language Support for MS Code

**Zero manual install.** Opening an `.html` file triggers automatic install of `vscode-langservers-extracted` via the extension `postInstall` (nodejs/npm packages + npm global into `$PREFIX`).

## Features

| Feature | Status | How |
|---------|--------|-----|
| HTML Boilerplate (`!` / `html:5`) | ✅ | Snippets |
| Auto-Completion | ✅ | HTML Language Server |
| Auto-Close / Auto-Rename tags | ✅ | Monaco + LS linked editing |
| **Emmet abbreviations** | ✅ | Official `emmet` engine (same as VS Code): `!`, `html:5`, `ul>li*5`, `p#foo`, `div.container>p`, … |
| **Path completion** | ✅ | HTML LS (`src` / `href` …) — setting `html.pathCompletion` |
| Hover (MDN-style) | ✅ | Language Server |
| Formatting | ✅ | Language Server |
| Linting / Validation | ✅ | Language Server diagnostics |
| **CSS & JS integration** | ✅ | Embedded `<style>` / `<script>` validation + suggest |

## Emmet usage

1. Type an abbreviation, e.g. `ul>li*5` or `div.container>header+main>p*3`
2. Run command **HTML: Expand Emmet Abbreviation**  
   (also registered as `editor.emmet.action.expandAbbreviation`)

Supported patterns: tags, `#id`, `.class`, `>`, `+`, `*N`, groups `()`, `[attr=value]`, `{text}`.

Emmet suggestions appear in the completion list only in element text (never inside tags, attribute values, comments, `<script>` or `<style>`). The extension ships no default snippets, like VS Code.

## Settings

Search `html` or `lsp.html`:

- `lsp.html.enabled` — master switch (auto-install when needed)
- `html.suggest.enabled` / `html.pathCompletion`
- `html.hover.enabled` / `html.validate.*` / `html.format.enable`
- `html.autoClosingTags` / `html.linkedEditing`
- `html.emmet.enabled`
- `html.trace.server`

## Commands

- **HTML: Restart Language Server**
- **HTML: Expand Emmet Abbreviation**

## Install notes (automatic)

On first use the process manager runs:

```sh
pkg install nodejs npm   # if needed
npm install -g --prefix "$PREFIX" vscode-langservers-extracted
# + writes $PREFIX/bin/vscode-html-language-server shim
```

User does **not** need to run any of this by hand.
