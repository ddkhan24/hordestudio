/* Chat Studio Markdown and director-note formatting. */
(function (root) {
'use strict';
const formatting = root.HordeFormatting || (typeof require === 'function' ? require('../../ui/formatting.js') : null);
if (!formatting) throw new Error('HordeFormatting must load before Chat Markdown.');
const escapeHTML = formatting.escapeHTML;
function parseHordeMarkdown(text) {
    if (!text) return '';

    // Some presets (e.g. Freaky Frankenstein's "Narrative Drive & Tracking")
    // make the model append a planning block — <details>Plot Momentum…</details>
    // or <plot_tracking_module>…</plot_tracking_module> — meant to be a HIDDEN,
    // collapsible aside it re-reads next turn. Pull these out before escaping so
    // they render as a tidy collapsed disclosure instead of a wall of raw markup.
    // (Left intact in the stored message, so the model's cross-turn planning still works.)
    const scaffolds = [];
    let working = text.replace(
        /<details(?:\s[^>]*)?>[\s\S]*?(?:<\/details>|$)|<(plot_tracking_module|thinking|reasoning|cot|planning)>[\s\S]*?(?:<\/\1>|$)/gi,
        m => { scaffolds.push(m); return `S${scaffolds.length - 1}`; }
    );

    let safe = escapeHTML(working)
                   .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                   .replace(/\*(.*?)\*/g, '<em>$1</em>')
                   .replace(/&quot;(.*?)&quot;/g, '<span class="dialogue">&quot;$1&quot;</span>')
                   .replace(/“([^”]*)”/g, '<span class="dialogue">“$1”</span>')
                   .replace(/\n/g, '<br>');

    // Re-insert each captured block as a collapsed "Director's Notes" disclosure
    safe = safe.replace(/S(\d+)/g, (m, i) => {
        const raw = scaffolds[+i] || '';
        const sum = raw.match(/<summary>([\s\S]*?)<\/summary>/i);
        const title = (sum ? sum[1] : 'Director’s Notes').replace(/[<>]/g, '').trim() || 'Director’s Notes';
        const inner = raw
            .replace(/<\/?details(?:\s[^>]*)?>/gi, '')
            .replace(/<summary>[\s\S]*?<\/summary>/gi, '')
            .replace(/<\/?(plot_tracking_module|thinking|reasoning|cot|planning)>/gi, '')
            .trim();
        return `<details class="rp-scaffold"><summary>🎬 ${escapeHTML(title)}</summary><div class="rp-scaffold-body">${escapeHTML(inner).replace(/\n/g, '<br>')}</div></details>`;
    });
    return safe;
}

function extractDirectorNotes(text) {
    if (!text) return '';
    const source = String(text);
    const details = [...source.matchAll(/<details(?:\s[^>]*)?>[\s\S]*?(?:<\/details>|$)/gi)]
        .map(match => match[0])
        .reverse()
        .find(block => /<summary>\s*(?:🎬\s*)?Plot Momentum\s*<\/summary>/i.test(block));
    if (details) return details.slice(0, 5000);
    const tracked = source.match(/<plot_tracking_module\b[^>]*>[\s\S]*?(?:<\/plot_tracking_module>|$)/i);
    return tracked ? tracked[0].slice(0, 5000) : '';
}

function formatMessageContent(content, role, isStreaming = false, ports) {
    const parseContent = ports.parseHordeMarkdown || parseHordeMarkdown;
    if (!content) return isStreaming ? '<div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div>' : '';
    if (role !== 'ai') return parseContent(content);

    const char = ports.getActiveCharacter();
    if (!char) return parseContent(content);
    const renderContent = char.activePresetId === ports.freakyPresetId
        ? ports.renderFreakyPresetMessage : parseContent;

    const top = char.hideTopLines || 0;
    const bottom = char.hideBottomLines || 0;

    if (top === 0 && bottom === 0) {
        let out = renderContent(content);
        if (isStreaming) out += ' <div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div>';
        return out;
    }

    const lines = content.split('\n');
    if (top + bottom >= lines.length) {
        let out = renderContent(content);
        if (isStreaming) out += ' <div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div>';
        return out;
    }

    const topLines = lines.slice(0, top).join('\n');
    const midLines = lines.slice(top, lines.length - bottom).join('\n');
    const bottomLines = lines.slice(lines.length - bottom).join('\n');

    let out = `<div class="hidden-header">${renderContent(topLines)}</div>` +
              renderContent(midLines) +
              `<div class="hidden-header">${renderContent(bottomLines)}</div>`;

    if (isStreaming) out += ' <div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div>';
    return out;
}
const api = Object.freeze({ parseHordeMarkdown, extractDirectorNotes, formatMessageContent });
root.HordeChatMarkdown = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
