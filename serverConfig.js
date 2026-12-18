// serverConfig.js — Shared HTML + CSS / SCSS / Less LSP configuration
// Supports BOTH:
//   - Built-in Web Worker mode (default, zero install, works in browser & Android)
//   - External Terminal LSP mode (vscode-langservers-extracted in Alpine / native Termux)

export const WEB_LANGS = ['html', 'css', 'scss', 'less'];

export const CSS_LINT_KEYS = [
    'compatibleVendorPrefixes',
    'vendorPrefix',
    'duplicateProperties',
    'emptyRules',
    'importStatement',
    'boxModel',
    'universalSelector',
    'zeroUnits',
    'fontFaceProperties',
    'hexColorLength',
    'argumentsInColorFunction',
    'unknownProperties',
    'validProperties',
    'ieHack',
    'unknownVendorSpecificProperties',
    'propertyIgnoredDueToDisplay',
    'important',
    'float',
    'idSelector',
    'unknownAtRules',
];

function collectCssDialectConfig(s, dialect) {
    const get = (key, fallback) => {
        if (s[key] !== undefined && s[key] !== null) return s[key];
        const cssKey = key.replace(new RegExp(`^${dialect}\\.`), 'css.');
        if (s[cssKey] !== undefined && s[cssKey] !== null) return s[cssKey];
        return fallback;
    };

    const lint = {};
    for (const rule of CSS_LINT_KEYS) {
        const val = get(`${dialect}.lint.${rule}`, undefined);
        if (val !== undefined) lint[rule] = val;
    }

    return {
        validate: get(`${dialect}.validate`, true),
        lint,
        completion: {
            triggerPropertyValueCompletion: get(
                `${dialect}.completion.triggerPropertyValueCompletion`,
                true,
            ),
            completePropertyWithSemicolon: get(
                `${dialect}.completion.completePropertyWithSemicolon`,
                true,
            ),
        },
        hover: {
            documentation: get(`${dialect}.hover.documentation`, true),
            references: get(`${dialect}.hover.references`, true),
        },
        format: {
            enable: get(`${dialect}.format.enable`, true),
            newlineBetweenRules: get(`${dialect}.format.newlineBetweenRules`, true),
            newlineBetweenSelectors: get(`${dialect}.format.newlineBetweenSelectors`, true),
            spaceAroundSelectorSeparator: get(
                `${dialect}.format.spaceAroundSelectorSeparator`,
                false,
            ),
            braceStyle: get(`${dialect}.format.braceStyle`, 'collapse'),
            preserveNewLines: get(`${dialect}.format.preserveNewLines`, true),
            maxPreserveNewLines: get(`${dialect}.format.maxPreserveNewLines`, 2),
        },
        customData: get(`${dialect}.customData`, []),
    };
}

export function resolveWebOptions(settings) {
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

    const cssConfig = collectCssDialectConfig(s, 'css');
    const scssConfig = collectCssDialectConfig(s, 'scss');
    const lessConfig = collectCssDialectConfig(s, 'less');

    const htmlConfig = {
        format: { enable: get('html.format.enable', true) },
        hover: {
            documentation: showHoverDocs,
            references: showHoverDocs,
        },
        suggest: {
            html5: get('html.suggest.enabled', true),
            path: get('html.pathCompletion', true),
        },
        validate: {
            scripts: get('html.validate.scripts', true),
            styles: get('html.validate.styles', true),
        },
        autoClosingTags: get('html.autoClosingTags', true),
        trace: { server: get('html.trace.server', 'off') },
    };

    const flat = {
        completion:
            get('html.suggest.enabled', true) ||
            get('lsp.html.enabled', true) ||
            get('lsp.css.enabled', true),
        hover: hoverMaster && refMode !== 'off',
        validate: get('html.validate.enabled', true) || cssConfig.validate,
        format: get('html.format.enable', true) || cssConfig.format.enable,
        linkedEditing: get('html.linkedEditing', true),
        documentLink: true,
        definition: true,
        references: true,
        documentHighlight: true,
        documentSymbol: true,
        foldingRange: true,
        selectionRange: true,
        rename: true,
        codeActions: true,
        colorProvider: true,

        htmlCompletionDocumentation: showCompletionDocs,

        html: htmlConfig,
        css: cssConfig,
        scss: scssConfig,
        less: lessConfig,
        javascript: {
            validate: get('html.validate.scripts', true),
        },

        'html.emmet.enabled': get('html.emmet.enabled', true),
        'css.htmlSelectorSuggestions': get('css.htmlSelectorSuggestions', true),
        'html.trace.server': get('html.trace.server', 'off'),
        'html.completion.engine': get('html.completion.engine', 'auto'),

        initializationOptions: {
            html: htmlConfig,
            css: cssConfig,
            scss: scssConfig,
            less: lessConfig,
            'html.emmet.enabled': get('html.emmet.enabled', true),
            'css.htmlSelectorSuggestions': get('css.htmlSelectorSuggestions', true),
            'html.completion.engine': get('html.completion.engine', 'auto'),
            embeddedLanguages: { css: true, javascript: true },
            provideFormatter: true,
        },
    };

    return flat;
}

export function buildServerConfig(langOverride) {
    const isCssTerminal =
        langOverride === 'css' || langOverride === 'scss' || langOverride === 'less';

    return {
        // Built-in Web Worker (default — runs immediately in browser AND Android)
        workerId: 'html-css',
        defaultMode: 'web-worker',
        serverModeSetting: 'html.server.mode',

        // Terminal fallback (Alpine / native Termux with vscode-langservers-extracted)
        packages: ['nodejs', 'npm'],
        postInstall: [
            'echo "[HTML/CSS-ext] Installing vscode-langservers-extracted (--ignore-scripts)…"',
            'npm uninstall -g --prefix "$PREFIX" vscode-langservers-extracted 2>/dev/null || true',
            'rm -rf "$PREFIX/lib/node_modules/vscode-langservers-extracted" 2>/dev/null || true',
            'npm install -g --prefix "$PREFIX" --ignore-scripts vscode-langservers-extracted',
            'PKG="$PREFIX/lib/node_modules/vscode-langservers-extracted"; ' +
                'if [ -d "$PKG" ]; then ' +
                '  (cd "$PKG" && npm install --omit=dev --ignore-scripts) || true; ' +
                '  (cd "$PKG" && npm install core-js@3 --no-save --ignore-scripts) || true; ' +
                'fi',
            'test -f "$PREFIX/lib/node_modules/vscode-langservers-extracted/lib/html-language-server/node/htmlServerMain.js"',
            'test -f "$PREFIX/lib/node_modules/vscode-langservers-extracted/lib/css-language-server/node/cssServerMain.js"',
        ],
        checkCmd:
            'test -f "$PREFIX/lib/node_modules/vscode-langservers-extracted/lib/html-language-server/node/htmlServerMain.js" && ' +
            'test -f "$PREFIX/lib/node_modules/vscode-langservers-extracted/lib/css-language-server/node/cssServerMain.js"',
        serverCmd: isCssTerminal
            ? 'vscode-css-language-server --stdio'
            : 'vscode-html-language-server --stdio',

        resolveOptions: resolveWebOptions,
    };
}
