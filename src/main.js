// main.js — HTML5 + CSS / SCSS / Less Language Features
// Dual-mode LSP:
//   - Built-in Web Worker (default, zero install, instant in browser & Android)
//   - External Terminal LSP (vscode-langservers-extracted in Alpine / native Termux)
//
// Full CSS/SCSS/Less + HTML coverage:
//   ✓ Completion: properties, values, units, colors, selectors, pseudo-classes/elements,
//                 at-rules, !important, @media blocks, SCSS $var/@mixin/@include, Less @var,
//                 workspace path completion (url(), @import, href, src)
//   ✓ HTML ↔ CSS selector intelligence: `.class`, `#id`, `div.class`, `div#id`, `div#id.class`
//                 from linked HTML or `<style>` (strictly suppressed in inline `style="..."`)
//   ✓ Hover: MDN descriptions, MDN links, browser support, CSS syntax, selector specificity
//   ✓ Colors: inline color swatches + interactive color picker (hex ⇄ rgb ⇄ hsl)
//   ✓ Diagnostics: full css.lint.* rules + syntax errors + css.customData
//   ✓ Navigation & Edit: Definition, References, Highlight, Rename, Document Symbols,
//                 Folding (`{}` + `#region`), Selection Range, Links, Quick Fix Code Actions
//   ✓ Formatting: document & range formatting (newlineBetweenRules, spaceAroundSelectorSeparator, etc.)
//   ✓ Emmet: HTML (`ul>li*3`) AND CSS (`m10` → `margin: 10px;`, `df` → `display: flex;`)

import { window, lsp, commands, workspace } from '@mscode/api';
import emmetExpand, { extract as emmetExtract } from 'emmet';
import { WEB_LANGS, buildServerConfig } from '../serverConfig.js';

// ─── Context detection for HTML vs CSS Emmet ─────────────────────────────────

function detectEmmetSyntaxAtOffset(fullText, offset, languageId) {
    const lang = String(languageId || '').toLowerCase();
    if (lang === 'css' || lang === 'scss' || lang === 'less') {
        return { type: 'stylesheet', syntax: lang };
    }

    // For HTML documents, detect whether caret is inside <style>...</style> or style="..."
    const before = fullText.slice(0, offset);
    const lastStyleOpen = before.lastIndexOf('<style');
    const lastStyleClose = before.lastIndexOf('</style');
    if (lastStyleOpen !== -1 && lastStyleOpen > lastStyleClose) {
        const openTagEnd = before.indexOf('>', lastStyleOpen);
        if (openTagEnd !== -1 && openTagEnd < offset) {
            const openTag = before.slice(lastStyleOpen, openTagEnd).toLowerCase();
            if (openTag.includes('scss')) return { type: 'stylesheet', syntax: 'scss' };
            if (openTag.includes('less')) return { type: 'stylesheet', syntax: 'less' };
            return { type: 'stylesheet', syntax: 'css' };
        }
    }

    // Inline style="..." or style='...'
    const lastOpenBracket = before.lastIndexOf('<');
    const lastCloseBracket = before.lastIndexOf('>');
    if (lastOpenBracket > lastCloseBracket) {
        const insideTag = before.slice(lastOpenBracket);
        if (/\bstyle\s*=\s*"[^"]*$/i.test(insideTag) || /\bstyle\s*=\s*'[^']*$/i.test(insideTag)) {
            return { type: 'stylesheet', syntax: 'css' };
        }
    }

    return { type: 'markup', syntax: 'html' };
}

function expandEmmet(abbr, emmetMode) {
    abbr = String(abbr || '').trim();
    if (!abbr) return null;
    try {
        return emmetExpand(abbr, {
            type: emmetMode.type,
            syntax: emmetMode.syntax,
        });
    } catch (e) {
        console.warn('[HTML/CSS Emmet] expand failed:', e && e.message);
        return null;
    }
}

function abbreviationBeforeCursor(editor) {
    const doc = editor.document;
    const full = doc.getText();
    const cur = editor.cursor || { line: 1, column: 1 };
    const lines = full.split('\n');
    let offset = 0;
    for (let li = 0; li < cur.line - 1 && li < lines.length; li++) {
        offset += lines[li].length + 1;
    }
    offset += Math.max(0, (cur.column || 1) - 1);

    const emmetMode = detectEmmetSyntaxAtOffset(full, offset, doc.languageId);
    const lineStart = full.lastIndexOf('\n', offset - 1) + 1;
    const lineText = full.slice(lineStart, offset);

    const found = emmetExtract(lineText, lineText.length, {
        type: emmetMode.type,
        lookAhead: false,
    });
    if (!found || !found.abbreviation) return null;
    const len = found.abbreviation.length;
    return {
        abbr: found.abbreviation,
        emmetMode,
        startLine: cur.line,
        startCol: (cur.column || 1) - len,
        endLine: cur.line,
        endCol: cur.column || 1,
    };
}

