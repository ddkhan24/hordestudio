'use strict';
const {spawn}=require('node:child_process'),assert=require('node:assert/strict');
const { chromium, launchOptions } = require('./browser_runtime').browserRuntime();
(async()=>{
 const server=spawn(process.env.PYTHON||'python3',['scratch/vh2_browser_server.py'],{stdio:['ignore','pipe','pipe']});let browser;
 try{
  const port=await new Promise((resolve,reject)=>{server.stdout.once('data',d=>resolve(+String(d).trim()));server.stderr.on('data',d=>process.stderr.write(d));server.once('exit',c=>reject(Error('Fixture server '+c)));});const base='http://127.0.0.1:'+port;
  browser=await chromium.launch(launchOptions);
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)||r.request().url().startsWith('blob:')?r.continue():r.abort());
  await page.goto(base+'/index.html');await page.waitForFunction(()=>typeof companionAgencyTimer!=='undefined'&&!!companionAgencyTimer);
	  const installed=await page.evaluate(async base=>{
	   clearInterval(companionAgencyTimer);clearInterval(companionAlwaysOnTimer);mcpBridgeBase=()=>base;hideGlobalSettings();
	   // Bundled people are installed as deferred startup work so they do not
	   // block first paint. Await that task explicitly before auditing the bundle.
	   await installBundledHumans();
   const c=state.companions.find(c=>c.bundledId==='ren-kowalski-v20');
   if(!c||c.alwaysOnEnabled||c.startingReferences.length!==29)throw Error('Ren starter setup');
   if(state.companionTimelines?.[c.id]?.sessions?.some(t=>t.vh2?.worldId||t.messages?.length))throw Error('Unexpected prior life');
   return c.startingVideoClips.map(j=>j.bundledSrc);
  },base);
  assert.equal(installed.length,2);
  for(const file of installed)assert.equal((await page.request.get(base+'/'+file,{headers:{Range:'bytes=0-80'}})).status(),206);
  const result=await page.evaluate(async()=>{
   const c=getCompanion('erin_kowalski_harbor');state.globalSettings.localBaseUrl=mcpBridgeBase()+'/test';state.globalSettings.localApiKey='LOCAL_TEST_KEY';state.globalSettings.apiProvider='local';state.globalSettings.defaultModel='browser-fixture';c.textProvider='local';c.model='browser-fixture';state.activeCompanionId=c.id;state.activePersonaId=null;
   ensureCompanionTimelineStore(c.id);await vh2CreateTimeline(c);const t=getActiveCompanionTimeline(c.id);await vhUiCommand(t,'set_running',{running:false});
   const projection=await(await fetch(mcpBridgeBase()+'/vh2/projection?worldId='+encodeURIComponent(t.vh2.worldId))).json(),s=projection.state;
   const entries=t.vh2.bible.entries;
   return [s.communication.messages[0]?.text===c.openingMessage,entries.length,entries.filter(r=>r.status==='approved').length,entries.find(r=>r.tags.includes('fitting'))?.status,s.truth.companion.lifeProfile.places.length,t.vh2.socialPosts.length,c.videoJobs.length,s.truth.companion.vh2Geography.places.fuel.mealCost]
  });
  console.log(result);assert.deepEqual(result,[true,29,28,'pending',15,7,2,4]);assert.deepEqual(errors,[]);console.log('PASS bundled Ren fresh life, reference status, opening message, reels and station meals');

 }finally{await browser?.close();server.kill('SIGTERM');}
})().catch(e=>{console.error(e);process.exitCode=1;});
