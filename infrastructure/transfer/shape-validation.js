/* HordeShapeValidation: Phase 1 extraction. Preserve legacy behavior through app.js adapters. */
(function (root) {
'use strict';
function requirePlainObject(value, label, isPlainObject) {
    if (!isPlainObject(value)) throw new Error(`${label} must be an object`);
}

function requireString(value, label, { optional = false, max = 200000 } = {}) {
    if (optional && (value === undefined || value === null)) return;
    if (typeof value !== 'string') throw new Error(`${label} must be text`);
    if (value.length > max) throw new Error(`${label} is too large`);
}

function requireSafeId(value, label, { optional = false } = {}) {
    if (optional && (value === undefined || value === null || value === '')) return;
    requireString(value, label, { max: 160 });
    if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error(`${label} contains unsupported characters`);
}

function requireArray(value, label, { optional = false, max = 5000 } = {}) {
    if (optional && (value === undefined || value === null)) return;
    if (!Array.isArray(value)) throw new Error(`${label} must be a list`);
    if (value.length > max) throw new Error(`${label} contains too many entries`);
}

function validateLorebook(value, label = 'Lorebook', isPlainObject) {
    requireArray(value, label, { optional: true, max: 2000 });
    (value || []).forEach((entry, index) => {
        requirePlainObject(entry, `${label} entry ${index + 1}`, isPlainObject);
        requireString(entry.keyword, `${label} entry ${index + 1} keyword`, { optional: true, max: 2000 });
        requireString(entry.text, `${label} entry ${index + 1} text`, { optional: true });
    });
}
const api = Object.freeze({ requirePlainObject, requireString, requireSafeId, requireArray, validateLorebook });
root.HordeShapeValidation = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
