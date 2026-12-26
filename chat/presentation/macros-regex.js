/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot____) {
function create(__hordeExtractPorts____) {
function replaceMacros(text, char, origin = {}) {
    if (!text) return text;
    const persona = origin.persona !== undefined ? origin.persona : (0, __hordeExtractPorts____.state).personas.find(p => p.id === (0, __hordeExtractPorts____.state).activePersonaId);
    const userName = persona ? persona.name : 'User';
    const personaDesc = (0, __hordeExtractPorts____.personaPromptText)(persona);
    const charName = char ? char.name : '';
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const dateStr = now.toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' });
    const weekday = now.toLocaleDateString([], { weekday: 'long' });

    // Pull recent chat context for {{lastMessage}} family
    const sess = origin.session || ((0, __hordeExtractPorts____.getCurrentSession) && (0, __hordeExtractPorts____.getCurrentSession)());
    const msgs = sess && Array.isArray(sess.messages) ? sess.messages : [];
    const lastMsg = msgs.length ? (msgs[msgs.length - 1].content || '') : '';
    const lastUser = [...msgs].reverse().find(m => m.role === 'user');
    const lastChar = [...msgs].reverse().find(m => m.role === 'assistant');

    let out = String(text);

    // --- Dynamic/STscript macros (evaluated) ---
    // {{roll:d20}} / {{roll:20}} — dice
    out = out.replace(/\{\{roll[:\s]*d?(\d+)\}\}/gi, (m, sides) => {
        const n = Math.max(1, parseInt(sides) || 6);
        return String(Math.floor(Math.random() * n) + 1);
    });
    // {{random:a,b,c}} and {{random::a::b::c}} — random pick
    out = out.replace(/\{\{random[:](.+?)\}\}/gi, (m, list) => {
        const parts = list.includes('::') ? list.split('::') : list.split(',');
        const clean = parts.map(s => s.trim()).filter(Boolean);
        return clean.length ? clean[Math.floor(Math.random() * clean.length)] : '';
    });
    // {{pick:a,b,c}} — like random (ST makes it stable per message; random is acceptable here)
    out = out.replace(/\{\{pick[:](.+?)\}\}/gi, (m, list) => {
        const parts = list.includes('::') ? list.split('::') : list.split(',');
        const clean = parts.map(s => s.trim()).filter(Boolean);
        return clean.length ? clean[Math.floor(Math.random() * clean.length)] : '';
    });
    // {{// comment}} and {{comment: ...}} — stripped
    out = out.replace(/\{\{\/\/[\s\S]*?\}\}/g, '').replace(/\{\{comment[:][\s\S]*?\}\}/gi, '');
    // {{upper:x}} {{lower:x}}
    out = out.replace(/\{\{upper[:](.+?)\}\}/gi, (m, s) => s.toUpperCase());
    out = out.replace(/\{\{lower[:](.+?)\}\}/gi, (m, s) => s.toLowerCase());

    // --- Static substitutions ---
    out = out
        .replace(/\{\{char\}\}/gi, charName)
        .replace(/\{\{character\}\}/gi, charName)
        .replace(/\{\{char_name\}\}/gi, charName)
        .replace(/\{\{user\}\}/gi, userName)
        .replace(/\{\{user_name\}\}/gi, userName)
        .replace(/\{\{persona\}\}/gi, personaDesc)
        .replace(/\{\{time\}\}/gi, timeStr)
        .replace(/\{\{date\}\}/gi, dateStr)
        .replace(/\{\{weekday\}\}/gi, weekday)
        .replace(/\{\{isotime\}\}/gi, now.toTimeString().slice(0, 8))
        .replace(/\{\{isodate\}\}/gi, now.toISOString().slice(0, 10))
        .replace(/\{\{description\}\}/gi, char ? (char.desc || '') : '')
        .replace(/\{\{scenario\}\}/gi, char ? (char.scenario || '') : '')
        .replace(/\{\{personality\}\}/gi, char ? (char.personality || '') : '')
        .replace(/\{\{creator[_ ]?notes\}\}/gi, char ? (char.creatorNotes || '') : '')
        .replace(/\{\{lastmessage\}\}/gi, lastMsg)
        .replace(/\{\{lastusermessage\}\}/gi, lastUser ? lastUser.content : '')
        .replace(/\{\{lastcharmessage\}\}/gi, lastChar ? lastChar.content : '')
        .replace(/\{\{newline\}\}/gi, '\n')
        .replace(/\{\{noop\}\}/gi, '');

    // {{trim}} — collapse surrounding whitespace/newlines around the marker
    out = out.replace(/\s*\{\{trim\}\}\s*/gi, '');

    return out;
}

function updateRegexCount() {
    const el = document.getElementById('regex-count');
    if (el) el.textContent = ((0, __hordeExtractPorts____.state).regexScripts || []).filter(s => s.enabled !== false).length;
}

function openRegexManager() {
    document.getElementById('regex-modal-overlay').classList.remove('hidden');
    (0, __hordeExtractPorts____.renderRegexList)();
}

function renderRegexList() {
    const list = document.getElementById('regex-list');
    if (!list) return;
    if (!(0, __hordeExtractPorts____.state).regexScripts.length) {
        list.innerHTML = '<div style="text-align:center; color:var(--text-3); padding:20px; font-style:italic;">No regex scripts yet. Add one below.</div>';
        return;
    }
    list.innerHTML = '';
    (0, __hordeExtractPorts____.state).regexScripts.forEach((s, idx) => {
        const card = document.createElement('div');
        card.className = 'studio-card';
        card.style.cssText = 'padding:12px; background:var(--surface2); border-radius:8px; border:1px solid var(--border);';
        card.innerHTML = `
            <div style="display:flex; gap:8px; align-items:center; margin-bottom:8px;">
                <input type="checkbox" class="rx-enabled" ${s.enabled !== false ? 'checked' : ''} title="Enabled">
                <input type="text" class="form-input rx-name" value="${(0, __hordeExtractPorts____.escapeHTML)(s.name || '')}" placeholder="Rule name" style="flex:1;">
                <select class="form-select rx-target" style="width:130px;">
                    <option value="ai" ${s.target === 'ai' ? 'selected' : ''}>AI output</option>
                    <option value="user" ${s.target === 'user' ? 'selected' : ''}>User input</option>
                    <option value="both" ${s.target === 'both' ? 'selected' : ''}>Both</option>
                </select>
                <button class="tool-btn tool-btn-danger rx-del">✕</button>
            </div>
            <div style="display:flex; gap:8px;">
                <input type="text" class="form-input rx-find" value="${(0, __hordeExtractPorts____.escapeHTML)(s.find || '')}" placeholder="Find (regex)" style="flex:2; font-family:monospace;">
                <input type="text" class="form-input rx-replace" value="${(0, __hordeExtractPorts____.escapeHTML)(s.replace || '')}" placeholder="Replace ($1, {{match}})" style="flex:2; font-family:monospace;">
                <input type="text" class="form-input rx-flags" value="${(0, __hordeExtractPorts____.escapeHTML)(s.flags || 'gi')}" placeholder="flags" style="width:70px; font-family:monospace;" title="Regex flags e.g. gi">
            </div>`;
        card.querySelector('.rx-enabled').onchange = e => { s.enabled = e.target.checked; };
        card.querySelector('.rx-name').oninput = e => { s.name = e.target.value; };
        card.querySelector('.rx-target').onchange = e => { s.target = e.target.value; };
        card.querySelector('.rx-find').oninput = e => { s.find = e.target.value; };
        card.querySelector('.rx-replace').oninput = e => { s.replace = e.target.value; };
        card.querySelector('.rx-flags').oninput = e => { s.flags = e.target.value; };
        card.querySelector('.rx-del').onclick = () => { (0, __hordeExtractPorts____.state).regexScripts.splice(idx, 1); (0, __hordeExtractPorts____.renderRegexList)(); };
        list.appendChild(card);
    });
}

function applyRegexScripts(text, target) {
    if (!text || !Array.isArray((0, __hordeExtractPorts____.state).regexScripts) || !(0, __hordeExtractPorts____.state).regexScripts.length) return text;
    let out = String(text);
    for (const s of (0, __hordeExtractPorts____.state).regexScripts) {
        if (!s || s.enabled === false || !s.find) continue;
        if (s.target && s.target !== 'both' && s.target !== target) continue;
        try {
            let pattern = s.find, flags = s.flags || 'g';
            const m = /^\/([\s\S]+)\/([a-z]*)$/i.exec(s.find); // allow /.../flags literal form
            if (m) { pattern = m[1]; flags = m[2] || flags; }
            if (!/g/.test(flags)) flags += 'g'; // always global so all matches process
            const re = new RegExp(pattern, flags);
            const repl = (s.replace || '').replace(/\{\{match\}\}/gi, '$&');
            out = out.replace(re, repl);
        } catch (e) {
            console.warn(`Regex script "${s.name || '?'}" skipped (invalid):`, e.message);
        }
    }
    return out;
}

function redactPrivateWhispers(text, targetCharName, otherNames) {
    if (!text || !otherNames || otherNames.length === 0) return text;
    
    let redacted = text;
    otherNames.forEach(name => {
        if (!name || name.trim().toLowerCase() === targetCharName.trim().toLowerCase()) return;
        
        const escapedName = name.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        
        // Pattern 1: Match standard whispers introduces, supporting any text inside the asterisks (e.g. privately, ing)
        const whisperActionPattern = new RegExp(`(\\*[^\\*]*whisper[^\\*]*to\\s+${escapedName}[^\\*]*\\*\\s*)([^\\*\\r\\n]+)`, 'gi');
        
        // Pattern 2: *private to Name* ... or *privately to Name* ...
        const privateActionPattern = new RegExp(`(\\*[^\\*]*private(?:ly)?\\s+to\\s+${escapedName}[^\\*]*\\*\\s*)([^\\*\\r\\n]+)`, 'gi');
        
        // Pattern 3: (to Name) ... or [to Name] ...
        const parenthesesPattern = new RegExp(`((\\(|\\[)to\\s+${escapedName}(\\)|\\])\\s*)([^\\r\\n]+)`, 'gi');

        // Apply redacting replacements
        redacted = redacted.replace(whisperActionPattern, (match, prefix, dialogue) => {
            const trailingSpace = dialogue.match(/\s+$/) ? ' ' : '';
            return `${prefix}(You observe them whispering privately, but are unable to hear)${trailingSpace}`;
        });
        redacted = redacted.replace(privateActionPattern, (match, prefix, dialogue) => {
            const trailingSpace = dialogue.match(/\s+$/) ? ' ' : '';
            return `${prefix}(You observe them whispering privately, but are unable to hear)${trailingSpace}`;
        });
        redacted = redacted.replace(parenthesesPattern, (match, prefix, dialogue) => {
            const trailingSpace = dialogue.match(/\s+$/) ? ' ' : '';
            return `${prefix}(whispering privately - inaudible)${trailingSpace}`;
        });
    });
    
    return redacted;
}
return { replaceMacros, updateRegexCount, openRegexManager, renderRegexList, applyRegexScripts, redactPrivateWhispers };
}
(function (root, api) {
    root.HordeChatMacrosRegex = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(__hordeExtractRoot____, { create });
})(globalThis);
