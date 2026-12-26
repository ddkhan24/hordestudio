/* Chat import, export and transcript handling, relocated from app.js (Phase 4.9). */
(function (root) {
'use strict';
function create(ports) {
    const {
        state,
        showToast,
        saveState,
        switchView,
        renderLibrary,
        validateCharacterData,
        optimizeImage,
        isPlainObject,
        safeJsonClone,
        livingClamp,
        getCurrentSession,
    } = ports;
function exportNexus() {
    if (!state.editingChar) return showToast('No character to export', 'error');
    const data = JSON.stringify(state.editingChar, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.editingChar.name.replace(/\s+/g, '_')}.nexus`;
    a.click();
}

function importNexus(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
        showToast('Import failed: character file is larger than 20 MB.', 'error');
        return;
    }
    
    if (file.type === 'image/png') {
        importTavernPNG(file).then(async char => {
            state.characters.push(char);
            await saveState();
            state.editingChar = JSON.parse(JSON.stringify(char));
            state.activeCharId = char.id;
            showToast('SillyTavern Card Imported!', 'success');
            switchView('studio');
            renderLibrary();
        }).catch(err => showToast('PNG Import failed: ' + err.message, 'error'));
        return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
        try {
            let json = JSON.parse(event.target.result);
            let charData = null;

            // Detect Format
            if (json.spec === 'chara_card_v2' || json.data) {
                // SillyTavern V2/V3
                charData = json.data || json;
            } else if (json.first_mes || json.personality) {
                // SillyTavern V1 (Flat)
                charData = json;
            }

            let char;
            if (charData) {
                char = mapTavernDataToNexus(charData);
            } else {
                // Nexus Native
                char = validateCharacterData(json);
                if (!char.model) char.model = state.globalSettings.defaultModel;
            }

            // Shrink oversized embedded images BEFORE validation — resize,
            // don't reject (users import genAI-sized art constantly)
            if (char.avatar && char.avatar.length > 250_000) {
                try { char.avatar = await optimizeImage(char.avatar, 512, 0.85); } catch (e) { console.warn('Avatar re-optimization failed:', e); }
            }
            if (char.bg && char.bg.length > 400_000) {
                try { char.bg = await optimizeImage(char.bg, 1280, 0.8); } catch (e) { console.warn('Background re-optimization failed:', e); }
            }

            char = validateCharacterData(char);

            // Unique ID to avoid conflicts
            if (!char.id || state.characters.some(c => c.id === char.id)) {
                char.id = 'char_' + Date.now();
            }

            state.characters.push(char);
            await saveState();
            
            state.editingChar = JSON.parse(JSON.stringify(char));
            state.activeCharId = char.id;
            
            showToast('Character Imported!', 'success');
            switchView('studio');
        } catch (err) {
            showToast('Import failed: ' + err.message, 'error');
        }
    };
    reader.readAsText(file);
}

function mapTavernDataToNexus(charData) {
    const lorebook = [];
    if (charData.character_book && charData.character_book.entries) {
        charData.character_book.entries.forEach(entry => {
            lorebook.push({
                keyword: Array.isArray(entry.keys) ? entry.keys.join(', ') : (entry.key || ''),
                text: entry.content || entry.secondary_keys || '',
                weight: 'knowledge'
            });
        });
    }

    const promptParts = [];
    if (charData.system_prompt) promptParts.push(`### SYSTEM PROMPT\n${charData.system_prompt}`);
    if (charData.personality) promptParts.push(`### PERSONALITY\n${charData.personality}`);
    if (charData.scenario) promptParts.push(`### SCENARIO\n${charData.scenario}`);
    if (charData.mes_example) promptParts.push(`### MESSAGE EXAMPLES\n${charData.mes_example}`);
    if (charData.post_history_instructions) promptParts.push(`### POST-HISTORY INSTRUCTIONS\n${charData.post_history_instructions}`);

    const sourceExtensions = isPlainObject(charData.extensions) ? charData.extensions : {};
    const tavernExtensions = {};
    if (isPlainObject(sourceExtensions.chub)) {
        tavernExtensions.chub = safeJsonClone(sourceExtensions.chub);
    }
    if (isPlainObject(sourceExtensions.depth_prompt)) {
        tavernExtensions.depth_prompt = {
            prompt: String(sourceExtensions.depth_prompt.prompt || '').slice(0, 100_000),
            depth: livingClamp(parseInt(sourceExtensions.depth_prompt.depth) || 0, 0, 100),
            role: ['system', 'user', 'assistant'].includes(sourceExtensions.depth_prompt.role)
                ? sourceExtensions.depth_prompt.role : 'system'
        };
    }
    const alternateGreetings = (Array.isArray(charData.alternate_greetings) ? charData.alternate_greetings : [])
        .map(value => String(value || '').trim())
        .filter(Boolean)
        .slice(0, 100);
    const tags = (Array.isArray(charData.tags) ? charData.tags : [])
        .map(value => String(value || '').trim())
        .filter(Boolean)
        .slice(0, 100);
    const chubPath = String(sourceExtensions.chub?.full_path || '').trim();

    return {
        id: 'char_' + Date.now(),
        name: charData.name || 'Imported Bot',
        desc: charData.description || charData.creator_notes || '',
        prompt: promptParts.join('\n\n') || '(No description)',
        intro: charData.first_mes || '',
        creatorNotes: String(charData.creator_notes || ''),
        alternateGreetings,
        tags,
        tavernExtensions,
        sourceUrl: chubPath ? `https://chub.ai/characters/${chubPath.replace(/^\/+/, '')}` : '',
        model: state.globalSettings.defaultModel || '',
        temp: 0.9,
        maxTokens: 2048,
        contextSize: 8192,
        memory: [],
        lorebook: lorebook
    };
}

async function importTavernPNG(file) {
    if (file.size > 20 * 1024 * 1024) throw new Error('PNG card is larger than 20 MB');
    const buffer = await file.arrayBuffer();
    if (buffer.byteLength < 12) throw new Error('PNG file is truncated');
    const view = new DataView(buffer);
    
    // Check PNG signature
    if (view.getUint32(0) !== 0x89504E47 || view.getUint32(4) !== 0x0D0A1A0A) {
        throw new Error('Not a valid PNG file');
    }
    
    let offset = 8;
    let charData = null;
    
    while (offset + 12 <= buffer.byteLength) {
        const length = view.getUint32(offset);
        if (length < 0 || offset + length + 12 > buffer.byteLength) throw new Error('PNG chunk is malformed');
        const type = String.fromCharCode(
            view.getUint8(offset + 4),
            view.getUint8(offset + 5),
            view.getUint8(offset + 6),
            view.getUint8(offset + 7)
        );
        
        if (type === 'tEXt' || type === 'iTXt') {
            const data = new Uint8Array(buffer, offset + 8, length);
            const text = new TextDecoder().decode(data);
            
            if (text.startsWith('chara\0')) {
                const base64 = text.slice(6);
                charData = JSON.parse(atob(base64));
                break;
            } else if (text.includes('chara')) {
                // Some variants use different separators
                const parts = text.split(/\0/);
                const charIndex = parts.findIndex(p => p === 'chara');
                if (charIndex !== -1 && parts[charIndex + 1]) {
                    charData = JSON.parse(atob(parts[charIndex + 1]));
                    break;
                }
            }
        }
        
        offset += length + 12; // Length(4) + Type(4) + Data(N) + CRC(4)
    }
    
    if (!charData) throw new Error('No SillyTavern character data found in PNG');
    
    // V2/V3 cards wrap the real character data in a "data" envelope
    if (charData.spec === 'chara_card_v2' || charData.spec === 'chara_card_v3' || charData.data) {
        charData = charData.data || charData;
    }
    
    // Map Tavern fields to Horde Studio
    const char = mapTavernDataToNexus(charData);
    
    // Handle avatar — Tavern cards are often 1024px+ AI images; store a
    // resized copy, never the raw card PNG (megabytes per character otherwise)
    const blob = new Blob([buffer], { type: 'image/png' });
    const rawAvatar = await new Promise(r => {
        const reader = new FileReader();
        reader.onload = e => r(e.target.result);
        reader.readAsDataURL(blob);
    });
    try {
        char.avatar = await optimizeImage(rawAvatar, 512, 0.8);
    } catch (e) {
        console.warn('Avatar optimization failed, storing raw:', e);
        char.avatar = rawAvatar;
    }

    return char;
}

function exportChatTranscript() {
    const session = getCurrentSession();
    if (!session || !session.messages || session.messages.length === 0) {
        return showToast('No history to export.', 'info');
    }
    
    let config = null;
    if (state.activeRoomId) {
        config = state.rooms.find(r => r.id === state.activeRoomId);
    } else {
        config = state.characters.find(c => c.id === state.activeCharId);
    }
    
    const title = config ? config.name : 'Horde_Chat';
    let transcript = `Transcript: ${title}\nSession: ${session.name}\nGenerated by Horde Studio\n\n`;
    
    session.messages.forEach(m => {
        let speaker = 'User';
        if (m.role === 'assistant') speaker = config ? config.name : 'AI';
        if (m.role === 'system') speaker = 'System';
        transcript += `--- ${speaker} ---\n${m.content}\n\n`;
    });
    
    const blob = new Blob([transcript], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/[^a-zA-Z0-9]/g, '_')}_Transcript.txt`;
    a.click();
    URL.revokeObjectURL(url);
}

    return Object.freeze({
        exportNexus,
        importNexus,
        mapTavernDataToNexus,
        importTavernPNG,
        exportChatTranscript,
    });
}
const api = Object.freeze({ create });
root.HordeChatTransferArchive = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
