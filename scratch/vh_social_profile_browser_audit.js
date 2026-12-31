'use strict';
const {spawn}=require('node:child_process'),assert=require('node:assert/strict');
const { chromium, launchOptions } = require('./browser_runtime').browserRuntime();
const output = require('./browser_runtime').artifactDirectory('vh-social');
(async()=>{
 const server=spawn('python3',['scratch/vh2_browser_server.py'],{stdio:['ignore','pipe','pipe']});let browser;
 try{
  const port=await new Promise((resolve,reject)=>{server.stdout.once('data',d=>resolve(+String(d).trim()));server.stderr.on('data',d=>process.stderr.write(d));server.once('exit',code=>reject(Error('Fixture server '+code)));});const base='http://127.0.0.1:'+port;
  browser=await chromium.launch(launchOptions);
  const page=await browser.newPage({viewport:{width:1440,height:1050}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(base)||r.request().url().startsWith('blob:')?r.continue():r.abort());
  await page.goto(base+'/index.html');await page.waitForFunction(()=>typeof companionAgencyTimer!=='undefined'&&!!companionAgencyTimer&&window.__hordeStartup?.background?.bundledHumans!=null);
  await page.evaluate(base=>{
   clearInterval(companionAgencyTimer);clearInterval(companionAlwaysOnTimer);mcpBridgeBase=()=>base;
   state.globalSettings.localBaseUrl=base+'/test';state.globalSettings.localApiKey='LOCAL_TEST_KEY';state.globalSettings.apiProvider='local';state.globalSettings.defaultModel='browser-fixture';
   // Native canvas fixtures test portrait/landscape layout without generating or fetching media.
   const art=(w,h)=>{const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d'),g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#e7bd9d');g.addColorStop(.55,'#b67c73');g.addColorStop(1,'#283d4c');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);ctx.fillStyle='#f1d6b0';ctx.beginPath();ctx.arc(w*.68,h*.28,w*.17,0,Math.PI*2);ctx.fill();ctx.fillStyle='#283f4b';ctx.beginPath();ctx.moveTo(0,h*.64);ctx.bezierCurveTo(w*.4,h*.45,w*.4,h*.95,w,h*.57);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();return canvas.toDataURL('image/png');};
   state.personas=[{id:'lena',name:'Lena',text:'A friend.'}];state.activePersonaId='lena';
   const c=normalizeCompanion({id:'social-design-fixture',name:'Mira Chen',age:27,textProvider:'local',model:'browser-fixture',profilePhoto:art(100,100),socialFeedEnabled:true,lifeProfile:{sleepPolicy:{enabled:false}},startingSocialPosts:[{id:'morning',kind:'photo',text:'Took the long way home. Worth it.',photo:art(640,480),seedAgeDays:1},{id:'thought',kind:'status',text:'a slow morning, coffee, and absolutely no plans. needed this.',seedAgeDays:2},{id:'weekend',kind:'photo',text:'Keeping a little of this weekend with me.',photo:art(480,640),seedAgeDays:3}]});
   state.companions=[c];state.activeCompanionId=c.id;state.companionTimelines={};state.companionThreads={};ensureCompanionTimelineStore(c.id);hideGlobalSettings();switchView('companionChat');renderCompanionThread();
  },base);
  await page.evaluate(async()=>{const c=getCompanion('social-design-fixture');await vh2CreateTimeline(c);await vhUiCommand(getActiveCompanionTimeline(c.id),'set_running',{running:false});companionSocialTab='feed';companionSocialPanelVisibility.set(companionSocialPanelKey(c),true);renderCompanionSocialPanel(c);});
  await page.locator('.vh-feed-photo img').first().waitFor();await page.waitForFunction(()=>[...document.querySelectorAll('.vh-feed-photo img')].every(i=>i.complete&&i.naturalWidth));
  assert.equal(await page.locator('[data-social-post]').count(),3);
  await page.evaluate(()=>{const content=document.getElementById('companion-social-content'),before=content.querySelector('.vh-feed-like');for(let i=0;i<10;i++)renderCompanionSocialPanel(getCompanion('social-design-fixture'));if(before!==content.querySelector('.vh-feed-like'))throw Error('Unchanged refresh replaced interactive feed controls');});
  await page.locator('.vh-feed-like').first().click();await page.locator('.vh-feed-like.is-liked').waitFor();
  await page.locator('.vh-feed-actions [aria-label="Comment on post"]').first().click();await page.locator('.vh-feed-comments[open] input').fill('That light is beautiful.');
  await page.evaluate(()=>renderCompanionSocialPanel(getCompanion('social-design-fixture')));
  assert(await page.locator('.vh-feed-comments[open] input').evaluate(i=>i===document.activeElement&&i.value==='That light is beautiful.'));
  await page.locator('.vh-feed-comments[open] form button').click();await page.getByText('That light is beautiful.',{exact:false}).waitFor();
  await page.evaluate(async()=>{const c=getCompanion('social-design-fixture');c.startingSocialPosts[0].text='Took the long way home. Would do it again.';await vh2ImportStarterProfile(c);await vh2ImportStarterProfile(c);});
  assert.equal(await page.locator('[data-social-post]').count(),3);assert.equal(await page.locator('.vh-feed-like.is-liked').count(),1);assert.match(await page.locator('.vh-feed-caption').first().textContent(),/Would do it again/);
  assert.match(await page.locator('.vh-feed-comments').first().textContent(),/That light is beautiful/);
  await page.locator('.vh-feed-photo').first().click();await page.getByRole('dialog',{name:'Full photo'}).waitFor();await page.getByRole('button',{name:'Close photo',exact:true}).click();
  await page.evaluate(()=>{document.querySelectorAll('.toast').forEach(n=>n.remove());document.querySelector('.vh-feed-comments').open=false;document.getElementById('companion-social-content').scrollTop=0;});await page.mouse.move(5,5);
  await page.screenshot({path:require('node:path').join(output, 'vh-social-profile-desktop.png')});
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:require('node:path').join(output, 'vh-social-profile-mobile.png')});
  assert(await page.evaluate(()=>document.getElementById('companion-social-panel').scrollWidth<=390));
  const ratios=await page.locator('.vh-feed-photo img').evaluateAll(images=>images.map(i=>({natural:i.naturalWidth/i.naturalHeight,display:i.getBoundingClientRect().width/i.getBoundingClientRect().height})));
  for(const r of ratios)assert(Math.abs(r.natural-r.display)<.01,'Image aspect ratio must remain uncropped');
  await page.evaluate(()=>{companionSocialTab='gallery';renderCompanionSocialPanel(getCompanion('social-design-fixture'));});assert.equal(await page.locator('.vh-gallery-ready img').count(),2);
  await page.locator('.vh-gallery-open').first().click();
  await page.getByRole('dialog',{name:'Full photo'}).waitFor();
  await page.keyboard.press('Escape');
  await page.locator('[data-companion-social-tab=gallery]').focus();
  await page.keyboard.press('ArrowLeft');
  await page.locator('.vh-feed-photo').first().waitFor();
  await page.evaluate(()=>document.querySelector('.vh-feed-photo img').src='/missing-profile-photo.jpg');
  await page.locator('.vh-image-retry').first().waitFor();
  await page.setViewportSize({width:320,height:568});
  const layout=async()=>assert(await page.evaluate(()=>{
    const panel=document.getElementById('companion-social-panel');
    const content=document.getElementById('companion-social-content');
    return panel.scrollWidth<=innerWidth && content.scrollWidth<=innerWidth;
  }),'The social drawer overflowed on a phone.');
  await layout();
  // Store silent WebM media in the isolated browser. No provider or real profile.
  await page.evaluate(async()=>{
    const canvas=document.createElement('canvas');
    canvas.width=240;canvas.height=300;
    const ctx=canvas.getContext('2d'),stream=canvas.captureStream(12);
    const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'});
    const chunks=[];
    recorder.ondataavailable=e=>chunks.push(e.data);
    const done=new Promise(resolve=>recorder.onstop=resolve);
    recorder.start();
    for(let n=0;n<12;n++){
        ctx.fillStyle=n%2?'#546461':'#465968';
        ctx.fillRect(0,0,240,300);
        await new Promise(r=>setTimeout(r,85));
    }
    recorder.stop();await done;stream.getTracks().forEach(track=>track.stop());
    const blob=new Blob(chunks,{type:'video/webm'});
    const person=getCompanion('social-design-fixture');
    const timeline=getActiveCompanionTimeline(person.id);
    for(const id of ['a','b','bad']){
        if(id!=='bad')await HordeDB.set('companionVideoAsset:fixture_'+id,blob);
        await vhUiCommand(timeline,'import_starter_clip',{clipId:id,caption:'A moment '+id});
    }
    person.videoJobs=['a','b','bad','deleted'].map(id=>({id,status:'ready',likeCount:0,
        deletedAt:id==='deleted'?1:null,caption:'A moment '+id,assetId:'fixture_'+id}));
    timeline.runtime.videoJobs=person.videoJobs;
    const inactive={vh2:{worldId:'other_life'},runtime:{videoJobs:[
        {id:'a',status:'ready',assetId:'other_media',caption:'Another life'}]}};
    const separate=vh2ProjectClips(person,inactive,[{id:'a',status:'ready'}]);
    if(separate.length!==1||separate[0].assetId!=='other_media'||person.videoJobs[0].assetId!=='fixture_a')
        throw Error('A refresh exposed media from another life');
    timeline.vh2.socialPosts=[];timeline.vh2.libraryPosts=[];
    renderCompanionSocialPanel(person);
  });
  await page.getByText('No public posts yet').waitFor();
  await page.locator('[data-companion-social-tab=clips]').click();
  const active='.companion-clip-card.is-active';
  const failure=page.locator(active+' .companion-media-error');
  await failure.waitFor({timeout:8000});
  await layout();
  assert.equal(await page.locator('.companion-clip-card.ready').count(),3);
  await page.screenshot({path:require('node:path').join(output,'clip-unavailable.png')});
  await failure.getByRole('button',{name:'Try again'}).click();
  await failure.waitFor();
  await page.locator('.companion-clips-feed').press('ArrowDown');
  await page.waitForFunction(()=>document.querySelector('.companion-clip-card.is-active video')?.currentTime>0);
  await page.waitForFunction(()=>{
    const video=document.querySelector('.companion-clip-card.is-active video');
    return video&&!video.paused&&video.getBoundingClientRect().bottom<=innerHeight;
  });
  assert.equal(await page.locator('.companion-clips-feed video').count(),1);
  await layout();
  await page.screenshot({path:require('node:path').join(output,'profile-clips.png')});
  await page.locator(active+' [data-clip-toggle-play]').click();
  await page.locator(active+' [data-clip-sound]').click();
  assert(await page.locator(active+' video').evaluate(video=>video.paused&&!video.muted),'Changing sound resumed a paused clip');
  await page.locator(active+' [data-clip-like]').click();
  await page.evaluate(()=>{
    const video=document.querySelector('.companion-clip-card.is-active video');
    renderCompanionSocialPanel(getCompanion('social-design-fixture'));
    if(!video.isConnected||!video.paused)throw Error('Polling replaced or resumed a paused clip');
  });
  assert.equal(await page.locator(active+' [data-clip-like]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-edit-clip-caption="b"]').click();
  await page.locator('.vh-clip-caption-dialog textarea').fill('A new caption');
  await page.getByRole('button',{name:'Save caption'}).click();
  await page.locator('.vh-clip-caption-dialog').waitFor({state:'detached'});
  await page.getByText('A new caption',{exact:true}).waitFor();
  const remove=page.locator('[data-delete-clip="bad"]');
  page.once('dialog',dialog=>dialog.dismiss());
  await remove.click();
  assert.equal(await page.locator('.companion-clip-card.ready').count(),3);
  page.once('dialog',dialog=>dialog.accept());
  await remove.click();
  await remove.waitFor({state:'detached',timeout:8000});
  assert.equal(await page.locator('.companion-clip-card.ready').count(),2);
  assert.equal(await page.locator('[data-clip-like][aria-pressed=true]').count(),1);
  await page.evaluate(async()=>{
    const person=getCompanion('social-design-fixture'),timeline=getActiveCompanionTimeline(person.id);
    const liked=person.videoJobs.find(job=>job.id==='b');
    if(!liked.likedByPlayer)throw Error('Like was lost before starter sync');
    liked.comments=[{id:'local',text:'Saved locally',createdAt:Date.now()}];
    person.startingVideoClips=[{...liked,likedByPlayer:false,comments:[]}];
    await vh2SyncStarterClips(person,timeline);
    await vh2Poll(person,timeline,{force:true,readOnly:true,throwOnError:true});
    const synced=person.videoJobs.find(job=>job.id==='b');
    if(!synced.likedByPlayer||synced.comments?.[0]?.id!=='local')throw Error('Starter sync erased engagement');
    if(!timeline.vh2.clips.find(j=>j.id==='bad')?.deletedAt||
        timeline.vh2.clips.find(j=>j.id==='b')?.caption!=='A new caption')throw Error('Clip change did not persist');
  });
  await page.locator('[data-companion-social-tab=feed]').click();
  assert.equal(await page.locator('#companion-social-content video').count(),0);
  await page.locator('#companion-social-close-btn').click();
  await page.evaluate(()=>{
    switchView('companions');
    const person=getCompanion('social-design-fixture');
    const privatePerson={...person,id:'hidden',lifeProfile:{world:{frame:{mode:'private_social'}}},
        lifeRuntime:{world:{connection:{state:'pending'}}},videoJobs:[{id:'private',status:'ready',assetId:'fixture_b'}]};
    state.companions=[person,privatePerson];

  });
  await page.setViewportSize({width:390,height:844});
  await page.locator('#open-vh-clips-btn').click();
  await page.waitForFunction(()=>document.querySelector('.vh-discovery-clip.is-active video')?.currentTime>0);
  assert.equal(await page.locator('.vh-discovery-clip').count(),2);
  assert.equal(await page.locator('.vh-clips-feed video').count(),1);
  await page.locator('.vh-clips-feed').press('ArrowDown');
  await page.waitForFunction(()=>document.querySelector('.vh-discovery-clip:last-child video')?.currentTime>0);
  await page.waitForFunction(()=>[...document.querySelectorAll('.vh-clips-feed video')].filter(v=>!v.paused).length===1);
  assert.equal(await page.locator('.vh-clips-feed video').count(),1);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.vh-clips-feed video').count(),0);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('#open-vh-clips-btn').click();
  await page.waitForFunction(()=>document.querySelector('.vh-clips-feed video')?.readyState>=1);
  assert(await page.locator('.vh-clips-feed video').first().evaluate(v=>v.paused));
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{
    const person=state.companions[0];
    const timeline=getActiveCompanionTimeline(person.id);
    if(!timeline.runtime.videoJobs.some(job=>job.id==='b'&&job.likedByPlayer))throw Error('Like missing from life');
    state.companions=[];
  });
  await page.locator('#open-vh-clips-btn').click();
  await page.locator('#vh-clips-discovery-content .vh-clips-empty').waitFor();
  await page.keyboard.press('Escape');
  console.log('PASS profile and discovery playback, media failures, deletion, navigation, pause, refresh, reduced motion and empty states.');
  assert.deepEqual(errors,[]);console.log('PASS repeated starter updates retain 3 posts, image identity, likes and comments; responsive feed, comment submission, lightbox and uncropped portrait/landscape media. No external providers.');
 }finally{await browser?.close();server.kill('SIGTERM');}
})().catch(error=>{console.error(error);process.exitCode=1;});
