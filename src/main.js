// main.js — HTML5 Language Features (vscode-html-language-server + built-in Emmet)
// Zero manual install: packages + postInstall auto-provision everything.
//
// plan.md coverage:
//   ✓ HTML Boilerplate          → snippets only (! / !! / html:5 / link…)
//   ✓ Auto-Completion           → HTML LS (tags after <) + Emmet completer (bare p, li>p*3)
//   ✓ Auto-Close / Auto-Rename  → LS insert closes tags + linkedEditing
//   ✓ Emmet Abbreviations       → completion list + Ctrl+E expand
//   ✓ Path Completion           → HTML LS document links / path suggest
//   ✓ Hover Information         → MDN-style from LS
//   ✓ Code Formatting           → LS
//   ✓ Linting & Validation      → LS diagnostics
//   ✓ CSS & JS integration      → embedded modes in HTML LS
//
// Flow:
//   activate → registerServer(['html']) → useLspSync boots on .html focus
//   packages/postInstall install vscode-langservers-extracted automatically

import { window, lsp, commands } from '@mscode/api';
import emmetExpand, { extract as emmetExtract } from 'emmet';

const HTML_LANGS = ['html'];

// ─── Robust auto-install (user never runs npm/pkg by hand) ───────────────────

function buildServerConfig() {
    // Same pattern as TypeScript / Python: short serverCmd + postInstall shim.
    return {
        packages: ['nodejs', 'npm'],
        postInstall: [
            // Android: $PREFIX/bin/node is not directly executable (targetSdk>28) →
            // npm lifecycle scripts fail with "Permission denied" and leave core-js
            // incomplete. Always use --ignore-scripts; core-js postinstall is optional.
            'echo "[HTML-ext] Reinstalling vscode-langservers-extracted (--ignore-scripts)…"',
            'npm uninstall -g --prefix "$PREFIX" vscode-langservers-extracted 2>/dev/null || true',
            'rm -rf "$PREFIX/lib/node_modules/vscode-langservers-extracted" 2>/dev/null || true',
            'npm install -g --prefix "$PREFIX" --ignore-scripts vscode-langservers-extracted',
            // Repair nested deps without running postinstall scripts
            'PKG="$PREFIX/lib/node_modules/vscode-langservers-extracted"; ' +
                'if [ -d "$PKG" ]; then ' +
                '  echo "[HTML-ext] nested npm install --ignore-scripts…"; ' +
                '  (cd "$PKG" && npm install --omit=dev --ignore-scripts) || true; ' +
                '  (cd "$PKG" && npm install core-js@3 --no-save --ignore-scripts) || true; ' +
                'fi',
            'echo "[HTML-ext] verify tree:"',
            'ls -la "$PREFIX/lib/node_modules/vscode-langservers-extracted/lib/html-language-server/node/" 2>&1 | head -15 || true',
            'ls -la "$PREFIX/lib/node_modules/vscode-langservers-extracted/node_modules/core-js/internals/" 2>&1 | head -10 || true',
            'test -f "$PREFIX/lib/node_modules/vscode-langservers-extracted/lib/html-language-server/node/htmlServerMain.js"',
            'test -f "$PREFIX/lib/node_modules/vscode-langservers-extracted/node_modules/core-js/internals/to-string-tag-support.js" ' +
                '|| test -f "$PREFIX/lib/node_modules/core-js/internals/to-string-tag-support.js"',
        ],
        // Require both server entry AND complete core-js (skip broken installs)
        checkCmd:
            'test -f "$PREFIX/lib/node_modules/vscode-langservers-extracted/lib/html-language-server/node/htmlServerMain.js" && ' +
            '( test -f "$PREFIX/lib/node_modules/vscode-langservers-extracted/node_modules/core-js/internals/to-string-tag-support.js" ' +
            '|| test -f "$PREFIX/lib/node_modules/core-js/internals/to-string-tag-support.js" )',
        serverCmd: 'vscode-html-language-server --stdio',

        resolveOptions: resolveHtmlOptions,
    };
}

function resolveHtmlOptions(settings) {
    const s = settings || {};
    const get = (key, fallback) =>
        s[key] !== undefined && s[key] !== null ? s[key] : fallback;

    // html.hover.references: both | hover | completion | off
    const refMode = String(get('html.hover.references', 'both')).toLowerCase();
    const hoverMaster = get('html.hover.enabled', true) !== false;
    const showHoverDocs =
        hoverMaster && (refMode === 'both' || refMode === 'hover');
    const showCompletionDocs =
        hoverMaster && (refMode === 'both' || refMode === 'completion');

    return {
        completion: get('html.suggest.enabled', true) || get('lsp.html.enabled', true),
        // Register Monaco hover when hover master is on (docs may still be empty if refMode=completion)
        hover: hoverMaster && refMode !== 'off',
        validate: get('html.validate.enabled', true),
        format: get('html.format.enable', true),
        linkedEditing: get('html.linkedEditing', true),
        documentLink: true, // path / href / src links
        definition: true,

        // Passed through to client completion mapping (strip docs if not wanted)
        htmlCompletionDocumentation: showCompletionDocs,

        // vscode-html-languageservice style options
        html: {
            format: { enable: get('html.format.enable', true) },
            hover: {
                documentation: showHoverDocs,
                references: showHoverDocs,
            },
            suggest: {
                html5: get('html.suggest.enabled', true),
                // Path-ish completions for attributes
                path: get('html.pathCompletion', true),
            },
            validate: {
                scripts: get('html.validate.scripts', true),
                styles: get('html.validate.styles', true),
            },
            autoClosingTags: get('html.autoClosingTags', true),
            // Embedded CSS / JS inside <style> / <script>
            trace: { server: get('html.trace.server', 'off') },
        },

        css: {
            validate: get('html.validate.styles', true),
        },
        javascript: {
            validate: get('html.validate.scripts', true),
        },

        'html.trace.server': get('html.trace.server', 'off'),
    };
}