function runExpandEmmet() {
    const editor = window.activeTextEditor;
    if (!editor || !editor.document) {
        window.showErrorMessage('No active editor for Emmet expand.');
        return;
    }

    const info = abbreviationBeforeCursor(editor);
    if (!info) {
        window.showInformationMessage('No Emmet abbreviation found left of cursor.');
        return;
    }

    const expanded = expandEmmet(info.abbr, info.emmetMode);
    if (!expanded) {
        window.showErrorMessage(`Could not expand Emmet: ${info.abbr}`);
        return;
    }

    editor.edit((editBuilder) => {
        editBuilder.replace(
            info.startLine,
            Math.max(1, info.startCol),
            info.endLine,
            info.endCol,
            expanded,
        );
    });

    window.showInformationMessage(`Emmet (${info.emmetMode.syntax}): ${info.abbr}`);
}

// ─── Activate ────────────────────────────────────────────────────────────────

function registerWebServers(context) {
    // Register HTML and CSS/SCSS/Less with per-language terminal fallback command
    const htmlReg = lsp.registerServer(['html'], buildServerConfig('html'));
    const cssReg = lsp.registerServer(['css', 'scss', 'less'], buildServerConfig('css'));

    for (const reg of [htmlReg, cssReg]) {
        if (reg && typeof reg.dispose === 'function') {
            context.subscriptions.push(reg);
        }
    }
    if (!htmlReg?.dispose && !cssReg?.dispose) {
        context.subscriptions.push({
            dispose: () => {
                try {
                    lsp.unregisterServer(WEB_LANGS);
                } catch (_) {}
            },
        });
    }
}

export function activate(context) {
    console.log('[HTML & CSS] Activating — Web Worker + Terminal LSP + HTML/CSS Emmet…');
    registerWebServers(context);

    const restartServer = () => {
        try {
            if (typeof lsp.stopServer === 'function') {
                for (const lang of WEB_LANGS) lsp.stopServer(lang);
            }
            lsp.unregisterServer(WEB_LANGS);
        } catch (_) {}

        registerWebServers(context);

        try {
            if (typeof globalThis.window !== 'undefined') {
                globalThis.window.dispatchEvent(
                    new CustomEvent('ms-lsp-restart', { detail: { langs: WEB_LANGS } }),
                );
            }
        } catch (_) {}

        window.showInformationMessage('HTML & CSS language server restarting…');
    };

    const restartHtmlCmd = commands.registerCommand('html.restartLanguageServer', restartServer);
    const restartCssCmd = commands.registerCommand('css.restartLanguageServer', restartServer);

    const selectModeCmd = commands.registerCommand('html.selectServerMode', () => {
        const cfg = workspace?.getConfiguration?.('html');
        const current = cfg?.get?.('server.mode', 'web-worker') || 'web-worker';
        const next = current === 'terminal' ? 'web-worker' : 'terminal';
        if (typeof cfg?.update === 'function') {
            cfg.update('server.mode', next);
        }
        try {
            if (typeof globalThis.window !== 'undefined') {
                globalThis.window.dispatchEvent(
                    new CustomEvent('ms-lsp-restart', { detail: { langs: WEB_LANGS, mode: next } }),
                );
            }
        } catch (_) {}
        window.showInformationMessage(
            next === 'terminal'
                ? 'HTML & CSS LSP switched to Terminal mode (vscode-langservers-extracted).'
                : 'HTML & CSS LSP switched to Built-in Web Worker mode.',
        );
    });

    const emmetCmd = commands.registerCommand('html.expandEmmet', runExpandEmmet);
    const emmetAlias = commands.registerCommand('editor.emmet.action.expandAbbreviation', runExpandEmmet);

    context.subscriptions.push(
        restartHtmlCmd,
        restartCssCmd,
        selectModeCmd,
        emmetCmd,
        emmetAlias,
    );

    console.log('[Extension: HTML & CSS] Ready.');
}

export function deactivate() {
    console.log('[Extension: HTML & CSS] Shutting down.');
}
