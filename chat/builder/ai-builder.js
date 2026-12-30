/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot__) {
function create(__hordeExtractPorts__) {
function setBuilderStep(stepId, status) {
    const stepEl = document.getElementById(stepId);
    if (!stepEl) return;

    stepEl.classList.remove('pending', 'active', 'success');
    stepEl.classList.add(status);

    const icon = stepEl.querySelector('.step-icon');
    if (icon) {
        if (status === 'success') {
            icon.innerHTML = '✓';
        } else if (status === 'active') {
            icon.innerHTML = '●';
        } else {
            const steps = Array.from(stepEl.parentNode.children);
            const index = steps.indexOf(stepEl);
            icon.innerHTML = (index + 1).toString();
        }
    }
}

function createBuilderSseParser(onData) {
    const decoder = new TextDecoder();
    let pending = '';
    let data = [];
    let finished = false;
    const dispatch = () => {
        if (!data.length || finished) { data = []; return; }
        const payload = data.join('\n');
        data = [];
        if (payload === '[DONE]') { finished = true; return; }
        onData(payload);
    };
    const consume = (chunk, final = false) => {
        pending += chunk;
        let newline;
        while (!finished && (newline = pending.indexOf('\n')) !== -1) {
            const line = pending.slice(0, newline).replace(/\r$/, '');
            pending = pending.slice(newline + 1);
            if (line === '') dispatch();
            else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''));
        }
        if (final && !finished) {
            if (pending.startsWith('data:')) data.push(pending.replace(/\r$/, '').slice(5).replace(/^ /, ''));
            dispatch();
            pending = '';
        }
    };
    return {
        write(bytes) { consume(decoder.decode(bytes, { stream: true })); },
        finish() { consume(decoder.decode(), true); },
        get finished() { return finished; }
    };
}

function displayJSONErrorDiagnostic(prefix, rawText, errorMessage) {
    const diagnosticEl = document.getElementById(prefix + 'builder-error-diagnostic');
    if (!diagnosticEl) return;

    diagnosticEl.classList.remove('hidden');

    let position = -1;
    const posMatch = errorMessage.match(/position (\d+)/i);
    if (posMatch) {
        position = parseInt(posMatch[1], 10);
    }

    if (position !== -1 && position >= 0 && position <= rawText.length) {
        const textBefore = rawText.substring(0, position);
        const lines = textBefore.split('\n');
        const lineNum = lines.length;
        const colNum = lines[lines.length - 1].length + 1;

        const start = Math.max(0, position - 40);
        const end = Math.min(rawText.length, position + 40);
        const snippetBefore = rawText.substring(start, position);
        const offendingChar = rawText.charAt(position) || ' ';
        const snippetAfter = rawText.substring(position + 1, end);

        diagnosticEl.innerHTML = `
            <div style="font-size: 0.85rem; font-weight: bold; color: #FF809B; margin-bottom: 8px;">
                ❌ Parsing Error: ${(0, __hordeExtractPorts__.escapeHTML)(errorMessage)}
            </div>
            <div style="font-size: 0.75rem; color: var(--text-2); margin-bottom: 10px;">
                Location: <strong>Line ${lineNum}</strong>, <strong>Column ${colNum}</strong> (Character Index ${position})
            </div>
            <div style="background: #04040a; border: 1px solid rgba(230, 57, 70, 0.3); border-left: 3px solid #E63946; padding: 10px; font-family: monospace; font-size: 0.75rem; white-space: pre-wrap; word-break: break-all; color: #888; border-radius: 4px;">
                ...${(0, __hordeExtractPorts__.escapeHTML)(snippetBefore)}<span style="background: rgba(230, 57, 70, 0.4); color: #FFF; font-weight: bold; padding: 2px 4px; border-radius: 2px; border: 1px solid #E63946; text-shadow: 0 0 5px #E63946; font-size: 0.8rem;">${(0, __hordeExtractPorts__.escapeHTML)(offendingChar)}</span>${(0, __hordeExtractPorts__.escapeHTML)(snippetAfter)}...
            </div>
            <div style="font-size: 0.7rem; color: var(--text-3); margin-top: 8px; line-height: 1.3;">
                💡 <strong>Auto-focused:</strong> The editor has scrolled to the error and highlighted the character. Look around the red character for a missing quote, unclosed bracket/brace, or a duplicate comma.
            </div>
        `;
        
        // Auto-select and scroll textarea to error
        const textarea = document.getElementById(prefix + 'builder-recovery-textarea');
        if (textarea) {
            setTimeout(() => {
                textarea.focus();
                textarea.setSelectionRange(position, position + 1);
                
                // Estimate scroll position based on line number
                const lineCount = textBefore.split('\n').length;
                const lineHeight = 16;
                textarea.scrollTop = Math.max(0, (lineCount - 4) * lineHeight);
            }, 100);
        }
    } else {
        diagnosticEl.innerHTML = `
            <div style="font-size: 0.85rem; font-weight: bold; color: #FF809B; margin-bottom: 4px;">
                ❌ Parsing Error: ${(0, __hordeExtractPorts__.escapeHTML)(errorMessage)}
            </div>
            <div style="font-size: 0.75rem; color: var(--text-2);">
                Unable to locate the exact character position in the raw response text. Please check for formatting integrity.
            </div>
        `;
    }
}

