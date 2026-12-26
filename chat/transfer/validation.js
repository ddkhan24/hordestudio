/* HordeChatTransferValidation: Phase 1 extraction. Preserve legacy behavior through app.js adapters. */
(function (root) {
'use strict';
const shape = root.HordeShapeValidation || (typeof require === 'function' ? require('../../infrastructure/transfer/shape-validation.js') : null);
if (!shape) throw new Error('HordeShapeValidation must load before Chat transfer validation.');
function create({ isPlainObject, safeJsonClone }) {
    const { requireString, requireSafeId, requireArray } = shape;
    const requirePlainObject = (value, label) => shape.requirePlainObject(value, label, isPlainObject);
    const validateLorebook = (value, label) => shape.validateLorebook(value, label, isPlainObject);
function validateCharacterData(value, label = 'Character') {
    requirePlainObject(value, label);
    requireString(value.name, `${label} name`, { max: 300 });
    requireSafeId(value.id, `${label} id`, { optional: true });
    ['desc', 'prompt', 'intro', 'model', 'authorsNote', 'creatorNotes', 'sourceUrl'].forEach(key =>
        requireString(value[key], `${label} ${key}`, { optional: true }));
    ['avatar', 'bg'].forEach(key =>
        requireString(value[key], `${label} ${key}`, { optional: true, max: 2_000_000 }));
    requireArray(value.tags, `${label} tags`, { optional: true, max: 100 });
    (value.tags || []).forEach((tag, index) => requireString(tag, `${label} tag ${index + 1}`, { max: 100 }));
    requireArray(value.alternateGreetings, `${label} alternate greetings`, { optional: true, max: 100 });
    (value.alternateGreetings || []).forEach((greeting, index) =>
        requireString(greeting, `${label} alternate greeting ${index + 1}`, { max: 100_000 }));
    if (value.tavernExtensions !== undefined) {
        requirePlainObject(value.tavernExtensions, `${label} SillyTavern extensions`);
    }
    requireArray(value.memory, `${label} memory`, { optional: true, max: 5000 });
    (value.memory || []).forEach((memory, index) => {
        if (typeof memory === 'string') {
            requireString(memory, `${label} memory ${index + 1}`);
            return;
        }
        requirePlainObject(memory, `${label} memory ${index + 1}`);
        requireString(memory.text, `${label} memory ${index + 1} text`, { optional: true });
        requireArray(memory.embedding, `${label} memory ${index + 1} embedding`, { optional: true, max: 10000 });
        (memory.embedding || []).forEach(number => {
            if (typeof number !== 'number' || !Number.isFinite(number)) throw new Error(`${label} memory ${index + 1} embedding is invalid`);
        });
    });
    validateLorebook(value.lorebook, `${label} lorebook`);
    if (value.chatHud !== undefined) {
        requirePlainObject(value.chatHud, `${label} chat HUD`);
        ['title', 'controller', 'brief'].forEach(key => requireString(value.chatHud[key], `${label} chat HUD ${key}`, { optional: true, max: 2000 }));
        requireArray(value.chatHud.meters, `${label} chat HUD meters`, { optional: true, max: 8 });
        (value.chatHud.meters || []).forEach((meter, index) => {
            requirePlainObject(meter, `${label} chat HUD meter ${index + 1}`);
            ['id', 'label', 'color', 'guidance'].forEach(key => requireString(meter[key], `${label} chat HUD meter ${index + 1} ${key}`, { optional: true, max: 500 }));
        });
    }
    if (value.chatCapabilities !== undefined) {
        requirePlainObject(value.chatCapabilities, `${label} Chat capabilities`);
        ['imageUpload', 'pdfUpload', 'audioUpload', 'videoUpload', 'webSearch', 'imageGeneration'].forEach(key => {
            if (value.chatCapabilities[key] !== undefined && typeof value.chatCapabilities[key] !== 'boolean') {
                throw new Error(`${label} Chat capabilities ${key} must be true or false`);
            }
        });
        ['imageProvider', 'imageModel'].forEach(key =>
            requireString(value.chatCapabilities[key], `${label} Chat capabilities ${key}`, { optional: true, max: 500 }));
    }
    ['modelInputModalities', 'modelOutputModalities'].forEach(key => {
        requireArray(value[key], `${label} ${key}`, { optional: true, max: 20 });
        (value[key] || []).forEach((item, index) => requireString(item, `${label} ${key} ${index + 1}`, { max: 40 }));
    });
    return safeJsonClone(value);
}

function validatePresetData(value, label = 'Preset') {
    requirePlainObject(value, label);
    requireArray(value.prompts, `${label} prompts`, { max: 1000 });
    value.prompts.forEach((prompt, index) => {
        requirePlainObject(prompt, `${label} prompt ${index + 1}`);
        ['name', 'content', 'prompt', 'identifier', 'role'].forEach(key =>
            requireString(prompt[key], `${label} prompt ${index + 1} ${key}`, { optional: true }));
    });
    return safeJsonClone(value);
}

function validateRoomData(value, label = 'Room') {
    requirePlainObject(value, label);
    requireString(value.name, `${label} name`, { max: 300 });
    requireSafeId(value.id, `${label} id`, { optional: true });
    ['scenario', 'model', 'avatar', 'bg', 'authorsNote'].forEach(key =>
        requireString(value[key], `${label} ${key}`, { optional: true }));
    requireArray(value.characterIds, `${label} characterIds`, { optional: true, max: 500 });
    (value.characterIds || []).forEach((id, index) => requireSafeId(id, `${label} character id ${index + 1}`));
    validateLorebook(value.lorebook, `${label} lorebook`);
    return safeJsonClone(value);
}
    return Object.freeze({ validateCharacterData, validatePresetData, validateRoomData });
}

const api = Object.freeze({ create });
root.HordeChatTransferValidation = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
