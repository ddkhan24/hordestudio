'use strict';
const screenshotDir = require('./browser_runtime').artifactDirectory('vh-call');
const {spawn}=require('node:child_process'),assert=require('node:assert/strict');
const {chromium,launchOptions}=require('./browser_runtime').browserRuntime();
const fs = require('node:fs'), path = require('node:path');
const home = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'horde-test-call-'));
(async()=>{const server=spawn(process.env.HORDE_PYTHON_EXECUTABLE||'python3',['scratch/vh2_browser_server.py'],{env:{...process.env,HOME:home,HORDE_CONFIG_DIR:home,HORDE_TEST_CALL_VOICE:'1'},stdio:['ignore','pipe','pipe']});let browser;
try{const port=await new Promise((resolve,reject)=>{server.stdout.once('data',d=>resolve(+String(d).trim()));server.stderr.on('data',d=>process.stderr.write(d));server.once('exit',c=>reject(Error('server '+c)));});const base=`http://127.0.0.1:${port}`;
 browser=await chromium.launch({...launchOptions,args:['--disable-audio-output']});
 const context=await browser.newContext({viewport:{width:1100,height:840}});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)});const speech = [];
 let uploads = 0;
 let fail = false, hold = false, resume, legacy = false;
 await page.route('**/*',async r=>{
    if(!r.request().url().startsWith(base)) return r.abort();
    if(legacy && r.request().url().endsWith('/chat/completions')){
        return r.fulfill({json:{choices:[{message:{content:'Local mock model reply'}}]}});
    }
    if(r.request().url().endsWith('/api/tts/elevenlabs')){
        const body=r.request().postDataJSON();
        if(body.action==='transcribe') uploads++;
        if(body.action==='speech'){
            speech.push(body);
            if(fail) return r.fulfill({status:502,json:{error:'Check voice credits.'}});
            if(hold) await new Promise(resolve=>{resume=resolve;});
        }
    }
    await r.continue();
 });
 await page.addInitScript(()=>{
    // Feed silence to Chromium's real encoder. No device permission or capture.
    const feeds=[];
    Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{
        const context=new AudioContext();
        const source=context.createConstantSource(), dest=context.createMediaStreamDestination();
        source.offset.value=0; source.connect(dest); source.start(); await context.resume();
        feeds.push({context,source,dest});
        return dest.stream;
    }});
    window.closedMics=()=>feeds.every(f=>f.dest.stream.getTracks().every(t=>t.readyState==='ended'));
 });
 await page.goto(base+'/index.html');await page.waitForFunction(()=>typeof companionAgencyTimer!=='undefined'&&!!companionAgencyTimer);
 await page.evaluate(async base=>{clearInterval(companionAgencyTimer);clearInterval(companionAlwaysOnTimer);mcpBridgeBase=()=>base;state.globalSettings.localBaseUrl=base+'/test';state.globalSettings.localApiKey='LOCAL_TEST_KEY';state.globalSettings.apiProvider='local';state.globalSettings.defaultModel='browser-fixture';state.globalSettings.companionAlwaysOnEnabled=false;
 const c=normalizeCompanion({id:'call-fixture',name:'Alex Rivera',age:28,textProvider:'local',model:'browser-fixture',lifeProfile:{weeklySchedule:[],sleepPolicy:{enabled:false}}});state.companions=[c];state.activeCompanionId=c.id;state.companionTimelines={};state.companionThreads={};ensureCompanionTimelineStore(c.id);hideGlobalSettings();
 await mcpBridgeRequest('/vh2/dialogue-provider',{method:'POST',body:{scope:'horde:'+c.id,baseUrl:base+'/test',model:'browser-fixture',apiKey:'LOCAL_TEST_KEY',enabled:true,maxTokens:512,dailyLimit:2,temperature:.7}});
 await vh2CreateTimeline(c);switchView('companionChat');renderCompanionThread();await vh2Poll(c,getActiveCompanionTimeline(c.id),{force:true,throwOnError:true});},base);
 page.setDefaultTimeout(7000);
 const click = id=>page.locator('#'+id).click(), fill=(id,text)=>page.locator('#'+id).fill(text);
 const menu = async id=>{await page.locator('#vh-chat-more > summary').click();await click('companion-'+id+'-btn');};
 const waitText = (id,text)=>page.waitForFunction(([i,t])=>document.getElementById(i).textContent.includes(t),[id,text]);
 const shot = name=>page.screenshot({path:path.join(screenshotDir,name+'.png')});
 const endpoint = base+'/api/tts/elevenlabs';
 const reject = async(headers,code) => assert.equal((await fetch(endpoint,{method:'POST',headers,body:'{"action":"status"}'})).status,code);
 await reject({'Content-Type':'application/json',Origin:'http://localhost:4567'},403);
 await reject({'Content-Type':'text/plain'},415);
 await menu('call-voice');
 await page.selectOption('#cv-mode','elevenlabs');
 await waitText('cv-status','Add a key');
 await fill('cv-key','fixture-only');await click('cv-save-key');
 await waitText('cv-source','saved on device');
 assert.equal(await page.inputValue('#cv-key'),'');
 await click('cv-load');await waitText('cv-load','Load more');await click('cv-load');await waitText('cv-load','Refresh');
 await page.selectOption('#cv-voices','B2');assert.equal(await page.inputValue('#cv-id'),'B2');
 await page.selectOption('#cv-model','eleven_multilingual_v2');
 await page.locator('#cv-designer summary').click();
 await fill('cv-description','Warm adult voice, relaxed delivery, soft Northumberland accent.');
 await click('cv-design');await waitText('cv-status','Listen to each');
 assert.equal(await page.locator('#cv-previews audio').count(),3);
 await page.locator('#cv-previews input').nth(1).check();
 await fill('cv-name','Quiet rain');await shot('design');
 await click('cv-create');await waitText('cv-status','Created');
 await click('cv-test');await waitText('cv-status','Sample ready');
 await page.waitForFunction(()=>document.getElementById('cv-player').readyState>=2);
 assert(await page.locator('#cv-player').evaluate(p=>!p.error && p.duration>0));
 await page.waitForFunction(()=>document.getElementById('cv-player').ended);

 await page.setViewportSize({width:320,height:568});
 await shot('voice-mobile');
 assert(await page.locator('#cv-dialog .cv-body').evaluate(el=>el.scrollWidth<=el.clientWidth));
 await click('cv-apply');
 // A fresh page on this origin can resolve only the voice ID, name and model.
 const reopened=await page.context().newPage();
 await reopened.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 await reopened.goto(base+'/virtual_humans/frontend/call-voice.js');
 assert.deepEqual(await reopened.evaluate(()=>JSON.parse(localStorage.getItem('horde.callVoice.v1.call-fixture'))),
    {name:'Quiet rain',model:'eleven_multilingual_v2',voiceId:'saved03'});
 await reopened.close();
 await menu('call-voice');await waitText('cv-source','saved on device');
 assert.equal(await page.inputValue('#cv-id'),'saved03');
 assert(await page.evaluate(()=>!document.getElementById('cv-key').value));
 assert.equal(await page.inputValue('#cv-model'),'eleven_multilingual_v2');
 assert(await page.evaluate(()=>!JSON.stringify([state,localStorage]).includes('fixture-only') &&
    !JSON.stringify(state.companions).includes('saved03') && !localStorage.getItem('horde.callVoice.v1.other')));
 await click('cv-close');
 const callInput = page.locator('#call-user-input');
 const ready = async()=>{try{await page.waitForFunction(()=>!document.getElementById('call-user-input').disabled,null,{timeout:18000});}
 catch(e){console.error(await page.locator('#companion-call-overlay').innerText(),await page.evaluate(()=>{const t=getActiveCompanionTimeline().vh2;return [t.call,t.replyJob,t.callMessages?.length,t.error]}));throw e;}};
 await page.evaluate(async()=>{await vhUiCommand(getActiveCompanionTimeline(),'configure_auto_replies',{enabled:false});});
 await menu('call');
 await ready();
 assert.equal(speech.length,2);assert.equal(speech[1].text,'Local mock model reply');
 assert.equal(speech[1].voiceId,'saved03');
 await shot('call-mobile');
 assert(await page.locator('#companion-call-hangup-btn').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
 // Fake microphone in an isolated browser. No audio should be sent on stop or discard.
 await click('call-mic');
 await waitText('call-mic','Stop').catch(async e=>{console.log(await page.locator('#companion-call-overlay').innerText());throw e;});
 await click('call-discard');
 assert.equal(uploads,0);assert(await page.evaluate(()=>window.closedMics()));
 await click('call-mic');await waitText('call-mic','Stop');await page.waitForTimeout(400);await click('call-mic');
 await waitText('call-recording-note','Transcribe sends');assert.equal(uploads,0);
 await click('call-transcribe');await waitText('call-audio-status','Check the transcript');
 assert.equal(await callInput.inputValue(),'Test microphone transcript.');
 assert.equal(uploads,1);assert.equal(speech.length,2);assert(await page.evaluate(()=>window.closedMics()));
 fail=true;
 await callInput.fill('Can you hear me?');await click('call-user-send-btn');
 await waitText('call-audio-status','Check voice credits');await ready();
 assert.equal(await page.locator('.call-line-companion').count(),2);
 fail=false; hold=true;
 await callInput.fill('I have to go.');await callInput.press('Enter');
 await waitText('call-audio-status','Generating audio');
 const pendingAt=Date.now();
 while (!resume && Date.now()-pendingAt<5000) await page.waitForTimeout(20);
 assert(resume,'the delayed TTS request reached the transport');
 await click('companion-call-hangup-btn');
 if(resume)resume();
 await page.waitForFunction(()=>getActiveCompanionTimeline().vh2.call?.status==='ended');
 assert(await page.locator('#call-audio').evaluate(a=>a.paused&&!a.getAttribute('src')));
 assert.equal(await page.evaluate(()=>getActiveCompanionTimeline().vh2.callMessages.length),6);
 // The fake provider confirms the legacy path shares the voice, but no transcript data.
 assert.equal(await page.evaluate(()=>getActiveCompanionTimeline().messages.filter(m=>m.text.includes('Say hello naturally.')).length),0);
 legacy=true;hold=false;
 await page.evaluate(()=>{
    const previous=getCompanion('call-fixture');
    const c=normalizeCompanion({...previous,id:'different-person',name:'Jo'});
    state.companions.push(c);state.activeCompanionId=c.id;
    ensureCompanionTimelineStore(c.id);
    getActiveCompanionTimeline(c.id).experience={allowNoReply:false,realTimeLife:false};
    renderCompanionThread();
 });
 await menu('call-voice');
 assert.equal(await page.inputValue('#cv-mode'),'default');
 await page.selectOption('#cv-mode','elevenlabs');
 await waitText('cv-source','saved on device');
 await fill('cv-id','saved03');await page.selectOption('#cv-model','eleven_multilingual_v2');
 await click('cv-apply');
 const count=speech.length;
 await menu('call');await ready();
 assert.equal(speech.length,count+1);
 await callInput.fill('Legacy reply');await click('call-user-send-btn');await ready();
 assert.equal(speech.length,count+2);await click('companion-call-hangup-btn');
 assert.equal(await page.evaluate(()=>getCompanionThread('different-person').filter(m=>m.channel==='call').length),4);
 // The global mute must prevent any ElevenLabs request.
 await page.evaluate(()=>state.globalSettings.ttsProvider='none');
 const mutedCount = speech.length;
 await menu('call');await ready();await waitText('call-audio-status','Audio is off');
 assert.equal(speech.length,mutedCount);assert(await page.locator('#call-mic').isHidden());
 await click('companion-call-hangup-btn');
 await menu('call-voice');await waitText('cv-source','saved on device');
 await page.locator('#cv-account summary').click();
 await click('cv-forget');await waitText('cv-source','not configured');
 await page.selectOption('#cv-mode','default');await click('cv-apply');
 assert.equal(await page.evaluate(()=>localStorage.getItem('horde.callVoice.v1.different-person')),null);
 assert.deepEqual(errors,[]);
 console.log('PASS VH1 and VH2 calling, microphone, Scribe review, voice library, design, selection, playback, mobile, error recovery and hang-up.');
}finally{if(browser)await browser.close();server.kill();fs.rmSync(home,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
