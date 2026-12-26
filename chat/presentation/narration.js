/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot____) {
function create(__hordeExtractPorts____) {
function stripSlop(text) {
    if (!text) return text;
    let t = text;
    let hits = 0;
    for (const [pattern, replacement] of (0, __hordeExtractPorts____.SLOP_SUBSTITUTIONS)) {
        if (typeof replacement === 'function') {
            t = t.replace(pattern, (...args) => { hits++; return replacement(...args); });
        } else {
            t = t.replace(pattern, (...args) => { hits++; return replacement.replace(/\$(\d)/g, (_, n) => args[n] || ''); });
        }
    }
    if (hits > 0) console.log(`Slop Stripper: ${hits} substitution(s)`);
    return t.replace(/ {2,}/g, ' ');
}

function parseLoreKeywords(value) {
    const text = String(value || '').trim();
    if (!text) return [];
    const parts = /[,;\n|]/.test(text)
        ? text.split(/[,;\n|]+/)
        : (text.match(/"[^"]+"|'[^']+'|[^\s]+/g) || []);
    return [...new Set(parts.map(item => item.replace(/^['"]|['"]$/g, '').trim().toLowerCase()).filter(Boolean))].slice(0, 80);
}

function loreKeywordMatches(haystack, keyword) {
    const escaped = String(keyword || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!escaped) return false;
    return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}(?=$|[^\\p{L}\\p{N}])`, 'iu').test(haystack);
}
return { stripSlop, parseLoreKeywords, loreKeywordMatches };
}
(function (root, api) {
    root.HordeChatNarration = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(__hordeExtractRoot____, { create });
})(globalThis);
