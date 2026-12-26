/* Shared value helpers. Preserve the existing cross-realm predicate and JSON clone contracts. */
(function (root) {
'use strict';
function isPlainObject(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const proto = Object.getPrototypeOf(value);
    // Object literals can cross a browser iframe, worker, or test VM boundary,
    // where their realm's Object.prototype is not reference-equal to ours.
    return proto === null || Object.prototype.toString.call(value) === '[object Object]';
}
function safeJsonClone(value) {
    const seen=new Set();
    const copy=(item,arrayItem=false)=>{
        if(item===null||typeof item==='string'||typeof item==='boolean')return item;
        if(typeof item==='number')return Number.isFinite(item)?item:null;
        if(typeof item==='bigint')throw TypeError('BigInt cannot be serialized.');
        if(typeof item!=='object')return arrayItem?null:undefined;
        if(seen.has(item))throw TypeError('Circular JSON data.');
        if(typeof item.toJSON==='function')return copy(item.toJSON(),arrayItem);
        seen.add(item);const out=Array.isArray(item)?new Array(item.length).fill(null):{};
        for(const key of Object.keys(item)){if(['__proto__','prototype','constructor'].includes(key))continue;const next=copy(item[key],Array.isArray(item));if(next!==undefined)out[key]=next;}
        seen.delete(item);return out;
    };
    return copy(value);
}
const api = Object.freeze({ isPlainObject, safeJsonClone });
root.HordeValueShapes = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
