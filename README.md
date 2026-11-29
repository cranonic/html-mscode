# HTML & CSS Language Support for MS Code

Full VS Code–grade HTML5, CSS, SCSS, and Less language support for MS Code.

## Features

- **Completions**: CSS properties, values, units, color keywords, HTML tags, pseudo-classes (`:hover`, `:nth-child()`), pseudo-elements (`::before`), at-rules (`@media`, `@import`, `@keyframes`, `@font-face`), `!important` & `@media` snippets, SCSS `$variables`/`@mixin`/`@include`/functions, Less `@variables`, and workspace path completions (`url()`, `@import`, `href`, `src`).
- **HTML ↔ CSS Selector Intelligence**: Automatically detects HTML tags, classes, and IDs from linked HTML files (`<link rel="stylesheet">`) or the current HTML page's `<style>` block — supporting `.class`, `#id`, `div.class`, `div#id`, and `div#myid.class`. Strictly excluded inside inline `style="..."` attributes.
- **Hover**: MDN descriptions, MDN documentation links, browser compatibility tables, CSS syntax, selector specificity `(a, b, c)`, and matched HTML elements.
- **Color Tools**: Inline color swatches (`#fff`, `rgb()`, `hsl()`, named colors), interactive color picker, and Hex ⇄ RGB ⇄ HSL format switching.
- **Diagnostics (Lint)**: Syntax errors plus all `css.lint.*` rules (`unknownProperties`, `duplicateProperties`, `emptyRules`, `important`, `compatibleVendorPrefixes`, `vendorPrefix`, `zeroUnits`, `universalSelector`, `float`, `idSelector`, etc.), configurable via `ignore` / `warning` / `error`, plus `css.customData`.
- **Navigation & Editing**: Go to Definition, Find References, Document Highlight, Rename, Document Symbols (outline/breadcrumbs merged with HTML), Folding Ranges (`{}` & `/* #region */`), Selection Ranges, Document Links, and Quick Fix Code Actions (vendor prefixes, `0px` → `0`, duplicates, empty rules).
- **Formatting**: Full document & range formatting (`newlineBetweenRules`, `newlineBetweenSelectors`, `spaceAroundSelectorSeparator`, `braceStyle`, etc.).
- **Embedded CSS & Emmet**: Full CSS features inside HTML `<style>` and `style="..."`, plus HTML & CSS Emmet abbreviations (`ul>li*3`, `m10` → `margin: 10px;`, `df` → `display: flex;`).