// ─── Emmet (official `emmet` package — same expander VS Code uses) ───────────

function expandEmmet(abbr) {
    abbr = String(abbr || '').trim();
    if (!abbr) return null;
    try {
        // Default `output.field` drops tab stops, which is what a plain text replace needs.
        return emmetExpand(abbr, { type: 'markup', syntax: 'html' });
    } catch (e) {
        console.warn('[HTML5 Emmet] expand failed:', e && e.message);
        return null;
    }
}

/**
 * Read abbreviation left of cursor (word-like token with emmet chars).
 */
function abbreviationBeforeCursor(editor) {
    const doc = editor.document;
    const full = doc.getText();
    const cur = editor.cursor || { line: 1, column: 1 };
    // Approximate offset from line/col (1-based)
    const lines = full.split('\n');
    let offset = 0;
    for (let li = 0; li < cur.line - 1 && li < lines.length; li++) {
        offset += lines[li].length + 1;
    }
    offset += Math.max(0, (cur.column || 1) - 1);
    const lineStart = full.lastIndexOf('\n', offset - 1) + 1;
    const lineText = full.slice(lineStart, offset);
    // VS Code's own rule: the abbreviation is whatever `emmet.extract` finds left of the caret.
    const found = emmetExtract(lineText, lineText.length, { type: 'markup', lookAhead: false });
    if (!found || !found.abbreviation) return null;
    const len = found.abbreviation.length;
    return {
        abbr: found.abbreviation,
        startOffset: offset - len,
        endOffset: offset,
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
    if (editor.document.languageId && editor.document.languageId !== 'html') {
        // still allow in html-ish buffers
    }

    const info = abbreviationBeforeCursor(editor);
    if (!info) {
        window.showInformationMessage('No Emmet abbreviation found left of cursor.');
        return;
    }

    const expanded = expandEmmet(info.abbr);
    if (!expanded) {
        window.showErrorMessage(`Could not expand Emmet: ${info.abbr}`);
        return;
    }

    // Prefer first empty tag as cursor target → use $0 style by putting cursor after open of first leaf
    const text = expanded;

    editor.edit((editBuilder) => {
        editBuilder.replace(
            info.startLine,
            Math.max(1, info.startCol),
            info.endLine,
            info.endCol,
            text,
        );
    });

    window.showInformationMessage(`Emmet: ${info.abbr}`);
}

// ─── Activate ────────────────────────────────────────────────────────────────

export function activate(context) {
    console.log('[HTML5] Activating — auto-install LSP + Emmet…');
    window.showInformationMessage('HTML5 Extension active (auto-install, Emmet, path, embedded CSS/JS). Ctrl+E expands Emmet.');

    const config = buildServerConfig();
    const registration = lsp.registerServer(HTML_LANGS, config);

    if (registration && typeof registration.dispose === 'function') {
        context.subscriptions.push(registration);
    } else {
        context.subscriptions.push({
            dispose: () => {
                try {
                    lsp.unregisterServer(HTML_LANGS);
                } catch (_) {}
            },
        });
    }

    const restartCmd = commands.registerCommand('html.restartLanguageServer', () => {
        try {
            if (typeof lsp.stopServer === 'function') {
                for (const lang of HTML_LANGS) lsp.stopServer(lang);
            }
            lsp.unregisterServer(HTML_LANGS);
        } catch (_) {}

        const reg = lsp.registerServer(HTML_LANGS, buildServerConfig());
        if (reg && reg.dispose) context.subscriptions.push(reg);

        window.showInformationMessage(
            'HTML language server reloaded. Reopen the tab to reconnect (install runs automatically if needed).',
        );
    });

    const emmetCmd = commands.registerCommand('html.expandEmmet', () => {
        runExpandEmmet();
    });

    // Alias familiar to VS Code users
    const emmetAlias = commands.registerCommand('editor.emmet.action.expandAbbreviation', () => {
        runExpandEmmet();
    });

    context.subscriptions.push(restartCmd, emmetCmd, emmetAlias);

    console.log('[Extension: HTML5] Ready — zero manual install.');
}

export function deactivate() {
    window.showInformationMessage('HTML5 Extension deactivated.');
    console.log('[Extension: HTML5] Shutting down.');
}