async function setupAIBuilderLogic() {
    await (0, __hordeExtractPorts__.setupSearchableDropdown)('');
    await (0, __hordeExtractPorts__.setupSearchableDropdown)('w-');
    await (0, __hordeExtractPorts__.setupConfigSearchableDropdown)('');
    await (0, __hordeExtractPorts__.setupConfigSearchableDropdown)('w-');

    const searchChar = document.getElementById('builder-model-search');
    if (searchChar) {
        const defaultCharModel = (0, __hordeExtractPorts__.state).editingChar?.model || (0, __hordeExtractPorts__.state).globalSettings.defaultModel || '';
        searchChar.value = defaultCharModel;
    }

    (0, __hordeExtractPorts__.setupWorldBuilderModelControl)();

    const btnGenChar = document.getElementById('builder-generate-btn');
    if (btnGenChar) {
        btnGenChar.onclick = async () => {
            const promptText = document.getElementById('builder-prompt').value.trim();
            if (!promptText) return (0, __hordeExtractPorts__.showToast)("Please input a creative prompt dump first.", "error");

            if (!(0, __hordeExtractPorts__.hasApiCredentials)()) return (0, __hordeExtractPorts__.showToast)(`API Key is missing. Add your ${(0, __hordeExtractPorts__.cloudProviderName)()} key in Settings.`, "error");

            const modelId = document.getElementById('builder-model-search').value.trim() || String((0, __hordeExtractPorts__.state).editingChar?.model || (0, __hordeExtractPorts__.state).globalSettings.defaultModel || '').trim();
            if (!modelId) return (0, __hordeExtractPorts__.showToast)('Select a generator model or set a default text model in Settings.', 'error');

            btnGenChar.disabled = true;
            globalThis.HordeTinyBrain3?.observe('editor', promptText);
            btnGenChar.textContent = "⚡ Building Persona...";
            document.getElementById('builder-preview-box').classList.add('hidden');
            document.getElementById('builder-recovery-box').classList.add('hidden');
            
            const diagnosticEl = document.getElementById('builder-error-diagnostic');
            if (diagnosticEl) {
                diagnosticEl.classList.add('hidden');
                diagnosticEl.innerHTML = '';
            }
            
            const progressBox = document.getElementById('builder-progress-box');
            progressBox.classList.remove('hidden');
            const codeOutput = document.getElementById('builder-code-output');
            codeOutput.classList.remove('hidden');
            codeOutput.textContent = '';

            (0, __hordeExtractPorts__.setBuilderStep)('step-analyze', 'active');
            (0, __hordeExtractPorts__.setBuilderStep)('step-persona', 'pending');
            (0, __hordeExtractPorts__.setBuilderStep)('step-intro', 'pending');
            (0, __hordeExtractPorts__.setBuilderStep)('step-lore', 'pending');
            (0, __hordeExtractPorts__.setBuilderStep)('step-finalize', 'pending');

            const systemPrompt = `[SYSTEM MANDATE]
You are the Horde Character Architect. Your sole function is to take the user's creative prompt and compile it into a single, fully structured JSON character object.

The output MUST be a single JSON object. Do not include any chat preamble, greeting, or conversational filler. Output only the JSON.

SCHEMA SPECIFICATION:
{
  "name": "Character's full name",
  "desc": "A short, vivid one-sentence description of the character.",
  "prompt": "An extensive, high-fidelity system prompt/persona describing their personality, physical description, mindset, background lore, speech habits, dialogue style, and roleplay behavioral rules. Be detailed, evocative, and direct.",
  "intro": "A beautiful, 1-3 paragraph opening message written in-character, establishing the starting scene, the character's posture, actions, dialogue, and environment. Highly descriptive, immersive, and narrative-driven.",
  "tags": ["3-5 lowercase categories/genres"],
  "lorebook": [
    {
      "keyword": "A topic keyword (e.g., magic, background event, a person, a place)",
      "text": "Detailed history, description, or facts about this keyword that the character or world knows."
    }
  ]
}

Ensure the JSON is strictly formatted and parsable. Make the character feel rich, deep, and cohesive. Make sure there are 3-4 lorebook keywords related to their background.`;

            let timerInterval;
            let fullText = '';
            try {
                setTimeout(() => (0, __hordeExtractPorts__.setBuilderStep)('step-analyze', 'success'), 1200);
                setTimeout(() => (0, __hordeExtractPorts__.setBuilderStep)('step-persona', 'active'), 1300);

                const requestBody = {
                    model: modelId,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: promptText }
                    ],
                    temperature: 0.7,
                    stream: true
                };

                const matchingModel = (0, __hordeExtractPorts__.openRouterModels).find(m => m.id === modelId);
                if (matchingModel && matchingModel.supported_parameters?.includes('response_format')) {
                    requestBody.response_format = { type: 'json_object' };
                }

                const response = await fetch((0, __hordeExtractPorts__.apiBase)() + '/chat/completions', {
                    method: 'POST',
                    headers: {
                        ...(0, __hordeExtractPorts__.authHeaders)(),
                        'Content-Type': 'application/json',
                        ...(0, __hordeExtractPorts__.attributionHeaders)()
                    },
                    body: JSON.stringify(requestBody)
                });

                if (!response.ok) {
                    const errData = await response.json().catch(() => ({}));
                    throw new Error(errData.error?.message || response.statusText);
                }

                const reader = response.body.getReader();
                const sse = (0, __hordeExtractPorts__.createBuilderSseParser)(dataStr => {
                    const parsed = JSON.parse(dataStr);
                    const token = parsed.choices?.[0]?.delta?.content || '';
                    fullText += token;
                    codeOutput.textContent = fullText;
                    codeOutput.scrollTop = codeOutput.scrollHeight;
                });
                let stepTimer = 0;

                timerInterval = setInterval(() => {
                    stepTimer++;
                    if (stepTimer === 6) {
                        (0, __hordeExtractPorts__.setBuilderStep)('step-persona', 'success');
                        (0, __hordeExtractPorts__.setBuilderStep)('step-intro', 'active');
                    } else if (stepTimer === 12) {
                        (0, __hordeExtractPorts__.setBuilderStep)('step-intro', 'success');
                        (0, __hordeExtractPorts__.setBuilderStep)('step-lore', 'active');
                    } else if (stepTimer === 18) {
                        (0, __hordeExtractPorts__.setBuilderStep)('step-lore', 'success');
                        (0, __hordeExtractPorts__.setBuilderStep)('step-finalize', 'active');
                    }
                }, 1000);

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    
                    sse.write(value);
                }
                sse.finish();

                clearInterval(timerInterval);

                (0, __hordeExtractPorts__.setBuilderStep)('step-persona', 'success');
                (0, __hordeExtractPorts__.setBuilderStep)('step-intro', 'success');
                (0, __hordeExtractPorts__.setBuilderStep)('step-lore', 'success');
                (0, __hordeExtractPorts__.setBuilderStep)('step-finalize', 'active');

                const parsedChar = (0, __hordeExtractPorts__.validateCharacterData)((0, __hordeExtractPorts__.extractJSON)(fullText), 'Generated character');
                (0, __hordeExtractPorts__.setBuilderStep)('step-finalize', 'success');
                
                (0, __hordeExtractPorts__.state).generatedChar = parsedChar;

                document.getElementById('preview-identity').textContent = `${parsedChar.name || 'Unnamed'} — ${parsedChar.desc || 'No description'}`;
                document.getElementById('preview-lore-count').textContent = `${parsedChar.lorebook?.length || 0} entries`;
                document.getElementById('preview-intro-length').textContent = `${(parsedChar.intro || '').split(/\s+/).filter(Boolean).length} words`;

                progressBox.classList.add('hidden');
                document.getElementById('builder-preview-box').classList.remove('hidden');
                (0, __hordeExtractPorts__.showToast)("Character generated successfully!", "success");

            } catch (err) {
                if (timerInterval) clearInterval(timerInterval);
                console.error("AI Generation Error:", err);
                (0, __hordeExtractPorts__.showToast)("Building failed: " + err.message, "error");
                codeOutput.textContent += `\n\n[ERROR]: ${err.message}`;
                
                // Activate recovery box if we have a generated response
                if (fullText) {
                    const recoveryBox = document.getElementById('builder-recovery-box');
                    const recoveryTextarea = document.getElementById('builder-recovery-textarea');
                    if (recoveryBox && recoveryTextarea) {
                        recoveryBox.classList.remove('hidden');
                        recoveryTextarea.value = fullText;
                        codeOutput.scrollTop = codeOutput.scrollHeight;
                        (0, __hordeExtractPorts__.displayJSONErrorDiagnostic)('', fullText, err.message);
                    }
                }
            } finally {
                btnGenChar.disabled = false;
                btnGenChar.textContent = "✨ Build Character";
            }
        };
    }

    const btnApplyChar = document.getElementById('builder-apply-btn');
    if (btnApplyChar) {
        btnApplyChar.onclick = async () => {
            if (!(0, __hordeExtractPorts__.state).generatedChar) return;
            
            const g = (0, __hordeExtractPorts__.state).generatedChar;
            (0, __hordeExtractPorts__.state).editingChar.name = g.name || (0, __hordeExtractPorts__.state).editingChar.name;
            (0, __hordeExtractPorts__.state).editingChar.desc = g.desc || (0, __hordeExtractPorts__.state).editingChar.desc;
            (0, __hordeExtractPorts__.state).editingChar.prompt = g.prompt || (0, __hordeExtractPorts__.state).editingChar.prompt;
            (0, __hordeExtractPorts__.state).editingChar.intro = g.intro || (0, __hordeExtractPorts__.state).editingChar.intro;
            (0, __hordeExtractPorts__.state).editingChar.tags = g.tags || [];
            (0, __hordeExtractPorts__.state).editingChar.lorebook = g.lorebook || [];

            (0, __hordeExtractPorts__.loadStudioData)();
            
            const basicsTab = document.querySelector('#studio-view .studio-tab[data-tab="basics"]');
            if (basicsTab) basicsTab.click();

            await (0, __hordeExtractPorts__.autoSaveStudioChanges)();
            (0, __hordeExtractPorts__.showToast)("AI configuration applied to character form!", "success");
        };
    }

    (0, __hordeExtractPorts__.setupWorldBuilderActions)();

    // --- Recovery Panel Reparsing Listeners ---
    const btnRecoveryReparse = document.getElementById('builder-recovery-reparse-btn');
    if (btnRecoveryReparse) {
        btnRecoveryReparse.onclick = () => {
            const rawText = document.getElementById('builder-recovery-textarea').value.trim();
            try {
                const parsedChar = (0, __hordeExtractPorts__.validateCharacterData)((0, __hordeExtractPorts__.extractJSON)(rawText), 'Generated character');
                (0, __hordeExtractPorts__.state).generatedChar = parsedChar;
                
                document.getElementById('preview-identity').textContent = `${parsedChar.name || 'Unnamed'} — ${parsedChar.desc || 'No description'}`;
                document.getElementById('preview-lore-count').textContent = `${parsedChar.lorebook?.length || 0} entries`;
                document.getElementById('preview-intro-length').textContent = `${(parsedChar.intro || '').split(/\s+/).filter(Boolean).length} words`;

                document.getElementById('builder-progress-box').classList.add('hidden');
                document.getElementById('builder-recovery-box').classList.add('hidden');
                document.getElementById('builder-preview-box').classList.remove('hidden');
                
                const diagnosticEl = document.getElementById('builder-error-diagnostic');
                if (diagnosticEl) {
                    diagnosticEl.classList.add('hidden');
                    diagnosticEl.innerHTML = '';
                }
                
                (0, __hordeExtractPorts__.showToast)("Character repaired and parsed successfully!", "success");
            } catch (err) {
                console.error("Manual Reparse Error:", err);
                (0, __hordeExtractPorts__.showToast)("Reparsing failed: " + err.message, "error");
                (0, __hordeExtractPorts__.displayJSONErrorDiagnostic)('', rawText, err.message);
            }
        };
    }

    (0, __hordeExtractPorts__.setupWorldBuilderRecovery)();
}
return { setBuilderStep, createBuilderSseParser, displayJSONErrorDiagnostic, setupAIBuilderLogic };
}
(function (root, api) {
    root.HordeAiBuilder = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(__hordeExtractRoot__, { create });
})(globalThis);
