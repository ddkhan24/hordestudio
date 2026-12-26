(function(root) {
function createSLOP_SUBSTITUTIONS() { return [
    [/\bministrations\b/gi, 'attentions'],
    [/\bbarely above a whisper\b/gi, 'low and quiet'],
    [/\ba testament to\b/gi, 'proof of'],
    [/\bunbeknownst to\b/gi, 'unknown to'],
    [/\bin that moment\b/gi, 'then'],
    [/\bfor what felt like an eternity\b/gi, 'for a long moment'],
    [/\b(?:let out|released) a breath (?:he|she|they) didn'?t (?:know|realize) (?:he|she|they) (?:was|were|had been) holding\b/gi, 'exhaled'],
    [/\bknuckles (?:turning|turned|went|whitened to) white\b/gi, 'grip tightening'],
    [/\b(emerald|sapphire|azure|amber|chocolate|obsidian|golden) orbs\b/gi, '$1 eyes'],
    [/\bmaybe, just maybe\b/gi, 'maybe'],
    [/\bthe air (?:was|grew|hung) thick with\b/gi, 'the air filled with'],
    [/\bheavy with anticipation\b/gi, 'tense'],
    [/\ba (?:mix|mixture|blend) of (\w+) and (\w+)/gi, '$1 and $2'],
    // Case-aware: sentence-initial "A shiver..." must yield "Her spine tingled."
    [/\b(a|A) shiver (?:ran|raced|shot|went) (?:up|down) (her|his|their|my|your) spine\b/g,
        (m, art, pron) => (art === 'A' ? pron.charAt(0).toUpperCase() + pron.slice(1) : pron) + ' spine tingled'],
    [/\ban unreadable expression\b/gi, 'a guarded expression']
]; }
(function (root, api) {
    root.HordeChatNarrationData = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(root, { createSLOP_SUBSTITUTIONS });
})(globalThis);
