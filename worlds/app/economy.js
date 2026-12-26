/* Existing implementation relocated; live application ports. */
(function (__hordeExtractRoot__) {
function create(__hordeExtractPorts__) {
function normalizeShopStock(raw, index) {
    const item = String(raw?.item || `item_${index + 1}`).trim().slice(0, 100);
    const price = livingClamp(raw?.price == null ? 1 : raw.price, 0, 999999);
    return {
        item,
        price,
        // The rate this good settles at when nothing is pressing on it, so
        // Keep the historical base price for save compatibility; current prices stay authored.
        basePrice: livingClamp(raw?.basePrice == null ? price : raw.basePrice, 0, 999999),
        quantity: livingClamp(raw?.quantity == null ? 1 : raw.quantity, 0, 999999),
        maxQuantity: livingClamp(raw?.maxQuantity == null ? Math.max(1, Number(raw?.quantity) || 1) : raw.maxQuantity, 0, 999999),
        regenPerTurn: livingClamp(raw?.regenPerTurn || 0, 0, 9999)
    };
}

function normalizeWorldShops(world) {
    (world?.locations || []).forEach(location => {
        if (!Array.isArray(location.shop)) {
            if (location.shop) delete location.shop;
            return;
        }
        location.shop = location.shop
            .filter(entry => entry && String(entry.item || '').trim())
            .map((0, __hordeExtractPorts__.normalizeShopStock))
            .slice(0, 100);
        if (!location.shop.length) delete location.shop;
    });
    return world;
}

function readWorldShop(location) {
    if (!Array.isArray(location?.shop)) return [];
    return location.shop
        .filter(entry => entry && String(entry.item || '').trim())
        .map((0, __hordeExtractPorts__.normalizeShopStock))
        .slice(0, 100);
}

function shopStockKey(item) {
    return (0, __hordeExtractPorts__.questTextKey)(item) || String(item || '').trim().toLowerCase();
}

function seedMarketsFromWorld(world) {
    const markets = {};
    (world?.locations || []).forEach(location => {
        const shop = (0, __hordeExtractPorts__.readWorldShop)(location);
        if (!shop.length) return;
        const market = {};
        shop.forEach(stock => {
            const key = (0, __hordeExtractPorts__.shopStockKey)(stock.item);
            if (key) market[key] = { ...stock };
        });
        if (Object.keys(market).length) markets[location.id] = market;
    });
    return markets;
}

function syncMarketsWithWorldShops(world, sess) {
    if (!sess?.economy) return 0;
    if (!sess.economy.markets || typeof sess.economy.markets !== 'object') sess.economy.markets = {};
    let added = 0;
    (world?.locations || []).forEach(location => {
        const shop = (0, __hordeExtractPorts__.readWorldShop)(location);
        if (!shop.length) return;
        const market = sess.economy.markets[location.id] || (sess.economy.markets[location.id] = {});
        shop.forEach(stock => {
            const key = (0, __hordeExtractPorts__.shopStockKey)(stock.item);
            if (!key || market[key]) return;   // already trading — leave play alone
            market[key] = { ...stock };
            added++;
        });
    });
    return added;
}

function normalizeWorldFaction(raw, index) {
    const name = String(raw?.name || `Faction ${index + 1}`).trim().slice(0, 120);
    const reputation = livingClamp(raw?.reputation == null ? 0 : raw.reputation, -100, 100);
    return {
        ...(isPlainObject(raw) ? raw : {}),
        id: String(raw?.id || livingId('faction', name || index)).slice(0, 80),
        name,
        description: String(raw?.description || '').slice(0, 600),
        // How much the faction can make happen, and how the public regards it.
        influence: livingClamp(raw?.influence == null ? 50 : raw.influence, 0, 100),
        reputation,
        resources: livingClamp(raw?.resources == null ? 50 : raw.resources, 0, 999999),
        goal: String(raw?.goal || '').slice(0, 240),
        goalPool: (Array.isArray(raw?.goalPool) ? raw.goalPool : [])
            .map(entry => String(typeof entry === 'string' ? entry : entry?.goal || '').trim().slice(0, 240))
            .filter(Boolean).slice(0, 20),
        status: (0, __hordeExtractPorts__.FACTION_STATUSES).includes(raw?.status) ? raw.status : 'active',
        territory: [...new Set((Array.isArray(raw?.territory) ? raw.territory : [])
            .map(ref => String(ref || '').trim()).filter(Boolean))].slice(0, 500),
        relations: (Array.isArray(raw?.relations) ? raw.relations : []).slice(0, 200).map(relation => ({
            factionId: String(relation?.factionId || '').slice(0, 80),
            score: livingClamp(relation?.score || 0, -100, 100)
        })).filter(relation => relation.factionId)
    };
}

function normalizeWorldFactions(world) {
    if (!world) return world;
    if (!Array.isArray(world.factions)) {
        if (world.factions) delete world.factions;
        if (!world.factions) world.factions = [];
    }
    world.factions = world.factions.slice(0, 200).map((0, __hordeExtractPorts__.normalizeWorldFaction));
    // Ids must be unique or relations and membership become ambiguous.
    const seen = new Set();
    world.factions.forEach((faction, index) => {
        while (seen.has(faction.id)) faction.id = `${faction.id}_${index + 1}`;
        seen.add(faction.id);
    });
    world.factions.forEach(faction => {
        faction.territory = faction.territory
            .map(ref => (0, __hordeExtractPorts__.getLocationRef)(world, ref)?.id).filter(Boolean);
        faction.territory = [...new Set(faction.territory)];
        faction.relations = faction.relations.filter(relation =>
            relation.factionId !== faction.id && seen.has(relation.factionId));
    });
    (world.entities || []).forEach(entity => {
        if (entity?.factionId && !seen.has(entity.factionId)) delete entity.factionId;
    });
    if (!world.factions.length) delete world.factions;
    return world;
}

function readWorldFactions(world) {
    if (!Array.isArray(world?.factions)) return [];
    const factions = world.factions
        .filter(entry => entry && String(entry.name || '').trim())
        .map((0, __hordeExtractPorts__.normalizeWorldFaction)).slice(0, 200);
    const ids = new Set(factions.map(faction => faction.id));
    factions.forEach(faction => {
        faction.territory = [...new Set(faction.territory
            .map(ref => (0, __hordeExtractPorts__.getLocationRef)(world, ref)?.id).filter(Boolean))];
        faction.relations = faction.relations.filter(relation =>
            relation.factionId !== faction.id && ids.has(relation.factionId));
    });
    return factions;
}

function livingFactionFromWorld(faction) {
    return { ...faction, goalProgress: 0, achievements: [] };
}

function seedFactionsFromWorld(world) {
    return (0, __hordeExtractPorts__.readWorldFactions)(world).map((0, __hordeExtractPorts__.livingFactionFromWorld));
}

function syncFactionsWithWorld(world, sess) {
    if (!sess) return 0;
    if (!Array.isArray(sess.factions)) sess.factions = [];
    const known = new Set(sess.factions.map(faction => String(faction?.id || '')));
    let added = 0;
    (0, __hordeExtractPorts__.readWorldFactions)(world).forEach(faction => {
        if (known.has(faction.id) || sess.factions.length >= 200) return;
        sess.factions.push((0, __hordeExtractPorts__.livingFactionFromWorld)(faction));
        known.add(faction.id);
        added++;
    });
    return added;
}
return { normalizeShopStock, normalizeWorldShops, readWorldShop, shopStockKey, seedMarketsFromWorld, syncMarketsWithWorldShops, normalizeWorldFaction, normalizeWorldFactions, readWorldFactions, livingFactionFromWorld, seedFactionsFromWorld, syncFactionsWithWorld };
}
__hordeExtractRoot__.HordeWorldEconomy = { create };
})(globalThis);
