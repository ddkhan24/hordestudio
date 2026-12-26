/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot_) {
function create(__hordeExtractPorts_) {
function getWorldWeather(world, sess) {
    // Manual override wins until the player switches back to Auto
    if (sess && sess.weatherOverride) {
        const t = (0, __hordeExtractPorts_.WORLD_WEATHER_TYPES).find(w => w.id === sess.weatherOverride);
        if (t) return t;
    }
    const time = (0, __hordeExtractPorts_.getWorldTimeData)(world, sess);
    // Shift every 3 in-game hours. (The old system keyed off the DAY number —
    // at 5 min/turn a day is ~288 turns, so weather froze on one sky forever.)
    const block = Math.floor(time.currentTotalMinutes / 180);
    let h = Math.imul(block + 1, 2654435761);
    for (let i = 0; i < (world.id || '').length; i++) h = (Math.imul(h, 31) + world.id.charCodeAt(i)) | 0;
    h = Math.abs(h ^ (h >>> 15));
    const totalWeight = (0, __hordeExtractPorts_.WORLD_WEATHER_TYPES).reduce((s, w) => s + w.weight, 0);
    let roll = h % totalWeight;
    for (const w of (0, __hordeExtractPorts_.WORLD_WEATHER_TYPES)) {
        roll -= w.weight;
        if (roll < 0) return w;
    }
    return (0, __hordeExtractPorts_.WORLD_WEATHER_TYPES)[0];
}
return { getWorldWeather };
}
__hordeExtractRoot_.HordeWorldWeather = { create };
})(globalThis);
