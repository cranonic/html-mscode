# Changelog

## 2.0.0
- Added full CSS, SCSS, and Less language server power (`vscode-css-languageservice` + `vscode-html-languageservice`) running in a zero-install Web Worker (with Terminal LSP fallback).
- Added HTML ↔ CSS selector intelligence (`.class`, `#id`, `div.class`, `div#id`, `div#myid.class`, tags) across linked HTML files and `<style>` blocks (strictly excluded inside inline `style="..."`).
- Added MDN hover documentation, browser support, syntax, and selector specificity `(a, b, c)`.
- Added inline color swatches, color picker, and Hex ⇄ RGB ⇄ HSL presentations in CSS/SCSS/Less and embedded HTML styles.
- Added full `css.lint.*`, `css.validate`, `css.customData`, `css.completion.*`, `css.hover.*`, and `css.format.*` settings.
- Added Navigation & Edit features: Definition, References, Document Highlight, Rename, merged HTML+CSS Document Symbols & Folding Ranges (`{}` + `#region`), Selection Range, Document Links, and Quick Fix Code Actions.
- Added CSS Emmet expansion (`m10` → `margin: 10px;`, `df` → `display: flex;`) inside CSS/SCSS/Less, `<style>`, and inline `style="..."`.

## 1.1.3
- Initial HTML5 language support with auto-install LSP and HTML Emmet.