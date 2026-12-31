const assert=require('node:assert/strict'),vm=require('node:vm'),{buildContext}=require('./app_source'),world=require('../virtual_humans/engine/vh-world-engine');
const ctx={console,VHWorldEngine:world,companionSituationAt:()=>({placeId:'home',placeLabel:'Home',outfit:'Blue dress',environment:{isDay:true}}),companionPhotoCapturePlan:()=>({label:'Mirror selfie',instruction:'Use a real mirror',situation:{placeId:'home',placeLabel:'Home',outfit:'Blue dress'}}),companionWeatherLabel:()=>''};
buildContext(vm,['companionPhotoLocationReference','companionPhotoPrevious','companionPhotoSnapshot','companionPhotoReferences','buildCompanionPhotoPrompt','companionOpeningContactDue'],ctx);
const c={id:'c',age:30,basePhoto:'identity',personality:'Playful and spontaneous',photoDirection:'Tilted framing, candid grin, subtle bloom.',photoStyle:'iphone',lifeProfile:{world:world.config(),places:[{id:'home',kind:'home',label:'Home',photo:'home-ref'},{id:'bed',label:'My room',referenceRole:'bedroom',parentPlaceId:'home',photo:'bed-ref'},{id:'other',label:'Other bedroom',referenceRole:'bedroom',parentPlaceId:'other-house',photo:'other-ref'}]},lifeRuntime:{world:world.runtime()},continuityRuntime:{},initiativeMode:'balanced'};
assert.equal(ctx.companionPhotoLocationReference(c,'selfie in her bedroom').id,'bed');
const snapshot=ctx.companionPhotoSnapshot(c,'Bedroom selfie',10000);const previous={id:'p',role:'companion',type:'photo',photo:'sent-photo',scene:'Wearing the exact blue silk dress',timestamp:10000,photoContext:snapshot};const next={...snapshot,atMs:20000};
assert.equal(ctx.companionPhotoPrevious([previous],next).id,'p');assert.equal(ctx.companionPhotoPrevious([previous],{...next,outfit:'Shorts'}),null);assert.equal(ctx.companionPhotoPrevious([previous],{...next,roomId:'bath'}),null);assert.equal(ctx.companionPhotoPrevious([previous],{...next,atMs:10000000}),null);
const historyContext={vh2PhotoAssetUrl:(_world,id)=>id};
buildContext(vm,['vh2PhotoContinuityHistory'],historyContext);
const photo=(id,destination,status,persona,generation,at)=>({id,assetId:id,destination,status,recipientPersonaId:persona,recipientConversationGeneration:generation,at,photoContext:{...snapshot,atMs:at}});
const timeline={vh2:{worldId:'world',canonicalPersonaId:'one',conversationGeneration:2,photos:[
 photo('own','private_chat','delivered','one',2,11000),photo('other','private_chat','delivered','two',2,19000),
 photo('old','private_chat','delivered','one',1,18000),photo('gallery','gallery','stored',null,0,17000),
 photo('reference','reference','stored',null,0,16000)
]}};
const own=historyContext.vh2PhotoContinuityHistory(timeline,{destination:'private_chat',recipientPersonaId:'one',recipientConversationGeneration:2},'capture',[previous]);
assert.deepEqual(Array.from(own,m=>m.id),['p','own']);
const gallery=historyContext.vh2PhotoContinuityHistory(timeline,{destination:'gallery'},'capture',[previous]);
assert.equal(ctx.companionPhotoPrevious(gallery,next,90,true).id,'gallery');
assert.equal(ctx.companionPhotoPrevious([{...previous,timestamp:22000}],next,90,true).id,'p','service follow-up matches on capture time even if delivery occurred later');
const options={photoContext:next,previousPhoto:previous};assert.deepEqual(Array.from(ctx.companionPhotoReferences(c,'Bedroom selfie',options)),['identity','sent-photo','bed-ref']);const prompt=ctx.buildCompanionPhotoPrompt(c,'smiling in shorts',options);assert.match(prompt,/smiling in shorts/);assert.doesNotMatch(prompt,/Blue dress|blue silk dress/);assert.match(prompt,/Tilted framing/);assert.match(prompt,/Playful and spontaneous/);assert.match(prompt,/current scene controls clothing/i);
c.lifeProfile.places[1].referenceDisabled=true;assert(!ctx.companionPhotoReferences(c,'bedroom',options).includes('bed-ref'));
c.lifeProfile.world.frame={...c.lifeProfile.world.frame,openerMode:'vh_first',openingDelayMinutes:0};assert(ctx.companionOpeningContactDue(c,[],30000));assert(!ctx.companionOpeningContactDue(c,[{role:'companion'}],30000));c.lifeProfile.world.frame.mode='private_social';assert(!ctx.companionOpeningContactDue(c,[],30000));
const npc={...c,socialPosts:[{id:'public',visibility:'public',comments:[]},{id:'private',visibility:'subscribers'}],lifeProfile:{...c.lifeProfile,world:world.config({socialAgent:{enabled:true,maxEvents:4}}),socialCircle:[{id:'jo',name:'Jo'}]},lifeRuntime:{world:world.runtime()}};
assert.equal(world.enqueueSocial(npc,[{personId:'unknown',kind:'message',text:'No'},{personId:'jo',kind:'comment',postId:'private',text:'No'},{personId:'jo',kind:'comment',postId:'public',text:'Love that colour',delayMinutes:1},{personId:'jo',kind:'message',text:'Free later?',delayMinutes:2}],1000030000),2);
const local=()=>({dateKey:'2026-09-08',weekday:2,hour:10,minute:0});world.advance(npc,1000030000,local,()=>({placeId:'home',availability:'available'}));world.advance(npc,1000210000,local,()=>({placeId:'home',availability:'available'}));assert.equal(npc.socialPosts[0].comments[0].authorId,'jo');assert.equal(npc.lifeRuntime.world.socialQueue.filter(x=>x.status==='delivered').length,2);world.advance(npc,1000210000,local,()=>({placeId:'home',availability:'available'}));assert.equal(npc.socialPosts[0].comments.length,1);
console.log('PASS fixed-room selection, compatible follow-up references and explicit scene precedence, reference removal, first-contact gates and validated social batches');
(async()=>{
 const timeline={},calls=[],agent=JSON.parse(JSON.stringify(npc));agent.lifeRuntime.world=world.runtime();agent.lifeProfile.world.socialAgent.model='fixture-model';
 let configured = false;
 const planning={console,providerHasCredentials:()=>configured,state:{globalSettings:{}},VHWorldEngine:world,VHConversationEngine:require('../virtual_humans/engine/vh-conversation-engine'),companionSocialChunkInFlight:new Set(),getActiveCompanionTimeline:()=>timeline,companionTimelineBusy:()=>false,saveState:async()=>{},companionTextProviderId:()=> 'openrouter',providerApiBase:()=> 'https://example.invalid/v1',providerAuthHeaders:()=>({}),providerAttributionHeaders:()=>({}),companionRequestContextSize:()=>16000,AbortSignal,fetch:async(url,options)=>{calls.push(JSON.parse(options.body));return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({events:[{personId:'jo',kind:'message',text:'Free later?',delayMinutes:15}]})}}]})};}};
 buildContext(vm,['planCompanionSupportingPeople'],planning);
 await planning.planCompanionSupportingPeople(agent,1999999999);
 assert.equal(calls.length,0,'Offline planners must not send provider requests');
 assert(!agent.lifeRuntime.world.socialNextAt,'Missing credentials leave the next opportunity available');
 configured = true;
 await planning.planCompanionSupportingPeople(agent,2000000000);await planning.planCompanionSupportingPeople(agent,2000000001);assert.equal(calls.length,1);assert.equal(agent.lifeRuntime.world.socialQueue.length,1);assert.equal(agent.lifeRuntime.world.socialQueue[0].status,'pending');assert(!calls[0].messages[1].content.includes('playerFacts'));
 console.log('PASS supporting-person LLM batches are scheduled once and enqueue proposals without immediately delivering them');
})().catch(error=>{console.error(error);process.exitCode=1;});
