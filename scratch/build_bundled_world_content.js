'use strict';
// Rebuild only migration data; keep the reviewed update implementation intact.
// The compact fixture contains the public pre-update template fields, no media.
const fs=require('node:fs'),path=require('node:path'),{definitions}=require('./bundled_world_fixtures');
const baseline=require('./fixtures/bundled-worlds-before-content-v1.json');
const file=path.join(__dirname,'../assets/worlds/bundled-content.js'),source=fs.readFileSync(file,'utf8');
const data=source.match(/^const PATCHES=(.*);$/m);
if(!data)throw Error('Migration data marker was not found');
const existing=JSON.parse(data[1]),api=require('../assets/worlds/bundled-content');
const fields={locations:['exits'],entities:['startLocation','homeLocation','schedule','playerOriginIds'],startingLives:['intro','description']};
const different=(a,b)=>JSON.stringify(a??null)!==JSON.stringify(b??null);
const templates=definitions();
const patches=baseline.map(old=>{
 const world=templates.find(template=>template.id===old.id);
 if(!world)throw Error('Missing original template for '+old.id);
 // Verify the effective geography for raw factories and generated downloads
 // alike. Physical entities from later revisions have a different source.
 api.update(world);
 const changes=[];
 for(const field of ['intro','description'])if(different(old[field],world[field]))changes.push({collection:null,id:null,fields:{[field]:{before:old[field]??null,after:world[field]}}});
 for(const [collection,keys]of Object.entries(fields)){
  const prior=new Map((old[collection]||[]).map(row=>[row.id,row]));
  for(const row of world[collection]||[]){
   if(collection==='entities'&&row.type!=='npc')continue;
   const previous=prior.get(row.id);if(!previous){changes.push({collection,id:row.id,add:row});continue;}
   const changed={};for(const key of keys)if(row[key]!==undefined&&different(previous[key],row[key]))changed[key]={before:previous[key]??null,after:row[key]};
   if(Object.keys(changed).length)changes.push({collection,id:row.id,fields:changed});
  }
 }
 return{worldId:world.id,revision:1,changes};
});
if(process.argv.includes('--check')){
 require('node:assert/strict').deepEqual(patches,existing);console.log('PASS historical bundled migration records resolve against their original template fixtures');
}else{fs.writeFileSync(file,source.replace(/^const PATCHES=.*;$/m,'const PATCHES='+JSON.stringify(patches)+';'));console.log('Rebuilt bundled content patches:',patches.map(p=>p.worldId+' '+p.changes.length).join(', '));}
