'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const read = file=>fs.readFileSync(path.join(root,file),'utf8');
global.window = global;
require('../ui/studio');
require('../worlds/app/travel');
const travel = HordeWorldTravel.create({});
const editor = require('../worlds/app/editor/definition').create(travel);
const plan = require('../assets/worlds/room-plan');
const map = require('../assets/worlds/map-editor');
const bundles = require('../assets/worlds/bundled-content');
const html = read('index.html'), bridge = read('horde_mcp_bridge.py');
for (const name of fs.readdirSync(path.join(root,'worlds/bundled')).filter(n=>n.endsWith('.js'))) {
    const file = 'worlds/bundled/'+name;
    assert(html.includes('src="'+file+'"'), file+' missing browser registration');
    assert(bridge.includes('"/'+file+'"'), file+' missing bridge route');
}
const worlds = require('./bundled_world_fixtures').definitions();
assert.equal(new Set(worlds.map(w=>w.id)).size, worlds.length);
const receipts = worlds.map(w=>w.bundledId).filter(Boolean);
assert.equal(new Set(receipts).size,receipts.length);
for (const id of ['heron_lake_water_rules','world_stillwater_last_summer_2006']) assert(worlds.find(w=>w.id===id)?.bundledId);
for (const file of ['assets/bundled/fieldbook.webp','ui/art/places.webp','ui/art/places-2.webp','ui/art/places-3.webp']) {
    assert.equal(fs.readFileSync(path.join(root,file)).toString('ascii',8,12),'WEBP',file);
}
for (const world of worlds) {
    bundles.update(world);
    assert(world.banner || HordeStudioUI.coverFor(world.id),world.id);
    assert.deepEqual(editor.validateWorldPathways(world),[],world.id);
    const links = map.connections(world);
    const ids = new Set(world.locations.map(l=>l.id));
    assert.equal(ids.size,world.locations.length);
    for (const life of world.startingLives || []) assert(ids.has(life.startLocationId),life.id);
    for (const room of world.locations) {
        const art = room.visuals?.backgroundAssetId;
        if (art) assert(world.mediaAssets[art] || world.mediaAssets.find?.(a=>a.id===art),room.name);
        else assert(HordeStudioUI.placeArt(room),room.name);
        const scene = plan.layout(world.locations,links,room.id);
        assert(scene.points.has(room.id),room.id);
        const boxes = [...scene.points.values()].filter(b=>!b.spine);
        for (const [i,a] of boxes.entries()) {
            assert([a.x,a.y,a.w,a.h].every(Number.isFinite),room.id);
            for (const b of boxes.slice(i+1))
                assert(Math.abs(a.x-b.x)+1 >= (a.w+b.w)/2 || Math.abs(a.y-b.y)+1 >= (a.h+b.h)/2,room.name+' overlap '+a.place.name+' / '+b.place.name);
        }
        if (room.mapWater) assert(room.exits.some(e=>e.mode==='swim'),room.id);
    }
    console.log('PASS',world.id,world.locations.length,'locations',links.length,'connections');
}
const invalid={startLocationId:'a',locations:[
    {id:'a',name:'A',description:'Start',exits:[{targetLocationId:'b',isOneWay:true}]},
    {id:'b',name:'B',description:'End',exits:[]},
    {id:'c',name:'C',parentLocationId:'c',exits:['to Nowhere']}
],entities:[{type:'npc',name:'Visitor',schedule:[{locationId:'nowhere'}]}]};
const messages=editor.validateWorldPathways(invalid).join(' ');
for (const issue of ['explicit route','unknown stop','Circular','descriptions','unresolved exit']) assert(messages.includes(issue),messages);
assert(!messages.includes('direct return'));

const camp=worlds.find(w=>w.id==='world_stillwater_last_summer_2006');
const gate=camp.locations.find(p=>p.id==='sw_road').exits.find(e=>e.targetLocationId==='sw_offsite');
const ports={questTextKey:x=>String(x).toLowerCase()};
Object.assign(ports,HordeWorldTravel.create(ports));
for (const permitted of [false,true]) {
    const inventory=permitted ? ['Signed Trip Pass'] : [];
    assert.equal(ports.worldExitRequirement({inventory},gate,'sw_road','',camp).ok,permitted);
}
