/* Shared presentation formatting; original output and escaping contracts preserved. */
(function (root) {
'use strict';
function escapeHTML(str) {
    return String(str ?? '').replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
}

function cssUrl(url) {
    if (!url) return '';
    const cleaned = String(url).replace(/["'()\\<>\n\r]/g, '');
    if (/^\s*(javascript|vbscript):/i.test(cleaned)) return '';
    return cleaned;
}

function cssColor(value, fallback = 'var(--accent)') {
    const color = String(value || '').trim();
    if (/^#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{4}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/.test(color)) return color;
    if (/^var\(--[A-Za-z0-9-]+\)$/.test(color)) return color;
    if (/^(?:rgb|rgba|hsl|hsla)\([0-9.,%+\-\s]+\)$/i.test(color)) return color;
    if (/^[A-Za-z]{1,30}$/.test(color)) return color;
    return fallback;
}

function displayInitials(name, fallback = '?') {
    return (String(name || fallback).trim().match(/\b[\p{L}\p{N}]/gu) || [fallback])
        .slice(0, 2).join('').toUpperCase();
}

const api = Object.freeze({ escapeHTML, cssUrl, cssColor, displayInitials });
root.HordeFormatting = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
