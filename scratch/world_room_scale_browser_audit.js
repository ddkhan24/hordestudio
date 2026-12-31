'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, launchOptions } = require('./browser_runtime').browserRuntime();
const root = path.resolve(__dirname, '..');
(async () => {
    const browser = await chromium.launch(launchOptions);
    try {
        const context = await browser.newContext();
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.hostname !== 'npc-goal.test') return route.abort();
            const file = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
            if (!file.startsWith(root + path.sep) || !fs.existsSync(file))
                return route.fulfill({ status: 404, body: '' });
            return route.fulfill({ contentType: { '.html': 'text/html', '.js': 'text/javascript',
                '.css': 'text/css' }[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto('https://npc-goal.test/');
        await page.waitForFunction(() => typeof companionAgencyTimer !== 'undefined' && !!companionAgencyTimer);
        await page.evaluate(()=>{
            clearInterval(companionAgencyTimer); clearInterval(companionAlwaysOnTimer); hideGlobalSettings();
            document.getElementById('modal-overlay').classList.add('hidden');
        });
        const profile = await page.evaluate(({size,count})=>{
            const check=(v,msg)=>{if(!v)throw Error(msg);};
            const edge=i=>({targetLocationId:'r'+i,travelTime:4,physicalDoor:false});
            const locations=Array.from({length:size},(_,i)=>({id:'r'+i,name:'Place '+i,explicitAccessOnly:true,
                mapType:'room',exits:[...(i?[edge(i-1)]:[]),...(i+1<size?[edge(i+1)]:[])]}));
            const entities=Array.from({length:count},(_,i)=>({id:'n'+i,name:'Walker '+i,type:'npc',
                startLocation:'r'+i,schedule:[{time:'17:01',locationId:'r'+(i+1),activity:'shopping'}]}));
            const w={id:'stress',name:'Crossing',startLocationId:'r0',locations,entities,
                hudConfig:{startTimeHours:17,enableSchedules:true,timeStep:1},
                gameRules:{modules:{schedules:true,livingWorld:true}},actionRules:{unified:true,minutes:1}};
            state.worlds=[w];state.activeWorldId=w.id;state.worldInstances={[w.id]:{sessions:[],activeSessionId:null}};
            const s=prepareCurrentWorldSession();s.setupComplete=true;
            const start=getWorldTimeData(w,s).currentTotalMinutes;
            s.entityStates=Object.fromEntries(entities.map(n=>[n.id,{location:n.startLocation}]));
            function tick(minute) {
                const fromMinute=getWorldTimeData(w,s).currentTotalMinutes;
                HordeWorldTime.setAbsoluteMinutes(w,s,start+minute);
                const t=performance.now();
                syncNPCSchedules(w,s,{fromMinute});
                return Math.round(performance.now()-t);
            }
            const depart=tick(1);
            const inTransit=()=>entities.filter(n=>s.entityStates[n.id]?.journey && s.entityStates[n.id].location==null);
            check(inTransit().length===count,'departure '+inTransit().length);
            s.entityStates=JSON.parse(JSON.stringify(s.entityStates));
            const mid=tick(3);
            check(inTransit().length===count,'in transit after reload');
            const t=performance.now();
            renderWorldMap();
            document.querySelector('.rm-right button:last-child').click();
            const nodes = document.querySelectorAll('#map-container .rm-place').length;
            const displayed=Math.round(performance.now()-t);
            const search=document.querySelector('.rm-finder input');
            search.value='Walker '+(count-1);search.dispatchEvent(new Event('input'));
            document.querySelector('.rm-results button').click();
            check(document.querySelector('.rm-heading h3').textContent==='Place '+(count-1),'distant focus');
            check(nodes>0 && nodes<=24,'large world exceeded the room budget');
            document.getElementById('close-map-modal').click();
            const arrive=tick(5);
            const arrived=entities.filter((n,i)=>s.entityStates[n.id]?.location==='r'+(i+1) && !s.entityStates[n.id].journey).length;
            check(arrived===count,'arrival '+arrived);
            return {size,count,depart,mid,arrive,arrived,displayed,nodes};
        },{size:Number(process.env.ROOMS || 1500),count:Number(process.env.ACTORS || 1000)});
        console.log('Schedule and map (ms)',JSON.stringify(profile));
        assert.deepEqual(errors,[]);
    } finally {await browser.close();}
})().catch(error=>{ console.error(error);process.exitCode=1; });
