/* lib/shared/markdown.js – offline Markdown and syntax highlighting for answers, used by the Dashboard and the Chat (docs/MODULE.md).
 * ES module (no library, pure functions; onCodeCopy touches the DOM). Export: HeinzMarkdown.
 *   HeinzMarkdown.esc(s)                 HTML escape
 *   HeinzMarkdown.highlightCode(code, lang)
 *   HeinzMarkdown.parse(text)            Markdown -> HTML string (headings, lists, tables, code blocks, inline) */
export const HeinzMarkdown = (function () {
    'use strict';
    // Escape für alles, was in HTML landet
    function esc(s) {
        return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    // --- Syntax-Highlighting (offline, ohne Bibliothek) ---
    const HL_KW = ['and','as','assert','async','await','break','class','continue','def','del','elif','else','except','finally','for','from','global','if','import','in','is','lambda','nonlocal','not','or','pass','raise','return','try','while','with','yield','True','False','None',
        'const','let','var','function','new','this','typeof','instanceof','switch','case','default','throw','catch','null','undefined','true','false','export','extends','static','do','fi','then','done','esac',
        'void','char','double','long','short','unsigned','signed','struct','enum','union','typedef','sizeof','public','private','protected','interface','implements','package','namespace','using','final','abstract','override','virtual','extern','inline','goto','volatile','template',
        'fn','mut','pub','impl','trait','match','use','func','defer','chan','end','begin','local','nil','elseif','repeat','until'];
    const HL_SQL = ['SELECT','FROM','WHERE','INSERT','INTO','VALUES','UPDATE','DELETE','CREATE','TABLE','JOIN','ON','GROUP','BY','ORDER','LIMIT','AND','OR','NOT','NULL','AS','SET','ALTER','DROP','INDEX','PRIMARY','KEY','LEFT','RIGHT','INNER','OUTER','HAVING','DISTINCT','UNION','LIKE','IN','IS','CASE','WHEN','THEN','ELSE','END'];
    const HL_BI = ['print','len','range','int','str','float','list','dict','set','tuple','bool','open','input','type','isinstance','enumerate','zip','map','filter','sorted','sum','min','max','abs','round','super','self','cls','echo','cd','ls','cat','grep','console','require'];

    const HL_HASH = new Set(['python','py','bash','sh','shell','zsh','yaml','yml','toml','ruby','rb','perl','pl','r','makefile','make','dockerfile','ini','conf','powershell','ps1','nginx','cmake']);
    const HL_SLASH = new Set(['js','javascript','jsx','ts','typescript','tsx','c','h','cpp','c++','cc','hpp','java','go','golang','rust','rs','swift','kotlin','kt','cs','csharp','c#','dart','scala','groovy','css','scss','less','json','jsonc','json5','objc','glsl','solidity']);
    const HL_DASH = new Set(['sql','lua','haskell','hs','ada','plsql','mysql','postgresql','sqlite']);
    const HL_MARKUP = new Set(['html','htm','xml','svg','xhtml','vue']);

    const HL_SRC = {
        pre:   /#(?:include|define|undef|ifdef|ifndef|if|elif|else|endif|pragma|import|using|region|endregion)\b[^\n]*/.source,
        cHash: /#[^\n]*/.source,
        cSlash:/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/.source,
        cBoth: /#[^\n]*|\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/.source,
        cDash: /--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/.source,
        cHtml: /<!--[\s\S]*?(?:-->|$)/.source,
        str:   /(?:\b[rRbBfFuU]{1,2})?(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|`(?:\\.|[^`\\])*`/.source,
        strPlain: /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/.source,
        mStr:  /(?<==)"[^"\n]*"|(?<==)'[^'\n]*'/.source,
        decor: /@[A-Za-z_][\w.]*/.source,
        num:   /\b(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/.source,
        call:  /\b[A-Za-z_]\w*(?=\()/.source,
        tag:   /<\/?[A-Za-z][\w:-]*|\/?>/.source,
        attr:  /\b[A-Za-z_:][\w:.-]*(?==)/.source
    };
    const HL_KW_SRC = '\\b(?:' + HL_KW.join('|') + ')\\b';
    const HL_KWSQL_SRC = '\\b(?:' + HL_SQL.concat(HL_KW).join('|') + ')\\b';
    const HL_BI_SRC = '\\b(?:' + HL_BI.join('|') + ')\\b';

    const HL_FAMILIES = {
        generic: { flags: 'g',  e: [['d',HL_SRC.pre],['c',HL_SRC.cBoth],['s',HL_SRC.str],['d',HL_SRC.decor],['n',HL_SRC.num],['k',HL_KW_SRC],['b',HL_BI_SRC],['f',HL_SRC.call]] },
        hash:    { flags: 'g',  e: [['c',HL_SRC.cHash],['s',HL_SRC.str],['d',HL_SRC.decor],['n',HL_SRC.num],['k',HL_KW_SRC],['b',HL_BI_SRC],['f',HL_SRC.call]] },
        slash:   { flags: 'g',  e: [['d',HL_SRC.pre],['c',HL_SRC.cSlash],['s',HL_SRC.strPlain],['d',HL_SRC.decor],['n',HL_SRC.num],['k',HL_KW_SRC],['b',HL_BI_SRC],['f',HL_SRC.call]] },
        dash:    { flags: 'gi', e: [['c',HL_SRC.cDash],['s',HL_SRC.strPlain],['n',HL_SRC.num],['k',HL_KWSQL_SRC],['b',HL_BI_SRC],['f',HL_SRC.call]] },
        markup:  { flags: 'g',  e: [['c',HL_SRC.cHtml],['s',HL_SRC.mStr],['k',HL_SRC.tag],['b',HL_SRC.attr]] }
    };
    for (const k in HL_FAMILIES) {
        const f = HL_FAMILIES[k];
        f.re = new RegExp(f.e.map(x => '(' + x[1] + ')').join('|'), f.flags);
    }

    function hlFamily(lang) {
        if (HL_MARKUP.has(lang)) return 'markup';
        if (HL_HASH.has(lang)) return 'hash';
        if (HL_SLASH.has(lang)) return 'slash';
        if (HL_DASH.has(lang)) return 'dash';
        return 'generic';
    }

    function highlightCode(code, lang) {
        const fam = HL_FAMILIES[hlFamily(lang)];
        const re = fam.re;
        let out = '', last = 0, m;
        re.lastIndex = 0;
        while ((m = re.exec(code)) !== null) {
            if (m[0] === '') { re.lastIndex++; continue; }
            let idx = 1;
            while (idx < m.length && m[idx] === undefined) idx++;
            const cls = fam.e[idx - 1][0];
            out += esc(code.slice(last, m.index)) + '<span class="tok-' + cls + '">' + esc(m[0]) + '</span>';
            last = re.lastIndex;
        }
        return out + esc(code.slice(last));
    }

    // --- Markdown-Parser ---
    function inlineFmt(s) {
        s = s.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>');
        s = s.replace(/(^|[^*\w])\*([^*\s][^*\n]*?)\*(?![*\w])/g, '$1<em>$2</em>');
        return s;
    }

    // --- einfache Formeln lesbar machen (Gemma & Co. schreiben Formeln als LaTeX: $\text{H}_2\text{S}$) ---
    // Kein LaTeX-Setzer: nur das Übliche (Indizes, Hochzahlen, \text, Pfeile, Brüche) wird zu Klartext mit Unicode. Ein $...$ zählt nur, wenn Befehl, _ oder ^ darin steht (Preise bleiben).
    const SUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎', 'n': 'ₙ', 'x': 'ₓ', 'i': 'ᵢ' };
    const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', 'n': 'ⁿ', 'i': 'ⁱ' };
    const SYM = { rightarrow: '→', to: '→', leftarrow: '←', leftrightarrow: '↔', rightleftharpoons: '⇌', Rightarrow: '⇒', times: '×', cdot: '·', approx: '≈', neq: '≠', leq: '≤', geq: '≥', pm: '±', degree: '°', circ: '°', infty: '∞', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', mu: 'μ', pi: 'π', lambda: 'λ', omega: 'ω', Omega: 'Ω', uparrow: '↑', downarrow: '↓' };
    function hoch(m, map) { let o = ''; for (const c of m) { if (!map[c]) return null; o += map[c]; } return o; }
    function formelKlartext(f) {
        let x = f;
        for (let i = 0; i < 4; i++) x = x.replace(/\\(?:text|mathrm|mathbf|mathit|textbf|textit|operatorname|ce)\{([^{}]*)\}/g, '$1');
        x = x.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)').replace(/\\sqrt\{([^{}]*)\}/g, '√($1)');
        x = x.replace(/_\{([^{}]*)\}|_([0-9A-Za-z+-])/g, function (m, a, b) { const t = a !== undefined ? a : b, u = hoch(t, SUB); return u === null ? '_' + t : u; });
        x = x.replace(/\^\{([^{}]*)\}|\^([0-9A-Za-z+-])/g, function (m, a, b) { const t = a !== undefined ? a : b, u = hoch(t, SUP); return u === null ? '^' + t : u; });
        x = x.replace(/\\([A-Za-z]+)/g, function (m, n) { return SYM[n] !== undefined ? SYM[n] : n; });
        return x.replace(/\\[,;:! ]/g, ' ').replace(/\\%/g, '%').replace(/\\([{}$&#])/g, '$1').replace(/[ ]{2,}/g, ' ').trim();
    }
    function latexLeicht(text) {
        const einfach = function (m, f) { return /[\\_^]/.test(f) && !/^\s|\s$/.test(f) ? formelKlartext(f) : m; };
        return String(text).replace(/\$\$([\s\S]+?)\$\$/g, function (m, f) { return /[\\_^]/.test(f) ? formelKlartext(f) : m; })
            .replace(/\\\[([\s\S]+?)\\\]/g, function (m, f) { return formelKlartext(f); })
            .replace(/\\\(([\s\S]+?)\\\)/g, function (m, f) { return formelKlartext(f); })
            .replace(/\$([^$\n]+?)\$/g, einfach);
    }

    function parseOfflineMarkdown(text) {
        if (!text) return '';
        const PH0 = '', PH1 = '';
        const blocks = [];
        const inlines = [];

        // 1) Code-Blöcke herauslösen (auch unvollständige beim Streamen)
        let src = text.replace(/```([^\n`]*)\n([\s\S]*?)(?:```|$)/g, function (m, lang, code) {
            blocks.push({ lang: lang.trim().split(/\s+/)[0] || '', code: code.replace(/\n$/, '') });
            return '\n' + PH0 + 'B' + (blocks.length - 1) + PH1 + '\n';
        });

        // 2) Formeln lesbar machen, alles übrige escapen (XSS-Schutz), Inline-Code schützen
        src = esc(latexLeicht(src));
        src = src.replace(/`([^`\n]+)`/g, function (m, c) {
            inlines.push(c);
            return PH0 + 'I' + (inlines.length - 1) + PH1;
        });

        const renderBlock = function (idx) {
            const b = blocks[idx];
            const lang = (b.lang || '').toLowerCase().replace(/[^\w+#.-]/g, '');
            return '<div class="code-wrap"><span class="code-lang">' + lang + '</span><button type="button" class="code-copy">Copy</button><pre><code>' + highlightCode(b.code, lang) + '</code></pre></div>';
        };

        const cellsOf = function (r) {
            let t = r.trim();
            if (t.startsWith('|')) t = t.slice(1);
            if (t.endsWith('|')) t = t.slice(0, -1);
            return t.split('|');
        };
        const SEP = /^\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)*\|?$/;

        const out = [];
        let mode = '';
            let olStart = 1;   // Nummer des ersten Punkts: eine von Unterpunkten unterbrochene Liste zählt weiter (2. statt wieder 1.)
        let buf = [];

        const flush = function () {
            if (!mode || !buf.length) { mode = ''; buf = []; return; }
            if (mode === 'p') {
                out.push('<p>' + buf.map(inlineFmt).join('<br>') + '</p>');
            } else if (mode === 'quote') {
                out.push('<blockquote>' + buf.map(inlineFmt).join('<br>') + '</blockquote>');
            } else if (mode === 'ul' || mode === 'ol') {
                out.push('<' + mode + (mode === 'ol' && olStart > 1 ? ' start="' + olStart + '"' : '') + '>' + buf.map(function (x) { return '<li>' + inlineFmt(x) + '</li>'; }).join('') + '</' + mode + '>');
            } else if (mode === 'table') {
                let html = '<table class="md-table">';
                let rows = buf.slice();
                if (rows.length > 1 && SEP.test(rows[1].trim())) {
                    html += '<thead><tr>' + cellsOf(rows[0]).map(function (c) { return '<th>' + inlineFmt(c.trim()) + '</th>'; }).join('') + '</tr></thead>';
                    rows = rows.slice(2);
                }
                html += '<tbody>';
                rows.forEach(function (r) {
                    if (SEP.test(r.trim())) return;
                    html += '<tr>' + cellsOf(r).map(function (c) { return '<td>' + inlineFmt(c.trim()) + '</td>'; }).join('') + '</tr>';
                });
                out.push(html + '</tbody></table>');
            }
            mode = ''; buf = [];
        };
        const setMode = function (m) { if (mode !== m) { flush(); mode = m; } };

        const lines = src.split('\n');
        for (let i = 0; i < lines.length; i++) {
            const t = lines[i].trim();
            let m;
            if (t === '') { flush(); continue; }
            if ((m = t.match(/^B(\d+)$/))) { flush(); out.push(renderBlock(parseInt(m[1], 10))); continue; }
            if ((m = t.match(/^(#{1,4})\s+(.*)$/))) { flush(); out.push('<h' + m[1].length + '>' + inlineFmt(m[2]) + '</h' + m[1].length + '>'); continue; }
            if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(t)) { flush(); out.push('<hr>'); continue; }
            if (t.startsWith('|') && t.length > 1) { setMode('table'); buf.push(t); continue; }
            if ((m = t.match(/^&gt;\s?(.*)$/))) { setMode('quote'); buf.push(m[1]); continue; }
            if ((m = t.match(/^[-*+]\s+(.*)$/))) { setMode('ul'); buf.push(m[1]); continue; }
            if ((m = t.match(/^(\d+)[.)]\s+(.*)$/))) { setMode('ol'); if (!buf.length) olStart = parseInt(m[1], 10); buf.push(m[2]); continue; }
            setMode('p'); buf.push(t);
        }
        flush();

        return out.join('\n').replace(/I(\d+)/g, function (m, i) { return '<code>' + inlines[parseInt(i, 10)] + '</code>'; });
    }

    return { esc: esc, highlightCode: highlightCode, parse: parseOfflineMarkdown, latex: latexLeicht };
})();

// Click on the "Copy" button of a code block inside rendered Markdown: copies the code and shows a check mark or a cross.
// Returns true when the click was one (the caller stops). copy = the page's clipboard function (returns a Promise).
export function onCodeCopy(e, copy) {
    const btn = e.target.closest('.code-copy');
    if (!btn) return false;
    const code = btn.parentElement.querySelector('code');
    if (!code) return true;
    copy(code.textContent).then(function () {
        btn.textContent = '✓';
        setTimeout(function () { btn.textContent = 'Copy'; }, 1500);
    }).catch(function () {
        btn.textContent = '✕';
        setTimeout(function () { btn.textContent = 'Copy'; }, 1500);
    });
    return true;
}
