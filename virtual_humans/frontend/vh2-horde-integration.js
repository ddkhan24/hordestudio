/* Opt-in VH2 text timelines in the existing Horde UI. The service owns reality;
 * browser state is a recoverable projection plus a durable command outbox. */
'use strict';
const vh2PollLocks=new Map(),vh2ProviderSignatures=new Map(),vh2BibleGenerationLocks=new Set(),vh2MirrorLocks=new Map(),vh2MirrorTimers=new Map();
async function vh2PersistHostOwnership(){
 // Host handoff changes only Virtual Human timelines and device settings.
 // A full Studio save clones unrelated worlds/media and can stall the very
 // operation whose ownership receipt we need to persist.
 await saveVirtualHumansState();
 await persistGlobalSettingsOnly();
}
function vh2HostRecord(timeline,requireToken=true){
 const id=timeline?.vh2?.hostId;if(!id)return null;
 const host=state.globalSettings?.vh2SelfHosts?.[id];
 if(!host?.baseUrl||(requireToken&&!host.accessToken))throw Error('This life belongs to a private server whose access token is missing. Reconnect it from Private server & recovery.');
 return host;
}
function vh2HostOptions(timeline){const host=vh2HostRecord(timeline);return host?{baseUrl:host.baseUrl,accessToken:host.accessToken}:{};}
function vh2Request(timeline,path,options={}){return mcpBridgeRequest(path,{...options,...vh2HostOptions(timeline)});}
async function vh2Fetch(timeline,path,options={}){
 const host=vh2HostRecord(timeline),controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),options.timeoutMs||120000);
 const headers={...(options.headers||{})};if(host)headers.Authorization='Bearer '+host.accessToken;
 try{
  const response=await fetch((host?.baseUrl||mcpBridgeBase())+path,{...options,headers,signal:controller.signal});
  if(!response.ok){let detail='';try{detail=(await response.clone().json()).error||'';}catch(_){}const error=Error(detail||'VH2 request failed ('+response.status+').');error.status=response.status;throw error;}
  return response;
 }catch(error){if(controller.signal.aborted)throw Error('The VH2 host timed out.');throw error;}finally{clearTimeout(timeout);}
}
function vh2SetWorldHost(companionId,worldId,hostId){
 const sessions=state.companionTimelines?.[companionId]?.sessions||[];
 for(const session of sessions)if(session.vh2?.worldId===worldId){if(hostId)session.vh2.hostId=hostId;else delete session.vh2.hostId;session.vh2.assetUrls={};}
}
function vh2TimelineForWorld(worldId){
 for(const store of Object.values(state.companionTimelines||{}))for(const timeline of store.sessions||[])if(timeline.vh2?.worldId===worldId||timeline.vh2?.archiveWorldId===worldId)return timeline;
 return null;
}
function vh2RefreshControlsAfterHostChange(companion){
 document.activeElement?.blur();const timeline=getActiveCompanionTimeline(companion.id),controls=document.getElementById('vh2-chat-controls');
 if(timeline&&typeof vhDraftPanels!=='undefined')for(const title of ['Timeline backup & hosting','Cloud hosting & local backup','Private server & recovery'])vhDraftPanels.delete(timeline.id+'|'+title);
 if(controls){const old=[...controls.querySelectorAll(':scope > details')].find(panel=>['Timeline backup & hosting','Cloud hosting & local backup','Private server & recovery'].includes(panel.querySelector(':scope > summary')?.textContent));if(old)old.removeAttribute('data-dirty');controls.dataset.forceHostRefresh='true';}
 vh2RenderControls(companion);
}
// Safe authored fields copied into a new persistent life. Keep this contract in
// exact parity with engine/vh2-profile-fields.json; the contract audit enforces it.
const VH2_PROFILE_TRANSFER_FIELDS=Object.freeze(['age','allowPhotos','photoBehaviorMode','allowVideoClips','allowVoiceNotes','initiativeMode','knownBeforeDays','libidoBaseline','libidoEnabled','desirePattern','sexualInitiative','intimacyBoundaries','alcoholPattern','mindProfile','embodimentProfile','cognitionProfile','lifeWeatherEnabled','location','locationLabel','locationLatitude','locationLongitude','locationMode','occupation','pronouns','sexualConfidence','sexualRiskAppetite','sleepArchetype','socialAccessRules','socialAdultLevel','socialAudience','socialContentTypes','socialCurrency','socialFeedEnabled','socialFeedImages','socialMonetization','socialPhotoRatio','socialPlatform','socialPlayerRole','socialPostFrequency','socialPostingRules','socialSubscriptionPrice','socialThirstTrapLevel','socialWritingStyle','timezone','timezoneOffsetMinutes','videoAudio','videoDuration','videoModel','videoProvider','videoReferencePolicy','videoResolution','videoStyleRules','connectionType','connectionRole','relationshipContext','priorContact','socialWorld','privateLife','routine','playerKnowledge','initialMotive','connectionAuthenticity','startingScenario','openingMode','openingMessage']);
function vh2ConversationQuery(timeline){const id=timeline?.vh2?.conversationPersonaId||timeline?.vh2?.canonicalPersonaId;return id?'&personaId='+encodeURIComponent(id):'';}
const vh2ConversationOpenLocks=new Set();
function vh2CopyLifeOwnership(life,chat){
 // Persona inboxes share one physical life and its current host. In particular,
 // a cloud conversation must never fall through to the local recovery copy.
 for(const key of ['hostId','handoffId','localMirrorRevision','localMirrorSavedAt','localMirrorError','localMirrorAttemptedAt']){
  if(Object.prototype.hasOwnProperty.call(life.vh2,key))chat.vh2[key]=life.vh2[key];
  else delete chat.vh2[key];
 }
 chat.vh2.assetUrls={};
}
async function vh2OpenPersonaConversation(companion,personaId){
 const persona=state.personas.find(p=>p.id===personaId);if(!persona)throw Error('Choose a saved persona.');
 if(vh2ConversationOpenLocks.has(companion.id))throw Error('A conversation is already opening.');
 vh2ConversationOpenLocks.add(companion.id);
 try{
  const store=ensureCompanionTimelineStore(companion.id),current=getActiveCompanionTimeline(companion.id);
  const life=current?.vh2?.worldId?current:store.sessions.find(t=>t.vh2?.worldId);
  if(!life)throw Error('Start this character’s life before opening another conversation.');
  if(current!==life)activateCompanionTimeline(companion.id,life.id);
  const receipt=await vhUiCommand(life,'open_conversation',{personaId,profile:{templateId:persona.id,name:persona.name||'',text:persona.text||''}});
  const id=receipt.conversationPersonaId;
  let chat=store.sessions.find(t=>t.vh2?.worldId===life.vh2.worldId&&((t.vh2.conversationPersonaId||t.vh2.canonicalPersonaId)===id||t.personaId===personaId));
  if(chat?.vh2.conversationDeleted){chat.vh2.conversationDeleted=false;chat.name=persona.name||'Conversation';chat.messages=[];}
  if(!chat){
   chat=normalizeCompanionTimeline({id:'vh_chat_'+crypto.randomUUID(),name:persona.name||'Conversation',personaId,personaPinned:true,messages:[],runtime:captureCompanionRuntime(companion),vh2:{worldId:life.vh2.worldId,conversationPersonaId:id,outbox:[],error:'',running:life.vh2.running}},companion);
   store.sessions.push(chat);
  }
  vh2CopyLifeOwnership(life,chat);await saveVirtualHumansState();
  await vh2Poll(companion,chat,{force:true,throwOnError:true});
  store.sessions=store.sessions.filter(t=>t===chat||!t.vh2?.conversationDeleted);activateCompanionTimeline(companion.id,chat.id);await saveVirtualHumansState();renderCompanionThread();return chat;
 }finally{vh2ConversationOpenLocks.delete(companion.id);}
}
function vh2NewConversationDialog(companion){
 const dialog=document.createElement('dialog');dialog.className='vh-review-dialog vh-conversation-picker';dialog.setAttribute('aria-label','New conversation');
 dialog.innerHTML='<header><h2>Chat as someone else</h2><button type="button" data-close aria-label="Close">×</button></header><p>One continuous life. Each persona has their own conversation and relationship.</p><div data-personas></div><p role="status" aria-live="polite"></p>';
 const list=dialog.querySelector('[data-personas]'),store=ensureCompanionTimelineStore(companion.id),current=getActiveCompanionTimeline(companion.id);
 for(const persona of state.personas){
  const known=store.sessions.find(t=>!t.vh2?.conversationDeleted&&t.vh2?.worldId===current?.vh2?.worldId&&(t.personaId===persona.id||t.vh2?.playerProfile?.templateId===persona.id));
  const button=document.createElement('button');button.type='button';button.className='vh-conversation-option';
  button.textContent=(persona.name||'Unnamed persona')+' · '+(known===current?'Current chat':known?'Open existing chat':'Start chat');
  button.onclick=async()=>{dialog.querySelectorAll('[data-personas] button').forEach(b=>b.disabled=true);dialog.querySelector('[role=status]').textContent='Opening conversation…';try{await vh2OpenPersonaConversation(companion,persona.id);dialog.close();dialog.remove();}catch(error){dialog.querySelector('[role=status]').textContent=error.message;dialog.querySelectorAll('[data-personas] button').forEach(b=>b.disabled=false);}};list.append(button);
 }
 if(!state.personas.length){const p=document.createElement('p');p.textContent='Create a persona first, then choose it here.';list.append(p);}
 const manage=document.createElement('button');manage.type='button';manage.className='btn btn-ghost';manage.textContent='Manage personas';manage.onclick=()=>{dialog.close();dialog.remove();switchView('personas');};list.append(manage);
 dialog.querySelector('[data-close]').onclick=()=>{dialog.close();dialog.remove();};dialog.addEventListener('cancel',()=>dialog.remove());document.body.append(dialog);dialog.showModal();
}
function vh2ConversationActionDialog(companion,action){
 const timeline=getActiveCompanionTimeline(companion.id);if(!timeline?.vh2)return;
 const labels={rename:'Rename chat',clear:'Clear messages',reset:'Reset chat & relationship',delete:'Delete chat'};
 const copy={rename:'Choose a name for this conversation.',clear:'Clear this chat’s messages. Relationship memories and their ongoing life are kept.',reset:'Clear this chat and reset its learned relationship to the authored starting connection. Their ongoing life, public feed and other chats are kept.',delete:'Delete this chat and its messages. Their ongoing life and relationship memories are kept. You can start a new chat with this persona later.'};
 closeCompanionThreadMenu();const dialog=document.createElement('dialog');dialog.className='vh-review-dialog vh-conversation-picker';dialog.setAttribute('aria-label',labels[action]);
 dialog.innerHTML='<form><header><h2></h2><button type="button" data-cancel aria-label="Close">×</button></header><p data-copy></p><label data-name-label>Chat name<input class="form-input" name="chatName" maxlength="100" required></label><p role="status" aria-live="polite"></p><div class="vh-chat-action-buttons"><button type="button" class="btn btn-ghost" data-cancel>Cancel</button><button type="submit" class="btn btn-primary"></button></div></form>';
 dialog.querySelector('h2').textContent=labels[action];dialog.querySelector('[data-copy]').textContent=copy[action];dialog.querySelector('[type=submit]').textContent=labels[action];
 const input=dialog.querySelector('input');input.value=timeline.name;input.disabled=action!=='rename';dialog.querySelector('[data-name-label]').hidden=action!=='rename';
 for(const button of dialog.querySelectorAll('[data-cancel]'))button.onclick=()=>{dialog.close();dialog.remove();};
 dialog.querySelector('form').onsubmit=async event=>{event.preventDefault();const submit=dialog.querySelector('[type=submit]'),status=dialog.querySelector('[role=status]');submit.disabled=true;status.textContent='Saving…';
  try{await vhUiCommand(timeline,'manage_conversation',{action,...(action==='rename'?{name:input.value.trim()}:{})});
   if(action==='delete'){
    const store=ensureCompanionTimelineStore(companion.id),next=store.sessions.find(t=>t!==timeline&&!t.vh2?.conversationDeleted);
    if(next){store.sessions=store.sessions.filter(t=>t!==timeline);activateCompanionTimeline(companion.id,next.id);await vh2Poll(companion,next,{force:true,throwOnError:true});}
    else timeline.name='Choose a persona';
   }
   await saveVirtualHumansState();renderCompanionThread();dialog.close();dialog.remove();showToast(action==='rename'?'Chat renamed.':action==='clear'?'Messages cleared.':action==='reset'?'Chat and relationship reset.':'Chat deleted.','success');
  }catch(error){status.textContent=error.message;submit.disabled=false;}
 };
 dialog.addEventListener('cancel',()=>dialog.remove());document.body.append(dialog);dialog.showModal();if(action==='rename'){input.focus();input.select();}
}
function vh2Linked(companion){return companion&&getActiveCompanionTimeline(companion.id)?.vh2;}
function vh2TextOnly(companion){if(!vh2Linked(companion))return false;showToast('This action is not connected to VH2 yet. Use the chat menu for calls and Life settings for media.','info');return true;}
function vh2TextBudgetSummary(provider){
 if(!provider||provider.stale)return 'Text request usage unavailable. Refresh the connection to check this life.';
 if(provider.configured===false)return 'No text provider is configured for this character. Connect a model before requesting replies.';
 if(provider.textLimitsEnforced!==false)return 'This life is connected to an older VH2 service that may still enforce saved text-request limits. Update the local life service to remove them.';
 const usage=provider.usage||{};
 const dialogue=Number(usage.dialogue??provider.budgets?.dialogue?.used??0);
 const background=Number(usage.background??provider.budgets?.background?.used??0);
 return `Requests recorded today: chat & calls ${dialogue}; background posts & adviser ${background}. Horde Studio has no daily text-request limit. Your model provider may still charge or apply its own limits. Automatic background posts and adviser reviews can incur charges while enabled. Counts reset at midnight UTC.`;
}
async function vh2OpenReplyDetails(companion,timeline=getActiveCompanionTimeline(companion.id)){
 if(!timeline?.vh2)return;
 const d=vhProductDialog('Reply details','Recent dialogue attempts for this life. Token counts are reported by the provider, not estimates. Missing usage is shown as unavailable.');
 const f=d.querySelector('form'),status=d.querySelector(':scope > [role=status]');status.textContent='Loading reply attempts…';
 try{const result=await vh2Request(timeline,'/vh2/dialogue-jobs?worldId='+encodeURIComponent(timeline.vh2.worldId));if(!d.open)return;
  for(const job of result.jobs||[]){const row=document.createElement('details'),title=document.createElement('summary');title.textContent=(job.model||'Offline fixture')+' · '+job.status+' · '+new Date(job.created_at).toLocaleString();row.append(title);
   const usage=document.createElement('p'),u=job.usage;usage.textContent=u&&Object.keys(u).length?'Provider-reported tokens: '+Object.entries({prompt_tokens:'input',completion_tokens:'output',total_tokens:'total',cached_tokens:'cached input',reasoning_tokens:'reasoning'}).filter(([key])=>Number.isInteger(u[key])).map(([key,label])=>label+' '+u[key]).join(' · '):'Token usage unavailable: this attempt has no provider-reported counts.';row.append(usage);
   if(job.reason){const error=document.createElement('p');error.textContent=job.reason;row.append(error);}
   const prompt=document.createElement('details'),heading=document.createElement('summary');heading.textContent='Frozen prompt text (redacted preview)';prompt.append(heading);const note=document.createElement('p');note.textContent='Provider keys, headers and media attachments are omitted.'+(job.promptTruncated?' Preview shortened to 24,000 characters.':'');prompt.append(note);const pre=document.createElement('pre');pre.style.whiteSpace='pre-wrap';pre.style.overflowWrap='anywhere';pre.textContent=(job.promptPreview||[]).map(m=>m.role.toUpperCase()+':\n'+m.content).join('\n\n');prompt.append(pre);row.append(prompt);f.append(row);
  }status.textContent=result.jobs?.length?'Open an attempt to inspect its usage, errors and request text.':'No dialogue attempts recorded for this life.';
 }catch(error){if(d.open)status.textContent=error.message;}
 f.onsubmit=e=>e.preventDefault();
}
async function vh2SyncProvider(companion,options={}){
    const timeline=options.timeline||getActiveCompanionTimeline(companion.id);
    const provider=companionTextProviderId(companion);
    if(!['openrouter','gptproto','nanogpt','nvidia','local'].includes(provider)){
        await vh2Request(timeline,'/vh2/dialogue-provider',{method:'POST',body:{disableScope:'horde:'+companion.id}});
        vh2ProviderSignatures.delete(companion.id+'|'+(timeline?.vh2?.hostId||'local'));
        throw Error('This VH2 text preview needs a supported chat-completions provider. Its previous provider binding has been disabled.');
    }
    const headers=providerAuthHeaders(provider),key=(headers.Authorization||'').replace(/^Bearer\s+/i,'');
    const config={scope:'horde:'+companion.id,baseUrl:providerApiBase(provider),model:companion.model||state.globalSettings.defaultModel,
        apiKey:key,clearKey:true,enabled:providerHasCredentials(provider),maxTokens:Math.min(4096,companionProviderOutputBudget(companion)),
        temperature:Math.max(0,Math.min(2,Number(companion.temperature??.8)))};
    const signature=JSON.stringify(config);
    const signatureKey=companion.id+'|'+(timeline?.vh2?.hostId||'local');
    if(vh2ProviderSignatures.get(signatureKey)!==signature){
        await vh2Request(timeline,'/vh2/dialogue-provider',{method:'POST',body:config});
        vh2ProviderSignatures.set(signatureKey,signature);
    }
    if(!config.enabled)throw Error('Configure this character’s provider in Settings before enabling automatic replies.');
}
const vh2EnqueueLocks=new Map();
async function vh2Enqueue(timeline,type,extra={}){
    const previous=vh2EnqueueLocks.get(timeline.id)||Promise.resolve();
    const current=previous.catch(()=>{}).then(()=>vh2EnqueueOwned(timeline,type,extra));
    vh2EnqueueLocks.set(timeline.id,current);
    try{return await current;}finally{if(vh2EnqueueLocks.get(timeline.id)===current)vh2EnqueueLocks.delete(timeline.id);}
}
async function vh2EnqueueOwned(timeline,type,extra={}){
    timeline.vh2.outbox ||= [];
    const key=crypto.randomUUID();
    if(typeof vhTrackUiCommand==='function')vhTrackUiCommand(key);
    const conversationPersonaId=timeline.vh2.conversationPersonaId||timeline.vh2.canonicalPersonaId;
    timeline.vh2.outbox.push({schemaVersion:1,key,type,...(conversationPersonaId?{conversationPersonaId}:{}),...extra,
        ...(type==='receive_message'?{conversationGeneration:timeline.vh2.conversationGeneration||0}:{})});
    if(type==='receive_message'){
        timeline.messages.push(normalizeCompanionMessage({id:'vh2-pending:'+key,role:'user',type:'text',text:extra.text,timestamp:Date.now(),deliveryState:'sent',awaitingReply:true}));
        globalThis.HordeTinyBrain3?.observe('human', extra.text);
        // Paint the local receipt before IndexedDB clones a large life and
        // transcript. Durability still finishes before the outbox can flush.
        if(getActiveCompanionTimeline()===timeline&&state.view==='companionChat')renderCompanionThread();
    }
    try{await saveVirtualHumansState();}catch(error){
        // A command whose durable enqueue failed must not be sent by a later poll.
        timeline.vh2.outbox=timeline.vh2.outbox.filter(command=>command.key!==key);
        if(type==='receive_message'){
            // Keep the user's text in memory for emergency export, but never
            // present it as delivered or submit an undurable command.
            const pending=timeline.messages.find(message=>message.id==='vh2-pending:'+key);
            if(pending){
                pending.deliveryState='failed';pending.deliveredAt=0;pending.awaitingReply=false;
                if(extra.messageType==='photo'&&typeof extra.attachment==='string')pending.photo=extra.attachment;
                if(extra.messageType==='voice'&&typeof extra.attachment==='string')pending.audio=extra.attachment;
            }
            if(getActiveCompanionTimeline()===timeline&&state.view==='companionChat')renderCompanionThread();
        }
        throw error;
    }
    return key;
}
const vh2FlushLocks=new Map();
async function vh2Flush(timeline){
    const previous=vh2FlushLocks.get(timeline.id)||Promise.resolve();
    const current=previous.catch(()=>{}).then(()=>vh2FlushOwned(timeline));vh2FlushLocks.set(timeline.id,current);
    try{return await current;}finally{if(vh2FlushLocks.get(timeline.id)===current)vh2FlushLocks.delete(timeline.id);}
}
async function vh2FlushOwned(timeline){
    const link=timeline.vh2;
    for(let attempt=0;attempt<8;attempt++){
        // Never submit a command until its enqueue transaction has completed.
        await vh2EnqueueLocks.get(timeline.id)?.catch(()=>{});
        if(!link.outbox?.length)break;
        const body=link.outbox[0];if(!body)break;
        if(body.type!=='create_profile'&&body.expectedRevision===undefined){
            const p=await vh2Request(timeline,'/vh2/projection?worldId='+encodeURIComponent(link.worldId));
            // The command key and payload are already durable. Persisting this
            // transient compare-and-swap revision would clone the entire app a
            // second time on every send; after a crash it is safe to fetch a
            // fresh revision and reuse the same idempotency key.
            body.worldId=link.worldId;body.expectedRevision=p.revision;
        }
        try{
            const receipt=await vh2Request(timeline,'/vh2/command',{method:'POST',body,timeoutMs:30000});
            if(typeof vhUiAcknowledged==='function')vhUiAcknowledged(body.key,receipt);
            link.worldId=receipt.worldId;if(receipt.photoId)link.lastPhotoId=receipt.photoId;if(receipt.checkpointId)link.checkpointId=receipt.checkpointId;link.outbox.shift();await saveVirtualHumansState();
        }catch(error){
            // A received 409 proves this request did not commit. Network failures
            // retain the exact body/key, so the service can return its receipt.
            if(error.status===409&&error.message.startsWith('World changed;')){delete body.expectedRevision;const priorKey=body.key;body.key=crypto.randomUUID();const pendingMessage=timeline.messages.find(m=>m.id==='vh2-pending:'+priorKey);if(pendingMessage)pendingMessage.id='vh2-pending:'+body.key;if(typeof vhUiRetried==='function')vhUiRetried(priorKey,body.key);await saveVirtualHumansState();continue;}
            if(error.status===409&&error.message==='World requires a kernel migration'&&body.type!=='upgrade_kernel'){
                // The rejected command did not commit. Upgrade through the canonical
                // checkpointed path, then retry it at the new revision.
                delete body.expectedRevision;
                const priorKey=body.key;body.key=crypto.randomUUID();const pendingMessage=timeline.messages.find(m=>m.id==='vh2-pending:'+priorKey);if(pendingMessage)pendingMessage.id='vh2-pending:'+body.key;
                if(typeof vhUiRetried==='function')vhUiRetried(priorKey,body.key);
                link.outbox.unshift({schemaVersion:1,key:crypto.randomUUID(),type:'upgrade_kernel'});
                link.error='Updating the timeline engine and creating a backup before saving…';
                await saveVirtualHumansState();continue;
            }
            if(typeof vhUiFailed==='function')vhUiFailed(body.key,error);
            // Terminal validation/conflict responses cannot succeed by replaying the
            // unchanged request. Preserve network/5xx uncertainty for idempotent retry.
            if([400,409].includes(error.status)&&!error.message.includes('kernel migration')){
                link.failedCommands=[...(link.failedCommands||[]),{type:body.type,key:body.key,message:error.message,at:Date.now()}].slice(-20);
                if(body.type==='receive_message'){const pending=timeline.messages.find(m=>m.id==='vh2-pending:'+body.key);if(pending){pending.deliveryState='failed';pending.awaitingReply=false;}}
                link.outbox.shift();await saveVirtualHumansState();
            }
            throw error;
        }
    }
}
async function vh2Poll(companion,timeline=getActiveCompanionTimeline(companion.id),options={}){
    if(!timeline?.vh2||timeline.vh2.importPending)return;
    const prior=vh2PollLocks.get(timeline.id);
    if(prior){
        await prior;
        if(!options.force&&!timeline.vh2.outbox?.length)return;
        return vh2Poll(companion,timeline,options);
    }
    const pending=Promise.resolve().then(()=>vh2PollOwned(companion,timeline,options));
    vh2PollLocks.set(timeline.id,pending);
    try{return await pending;}finally{if(vh2PollLocks.get(timeline.id)===pending)vh2PollLocks.delete(timeline.id);}
}
function vh2ProviderRead(result,previous){
 return result.status==='fulfilled'?{...result.value,stale:false}:{...(previous||{}),stale:true,error:String(result.reason?.message||'Settings unavailable')};
}
function vh2ProjectionMessageSignature(messages){
 let hash=2166136261;const feed=value=>{const text=String(value??'');for(let index=0;index<text.length;index++){hash^=text.charCodeAt(index);hash=Math.imul(hash,16777619);}};
 for(const message of messages||[]){feed(message.id);feed(message.role);feed(message.type);feed(message.timestamp);feed(message.text);feed(message.deliveryState);feed(message.readAt);feed(message.awaitingReply);feed(message.attention?.stage);}
 return `${(messages||[]).length}:${(hash>>>0).toString(36)}`;
}
function vh2NormalizeProjectionMessages(companion,timeline,messages){
 const link=timeline.vh2;
 const normalized=(messages||[]).map(message=>{
  if(message.channel==='call'&&message.role==='user'&&message.text==='[Phone call connected] Say hello naturally.')
   return normalizeCompanionMessage({...message,role:'system',type:'system',text:'Phone call'});
  return {...normalizeCompanionMessage({...message,
  photo:message.assetId&&message.type==='photo'?vh2PhotoAssetUrl(link.worldId,message.assetId,timeline):message.photo,
  audio:message.assetId&&message.type==='voice'?vh2PhotoAssetUrl(link.worldId,message.assetId,timeline):message.audio,
  role:message.role==='assistant'?'companion':message.role,
  deliveryState:message.role==='assistant'?'delivered':message.readAt?'read':'delivered'}),text:message.text};
 });
 const repaired=typeof repairCompanionProtocolLeaks==='function'
  ? repairCompanionProtocolLeaks(normalized,companion.name)
  : normalized;
 return vh2DedupeCanonicalMessages(repaired);
}
function vh2MessageMatchesConversation(message,link){
 const persona=link.conversationPersonaId||link.canonicalPersonaId||'';
 return !persona||!message.playerPersonaId||message.playerPersonaId===persona;
}
function vh2DedupeCanonicalMessages(messages){
 const ids=new Set(),responses=new Set(),result=[];
 for(const message of messages){
  if(!message?.id||ids.has(message.id))continue;
  const sources=vh2ResponseDedupeKey(message);
  if(sources&&responses.has(sources))continue;
  ids.add(message.id);if(sources)responses.add(sources);result.push(message);
 }
 return result;
}
function vh2ResponseDedupeKey(message){
 return message.role==='companion'&&message.sourceMessageIds?.length
  ? message.sourceMessageIds.join(',')+'|'+message.type+'|'+String(message.text||'').trim() : '';
}
function vh2ProjectionTailMatches(timeline,latest,hiddenClipIds){
 const pendingIds=new Set((timeline.vh2.outbox||[]).filter(command=>command.type==='receive_message').map(command=>'vh2-pending:'+command.key));
 const visible=timeline.messages.filter(message=>!hiddenClipIds.has(message.id)
  &&(!message.id.startsWith('vh2-pending:')||pendingIds.has(message.id)||message.deliveryState==='failed')
  &&vh2MessageMatchesConversation(message,timeline.vh2));
 if(latest.length>visible.length)return false;
 const tail=visible.slice(-latest.length);
 return latest.every((message,index)=>tail[index]?.id===message.id
  &&tail[index]?.type===message.type&&tail[index]?.role===message.role
  &&String(tail[index]?.text||'')===String(message.text||''));
}
function vh2ReconcileProjectionMessages(companion,timeline,latest,hiddenClipIds){
 const link=timeline.vh2,pendingIds=new Set((link.outbox||[]).filter(command=>command.type==='receive_message').map(command=>'vh2-pending:'+command.key));
 const latestIds=new Set(latest.map(message=>message.id)),latestResponses=new Set(latest.map(vh2ResponseDedupeKey).filter(Boolean)),retained=[];
 for(const message of timeline.messages){
  if(hiddenClipIds.has(message.id)||latestIds.has(message.id)||latestResponses.has(vh2ResponseDedupeKey(message))||!vh2MessageMatchesConversation(message,link))continue;
  if(message.id.startsWith('vh2-pending:')&&!pendingIds.has(message.id)&&message.deliveryState!=='failed')continue;
  retained.push(message);
 }
 timeline.messages=vh2DedupeCanonicalMessages([...retained,...latest]);
}
function vh2ImageStudioFingerprint(companion){
 const fields={source:companion.imageSource||'provider',model:companion.imageModel||'',tool:companion.mcpImageTool||'',arguments:companion.mcpImageArguments||{},parameters:companion.imageParameters||{},options:companion.imageProviderOptions||{},endpoint:companion.imageProviderTag||''};
 const sorted=x=>Array.isArray(x)?x.map(sorted):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sorted(x[k])])):x;
 return JSON.stringify(sorted(fields));
}
function vh2ImageConfiguration(companion,saved={}){
 const provider=companion.imageSource==='provider'||!companion.imageSource?companionImageProviderId(companion):companion.imageSource;
 if(!['openrouter','gemini','magnific','higgsfield'].includes(provider))throw Error(provider+' does not support background image jobs yet. No fallback provider was selected.');
 const mcp=['magnific','higgsfield'].includes(provider);
 if(mcp&&!companion.mcpImageTool)throw Error('Select an image generation tool for '+provider+' in Photos & Voice.');
 const model=companion.imageModel||(mcp?'provider default':saved.provider===provider?saved.model:'');
 if(!model)throw Error('Select an image model for '+provider+'.');
 const apiKey=provider==='openrouter'?(providerAuthHeaders(provider).Authorization||'').replace(/^Bearer\s+/i,''):'';
 return {scope:'horde:'+companion.id,provider,enabled:saved.enabled===true,tool:mcp?companion.mcpImageTool:'',arguments:mcp?safeJsonClone(companion.mcpImageArguments||{}):{},model,dailyLimit:saved.dailyLimit??100,explicitDailyLimit:saved.explicitDailyLimit??100,maxReferences:saved.maxReferences||10,apiKey,imageParameters:provider==='openrouter'?safeJsonClone(companion.imageParameters||{}):{},imageProviderOptions:provider==='openrouter'?safeJsonClone(companion.imageProviderOptions||{}):{},imageProviderTag:provider==='openrouter'?companion.imageProviderTag||'':'',imageProviderSlug:provider==='openrouter'?saved.imageProviderSlug||'':''};
}
function vh2SupportsDurableImages(companion,timeline=getActiveCompanionTimeline(companion.id)){
 if(['local_image','comfyui'].includes(companion.imageSource))return false;
 const provider=timeline?.vh2?.imageProvider?.provider||((companion.imageSource==='provider'||!companion.imageSource)?companionImageProviderId(companion):companion.imageSource);
 return ['openrouter','gemini','magnific','higgsfield'].includes(provider);
}
async function vh2SyncImageConfiguration(companion,timeline,options={}){
 // The active-life renderer owns queued jobs. A stale Studio draft cannot replace it on retry.
 const saved=timeline.vh2.imageProvider||{};
 if(saved.configured&&!options.fromStudio)return saved;
 const config=vh2ImageConfiguration(companion,saved);
 if(config.provider==='openrouter'&&Object.keys(config.imageProviderOptions).length){const endpoints=await getCompanionImageEndpoints(config.model,false,'openrouter'),endpoint=chooseCompanionImageEndpoint(endpoints,companion,true);config.imageProviderSlug=endpoint?.providerSlug||'';}
 return vh2SaveImageProvider(companion,timeline,config);
}
async function vh2SaveImageProvider(companion,timeline,body){
 const receipt=await vh2Request(timeline,'/vh2/image-provider',{method:'POST',body});
 timeline.vh2.imageProviderSaveEpoch=(timeline.vh2.imageProviderSaveEpoch||0)+1;
 timeline.vh2.imageProvider={...receipt,stale:false};
 // Keep Studio and the autonomous worker on the acknowledged configuration.
 if(receipt.provider!=='gemini'){companion.imageSource=receipt.provider;companion.imageModel=receipt.model==='provider default'?'':receipt.model;companion.mcpImageTool=receipt.tool||'';companion.mcpImageArguments=safeJsonClone(receipt.arguments||{});}
 timeline.vh2.imageStudioFingerprint=vh2ImageStudioFingerprint(companion);
 await saveVirtualHumansState();
 // Wait for any earlier poll, then force a fresh read after the save.
 await vh2Poll(companion,timeline,{force:true});
 return receipt;
}

function readVh2PhotoProvider(companion, timeline) {
    const path = '/vh2/image-provider?scope=' + encodeURIComponent('horde:' + companion.id);
    return timeline?.vh2?.worldId ? vh2Request(timeline, path) : mcpBridgeRequest(path);
}

async function saveVh2PhotoBehavior(companion, timeline, mode) {
    if (timeline?.vh2?.worldId) {
        const command = await vh2Enqueue(timeline, 'configure_expression_profile', { fields: { photoBehaviorMode: mode } });
        await vh2Flush(timeline);
        if (timeline.vh2.outbox.some(entry => entry.key === command)) {
            throw new Error('The photo behavior change is queued. Reconnect to finish saving it.');
        }
    }
    companion.photoBehaviorMode = mode;
    await saveVirtualHumansState();
}

const vh2PhotoSettingsLoads = new WeakMap();

async function loadCompanionVh2PhotoSettings(companion) {
    const daily = document.getElementById('cs-vh2-photo-daily-limit');
    const explicit = document.getElementById('cs-vh2-explicit-photo-daily-limit');
    const mode = document.getElementById('cs-vh2-photo-behaviour');
    const status = document.getElementById('cs-vh2-photo-budget-status');
    const button = document.getElementById('cs-vh2-photo-settings-save');
    if (button.disabled) return;
    const timeline = getActiveCompanionTimeline(companion.id);
    const context = JSON.stringify([companion.id, timeline?.id, timeline?.vh2?.hostId]);
    if (daily.dataset.context !== context) {
        daily.dataset.context = context;
        daily.value = explicit.value = 100;
        mode.value = companion.photoBehaviorMode || 'natural';
    }
    const initialDaily = daily.value, initialExplicit = explicit.value;
    const request = readVh2PhotoProvider(companion, timeline);
    vh2PhotoSettingsLoads.set(button, request);
    const current = () => state.editingCompanionId === companion.id
        && getActiveCompanionTimeline(companion.id) === timeline
        && vh2PhotoSettingsLoads.get(button) === request;
    status.textContent = 'Loading saved photo settings…';
    try {
        const saved = await request;
        if (!current()) return;
        if (daily.value === initialDaily) daily.value = saved.dailyLimit ?? 100;
        if (explicit.value === initialExplicit) explicit.value = saved.explicitDailyLimit ?? 100;
        status.textContent = saved.configured
            ? 'Saved values. ' + vh2ImageBudgetText(saved)
            : 'Choose a supported VH2 image provider and model to save allowances.';
    } catch (error) {
        if (current()) status.textContent = 'Could not load photo settings. ' + error.message;
    }
}

async function saveCompanionVh2PhotoSettings() {
    const companion = getCompanion(state.editingCompanionId);
    const button = document.getElementById('cs-vh2-photo-settings-save');
    if (!companion || button.disabled) return;
    const status = document.getElementById('cs-vh2-photo-budget-status');
    const timeline = getActiveCompanionTimeline(companion.id);
    const dailyLimit = Number(document.getElementById('cs-vh2-photo-daily-limit').value);
    const explicitDailyLimit = Number(document.getElementById('cs-vh2-explicit-photo-daily-limit').value);
    const mode = document.getElementById('cs-vh2-photo-behaviour').value;
    if (![dailyLimit, explicitDailyLimit].every(limit => Number.isInteger(limit) && limit >= 1 && limit <= 100)) {
        status.textContent = 'Enter whole-number limits from 1 to 100.';
        return;
    }
    vh2PhotoSettingsLoads.delete(button);
    button.disabled = true;
    status.textContent = 'Saving photo settings…';
    const current = () => state.editingCompanionId === companion.id && getActiveCompanionTimeline(companion.id) === timeline;
    try {
        const saved = await readVh2PhotoProvider(companion, timeline);
        const provider = saved.configured ? saved : vh2ImageConfiguration(companion, saved);
        const body = {
            scope: 'horde:' + companion.id, provider: provider.provider, tool: provider.tool || '',
            arguments: safeJsonClone(provider.arguments || {}), model: provider.model || 'provider default',
            enabled: provider.enabled === true, dailyLimit, explicitDailyLimit,
            maxReferences: provider.maxReferences ?? 10, apiKey: saved.configured ? '' : provider.apiKey || '',
            imageParameters: provider.imageParameters || {}, imageProviderOptions: provider.imageProviderOptions || {},
            imageProviderTag: provider.imageProviderTag || '', imageProviderSlug: provider.imageProviderSlug || ''
        };
        const options = { method: 'POST', body };
        const receipt = timeline?.vh2?.worldId
            ? await vh2Request(timeline, '/vh2/image-provider', options)
            : await mcpBridgeRequest('/vh2/image-provider', options);
        if (timeline?.vh2) {
            timeline.vh2.imageProviderSaveEpoch = (timeline.vh2.imageProviderSaveEpoch || 0) + 1;
            timeline.vh2.imageProvider = { ...receipt, stale: false };
        }
        await saveVh2PhotoBehavior(companion, timeline, mode);
        if (current()) status.textContent = 'Saved. ' + vh2ImageBudgetText(receipt);
    } catch (error) {
        if (current()) status.textContent = 'Could not save photo settings. ' + error.message;
    } finally {
        button.disabled = false;
        if (!current() && state.view === 'companionStudio') {
            const next = getCompanion(state.editingCompanionId);
            if (next) void loadCompanionVh2PhotoSettings(next);
        }
    }
}

// A refresh can finish after the player switched lives. Resolve media against
// the requested life, even if another life uses the same starter clip ID.
function vh2ProjectClips(companion, timeline, clips) {
    const local = new Map();
    const life = timeline.vh2.worldId;
    for (const session of state.companionTimelines?.[companion.id]?.sessions || []) {
        if (session.vh2?.worldId !== life) continue;
        for (const job of session.runtime?.videoJobs || []) {
            if (job.status === 'ready' && (job.assetId || job.outputUrl || job.bundledSrc) && !job.deletedAt)
                local.set(job.id, job);
        }
    }
    const current = getActiveCompanionTimeline(companion.id) === timeline
        ? companion.videoJobs : timeline.runtime?.videoJobs;
    for (const job of current || []) {
        if (!local.has(job.id) || job.deletedAt || job.status === 'ready') local.set(job.id, job);
    }
    for (const job of clips) {
        const prior = local.get(job.id) || companion.startingVideoClips?.find(seed => seed.id === job.id);
        const stored = !job.deletedAt && ['draft', 'ready'].includes(job.status) && prior?.status === 'ready'
            && (prior.assetId || prior.bundledSrc || prior.outputUrl);
        local.set(job.id, normalizeCompanionVideoJob({ ...prior, ...job,
            ...(stored ? { status: 'ready', assetId: prior.assetId, outputUrl: prior.outputUrl,
                bundledSrc: prior.bundledSrc } : {}) }));
    }
    return [...local.values()];
}

async function vh2PollOwned(companion,timeline,options={}){
    let changed=false;
    try{
        // Read-only callers (exports, diagnostics) must never submit a queued
        // life command or rewrite provider configuration as a side effect.
        // They still refresh the authoritative projection and media tickets.
        let providerError=timeline.vh2?.error||'';
        if(!options.readOnly){
            providerError='';
            try{await vh2SyncProvider(companion,{timeline});}catch(error){providerError=error.message;}
            await vh2Flush(timeline);
        }
        const link=timeline.vh2;
        if(!link.worldId)return;
        const projection=await vh2Request(timeline,'/vh2/projection?worldId='+encodeURIComponent(link.worldId)+vh2ConversationQuery(timeline));
        if(link.hostId)vh2ScheduleLocalMirror(timeline,projection.revision);
        link.conversations=projection.conversations||[];
        link.conversationPersonaId=projection.state.communication.personaId;
        if(projection.worldId&&projection.worldId!==link.worldId){link.worldId=projection.worldId;link.revision=projection.revision;changed=true;}
        const imageReadEpoch=link.imageProviderSaveEpoch||0;
        const light=options.lightweight;
        const optional=light
            ? (light==='jobs'?await Promise.allSettled([vh2Request(timeline,'/vh2/provider-jobs?worldId='+encodeURIComponent(link.worldId))]):[])
            : await Promise.allSettled([vh2Request(timeline,'/vh2/provider-jobs?worldId='+encodeURIComponent(link.worldId)),vh2Request(timeline,'/vh2/image-provider?scope='+encodeURIComponent('horde:'+companion.id)),vh2Request(timeline,'/vh2/flight-provider?scope='+encodeURIComponent('horde:'+companion.id)),vh2Request(timeline,'/vh2/dialogue-provider?scope='+encodeURIComponent('horde:'+companion.id)),vh2Request(timeline,'/vh2/status')]);
        const workerStatus=optional[0]?.status==='fulfilled'?optional[0].value:{jobs:link.providerJobs||[]};
        const imageProvider=light?link.imageProvider:imageReadEpoch!==(link.imageProviderSaveEpoch||0)?link.imageProvider:vh2ProviderRead(optional[1],link.imageProvider);
        const flightProvider=light?link.flightProvider:vh2ProviderRead(optional[2],link.flightProvider);
        const textProvider=light?link.textProvider:vh2ProviderRead(optional[3],link.textProvider);
        const rawServiceStatus=!light&&optional[4].status==='fulfilled'?optional[4].value:null;
        const serviceStatus=rawServiceStatus?{dialogueError:rawServiceStatus.dialogueError||'',lastError:rawServiceStatus.lastError||'',worldError:(rawServiceStatus.worlds||[]).find(world=>world.worldId===link.worldId)?.error||''}:(link.serviceStatus||{});
        if(Number.isFinite(rawServiceStatus?.serverNow)){link.serverNow=rawServiceStatus.serverNow;link.serverNowSyncedAt=Date.now();}
        if(!light)link.optionalProviderErrors=optional.map((result,index)=>result.status==='rejected'?{capability:['Background jobs','Background images','Flights','Text usage','Local reply worker'][index],message:String(result.reason?.message||'Unavailable')}:null).filter(Boolean);
        const workerSignature=JSON.stringify([workerStatus,imageProvider,flightProvider,textProvider,serviceStatus]);
        link.lastSyncedAt=Date.now();if(!light)link.lastFullSyncedAt=link.lastSyncedAt;link.imageStudioFingerprint??=vh2ImageStudioFingerprint(companion);
        const s=projection.state,c=s.truth.companion;link.runtimeReboot=s.runtimeReboot||null;link.currentAge=companionCurrentAge(c);link.calendarAges=c.vh2Calendar?.ages||{};
        await vh2EnsureAssetUrls(timeline,[...(s.communication.messages||[]).map(m=>m.assetId),...(s.photos||[]).map(p=>p.assetId),...(c.vh2Assets?.entries||[]).map(entry=>entry.assetId)]);
        const hiddenClipIds=new Set(s.hiddenClipMessageIds||[]);
        const latest=vh2NormalizeProjectionMessages(companion,timeline,s.communication.messages);
        const projectionMessageSignature=vh2ProjectionMessageSignature(s.communication.messages);
        const projectionMessagesCurrent=link.messageMergeVersion===2
            &&link.projectionMessageSignature===projectionMessageSignature
            &&vh2ProjectionTailMatches(timeline,latest,hiddenClipIds);
        link.clips=s.clips||[];link.conversationDeleted=!!s.communication.deletedAt;
        if(s.communication.name)timeline.name=s.communication.name;
        if(link.conversationGeneration!==(s.communication.generation||0)){
            if((s.communication.generation||0)>0)timeline.messages=[];
            link.conversationGeneration=s.communication.generation||0;link.transcriptBefore=undefined;
        }
        link.contactRelationship={role:c.connectionType||'stranger',context:c.relationshipContext||'',knownBeforeDays:c.knownBeforeDays||0};
        if(link.revision===projection.revision&&link.error===providerError&&link.requiresMigration===!!projection.requiresMigration&&link.workerSignature===workerSignature&&projectionMessagesCurrent)return;
        link.workerSignature=workerSignature;link.providerJobs=workerStatus.jobs;link.imageProvider=imageProvider;link.flightProvider=flightProvider;link.textProvider=textProvider;link.serviceStatus=serviceStatus;link.dialogueError=serviceStatus.dialogueError||'';link.imageStudioFingerprint??=vh2ImageStudioFingerprint(companion);
        const clips = s.clips && vh2ProjectClips(companion, timeline, s.clips);
        changed=true;link.requiresMigration=!!projection.requiresMigration;link.psychology=s.truth.companion.vh2Psychology?.policy;link.conversationAppraisal=c.vh2Psychology?.conversationPolicy;link.relationshipLearning=c.vh2Psychology?.relationshipPolicy;link.checkIns=c.vh2Psychology?.checkIns||[];link.photos=s.photos||[];link.socialPosts=s.social?.posts||[];link.socialSettings={enabled:c.socialFeedEnabled,frequency:c.socialPostFrequency,audience:c.socialAudience};link.clipSettings={enabled:c.allowVideoClips};link.error=providerError;link.revision=projection.revision;link.running=s.running;link.autoReplies=!!s.integration?.autoReplies;
        link.institutions=c.vh2Institutions;link.schedule=c.lifeProfile.weeklySchedule;link.exploration=c.vh2Exploration;link.signals=c.vh2Signals;link.bible=c.vh2Assets;link.entityId=c.id;
        link.referencePlan=c.vh2ReferencePlan||[];link.executableSetup={institutions:safeJsonClone(c.vh2Institutions?.rules||[]),routes:(c.lifeProfile.travelLegs||[]).filter(r=>!r.geometry).slice(0,100).map(r=>({from:r.from,to:r.to,mode:r.mode,minutes:r.minutes,cost:r.cost||0})),finance:{...c.vh2Finance?.policy,currency:c.vh2Gifts?.currency||'USD'},exploration:c.vh2Exploration?.policy,sleepPolicy:c.lifeProfile.sleepPolicy,breakPolicy:c.lifeProfile.breakPolicy,peopleLives:Object.values(c.vh2People?.actors||{}).map(a=>({personId:a.id,policy:a.policy,commitments:(c.lifeProfile.world.people||[]).filter(p=>p.personId===a.id).map((p,i)=>({...VHWorldEngine.calendarFields(p),id:p.id||('commitment_'+a.id+'_'+i),placeId:p.placeId,days:p.days,start:p.start,end:p.end,activity:p.activity||'Commitment',flexibility:p.flexibility||'hard'}))})),rooms:(c.vh2Visual?.zones||[]).map(z=>({id:z.id,placeId:z.placeId,label:z.label,description:z.description})),referencePlan:c.vh2ReferencePlan||[]};Object.assign(link.executableSetup,{...(c.personalPreferences?{personalPreferences:Object.fromEntries(['interests','aversions','boundaries','affectionStyle','contextNotes','openness','privacyPreference','initiative','restraint'].map(k=>[k,c.personalPreferences[k]]))}:{}),possessions:(c.lifeProfile.world.items||[]).filter(i=>i.owned!==false&&['object','food','top','bottom','dress','outerwear','underwear','shoes','accessory'].includes(i.category)).map(i=>({...Object.fromEntries(['id','name','category','tags'].filter(k=>i[k]!==undefined).map(k=>[k,safeJsonClone(i[k])])),description:i.referenceDescription||i.description||i.name})),expression:typeof vhExpressionFields==='function'?vhExpressionFields(c):{},autonomy:{enabled:!!c.vh2Geography?.enabled,spontaneousExpression:!!c.vh2Agency?.policy?.enabled,socialPosting:c.socialFeedEnabled===true,liveWeather:c.lifeWeatherEnabled===true},socialPolicy:{...c.vh2SocialSetup,encountersEnabled:!!c.vh2People?.network?.enabled,groupPlansEnabled:!!c.vh2People?.network?.policy?.groupPlansEnabled,introductionsEnabled:!!c.vh2Population?.enabled,dispositions:safeJsonClone(c.vh2People?.network?.dispositions||{})},geography:{enabled:!!c.vh2Geography?.enabled,maxTravelMinutes:c.vh2Geography?.maxTravelMinutes||60,places:Object.entries(c.vh2Geography?.places||{}).filter(([placeId])=>c.lifeProfile.places.some(p=>p.id===placeId)).map(([placeId,p])=>({placeId,...safeJsonClone(p)}))},population:{enabled:!!c.vh2Population?.enabled,openness:c.vh2Population?.openness??50,residents:(c.vh2Population?.residents||[]).map(r=>Object.fromEntries(['id','name','sharedDescription','placeId','days','start','end','openness','homePlaceId','initialPlaceId','age','personality'].filter(k=>r[k]!==undefined).map(k=>[k,safeJsonClone(r[k])]))),...(c.vh2Population?.fictional?{fictional:safeJsonClone(c.vh2Population.fictional)}:{})},socialPlanPolicy:safeJsonClone(c.vh2Plans?.policy||{}),socialPrivateVisitPermissions:safeJsonClone(c.vh2Plans?.privateVisitPermissions||[]),storyPolicy:safeJsonClone(c.vh2Story?.policy||{intensity:0,social:50,novelty:50,complications:20,recoveryHours:18}),healthPolicy:safeJsonClone(c.vh2Health?.policy||{}),psychologyPolicy:safeJsonClone(c.vh2Psychology?.policy||{}),relationshipPolicy:safeJsonClone(c.vh2Psychology?.relationshipPolicy||{})});link.story=c.vh2Story;link.health=c.vh2Health;link.socialPlanPolicy=c.vh2Plans?.policy;link.setupVersion=c.vh2SetupVersion||0;link.setupProfile=c.lifeProfile;link.routeLegs=c.lifeProfile.travelLegs||[];link.currentOutfit=c.lifeRuntime.world.outfit;link.journey=c.lifeRuntime.world.journey;link.commerce=c.vh2Commerce;link.legacyPresets=c.lifeProfile.wardrobe;link.visual=c.vh2Visual;link.geography=c.vh2Geography;link.legacyHistory=s.legacyHistory?{digest:s.legacyHistory.digest,sessionId:s.legacyHistory.sessionId,sourceName:s.legacyHistory.sourceName,count:s.legacyHistory.messages.length}:null;link.canonicalPersonaId=s.communication.personaId;link.personalPreferences=c.personalPreferences||{};link.playerProfile=s.communication.playerProfile||null;link.episodes=c.vh2Episodes;link.transportServices=c.vh2Transport?.services||[];link.finance=c.vh2Finance;link.closet=c.vh2Closet;link.travel=c.vh2Travel;link.travelPlaces=c.lifeProfile.places;
        link.gifts={trust:c.relationshipDynamics?.trust??c.mood?.relationship??0,balance:c.lifeRuntime.world.balance,policy:c.lifeProfile.world.gifts,currency:c.vh2Gifts?.currency||"USD",items:c.lifeProfile.world.items,records:c.lifeRuntime.world.gifts,inventory:c.lifeRuntime.world.inventory,cashConsent:c.lifeRuntime.world.cashConsent,mailConsent:c.lifeRuntime.world.mailConsent,playerBalance:c.lifeRuntime.world.playerBalance};link.socialBonds=c.vh2SocialBonds;link.people=c.vh2People;link.population=c.vh2Population;link.knownPeople=c.lifeProfile.socialCircle;link.npcTravel=c.vh2NpcTravel;link.worldData=s.worldData||{};link.agencyPaused=!!c.vh2AutonomyPaused;link.agency=c.vh2Agency;link.plans=c.vh2Plans?.plans||[];link.presence=c.vh2Presence;link.present=s.truth.present;link.simAt=s.simAt;link.replyJob=s.communication.replyJob||null;link.call=s.communication.call||null;link.callMessages=s.communication.messages.filter(m=>m.channel==='call');
        timeline.runtime=captureCompanionRuntime(c);
        // Clip jobs belong to the service state, outside truth.companion.
        // Do not let the legacy runtime restore erase the just-loaded queue.
        if(clips)timeline.runtime.videoJobs=clips;
        vh2ReconcileProjectionMessages(companion,timeline,latest,hiddenClipIds);
        link.messageMergeVersion=2;link.projectionMessageSignature=projectionMessageSignature;
        if(getActiveCompanionTimeline(companion.id)===timeline){
            applyCompanionRuntime(companion,timeline.runtime);state.companionThreads[companion.id]=timeline.messages;
        }
        await saveVirtualHumansState();
    }catch(error){if(timeline.vh2.error!==error.message){changed=true;timeline.vh2.error=error.message;await saveVirtualHumansState();}if(options.throwOnError)throw error;}
    finally{if(changed&&state.activeCompanionId===companion.id&&getActiveCompanionTimeline(companion.id)===timeline&&state.view==='companionChat')renderCompanionThread();if(changed&&state.activeCompanionId===companion.id&&getActiveCompanionTimeline(companion.id)===timeline&&state.view==='vhWorkspace'&&typeof vhRenderWorkspace==='function')vhRenderWorkspace();}
}
async function vh2CreateTimeline(companion){
    if(!companion||companionTimelineBusy(companion))return;
    const existing=ensureCompanionTimelineStore(companion.id).sessions.find(t=>t.vh2?.worldId);
    if(existing){activateCompanionTimeline(companion.id,existing.id);await vh2Poll(companion,existing,{force:true,throwOnError:true});if(existing.vh2.starterProfilePending)await vh2ImportStarterProfile(companion);return existing;}
    const age=Number(companion.age);
    if(!Number.isFinite(age)||age<18||age>120)throw Error('Set an explicit adult age from 18 to 120 in Edit human before starting this life.');
    await vh2SyncProvider(companion);
    const old=getActiveCompanionTimeline(companion.id),personaId=old.personaId||('player:'+companion.id);
    const timeline=old&&!old.vh2&&!old.messages.length?old:createCompanionTimeline(companion,{name:'Conversation'});
    if(timeline===old){timeline.runtime=freshCompanionRuntime(companion);applyCompanionRuntime(companion,timeline.runtime);}
    timeline.name=state.personas.find(p=>p.id===old.personaId)?.name||'Conversation';
    timeline.personaId=old.personaId;timeline.profileOverrides=safeJsonClone(old.profileOverrides);
    timeline.vh2={worldId:'',outbox:[],error:'',running:false,starterProfilePending:true};
    const profile={lifeProfile:safeJsonClone(companion.lifeProfile)};
    for(const place of profile.lifeProfile.places||[])delete place.photo;
    for(const item of profile.lifeProfile.world?.items||[])delete item.photo;
    for(const k of [...VH2_PROFILE_TRANSFER_FIELDS,'appearance','photoStyle','photoDirection','personality','behaviorExamples','description','backstory','chatStyle','textingStyle','conversationStyle','chatExamples','chatAvoid','chatLength','values','contradictions','vulnerabilities','relationshipStyle','habits','moodBaseline','startingRelationship','regulationProfile','conflictRecovery','emotionExpression','ruminationStyle','reactionTiming','emotionalGranularity'])if(companion[k]!==undefined)profile[k]=safeJsonClone(companion[k]);
    await vh2Enqueue(timeline,'create_profile',{name:companion.name.slice(0,80),profile,personaId,companionId:companion.id,providerScope:'horde:'+companion.id,deferAdvance:true,deferOpening:true});
    const setup={...(companion.lifeSetupPolicies||{}),...(companion.lifeStyleProfiles?.length?{styleProfiles:companion.lifeStyleProfiles}:{})};const savedRooms=old.vh2?.visual?.zones||[];if(savedRooms.length){const rooms=new Map((setup.rooms||[]).map(r=>[r.id,r]));for(const r of savedRooms)if(profile.lifeProfile.places.some(p=>p.id===r.placeId))rooms.set(r.id,{id:r.id,placeId:r.placeId,label:r.label,description:r.description});setup.rooms=[...rooms.values()];}if(Object.keys(setup).length)await vh2Enqueue(timeline,'apply_life_proposal',{version:2,baseSetupVersion:0,proposal:setup});
    const chosen=state.personas.find(p=>p.id===timeline.personaId);
    await vh2Enqueue(timeline,'configure_player_profile',{profile:{templateId:chosen?.id||'',name:chosen?.name||'',text:timeline.profileOverrides?.[timeline.personaId]??chosen?.text??''}});
    if(companion.openingMode==='vh_first'&&String(companion.openingMessage||'').trim())await vh2Enqueue(timeline,'configure_expression_profile',{fields:{openingMode:'vh_first',openingMessage:companion.openingMessage}});
    await vh2Enqueue(timeline,'configure_auto_replies',{enabled:true});
    await vh2Enqueue(timeline,'set_running',{running:true});
    renderCompanionThread();await vh2Poll(companion,timeline,{force:true,throwOnError:true});
    await vh2ImportStarterProfile(companion);
}
function vh2RenderControls(companion){
    // Diagnostics belong in Life status, not between the transcript and composer.
    // Clean up a panel left by an earlier in-page render as well.
    document.getElementById('vh-text-budget-notice')?.remove();
    if(typeof vhRenderSystemStatus==='function')vhRenderSystemStatus(companion);
    // These controls live exclusively inside Live Human. Building the entire
    // workspace during every chat render made long conversations and ordinary
    // navigation pay for dozens of hidden panels.
    if(state.view!=='vhWorkspace')return;
    const host=document.getElementById('vh2-chat-controls');if(!host)return;
    const timeline=getActiveCompanionTimeline(companion.id),link=timeline?.vh2;
    const forceHostRefresh=host.dataset.forceHostRefresh==='true';delete host.dataset.forceHostRefresh;
    if(!forceHostRefresh&&host.dataset.controlTimeline===timeline?.id&&host.contains?.(document.activeElement)&&document.activeElement?.matches?.('input, textarea, select'))return;
    const controlSignature=JSON.stringify([timeline?.id||'',link?.revision??'',link?.running??'',link?.autoReplies??'',link?.error||'',link?.dialogueError||'',link?.requiresMigration||false,link?.workerSignature||'',link?.replyJob?.id||'',link?.replyJob?.status||'',link?.replyJob?.reason||'',link?.transcriptBefore??'',link?.hostId||'',link?.localMirrorRevision||0,link?.localMirrorSavedAt||0,link?.localMirrorError||'',vh2PhotoLocks.has(timeline?.id)]);
    if(!forceHostRefresh&&host.dataset.controlSignature===controlSignature&&host.children.length){
        // The expensive control tree can stay cached, but the Life Overview
        // clock must still move as wall time and the service projection change.
        if(typeof vhWorkspaceSection!=='undefined'&&vhWorkspaceSection==='overview'
            &&typeof vhOverviewClockSignature==='function'&&typeof vhArrangeWorkspace==='function'
            &&host.dataset.overviewClockSignature!==vhOverviewClockSignature(timeline))vhArrangeWorkspace(companion,timeline);
        return;
    }
    const expanded=host.dataset.controlTimeline===timeline?.id?new Set([...host.querySelectorAll('details[open]')].map(d=>d.querySelector(':scope > summary')?.textContent)):new Set();
    if(typeof vhRememberPanels==='function')vhRememberPanels(host);
    host.dataset.controlTimeline=timeline?.id||'';
    for(const id of ['companion-fork-timeline-btn','cc-real-time-life','cc-reply-delays','cc-allow-no-reply','cc-silence-consequences','cc-reply-bursts']){const control=document.getElementById(id);if(control)control.disabled=!!link;}
    if(link){const reroll=document.getElementById('companion-reroll-btn');if(reroll)reroll.disabled=true;}
    const replySummary=link&&(link.error||link.dialogueError||link.replyJob?.reason||(link.replyJob?`Reply: ${link.replyJob.status}`:link.autoReplies===false?'Automatic replies are off. Messages remain saved after attention becomes available.':'Replies follow attention.'));
    host.innerHTML=link?`<strong>VH2 timeline · ${link.running?'Life running':'Life paused'}</strong><p class="form-hint">${escapeHTML(replySummary)}</p><button type="button" class="tool-btn" data-vh2-pause>${link.running?'Pause life':'Resume life'}</button><button type="button" class="tool-btn" data-vh2-refresh>Refresh / retry connection</button>${link.replyJob?.status==='unknown'?'<button type="button" class="tool-btn" data-vh2-ack>Acknowledge uncertain submission (no retry)</button>':''}${['failed','abandoned','superseded'].includes(link.replyJob?.status)?'<button type="button" class="tool-btn" data-vh2-retry>Retry reply using configured model</button>':''}<p class="form-hint">Profile snapshot. Text, photo gallery, simulated posts and shared plans use this timeline. Calls share the life transcript and attention. Timeline rewinds are not supported here yet. Your profile is configurable per chat. Gifts use the service-owned controls below. Previous data is retained for export and migration. Uses the character model. Review text usage in chat; provider charges and rate limits still apply.</p>`:
        '<button type="button" class="tool-btn" data-vh2-create>Start VH2 text timeline (experimental)</button><p class="form-hint">Creates a fresh life from this profile; preserves this timeline. Automatic replies use your selected model and provider credits while the local service runs. Horde Studio does not impose a daily text-request limit; provider charges and rate limits still apply.</p>';
    vh2RenderBackupControls(host,companion,timeline);
    if(link){vh2ExtendedTravelControls(host,companion,timeline);vh2ReferenceStudyControls(host,companion,timeline);}
    if(link){
        const history=document.createElement('button');history.type='button';history.className='tool-btn';history.textContent='Load earlier messages';history.disabled=link.transcriptBefore===null;
        history.onclick=async()=>{history.disabled=true;try{await vh2LoadHistory(companion,timeline);}catch(error){showToast(error.message,'error');}finally{vh2RenderControls(companion);}};host.append(history);
        if(link.requiresMigration){
            const upgrade=document.createElement('button');upgrade.type='button';upgrade.className='tool-btn';upgrade.textContent='Upgrade timeline engine (creates backup)';
            upgrade.onclick=async()=>{link.outbox.unshift({schemaVersion:1,key:crypto.randomUUID(),type:'upgrade_kernel'});await saveVirtualHumansState();await vh2Poll(companion,timeline);};host.prepend(upgrade);
        }
        {
            const panel=document.createElement('details');panel.innerHTML='<summary>Photo capture preview</summary><p class="form-hint">First review a frozen moment and its references. Capturing the moment makes no provider call. Generation uses your configured provider and credits; you choose when to submit.</p>';
            const scene=document.createElement('input');scene.className='form-input';scene.placeholder='Expression or framing, e.g. a relaxed close-up';scene.maxLength=600;scene.dataset.vh2PhotoScene='';panel.append(scene);
            const mode=document.createElement('select');mode.className='form-input';mode.innerHTML='<option value="personal_photograph">Personal photograph</option><option value="front_camera_selfie">Front camera selfie</option><option value="mirror_selfie">Mirror selfie</option>';panel.append(mode);
            const destination=document.createElement('select');destination.className='form-input';destination.innerHTML='<option value="private_chat">Send in private chat</option><option value="gallery">Keep in gallery (do not send or post)</option>';panel.append(destination);
            const button=document.createElement('button');button.type='button';button.className='tool-btn';button.textContent='Review current moment';button.disabled=vh2PhotoLocks.has(timeline.id);
            button.onclick=async()=>{if(!scene.value.trim())return showToast('Describe the photo framing first.','info');button.disabled=true;try{await vhUiCommand(timeline,'capture_photo',{scene:scene.value,captureType:mode.value,destination:destination.value});await vhOpenPhotoReview(companion,timeline,timeline.vh2.lastPhotoId);}catch(error){showToast(error.message,'error');}finally{button.disabled=false;vh2RenderControls(companion);}};panel.append(button);
            for(const photo of [...(link.photos||[]).filter(p=>['captured','submitted'].includes(p.status)),...(link.photos||[]).filter(p=>!['captured','submitted'].includes(p.status)).slice(-5)].sort((a,b)=>b.at-a.at)){
                const row=document.createElement('p');row.className='form-hint';row.textContent=`${photo.status} · ${photo.scene}`;
                if(photo.status==='captured'&&!vh2PhotoLocks.has(timeline.id)){
                    const render=document.createElement('button');render.type='button';render.className='tool-btn';render.textContent='Render saved moment';render.onclick=async()=>{render.disabled=true;try{await vhOpenPhotoReview(companion,timeline,photo.id);}catch(error){showToast(error.message,'error');}finally{vh2RenderControls(companion);}};row.append(render);
                    if(link.imageProvider?.enabled){const background=document.createElement('button');background.type='button';background.className='tool-btn';background.textContent='Render in background';background.onclick=async()=>{background.disabled=true;try{await vhUiCommand(timeline,'queue_photo_render',{photoId:photo.id});}catch(error){showToast(error.message,'error');}};row.append(background);}
                }
                if(['captured','submitted'].includes(photo.status)&&!vh2PhotoLocks.has(timeline.id)){
                    const abandon=document.createElement('button');abandon.type='button';abandon.className='tool-btn';abandon.textContent='Abandon capture (does not cancel provider billing)';abandon.onclick=async()=>{await vh2Enqueue(timeline,'abandon_photo',{photoId:photo.id});await vh2Poll(companion,timeline);};row.append(abandon);
                }panel.append(row);
            }host.append(panel);
        }
        {
            const panel=document.createElement('details');panel.innerHTML='<summary>Shared plans</summary><p class="form-hint">Propose a plan with someone in this profile. They can decline or leave it unanswered. Accepted plans use executable activities and existing travel; attendance is not guaranteed. Each participant checks their own needs, availability and route.</p>';
            const form=document.createElement('form');form.className='form-group';
            const person=document.createElement('select');person.className='form-input';person.setAttribute('aria-label','Plan participant');
            for(const p of link.knownPeople||companion.lifeProfile.socialCircle||[]){const option=document.createElement('option');option.value=p.id;option.textContent=p.name;person.append(option);}
            const place=document.createElement('select');place.className='form-input';place.setAttribute('aria-label','Plan location');
            for(const p of link.travelPlaces||[]){const option=document.createElement('option');option.value=p.id;option.textContent=p.label;place.append(option);}
            const label=document.createElement('input');label.className='form-input';label.required=true;label.maxLength=160;label.placeholder='Plan, e.g. catch up over coffee';label.setAttribute('aria-label','Shared plan description');
            const fields={};for(const [key,title,value,min,max] of [['delay','Starts in simulated minutes',30,1,10000],['window','Available window in minutes',30,1,240],['duration','Time together in minutes',10,1,120]]){const row=document.createElement('label');row.textContent=title;const input=document.createElement('input');input.className='form-input';input.type='number';input.required=true;input.min=min;input.max=max;input.step=1;input.value=value;fields[key]=input;row.append(input);form.append(row);}
            const send=document.createElement('button');send.type='submit';send.className='tool-btn';send.textContent='Propose shared plan';send.disabled=!person.options.length;form.prepend(person,place,label);form.append(send);
            form.onsubmit=async e=>{e.preventDefault();send.disabled=true;try{const startsAt=link.simAt+Number(fields.delay.value)*60000;await vhUiCommand(timeline,'propose_plan',{personId:person.value,placeId:place.value,label:label.value,startsAt,endsAt:startsAt+Number(fields.window.value)*60000,durationMinutes:Number(fields.duration.value)});}catch(error){showToast(error.message,'error');}finally{send.disabled=false;}};panel.append(form);
            for(const p of (link.plans||[]).slice(-10).reverse()){const row=document.createElement('p');row.className='form-hint';row.textContent=`${p.label||'Group outing'} · ${p.status} · ${new Date(p.startsAt).toLocaleString()}${p.reason?' · '+p.reason:''}`;
                if(['proposed','accepted','active'].includes(p.status)){const cancel=document.createElement('button');cancel.type='button';cancel.className='tool-btn';cancel.textContent='Cancel plan';cancel.onclick=async()=>{cancel.disabled=true;try{await vhUiCommand(timeline,'cancel_plan',{planId:p.id});}catch(error){showToast(error.message,'error');}finally{cancel.disabled=false;}};row.append(cancel);}panel.append(row);}
            host.append(panel);
        }
        vh2PopulationPanel(host,companion,timeline);
        vh2PeoplePanel(host,companion,timeline);
        vh2SocialProgressionPanel(host,companion,timeline);
        vh2GiftsPanel(host,companion,timeline);
        vh2TravelPanel(host,companion,timeline);
        vh2EcosystemPanels(host,companion,timeline);
        vh2BackgroundPanel(host,companion,timeline);
        vh2LifestylePanels(host,companion,timeline);
        vh2GeographyPanel(host,companion,timeline);
        if(link.present?.socialRelationships?.length){
            const panel=document.createElement('details');
            const title=document.createElement('summary');title.textContent='Relationships through shared experiences';panel.append(title);
            const note=document.createElement('p');note.className='form-hint';note.textContent='Their own assessment, based on completed time together. This does not reveal what the other person privately feels.';panel.append(note);
            for(const bond of link.present.socialRelationships){
                const row=document.createElement('p');row.className='form-hint';
                const name=(link.knownPeople||companion.lifeProfile.socialCircle).find(p=>p.id===bond.personId)?.name||bond.personId;
                row.textContent=`${name} · ${bond.ownAssessment}${bond.romanticStatus&&bond.romanticStatus!=='none'?' · '+bond.romanticStatus:''} · ${bond.sharedMeetings} shared meetings · last together ${new Date(bond.lastMeetingAt).toLocaleDateString()}`;
                panel.append(row);
            }
            host.append(panel);
        }
        if(link.npcTravel){const panel=document.createElement('details');panel.innerHTML='<summary>Supporting people’s travel</summary><p class="form-hint">Walking routes use recorded durations. Initial locations come from authored routines. People with independent life enabled use the separate life and transport controls below.</p>';for(const [id,p] of Object.entries(link.npcTravel.people)){if(link.people?.actors?.[id])continue;const row=document.createElement('p');row.className='form-hint';row.textContent=((link.knownPeople||companion.lifeProfile.socialCircle).find(x=>x.id===id)?.name||id)+': '+(p.journey?`Walking ${p.journey.from} → ${p.journey.to} · arrival ${new Date(p.journey.arrivesAt).toLocaleTimeString()}`:p.placeId)+(p.blockedReason?' · '+p.blockedReason:'');panel.append(row);}host.append(panel);}
        if(link.presence){
            const panel=document.createElement('details');panel.innerHTML='<summary>Visits & encounters</summary><p class="form-hint">Recorded place membership and noticed people. Supporting people follow routines using known walking routes. Missing routes retain their last position. Noticing does not establish conversation or participation in a photo.</p>';
            const visit=document.createElement('p');visit.textContent=link.presence.visit?`At ${link.presence.visit.placeLabel} since ${new Date(link.presence.visit.arrivedAt).toLocaleString()}`:'In transit or no established place';panel.append(visit);
            for(const event of link.presence.events.slice(-8).reverse()){const row=document.createElement('p');row.className='form-hint';row.textContent=`${new Date(event.at).toLocaleTimeString()} · ${event.summary}`;panel.append(row);}host.append(panel);
        }
        if(link.checkIns?.length){
            const panel=document.createElement('details');panel.innerHTML='<summary>Text check-ins</summary><p class="form-hint">Quoted expectations interpreted from messages. Overdue does not mean intentional rejection. Dismiss an incorrect interpretation.</p>';
            for(const item of link.checkIns.slice(-10).reverse()){
                const row=document.createElement('div');row.className='form-group';const quote=document.createElement('p');quote.textContent=item.evidence;
                const status=document.createElement('p');status.className='form-hint';status.textContent=`${item.status} · expected ${new Date(item.dueAt).toLocaleString()}`;row.append(quote,status);
                if(['pending','overdue'].includes(item.status)){
                    const dismiss=document.createElement('button');dismiss.type='button';dismiss.className='tool-btn';dismiss.textContent='Dismiss expectation';dismiss.dataset.checkInId=item.id;
                    dismiss.onclick=async()=>{dismiss.disabled=true;try{await vhUiCommand(timeline,'dismiss_check_in',{checkInId:item.id});}catch(error){showToast(error.message,'error');}finally{dismiss.disabled=false;}};row.append(dismiss);
                }
                panel.append(row);
            }host.append(panel);
        }
        if(link.agency)vh2RenderAgency(host,companion,timeline);
        if(link.relationshipLearning){
            const editor=document.createElement('details');editor.innerHTML='<summary>Relationship pace</summary><p class="form-hint">Repeated interpreted exchanges can gradually change warmth and comfort. Positive progress requires exchanges separated in time; hostile exchanges can reduce comfort. Repeated supportive exchanges may build a fallible impression of trust. Friendliness is not intimacy; claims remain unverified. Attraction and relationship stage do not advance from this evidence. Requires conversation emotions to be enabled.</p>';
            const config=link.relationshipLearning;
            const enabled=document.createElement('label');enabled.textContent='Learn relationship impressions ';const check=document.createElement('input');check.type='checkbox';check.checked=config.enabled;check.dataset.relationshipEnabled='';enabled.append(check);editor.append(enabled);
            for(const [key,label,min,max,step] of [['friendliness','Outward friendliness (0–100)',0,100,1],['guardedness','Guardedness / pace of opening up (0–100)',0,100,1],['trustOpenness','Willingness to give benefit of doubt (0–100)',0,100,1],['rejectionSensitivity','Sensitivity to negative interactions (0–100)',0,100,1],['positiveStep','Positive change per eligible exchange',0,1,.05],['negativeStep','Negative change per eligible exchange',0,2,.05],['dailyLimit','Maximum absolute change per dimension in 24 hours',0,5,.1],['minPositiveExchanges','Positive exchanges before progress',1,20,1],['minPositiveSpanHours','Minimum positive history (hours)',0,168,1],['cooldownMinutes','Minimum time between counted exchanges (minutes)',1,1440,1]]){
                const row=document.createElement('label');row.className='form-label';row.textContent=label;const input=document.createElement('input');input.type='number';input.required=true;input.className='form-input';input.min=min;input.max=max;input.step=step;input.value=config[key];input.dataset.relationshipPolicy=key;row.append(input);editor.append(row);
            }
            const save=document.createElement('button');save.type='button';save.className='tool-btn';save.textContent='Save relationship pace';save.onclick=async()=>{
                if([...editor.querySelectorAll('input[type=number]')].some(i=>!i.reportValidity()))return;
                const policy={enabled:check.checked,...Object.fromEntries([...editor.querySelectorAll('[data-relationship-policy]')].map(i=>[i.dataset.relationshipPolicy,Number(i.value)]))};save.disabled=true;
                try{await vhUiCommand(timeline,'configure_relationship_learning',{policy});}catch(error){showToast(error.message,'error');}finally{save.disabled=false;}
            };editor.append(save);host.append(editor);
        }
        if(link.conversationAppraisal){
            const editor=document.createElement('details');editor.innerHTML='<summary>Conversation emotions</summary><p class="form-hint">Interpret read messages and carry small emotional reactions into later replies. Uses the existing reply call. Model confidence is an estimate; this does not advance trust or intimacy.</p>';
            const config=link.conversationAppraisal;
            const enabled=document.createElement('label');enabled.textContent='Let conversations affect emotions ';
            const check=document.createElement('input');check.type='checkbox';check.checked=config.enabled;check.dataset.conversationEnabled='';enabled.append(check);editor.append(enabled);
            for(const [key,label,min,max,step] of [['emotionalImpact','Reaction strength',0,3,.1],['minConfidence','Minimum interpretation confidence',.5,1,.05],['maxEmotionChange','Maximum change per emotion, per reply',0,10,.5]]){
                const row=document.createElement('label');row.className='form-label';row.textContent=label;
                const input=document.createElement('input');input.type='number';input.required=true;input.className='form-input';input.min=min;input.max=max;input.step=step;input.value=config[key];input.dataset.conversationPolicy=key;row.append(input);editor.append(row);
            }
            const save=document.createElement('button');save.type='button';save.className='tool-btn';save.textContent='Save conversation emotions';save.onclick=async()=>{
                if([...editor.querySelectorAll('input[type=number]')].some(i=>!i.reportValidity()))return;
                const policy={enabled:check.checked,...Object.fromEntries([...editor.querySelectorAll('[data-conversation-policy]')].map(i=>[i.dataset.conversationPolicy,Number(i.value)]))};
                save.disabled=true;
                try{await vhUiCommand(timeline,'configure_conversation_appraisal',{policy});}catch(error){showToast(error.message,'error');}finally{save.disabled=false;}
            };editor.append(save);host.append(editor);
        }
        if(link.psychology){
            const editor=document.createElement('details');editor.innerHTML='<summary>Experience and memory</summary>';
            const config=link.psychology;
            for(const [key,label,min,max,step] of [['learningRate','Learning rate',0,1,.05],['experienceWeight','Influence on future choices',0,20,1],['emotionalImpact','Mood impact',0,3,.1],['affectHalfLifeHours','Mood effect half-life (hours)',.25,48,.25],['memoryLimit','Recent memory window',20,500,1]]){
                const row=document.createElement('label');row.className='form-label';row.textContent=label;
                const input=document.createElement('input');input.type='number';input.className='form-input';input.min=min;input.max=max;input.step=step;input.value=config[key];input.dataset.experiencePolicy=key;row.append(input);editor.append(row);
            }
            const enabled=document.createElement('label');enabled.textContent='Learn from action outcomes ';const check=document.createElement('input');check.type='checkbox';check.checked=config.enabled;enabled.append(check);editor.append(enabled);
            const save=document.createElement('button');save.type='button';save.className='tool-btn';save.textContent='Save experience settings';save.onclick=async()=>{
                if([...editor.querySelectorAll('input[type=number]')].some(i=>!i.reportValidity()))return;
                const policy={enabled:check.checked,...Object.fromEntries([...editor.querySelectorAll('[data-experience-policy]')].map(i=>[i.dataset.experiencePolicy,Number(i.value)]))};
                await vh2Enqueue(timeline,'configure_psychology',{policy});await vh2Poll(companion,timeline);
            };editor.append(save);host.append(editor);
        }
    }
    host.querySelector('[data-vh2-create]')?.addEventListener('click',async e=>{e.currentTarget.disabled=true;try{await vh2CreateTimeline(companion);}catch(error){showToast(error.message,'error');}finally{vh2RenderControls(companion);}});
    const controlAction=(selector,type,payload)=>host.querySelector(selector)?.addEventListener('click',async e=>{const button=e.currentTarget;button.disabled=true;try{await vhUiCommand(timeline,type,payload());}catch(error){showToast(error.message,'error');}finally{button.disabled=false;}});
    controlAction('[data-vh2-pause]','set_running',()=>({running:!link.running}));
    controlAction('[data-vh2-ack]','dismiss_unknown_dialogue',()=>({jobId:link.replyJob.id}));
    controlAction('[data-vh2-retry]','queue_dialogue',()=>({adapter:'chat_completions'}));
    host.querySelector('[data-vh2-refresh]')?.addEventListener('click',()=>vh2Poll(companion,timeline));
    for(const details of host.querySelectorAll('details'))if(expanded.has(details.querySelector(':scope > summary')?.textContent))details.open=true;
    if(typeof vhRestorePanels==='function'&&timeline)vhRestorePanels(host,timeline);
    if(typeof vhArrangeWorkspace==='function')vhArrangeWorkspace(companion,timeline);if(typeof vhMeaningfulControls==='function')vhMeaningfulControls(host);host.dataset.controlSignature=controlSignature;
}

const vh2PhotoLocks=new Set();
function vh2PhotoAssetUrl(worldId,id,timeline=getActiveCompanionTimeline()){
 const host=timeline?.vh2?.hostId?vh2HostRecord(timeline):null;
 if(!host)return mcpBridgeBase()+'/vh2/photo-asset?worldId='+encodeURIComponent(worldId)+'&id='+encodeURIComponent(id);
 return timeline.vh2.assetUrls?.[id]?.url||'';
}
async function vh2EnsureAssetUrls(timeline,assetIds){
 if(!timeline?.vh2?.hostId)return;
 const link=timeline.vh2,host=vh2HostRecord(timeline),now=Date.now();link.assetUrls||={};
 const pending=[...new Set(assetIds.filter(Boolean))].filter(id=>!link.assetUrls[id]||link.assetUrls[id].expiresAt<now+60000).slice(0,80);
 await Promise.all(pending.map(async id=>{const ticket=await vh2Request(timeline,'/vh2/media-ticket?worldId='+encodeURIComponent(link.worldId)+'&id='+encodeURIComponent(id));link.assetUrls[id]={url:host.baseUrl+ticket.path,expiresAt:ticket.expiresAt};}));
}
async function vh2PhotoData(source){
    if(typeof source!=='string'||!source.trim())throw Error('The image reference has no usable image URL.');
    if(source.startsWith('data:'))return source;
    const response=await fetch(source);if(!response.ok)throw Error('Could not import generated photo.');
    const blob=await response.blob();if(blob.size>8_000_000)throw Error('Photo exceeds the current 8 MB import limit.');
    return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Could not read photo.'));reader.readAsDataURL(blob);});
}
async function vh2NormalizeStoredImage(source,maxDimension=2048,quality=.84){
    const data=await vh2PhotoData(source);
    return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{if(!image.naturalWidth||!image.naturalHeight)return reject(Error('The image has no readable dimensions.'));if(image.naturalWidth*image.naturalHeight>40_000_000)return reject(Error('Choose an image smaller than 40 megapixels.'));const scale=Math.min(1,maxDimension/image.naturalWidth,maxDimension/image.naturalHeight),width=Math.max(1,Math.round(image.naturalWidth*scale)),height=Math.max(1,Math.round(image.naturalHeight*scale));let sourceImage=image,currentWidth=image.naturalWidth,currentHeight=image.naturalHeight;while(currentWidth/2>=width){const step=document.createElement('canvas');step.width=Math.round(currentWidth/2);step.height=Math.round(currentHeight/2);const context=step.getContext('2d');context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high';context.drawImage(sourceImage,0,0,step.width,step.height);sourceImage=step;currentWidth=step.width;currentHeight=step.height;}const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const context=canvas.getContext('2d');if(!context)return reject(Error('This browser could not optimize the image.'));context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high';context.drawImage(sourceImage,0,0,width,height);const optimized=canvas.toDataURL('image/webp',quality),oversized=scale<1;resolve(optimized.startsWith('data:image/webp')&&(oversized||optimized.length<data.length)?optimized:data);};image.onerror=()=>reject(Error('This browser could not decode the image. Try JPEG, PNG or WebP.'));image.src=data;});
}
async function vh2NormalizeUploadedImage(file){
    if(!file)throw Error('Choose an image to upload.');
    if(file.size>25*1024*1024)throw Error('Choose an image smaller than 25 MB.');
    if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Choose a PNG, JPEG or WebP image.');
    const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(Error('Could not read this image.'));reader.readAsDataURL(file);});
    return vh2NormalizeStoredImage(data);
}

function vh2PhotoContinuityHistory(timeline,snapshot,photoId,messages){
    const link=timeline.vh2;
    const photos=link.photos||[];
    const target=photos.find(photo=>photo.id===photoId);
    const personaId=snapshot.recipientPersonaId||target?.recipientPersonaId;
    const generation=snapshot.recipientConversationGeneration??target?.recipientConversationGeneration??0;
    const privateChat=snapshot.destination==='private_chat';
    const selectedPersona=link.canonicalPersonaId||link.conversationPersonaId;
    const ownChat=privateChat&&personaId&&personaId===selectedPersona&&generation===(link.conversationGeneration??0);
    const earlier=photos.filter(photo=>photo.assetId&&photo.id!==photoId&&photo.destination===snapshot.destination&&(
        privateChat?photo.status==='delivered'&&personaId&&photo.recipientPersonaId===personaId&&(photo.recipientConversationGeneration??0)===generation:photo.status==='stored'
    )).map(photo=>({id:photo.id,role:'companion',type:'photo',photo:vh2PhotoAssetUrl(link.worldId,photo.assetId,timeline),timestamp:photo.at,photoContext:photo.photoContext}));
    const transcript=ownChat?messages.filter(message=>message.id!==photoId&&vh2MessageMatchesConversation(message,link)):[];
    return [...transcript,...earlier].sort((a,b)=>(a.photoContext?.atMs||a.timestamp)-(b.photoContext?.atMs||b.timestamp));
}

async function vh2PreparePhoto(companion,timeline,photoId,authored=safeJsonClone(companion),history=safeJsonClone(timeline.messages)){
        const worldId=timeline.vh2.worldId;
        const snapshot=await vh2Request(timeline,'/vh2/photo-job?worldId='+encodeURIComponent(worldId)+'&id='+encodeURIComponent(photoId));
        const frozen={...authored,...snapshot.companion,id:authored.id};
        // Compact captures keep only service-owned visual fields. Retain authored
        // places and other omitted profile data while honoring explicit snapshot values.
        frozen.lifeProfile={...(authored.lifeProfile||{}),...(snapshot.companion.lifeProfile||{})};
        const renderer=timeline.vh2.imageProvider,referenceCapture=snapshot.destination==='reference'||!!snapshot.photoContext?.referenceStudy;
        if(renderer?.configured&&vh2SupportsDurableImages(companion,timeline)&&!(referenceCapture&&authored.referenceImageSource))Object.assign(frozen,{imageSource:renderer.provider,imageModel:renderer.model==='provider default'?'':renderer.model,mcpImageTool:renderer.tool||'',mcpImageArguments:safeJsonClone(renderer.arguments||{}),imageParameters:safeJsonClone(renderer.imageParameters||{}),imageProviderOptions:safeJsonClone(renderer.imageProviderOptions||{}),imageProviderTag:renderer.imageProviderTag||''});
        if(renderer?.configured&&vh2SupportsDurableImages(companion,timeline)&&!(referenceCapture&&authored.referenceImageSource)){
            const preview=await vh2Request(timeline,'/vh2/photo-preview?worldId='+encodeURIComponent(worldId)+'&id='+encodeURIComponent(photoId));
            await vh2EnsureAssetUrls(timeline,preview.referenceAssetIds);const references=await Promise.all(preview.referenceAssetIds.map(id=>vh2PhotoData(vh2PhotoAssetUrl(worldId,id,timeline))));
            const manifest={provider:preview.provider,model:preview.model,promptPreview:preview.prompt,referenceHashes:[]};
            return {snapshot,frozen,context:{...snapshot.photoContext,style:snapshot.companion.photoStyle,direction:snapshot.companion.photoDirection||''},previous:preview.referenceAssetIds.some(id=>!(snapshot.referenceAssets||[]).some(r=>r.assetId===id))?{}:null,bibleReferences:references,manifest,references,providerVersion:preview.providerVersion};
        }
        if(referenceCapture&&authored.referenceImageSource){frozen.imageSource=authored.referenceImageSource||authored.imageSource||'provider';frozen.imageModel=authored.referenceImageSource?authored.referenceImageModel||'':authored.imageModel||'';}
        if(!frozen.imageModel&&!['higgsfield','magnific','local_image','comfyui'].includes(frozen.imageSource)&&typeof companionImageModelFallback==='function')frozen.imageModel=companionImageModelFallback(companionImageProviderId(frozen));
        // Resolve image assets by canonical IDs; runtime and context remain service-owned.
        vh2RestorePhotoReferences(frozen,authored);
        const context={...snapshot.photoContext,style:snapshot.companion.photoStyle||authored.photoStyle,direction:snapshot.companion.photoDirection??authored.photoDirection??'',personality:snapshot.companion.personality||''};
        const { setting, clothing } = companionPhotoSceneOverrides(snapshot.scene);
        const allowsContinuity = !setting && !clothing;
        const previous=allowsContinuity&&!context.referenceStudy?companionPhotoPrevious(vh2PhotoContinuityHistory(timeline,snapshot,photoId,history),context,authored.photoContinuityMinutes??90,true):null;
        if(previous?.photo){previous.photo=await vh2PhotoData(previous.photo);context.style=previous.photoContext.style||context.style;context.direction=previous.photoContext.direction??context.direction;}
        await vh2EnsureAssetUrls(timeline,(snapshot.referenceAssets||[]).map(e=>e.assetId));const bibleReferences=await Promise.all((snapshot.referenceAssets||[]).map(e=>vh2PhotoData(vh2PhotoAssetUrl(worldId,e.assetId,timeline))));
        if(context.assetStudy?.role==='identity'&&!bibleReferences.length&&authored.basePhoto)bibleReferences.push(await vh2PhotoData(authored.basePhoto));
        context.bibleRoles=(snapshot.referenceAssets||[]).map(e=>({role:e.role,label:e.label}));
        const photoOptions={photoContext:context,previousPhoto:previous,bibleReferences};
        const referencePlan=frozen.imageSource==='comfyui'?companionComfyReferencePlan(frozen,snapshot.scene,photoOptions):null;
        const selectedReferences=referencePlan?.selected||companionPhotoReferences(frozen,snapshot.scene,photoOptions);
        const references=await Promise.all(selectedReferences.map(source=>vh2PhotoData(source)));
        const attachedPrevious=referencePlan&&!referencePlan.previousAttached?null:previous;
        if(context.referenceStudy&&(!context.assetStudy||context.assetStudy.requiresReference)&&!references.length)throw Error('Upload and approve an identity reference before generating missing views.');
        if(references.length>1&&['local_image'].includes(frozen.imageSource))throw Error('This local image route cannot yet preserve multiple VH2 references. Choose a multi-reference provider.');
        const referenceHashes=await Promise.all(references.map(async ref=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ref)))).map(b=>b.toString(16).padStart(2,'0')).join('')));
        const manifest={style:context.style||'',direction:context.direction||'',promptPreview:buildCompanionPhotoPrompt(frozen,snapshot.scene,{vh2Capture:true,photoContext:context,previousPhoto:attachedPrevious,bibleReferences,attachedReferences:referencePlan?.selected,hasReference:referencePlan?.identityAttached,atMs:context.atMs,captureType:snapshot.captureType}),referenceHashes,provider:String(['higgsfield','magnific','local_image','comfyui'].includes(frozen.imageSource)?frozen.imageSource:companionImageProviderId(frozen)),model:String(frozen.imageModel||'provider default')};
        if(referencePlan)manifest.usedReferenceAssetIds=(snapshot.referenceAssets||[]).filter((entry,index)=>selectedReferences.includes(bibleReferences[index])).map(entry=>entry.id);
        return {snapshot,frozen,context,previous,bibleReferences,references,referencePlan,manifest,photoId};
}
async function vh2GeneratePhoto(companion,timeline,scene,captureType,destination='private_chat',existingPhotoId=null,reviewed=null,onProgress=()=>{}){
    if(vh2PhotoLocks.has(timeline.id))throw Error('Photo generation is already running.');
    vh2PhotoLocks.add(timeline.id);
    // Freeze browser-owned visual configuration before any asynchronous work.
    const authored=safeJsonClone(companion),history=safeJsonClone(timeline.messages);
    try{
        if(!existingPhotoId)await vh2Enqueue(timeline,'capture_photo',{scene,captureType,destination});
        await vh2Flush(timeline);
        const photoId=existingPhotoId||timeline.vh2.lastPhotoId;
        if(vh2SupportsDurableImages(companion,timeline)&&!((destination==='reference'||timeline.vh2.photos?.find(p=>p.id===photoId)?.destination==='reference')&&companion.referenceImageSource)){
            onProgress('saving generation request…');
            const receipt=await vhUiCommand(timeline,'queue_photo_render',{photoId,...(reviewed?.providerVersion?{providerVersion:reviewed.providerVersion}:{})});
            if(!receipt?.jobId)throw Error('The generation job was not confirmed. Check Image activity.');
            const until=Date.now()+10*60*1000;
            while(Date.now()<until){
                await vh2Poll(companion,timeline,{force:true,throwOnError:true,lightweight:'jobs'});
                const photo=timeline.vh2.photos?.find(p=>p.id===photoId),job=timeline.vh2.providerJobs?.find(j=>j.id===receipt.jobId);
                const view=vh2ImageJobPresentation(photo,job);onProgress(view.title+' — '+view.detail);
                if(photo?.assetId)return;
                if(['failed','unknown'].includes(job?.status))throw Error(job.error||view.detail);
                await new Promise(resolve=>setTimeout(resolve,2000));
            }
            throw Error('The job is still saved. Check Image activity for its result; no new attempt was submitted.');
        }
        onProgress('preparing approved references…');
        const {snapshot,frozen,context,previous,bibleReferences,manifest}=reviewed||await vh2PreparePhoto(companion,timeline,photoId,authored,history);
        onProgress('submitting to image provider…');
        await vh2Enqueue(timeline,'submit_photo',{photoId,manifest});await vh2Flush(timeline);
        onProgress('waiting for the image provider…');
        const generated=await generateCompanionPhoto(frozen,snapshot.scene,{vh2Capture:true,bibleReferences,photoContext:context,previousPhoto:previous,atMs:context.atMs,captureType:snapshot.captureType,fallbackWithoutReference:false});
        onProgress('importing generated image…');
        const stable=await stabilizeGeneratedImageSource(generated),image=await vh2NormalizeStoredImage(stable);
        await loadGeneratedImage(new Image(),image);
        await vh2Enqueue(timeline,'import_photo',{photoId,image});await vh2Flush(timeline);
        await vh2Poll(companion,timeline);
    }finally{vh2PhotoLocks.delete(timeline.id);}
}

async function vh2LoadHistory(companion,timeline){
    const link=timeline.vh2;
    const endpoint='/vh2/transcript?worldId='+encodeURIComponent(link.worldId)+vh2ConversationQuery(timeline)+'&before=';
    let result=await vh2Request(timeline,endpoint+(link.transcriptBefore||0));
    if(link.transcriptBefore===undefined&&result.before!==null&&result.messages.every(m=>timeline.messages.some(existing=>existing.id===m.id)))result=await vh2Request(timeline,endpoint+result.before);
    await vh2EnsureAssetUrls(timeline,result.messages.map(m=>m.assetId));
    const pageMessages=vh2NormalizeProjectionMessages(companion,timeline,result.messages);
    const existingIds=new Set(timeline.messages.map(message=>message.id));
    const older=pageMessages.filter(message=>!existingIds.has(message.id)&&vh2MessageMatchesConversation(message,link));
    timeline.messages=vh2DedupeCanonicalMessages([...older,...timeline.messages]);link.transcriptBefore=result.before;
    if(getActiveCompanionTimeline(companion.id)===timeline)state.companionThreads[companion.id]=timeline.messages;
    await saveVirtualHumansState();
    if(state.activeCompanionId===companion.id&&getActiveCompanionTimeline(companion.id)===timeline){
        renderCompanionThread();
        const container=document.getElementById('companion-messages');if(container)container.scrollTop=0;
    }
}

async function vh2ImportStarterPosts(companion,status){
 const timeline=getActiveCompanionTimeline(companion.id);let imported=0,skipped=0;
 for(const [index,post] of (companion.startingSocialPosts||[]).entries()){
  if(post.visibility&&post.visibility!=='public'||post.kind==='photo'&&!post.photo){skipped++;continue;}
  if(!post.text&&!post.photo){skipped++;continue;}
  if(status)status.textContent=`Importing starter post ${index+1} of ${companion.startingSocialPosts.length}…`;
  try{const image=post.photo?await vh2NormalizeStoredImage(post.photo):'';await vhUiCommand(timeline,'import_starter_post',{sourceId:String(post.id||'starter-'+index),caption:post.text||'',ageDays:Number(post.seedAgeDays)||1,image});imported++;}
  catch(error){if(status)status.textContent=`Stopped after ${imported} posts: ${error.message}. Imported posts are kept; retry safely.`;throw error;}
 }
 if(status)status.textContent=`${imported} starter posts available in this life. ${skipped} skipped (private, empty or awaiting a photo). Existing posts and interactions are preserved.`;
 renderCompanionSocialPanel(companion);
}

async function vh2ImportStarterProfile(companion,status){
 const timeline=getActiveCompanionTimeline(companion.id);
 for(const [index,ref] of (companion.startingReferences||[]).entries()){
  const tag='sref_'+String(ref.id||index).replace(/[^a-zA-Z0-9]/g,'').slice(0,32),entityId=ref.role==='identity'?timeline.vh2.entityId:ref.entityId;
  let existing=(timeline.vh2.bible?.entries||[]).find(e=>e.tags?.includes(tag));
  if(!existing){await vhUiCommand(timeline,'add_bible_asset',{role:ref.role,entityId,label:ref.label.slice(0,120),tags:[...ref.tags.slice(0,19),tag],image:await vh2NormalizeStoredImage(ref.image)});existing=(timeline.vh2.bible?.entries||[]).find(e=>e.tags?.includes(tag));}
  if(existing&&ref.status==='approved'&&existing.status!=='approved')await vhUiCommand(timeline,'review_bible_asset',{entryId:existing.id,status:'approved'});
 }
 await vh2ImportStarterPosts(companion,status);
 for(const photo of companion.startingGallery||[]){if(status)status.textContent='Importing gallery photos…';await vhUiCommand(timeline,'import_starter_gallery',{sourceId:photo.id,caption:photo.text||photo.scene||'',ageDays:Number(photo.seedAgeDays)||1,image:await vh2NormalizeStoredImage(photo.photo)});}
 await vh2SyncStarterClips(companion,timeline);
 timeline.vh2.starterProfilePending=false;await saveVirtualHumansState();
 if(status)status.textContent='Starting posts and clips are saved to this life. Existing history is preserved.';
}
const vh2StarterClipSyncLocks=new Map();
async function vh2SyncStarterClips(companion,timeline=getActiveCompanionTimeline(companion.id)){
 if(!timeline?.vh2?.worldId)return;
 const world=timeline.vh2.worldId;if(vh2StarterClipSyncLocks.has(world))return vh2StarterClipSyncLocks.get(world);
 const task=(async()=>{
  for(const clip of companion.startingVideoClips||[]){
   const existing=(timeline.vh2.clips||[]).find(j=>j.id===clip.id);if(existing?.deletedAt)continue;
   if(!await companionVideoJobSource(clip))throw Error('Starter clip media is missing. Upload it again in Edit human → Social presence → Starter clips.');
   if(!existing)await vhUiCommand(timeline,'import_starter_clip',{clipId:clip.id,caption:clip.caption||'',ageDays:Number(clip.seedAgeDays)||0});
   const stored=normalizeCompanionVideoJob({...clip,...(timeline.vh2.clips||[]).find(j=>j.id===clip.id),assetId:clip.assetId,outputUrl:clip.outputUrl,bundledSrc:clip.bundledSrc,status:'ready'});
   // Import the media once. Engagement belongs to each local session.
   const active=getActiveCompanionTimeline(companion.id);
   for(const t of state.companionTimelines?.[companion.id]?.sessions||[]){
    if(t.vh2?.worldId!==world)continue;
    const jobs=(t.runtime||={}).videoJobs||=[];
    const old=jobs.find(j=>j.id===clip.id);
    const prior=(t===active&&companion.videoJobs?.find(j=>j.id===clip.id))||old;
    const copy=safeJsonClone(stored);
    if(prior){
     copy.likedByPlayer=prior.likedByPlayer;
     copy.likeCount=prior.likeCount;
     copy.comments=safeJsonClone(prior.comments||[]);
    }
    if(old)Object.assign(old,copy);else jobs.push(copy);
    if(t===active)companion.videoJobs=jobs;
   }
  }
  await saveVirtualHumansState();
 })();vh2StarterClipSyncLocks.set(world,task);
 try{return await task;}finally{vh2StarterClipSyncLocks.delete(world);}
}

function vh2PhotoFallback(image){
    if(!image)return;
    image.addEventListener('error',()=>{
        if(!image.isConnected)return;
        const retry=document.createElement('button');
        retry.type='button';
        retry.className='vh-image-retry';
        retry.textContent='Photo unavailable · Try again';
        retry.onclick=()=>{
            retry.remove();
            image.hidden=false;
            image.src=image.src;
        };
        image.hidden=true;
        const owner=image.closest('button')||image;
        owner.after(retry);
        if(owner!==image){
            owner.hidden=true;
            retry.addEventListener('click',()=>{owner.hidden=false;});
        }
    });
}

function vh2RenderSavedGallery(companion,timeline,content){
 const link=timeline.vh2,all=[...new Map([...(link.libraryPhotos||[]),...(link.photos||[])].map(p=>[p.id,p])).values()].sort((a,b)=>b.at-a.at);
 const posts=[...new Map([...(link.libraryPosts||[]),...(link.socialPosts||[])].map(p=>[p.id,p])).values()];
 const saved=all.filter(p=>p.destination==='gallery'&&['captured','submitted'].includes(p.status));
 const ready=all.filter(p=>p.destination==='gallery'&&p.assetId);
 const published=posts.filter(p=>p.status==='published'&&p.visibility==='public'&&p.assetId&&!ready.some(photo=>photo.id===p.photoId));
 content.innerHTML='<section class="vh-saved-gallery"><header><div><h3>Gallery</h3><p>Saved ideas are free. Generate when you want, with the original prompt and references.</p></div><button type="button" class="tool-btn" data-image-activity>Image activity</button></header><div data-saved-moments></div><div class="vh-gallery-ready" data-gallery-ready></div></section>';
 content.querySelector('[data-image-activity]').onclick=()=>vh2OpenImageActivity(companion,timeline);
 const moments=content.querySelector('[data-saved-moments]');
 if(saved.length){const title=document.createElement('h4');title.textContent='Saved ideas · '+saved.length;moments.append(title);}
 for(const photo of saved){
  const job=(link.providerJobs||[]).find(j=>j.photoId===photo.id||j.id==='image:'+photo.id),view=vh2ImageJobPresentation(photo,job),card=document.createElement('article');card.className='vh-saved-moment';
  const references=photo.referenceLabels||(photo.photoContext?.referenceAssetIds||[]).map(id=>(link.bible?.entries||[]).find(r=>r.id===id)).filter(Boolean);
  const selected=!!photo.publicationIntent;
  card.innerHTML=`<div class="vh-saved-moment-heading"><strong>${escapeHTML(photo.captureReason||photo.photoContext?.placeLabel||'Saved moment')}</strong><span>${escapeHTML(selected?'Selected for a post':view.state==='waiting'?'Idea · no image generated':view.title)}</span></div><small>${escapeHTML(new Date(photo.at).toLocaleString())} · ${escapeHTML(photo.photoContext?.placeLabel||'Recorded place')}</small><p>${escapeHTML(selected?photo.publicationIntent.reason:photo.scene)}</p><details><summary>Prompt & references</summary><p>${escapeHTML(photo.publicationIntent?.scene||photo.scene)}</p><div class="vh-reference-tags">${references.map(r=>`<span>${escapeHTML(r.role+': '+r.label)}</span>`).join('')||'<span>No approved references were available at capture.</span>'}</div><p class="form-hint">The original capture stays fixed if the character moves or changes clothes.</p></details><div class="vh-image-actions"><button type="button" data-generate-moment>${view.state==='waiting'?'Review & generate':'View generation'}</button>${view.state==='waiting'?'<button type="button" data-dismiss-moment>Remove idea</button>':''}</div>`;
  card.querySelector('[data-generate-moment]').onclick=()=>view.state==='waiting'?vhOpenPhotoReview(companion,timeline,photo.id):vh2OpenImageActivity(companion,timeline);
  const remove=card.querySelector('[data-dismiss-moment]');if(remove)remove.onclick=async()=>{remove.disabled=true;try{await vhUiCommand(timeline,'dismiss_photo_render',{photoId:photo.id});renderCompanionSocialPanel(companion);}catch(error){showToast(error.message,'error');remove.disabled=false;}};
  moments.append(card);
 }
 const images=content.querySelector('[data-gallery-ready]');
 for(const {photo,shared} of [...ready.map(photo=>({photo,shared:posts.some(post=>post.photoId===photo.id&&post.status==='published')})),...published.map(photo=>({photo,shared:true}))]){const figure=document.createElement('figure');figure.innerHTML=`<img loading="lazy" src="${escapeHTML(vh2PhotoAssetUrl(link.worldId,photo.assetId,timeline))}" alt="${escapeHTML(photo.caption||photo.scene||'Saved photo')}"><figcaption>${escapeHTML(shared?'Shared on the social feed':'Private gallery · not posted or sent')}</figcaption>`;const view=document.createElement('button');
    view.type='button';
    view.className='vh-gallery-open';
    view.setAttribute('aria-label','Open full photo');
    view.onclick=()=>vh2OpenFeedPhoto(link,photo,timeline);
    view.append(figure.querySelector('img'));
    figure.prepend(view);
    images.append(figure);
    vh2PhotoFallback(view.querySelector('img'));
 }
 if(!saved.length&&!ready.length&&!published.length)moments.innerHTML='<p class="vh-social-empty">No saved moments yet. Ideas will appear here as life unfolds.</p>';
 const earlier=document.createElement('button');earlier.type='button';earlier.className='tool-btn';earlier.textContent='Load earlier moments';earlier.hidden=earlier.disabled=link.photoBefore===null;
 earlier.onclick=async()=>{earlier.disabled=true;try{const result=await vh2Request(timeline,'/vh2/library?worldId='+encodeURIComponent(link.worldId)+vh2ConversationQuery(timeline)+'&kind=photo&before='+(link.photoBefore||0));link.libraryPhotos=[...new Map([...(link.libraryPhotos||[]),...result.items].map(p=>[p.id,p])).values()];link.photoBefore=result.before;await saveVirtualHumansState();if(state.activeCompanionId===companion.id&&getActiveCompanionTimeline(companion.id)===timeline)renderCompanionSocialPanel(companion);}catch(error){showToast(error.message,'error');earlier.disabled=false;}};content.querySelector('section').append(earlier);
}

function vh2SleepExplanation(companion,link){
 const sleep=link?.present?.needs?.sleep;if(sleep?.stage!=='asleep'||!sleep.sleepStartedAt)return '';
 const minutes=Math.max(0,Math.floor((link.simAt-sleep.sleepStartedAt)/60000));
 let time;try{time=new Date(sleep.sleepStartedAt).toLocaleTimeString([], {timeZone:companion.timezone||undefined,hour:'numeric',minute:'2-digit'});}catch(_){time='the recorded bedtime';}
 return `Asleep since ${time} · ${Math.floor(minutes/60)}h ${minutes%60}m slept. Sleep pressure ${Math.round(sleep.pressure)}/100. Physical energy can recover before sleep need; waking also considers time slept and their body clock.`;
}

function vh2OpenFeedPhoto(link,post,timeline){
 const d=document.createElement('dialog');d.className='vh-feed-lightbox';d.setAttribute('aria-label','Full photo');d.innerHTML=`<button type="button">Close photo</button><img src="${escapeHTML(vh2PhotoAssetUrl(link.worldId,post.assetId,timeline))}" alt="${escapeHTML(post.caption||'Social photograph')}">${post.caption?`<p>${escapeHTML(post.caption)}</p>`:''}`;d.querySelector('button').onclick=()=>d.close();d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();
}

function vh2FeedIcon(name){
 const paths={heart:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',comment:'M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z'};
 return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"></path></svg>`;
}

function vh2RenderSocial(companion,content,button,author=false){
    const timeline=getActiveCompanionTimeline(companion.id),link=timeline.vh2;
    if(!author&&companionSocialTab==='gallery')return vh2RenderSavedGallery(companion,timeline,content);
    const focused=content.contains(document.activeElement)&&document.activeElement.matches('.vh-feed-comments input')?{id:document.activeElement.closest('[data-social-post]')?.dataset.socialPost,start:document.activeElement.selectionStart,end:document.activeElement.selectionEnd}:null,scrollTop=content.scrollTop;
    for(const card of content.querySelectorAll('[data-social-post]')){const comments=card.querySelector('.vh-feed-comments');if(comments)(link.socialOpenComments||={})[card.dataset.socialPost]=comments.open;}
    button.innerHTML='<span aria-hidden="true">▦</span> Social Media';button.title='Public profile';
    const merge=(older,recent)=>[...new Map([...(older||[]),...(recent||[])].map(p=>[p.id,p])).values()];
    const posts=merge(link.libraryPosts,link.socialPosts).filter(p=>author||p.visibility==='public').filter(p=>author||companionSocialTab!=='gallery'||p.assetId).sort((a,b)=>a.publishedAt-b.publishedAt),photos=merge(link.libraryPhotos,link.photos).sort((a,b)=>a.at-b.at).filter(p=>['stored','delivered'].includes(p.status));
    // Keep interactive DOM stable across life ticks and provider-status refreshes.
    // Replacing a pressed button loses its click; replacing a comment field loses editing state.
    const signature=JSON.stringify([timeline.id,author,companionSocialTab,companion.name,companion.profilePhoto,posts,photos,link.agencyPaused,link.socialSettings,link.postBefore,link.photoBefore,companion.startingSocialPosts?.length]);
    if(content._vhFeedSignature===signature&&content.querySelector('.vh-feed-profile, [data-social-post]'))return;
    if(content.contains(document.activeElement)&&document.activeElement.matches('.vh-feed-comments input')){
        const input=document.activeElement;
        if(!input._vhDeferredRefresh){
            input._vhDeferredRefresh=true;
            input.addEventListener('blur',()=>{
                delete input._vhDeferredRefresh;
                setTimeout(()=>{
                    if(content.isConnected&&state.activeCompanionId===companion.id&&getActiveCompanionTimeline(companion.id)===timeline)
                        renderCompanionSocialPanel(companion);
                },0);
            },{once:true});
        }
        return;
    }
    content._vhFeedSignature=signature;
    content.classList.toggle('vh-social-feed',!author);
    content.innerHTML=author?'<h3>Captured photos & publishing</h3><p class="form-hint">Author view. Captures are private until published. A manually requested photo requires your explicit publishing action.</p>':(!posts.some(p=>p.status==='published')?'<div class="vh-social-empty"><h3>No posts yet</h3><p>When they share something publicly, it will appear here.</p></div>':'');
    if(!author){
        const profile=document.createElement('section');profile.className='vh-feed-profile';
        const handle=String(companion.name||'profile').replace(/[^a-z0-9]/gi,'').toLowerCase();
        profile.innerHTML=`<div class="vh-feed-avatar">${companion.profilePhoto?`<img src="${escapeHTML(companion.profilePhoto)}" alt="">`:escapeHTML(companionInitials(companion.name))}</div><div><strong>${escapeHTML(companion.name)}</strong><span>@${escapeHTML(handle)}</span><small>${posts.filter(p=>p.status==='published').length}${link.postBefore!==null?'+':''} posts · ${link.agencyPaused?'Posting paused':link.socialSettings?.enabled?'Life updates':'Feed paused'}</small></div>`;
        content.prepend(profile);
        if((companion.startingSocialPosts||[]).length){
            const tools=document.createElement('details');tools.className='vh-feed-tools';tools.innerHTML='<summary>Profile tools</summary>';
            const apply=document.createElement('button'),status=document.createElement('p');apply.type='button';apply.textContent='Sync starter profile';status.setAttribute('role','status');apply.onclick=async()=>{apply.disabled=true;apply.textContent='Syncing…';try{await vh2ImportStarterProfile(companion,status);showToast('Starter profile updated.','success');}catch(error){showToast(error.message,'error');}finally{apply.disabled=false;apply.textContent='Sync starter profile';}};tools.append(apply,status);profile.append(tools);
        }
    }
    const draftHost=document.createElement('details');draftHost.className='vh-feed-drafts';draftHost.innerHTML='<summary>Posting activity</summary>';if((link.socialPosts||[]).some(p=>p.status==='draft'))content.append(draftHost);
    for(const draft of (link.socialPosts||[]).filter(p=>p.status==='draft')){
        const status=document.createElement('p');status.className='form-hint';status.setAttribute('role','status');status.textContent=draft.generationError||draft.imageError||(draft.imagePending?'Photo selected for this post. Waiting for its image before publishing.':draft.captionReady?'Caption ready; waiting for an available moment to publish.':'Social draft awaiting the configured text model.');draftHost.append(status);
        if(draft.imagePending){const progress=document.createElement('button');progress.type='button';progress.className='tool-btn';progress.textContent='View post image';progress.onclick=()=>vh2OpenImageActivity(companion,timeline);draftHost.append(progress);}
        if(draft.generationError){const retry=document.createElement('button');retry.type='button';retry.className='tool-btn';retry.textContent='Regenerate post';retry.title='New generation attempt using your provider credits';retry.onclick=async()=>{retry.disabled=true;retry.textContent='Queuing regeneration…';try{await vhUiCommand(timeline,'regenerate_social_draft',{postId:draft.id});renderCompanionSocialPanel(companion);}catch(error){retry.disabled=false;retry.textContent='Regenerate post';showToast(error.message,'error');}};draftHost.append(retry);const dismiss=document.createElement('button');dismiss.type='button';dismiss.className='tool-btn';dismiss.textContent='Dismiss draft without retrying generation';dismiss.onclick=async()=>{dismiss.disabled=true;try{await vhUiCommand(timeline,'dismiss_social_draft',{postId:draft.id});renderCompanionSocialPanel(companion);}catch(error){showToast(error.message,'error');}finally{dismiss.disabled=false;}};draftHost.append(dismiss);}
    }
    for(const [kind,label] of (author?[['photo','Load earlier gallery photos'],['post','Load earlier posts']]:[['post','Load earlier posts']])){
        const load=document.createElement('button');load.type='button';load.className='tool-btn vh-feed-load';load.textContent=label;load.disabled=link[kind+'Before']===null;load.onclick=async()=>{load.disabled=true;try{const result=await vh2Request(timeline,'/vh2/library?worldId='+encodeURIComponent(link.worldId)+vh2ConversationQuery(timeline)+'&kind='+kind+'&before='+(link[kind+'Before']||0));const key=kind==='photo'?'libraryPhotos':'libraryPosts';link[key]=merge(link[key],result.items);link[kind+'Before']=result.before;await saveVirtualHumansState();}catch(error){showToast(error.message,'error');}finally{load.disabled=false;if(state.activeCompanionId===companion.id&&getActiveCompanionTimeline(companion.id)===timeline)renderCompanionSocialPanel(companion);}};load.hidden=load.disabled;content.append(load);
    }
    if(author){
    const available=photos.filter(p=>p.destination!=='reference'&&!posts.some(post=>post.photoId===p.id));
    if(available.length){
        const form=document.createElement('form');form.className='form-group';
        const select=document.createElement('select');select.className='form-input';select.setAttribute('aria-label','Photo to publish');
        for(const photo of available){const option=document.createElement('option');option.value=photo.id;option.textContent=`${photo.destination==='gallery'?'Gallery':'Previously sent privately'} · ${photo.scene}`;select.append(option);}
        const preview=document.createElement('img');preview.style.cssText='max-width:100%;max-height:240px;object-fit:contain';preview.alt='Selected photograph';
        const refresh=()=>{const p=available.find(p=>p.id===select.value);preview.src=vh2PhotoAssetUrl(link.worldId,p.assetId,timeline);};select.onchange=refresh;refresh();
        const caption=document.createElement('textarea');caption.className='form-input';caption.maxLength=1200;caption.placeholder='Optional caption';caption.setAttribute('aria-label','Post caption');caption.value=link.publishCaptionDraft||'';caption.oninput=()=>{link.publishCaptionDraft=caption.value;};
        const submit=document.createElement('button');submit.type='submit';submit.className='tool-btn';submit.textContent='Publish to simulated profile';
        form.append(select,preview,caption,submit);form.onsubmit=async event=>{event.preventDefault();submit.disabled=true;try{await vhUiCommand(timeline,'publish_photo',{photoId:select.value,caption:caption.value});link.publishCaptionDraft='';caption.value='';}catch(error){showToast(error.message,'error');}finally{submit.disabled=false;if(state.activeCompanionId===companion.id&&getActiveCompanionTimeline(companion.id)===timeline)renderCompanionSocialPanel(companion);if(author&&state.view==='vhWorkspace')vhWorkspaceSpecial(true);}};content.append(form);
    }else{const hint=document.createElement('p');hint.className='form-hint';hint.textContent='Use Photo capture preview to save a photo to the gallery. Capturing does not publish it.';content.append(hint);}
    }
    const act=async(type,values)=>{try{await vhUiCommand(timeline,type,values);if(type==='comment_post'&&link.socialDrafts?.[values.postId]===values.text){delete link.socialDrafts[values.postId];content._vhFeedSignature=null;}await vh2Poll(companion,timeline);if(values.postId&&!link.socialPosts.some(p=>p.id===values.postId)){const result=await vh2Request(timeline,'/vh2/library?worldId='+encodeURIComponent(link.worldId)+vh2ConversationQuery(timeline)+'&kind=post&id='+encodeURIComponent(values.postId));if(result.item){link.libraryPosts=merge(link.libraryPosts,[result.item]);await saveVirtualHumansState();}}}catch(error){showToast(error.message,'error');}if(state.activeCompanionId===companion.id&&getActiveCompanionTimeline(companion.id)===timeline)renderCompanionSocialPanel(companion);if(author&&state.view==='vhWorkspace')vhWorkspaceSpecial(true);};
    const published=posts.filter(p=>p.status==='published').reverse();
    if(!author&&!published.length){
        const empty=document.createElement('div');
        empty.className='vh-social-empty vh-profile-empty';
        const title=document.createElement('strong');
        title.textContent='No public posts yet';
        const help=document.createElement('p');
        help.textContent=link.agencyPaused?'Life updates are paused. Existing posts stay here.':
            link.socialSettings?.enabled?'New posts will appear here when they share something.':
                'Open Posting settings to choose whether they share updates.';
        empty.append(title,help);
        content.append(empty);
    }
    for(const post of published){
        const card=document.createElement('article');card.className='companion-social-post';
        const handle=String(companion.name||'profile').replace(/[^a-z0-9]/gi,'').toLowerCase();
        const avatar=companion.profilePhoto?`<img src="${escapeHTML(companion.profilePhoto)}" alt="">`:escapeHTML(companionInitials(companion.name));
        const date=new Date(post.publishedAt),stamp=date.toLocaleDateString(undefined,{month:'short',day:'numeric',...(date.getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{})});
        card.dataset.socialPost=post.id;
        card.innerHTML=`<header class="vh-feed-post-head"><span class="vh-feed-avatar">${avatar}</span><div><strong>${escapeHTML(companion.name)}</strong><span>@${escapeHTML(handle)} · <time datetime="${date.toISOString()}" title="${escapeHTML(date.toLocaleString())}">${escapeHTML(stamp)}</time></span></div><details class="vh-feed-post-info"><summary aria-label="Post details">•••</summary><p>${post.origin==='authored_starter'?'From their starting profile':escapeHTML(post.captureContext?.placeLabel||'A moment from their life')}</p></details></header>${post.caption?`<p class="vh-feed-caption">${escapeHTML(post.caption)}</p>`:''}${post.assetId?`<button type="button" class="vh-feed-photo" aria-label="Open full photo"><img loading="lazy" src="${escapeHTML(vh2PhotoAssetUrl(link.worldId,post.assetId,timeline))}" alt="${escapeHTML(post.caption||'Photo from '+companion.name)}"></button>`:''}<div class="vh-feed-actions"></div>`;
        vh2PhotoFallback(card.querySelector('.vh-feed-photo img'));
        card.querySelector('.vh-feed-photo')?.addEventListener('click',()=>vh2OpenFeedPhoto(link,post,timeline));
        const actions=card.querySelector('.vh-feed-actions'),like=document.createElement('button');like.type='button';like.className='vh-feed-like'+(post.likedByPlayer?' is-liked':'');like.setAttribute('aria-pressed',String(!!post.likedByPlayer));like.setAttribute('aria-label',post.likedByPlayer?'Unlike post':'Like post');like.innerHTML=vh2FeedIcon('heart')+'<span>'+(post.likedByPlayer?'Liked':'Like')+'</span>';like.onclick=async()=>{like.disabled=true;try{await act('like_post',{postId:post.id,liked:!post.likedByPlayer});}finally{like.disabled=false;}};actions.append(like);
        const comments=document.createElement('details');comments.className='vh-feed-comments';comments.open=!!link.socialOpenComments?.[post.id];comments.innerHTML=`<summary>${post.comments.length?'View '+post.comments.length+' comment'+(post.comments.length===1?'':'s'):'Add a comment'}</summary>`;comments.ontoggle=()=>{if(comments.isConnected)(link.socialOpenComments||={})[post.id]=comments.open;};
        const commentButton=document.createElement('button');commentButton.type='button';commentButton.setAttribute('aria-label','Comment on post');commentButton.innerHTML=vh2FeedIcon('comment')+'<span>'+(post.comments.length||'Comment')+'</span>';commentButton.onclick=()=>{(link.socialOpenComments||={})[post.id]=true;comments.open=true;comments.querySelector('input').focus();comments.scrollIntoView({block:'nearest'});};actions.append(commentButton);
        if(author){const withdraw=document.createElement('button');withdraw.type='button';withdraw.textContent='Withdraw post';withdraw.onclick=()=>{withdraw.disabled=true;return act('withdraw_post',{postId:post.id});};card.querySelector('.vh-feed-post-info > p').append(document.createElement('br'),withdraw);}
        for(const comment of post.comments){const row=document.createElement('p');const who=comment.authorName||(comment.authorId===timeline.vh2.personaId||comment.authorId===timeline.personaId?'You':'Contact');row.innerHTML=`<strong>${escapeHTML(who)}</strong> ${escapeHTML(comment.text)}`;comments.append(row);}
        const form=document.createElement('form'),input=document.createElement('input'),send=document.createElement('button');input.maxLength=500;input.required=true;input.placeholder='Add a comment…';input.setAttribute('aria-label','Comment on post');input.value=link.socialDrafts?.[post.id]||'';input.oninput=()=>{(link.socialDrafts ||= {})[post.id]=input.value;};send.type='submit';send.textContent='Post';form.append(input,send);
        form.onsubmit=async event=>{event.preventDefault();if(!input.value.trim()||send.disabled)return;send.disabled=true;send.textContent='Posting…';input.blur();try{await act('comment_post',{postId:post.id,text:input.value});}finally{send.disabled=false;send.textContent='Post';}};comments.append(form);card.append(comments);content.append(card);

    }
    content.querySelectorAll('.vh-feed-load').forEach(load=>content.append(load));
    content.scrollTop=scrollTop;
    if(focused?.id){const input=content.querySelector(`[data-social-post="${CSS.escape(focused.id)}"] .vh-feed-comments input`);if(input){input.focus({preventScroll:true});input.setSelectionRange(focused.start,focused.end);}}
}

function vh2RenderAgency(host,companion,timeline){
    const agency=timeline.vh2.agency,editor=document.createElement('details');
    editor.innerHTML='<summary>Life expression & spontaneous plans</summary><p class="form-hint">Recorded experiences can prompt invitations, photo captures and later sharing. Choices consider interest, novelty, needs and attention. Gallery ideas save their original prompt and references without generating images. Automatic rendering requires a selected social post and enabled image generation. Manual generation remains available.</p>';
    const enabled=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=agency.policy.enabled;check.dataset.agencyEnabled='';enabled.append(check,' Enable spontaneous plans, capture and sharing');editor.append(enabled);
    const basic=document.createElement('div'),advanced=document.createElement('details');advanced.innerHTML='<summary>Decision tuning</summary>';editor.append(basic,advanced);
    for(const [key,label,min,max] of [['captureInterest','Interest in taking photos',0,100],['sharingInterest','Interest in sharing photos',0,100],['sociability','Desire to initiate plans',0,100],['noveltyWeight','Influence of unfamiliar places',0,50],['minEnergy','Minimum energy',0,100],['maxStress','Maximum stress',0,100],['captureThreshold','Capture decision threshold',0,200],['shareThreshold','Sharing decision threshold',0,200],['invitationThreshold','Invitation decision threshold',0,200],['captureCooldownMinutes','Minimum minutes between captures',5,1440],['postCooldownMinutes','Minimum minutes between posts',5,1440],['inviteCooldownMinutes','Minimum minutes between invitations',10,10080],['maxPendingCaptures','Maximum unrendered moments',1,12]]){
        const labelNode=document.createElement('label'),input=document.createElement('input');labelNode.className='form-label';labelNode.textContent=label;input.type='number';input.className='form-input';input.required=true;input.min=min;input.max=max;input.step=1;input.value=agency.policy[key];input.dataset.agencyPolicy=key;labelNode.append(input);(['captureInterest','sharingInterest','sociability'].includes(key)?basic:advanced).append(labelNode);
    }
    const save=document.createElement('button');save.type='button';save.className='tool-btn';save.textContent='Save life expression';save.onclick=async()=>{
        if([...editor.querySelectorAll('input[type=number]')].some(i=>!i.reportValidity()))return;
        save.disabled=true;const policy={enabled:check.checked,...Object.fromEntries([...editor.querySelectorAll('[data-agency-policy]')].map(i=>[i.dataset.agencyPolicy,Number(i.value)]))};
        try{await vhUiCommand(timeline,'configure_life_expression',{policy});}catch(error){showToast(error.message,'error');}finally{save.disabled=false;}
    };editor.append(save);
    const trace=document.createElement('details');trace.innerHTML='<summary>Why these choices?</summary>';
    for(const decision of agency.decisions.slice(-8).reverse()){const row=document.createElement('p');row.className='form-hint';row.textContent=`${decision.kind}: ${decision.accepted?'chosen':'passed over'} · ${decision.score.toFixed(1)} / ${decision.threshold} · `+Object.entries(decision.components).map(([key,value])=>`${key} ${value>=0?'+':''}${value.toFixed(1)}`).join(', ');trace.append(row);}
    editor.append(trace);host.append(editor);
}

async function vh2LocalMirrorStatus(timeline){
 if(!timeline?.vh2?.worldId)return {available:false};
 return mcpBridgeRequest('/vh2/mirror?worldId='+encodeURIComponent(timeline.vh2.worldId),{timeoutMs:15000});
}
async function vh2SyncLocalMirror(timeline,options={}){
 const link=timeline?.vh2;if(!link?.hostId||!link.worldId)throw Error('Only a cloud-hosted life can update a local mirror.');
 const existing=vh2MirrorLocks.get(link.worldId);if(existing)return existing;
 const operation=(async()=>{
  if(!options.force&&link.localMirrorRevision>=link.revision)return {available:true,worldId:link.worldId,revision:link.localMirrorRevision,savedAt:link.localMirrorSavedAt};
  const response=await vh2Fetch(timeline,'/vh2/backup?worldId='+encodeURIComponent(link.worldId),{timeoutMs:120000});
  const archive=await response.blob();
  const result=await mcpBridgeRequest('/vh2/mirror?worldId='+encodeURIComponent(link.worldId),{method:'POST',body:archive,timeoutMs:120000});
  if(timeline.vh2===link&&link.hostId){for(const store of Object.values(state.companionTimelines||{}))for(const session of store.sessions||[])if(session.vh2?.worldId===link.worldId&&session.vh2?.hostId===link.hostId){session.vh2.localMirrorRevision=result.revision;session.vh2.localMirrorSavedAt=result.savedAt;session.vh2.localMirrorError='';}await saveVirtualHumansState();}
  return result;
 })().catch(async error=>{if(timeline?.vh2===link){for(const store of Object.values(state.companionTimelines||{}))for(const session of store.sessions||[])if(session.vh2?.worldId===link.worldId&&session.vh2?.hostId===link.hostId){session.vh2.localMirrorError=error.message;session.vh2.localMirrorAttemptedAt=Date.now();}await saveVirtualHumansState();}throw error;}).finally(()=>vh2MirrorLocks.delete(link.worldId));
 vh2MirrorLocks.set(link.worldId,operation);return operation;
}
function vh2ScheduleLocalMirror(timeline,revision){
 const link=timeline?.vh2;if(!link?.hostId||!link.worldId||!Number.isInteger(revision)||revision<=(link.localMirrorRevision||0)||vh2MirrorTimers.has(link.worldId))return;
 const elapsed=Date.now()-(link.localMirrorSavedAt||0),delay=Math.max(3000,60000-elapsed);
 const timer=setTimeout(()=>{vh2MirrorTimers.delete(link.worldId);if(timeline?.vh2===link&&link.hostId)vh2SyncLocalMirror(timeline).catch(()=>{});},delay);
 vh2MirrorTimers.set(link.worldId,timer);
}
function vh2PrivateHostConfig(baseUrl,accessToken){
 let parsed;try{parsed=new URL(String(baseUrl||'').trim());}catch(_){throw Error('Enter the complete private host URL.');}
 const local=['localhost','127.0.0.1','::1'].includes(parsed.hostname);
 if(parsed.username||parsed.password||(!local&&parsed.protocol!=='https:')||(local&&!['http:','https:'].includes(parsed.protocol)))throw Error('Private hosts must use HTTPS. Plain HTTP is allowed only for localhost testing.');
 const token=String(accessToken||'').trim();if(token.length<32)throw Error('The access token must contain at least 32 characters.');
 return {baseUrl:parsed.origin+parsed.pathname.replace(/\/+$/,''),accessToken:token};
}
async function vh2VerifyPrivateHost(config,timeoutMs=15000){
 const health=await mcpBridgeRequest('/health',{...config,timeoutMs});
 if(health?.capabilities?.privateVh2Host!==true||health.capabilities.vh2SelfHostProtocol!==1)throw Error('That address is not a compatible private VH2 host. No life was uploaded.');
 return health;
}
async function vh2FreezeForTransfer(timeline){
 await vh2Flush(timeline);const link=timeline.vh2;
 const projection=await vh2Request(timeline,'/vh2/projection?worldId='+encodeURIComponent(link.worldId));
 const flags={running:projection.state.running===true,autoReplies:projection.state.integration?.autoReplies===true,revision:projection.revision};
 if(flags.autoReplies)await vhUiCommand(timeline,'configure_auto_replies',{enabled:false});
 if(flags.running)await vhUiCommand(timeline,'set_running',{running:false});
 const readiness=await vh2Request(timeline,'/vh2/transfer-readiness?worldId='+encodeURIComponent(link.worldId));
 if(!readiness.ready){const item=readiness.active?.[0];throw Error(`The source is paused, but ${item?.kind||'provider'} work is still ${item?.status||'in progress'}. Wait for it to settle, review unknown outcomes if shown, then retry the transfer.`);}
 flags.revision=(await vh2Request(timeline,'/vh2/projection?worldId='+encodeURIComponent(link.worldId))).revision;
 return flags;
}
async function vh2MoveToPrivateHost(companion,timeline,rawConfig,status){
 if(timeline.vh2.hostId)throw Error('This life is already hosted elsewhere.');
 if(companionTextProviderId(companion)==='local')throw Error('This human’s current text provider runs only on this computer. Choose a cloud-capable text provider before moving this life.');
 const priorImageProvider=safeJsonClone(timeline.vh2.imageProvider||{});
 const config=vh2PrivateHostConfig(rawConfig.baseUrl,rawConfig.accessToken);status.textContent='Testing the private host…';
 await vh2VerifyPrivateHost(config);
 status.textContent='Checking for unfinished provider work…';const flags=await vh2FreezeForTransfer(timeline);
 status.textContent='Packing current life, conversations, memories and media into a verified checkpoint…';const archive=await (await vh2Fetch(timeline,'/vh2/transfer-checkpoint?worldId='+encodeURIComponent(timeline.vh2.worldId),{timeoutMs:1800000})).blob();
 status.textContent='Moving the checkpoint directly to your private host. Large media libraries can take several minutes…';let result;
 try{result=await mcpBridgeRequest('/vh2/restore',{method:'POST',body:archive,timeoutMs:1800000,...config});}
 catch(error){
  if(error.status!==409)throw error;
  const existing=await mcpBridgeRequest('/vh2/projection?worldId='+encodeURIComponent(timeline.vh2.worldId),{...config,timeoutMs:15000});
  if(existing.revision<flags.revision+1||existing.state.integration?.sourceCompanionId!==companion.id)throw Error('That host already contains a different life with this identity. Use a fresh self-host data volume.');
  result={worldId:existing.worldId,revision:existing.revision};
 }
 if(result.worldId!==timeline.vh2.worldId)throw Error('The private host returned the wrong life identity. The local life remains paused.');
 const hostId='vh_host_'+crypto.randomUUID();state.globalSettings.vh2SelfHosts||={};state.globalSettings.vh2SelfHosts[hostId]={name:'Private VH2 host',...config,createdAt:Date.now()};
 vh2SetWorldHost(companion.id,timeline.vh2.worldId,hostId);await vh2PersistHostOwnership();
 status.textContent='Connecting the text provider on the private host…';
 try{
  await vh2SyncProvider(companion,{timeline});
  let photoWarning='';
  if(priorImageProvider.enabled){
   if(priorImageProvider.provider==='openrouter'){
    timeline.vh2.imageProvider=priorImageProvider;
    try{await vh2SyncImageConfiguration(companion,timeline,{fromStudio:true});}catch(error){photoWarning=' Reconnect background photos on the private host: '+error.message;}
   }else photoWarning=' Re-enter the background image provider credential on this private host before enabling automatic photos.';
  }
  if(flags.autoReplies)await vhUiCommand(timeline,'configure_auto_replies',{enabled:true});
  if(flags.running)await vhUiCommand(timeline,'set_running',{running:true});
  await vh2Poll(companion,timeline,{force:true,throwOnError:true});
  status.textContent='Cloud is active. Saving the first local mirror…';
  await vh2SyncLocalMirror(timeline,{force:true});
  status.textContent='Cloud is primary. The original local life is paused and its mirror is current.'+photoWarning;
  vh2RefreshControlsAfterHostChange(companion);
 }catch(error){await vh2PersistHostOwnership();throw Error('The cloud copy was created safely but remains paused: '+error.message);}
}
async function vh2PromoteLocalMirror(companion,timeline,status,flags,options={}){
 const oldWorldId=timeline.vh2.worldId,oldHostId=timeline.vh2.hostId;
 timeline.vh2.handoffId||=crypto.randomUUID();await saveVirtualHumansState();
 status.textContent='Promoting the saved local mirror…';const query='?worldId='+encodeURIComponent(oldWorldId)+'&companionId='+encodeURIComponent(companion.id)+'&importId='+encodeURIComponent(timeline.vh2.handoffId);
 const result=await mcpBridgeRequest('/vh2/mirror/promote'+query,{method:'POST',timeoutMs:120000}),restored=result.worlds?.[0];if(!restored)throw Error('The local service did not return the promoted life mapping.');
 for(const session of state.companionTimelines?.[companion.id]?.sessions||[])if(session.vh2?.worldId===oldWorldId){const persona=session.vh2.conversationPersonaId||session.vh2.canonicalPersonaId;session.vh2.worldId=restored.canonicalWorldId||restored.worldId;session.vh2.conversationPersonaId=restored.personaMap?.[persona]||persona;session.vh2.canonicalPersonaId=restored.personaMap?.[session.vh2.canonicalPersonaId]||session.vh2.canonicalPersonaId;for(const key of ['hostId','handoffId','localMirrorRevision','localMirrorSavedAt','localMirrorError','localMirrorAttemptedAt'])delete session.vh2[key];session.vh2.assetUrls={};session.messages=[];}
 if(options.emergency){const record=state.globalSettings.vh2SelfHosts?.[oldHostId];if(record){record.detachedAt=Date.now();record.name='Detached after local failover';record.accessToken='';}}
 else if(!Object.values(state.companionTimelines||{}).some(store=>(store.sessions||[]).some(session=>session.vh2?.hostId===oldHostId)))delete state.globalSettings.vh2SelfHosts[oldHostId];
 await vh2PersistHostOwnership();
 try{await vh2SyncProvider(companion,{timeline});if(flags.autoReplies)await vhUiCommand(timeline,'configure_auto_replies',{enabled:true});if(flags.running)await vhUiCommand(timeline,'set_running',{running:true});await vh2Poll(companion,timeline,{force:true,throwOnError:true});status.textContent=options.emergency?'The saved local mirror is now active. The unreachable cloud copy was detached and may contain newer changes.':'This device is now primary. The cloud life is paused.';vh2RefreshControlsAfterHostChange(companion);}
 catch(error){throw Error('The local mirror was promoted but remains paused: '+error.message);}
}
async function vh2BringHome(companion,timeline,status){
 if(!timeline.vh2.hostId)throw Error('This life is already on this device.');
 status.textContent='Pausing cloud and checking unfinished provider work…';const flags=await vh2FreezeForTransfer(timeline);
 status.textContent='Saving the final cloud revision to the local mirror…';await vh2SyncLocalMirror(timeline,{force:true});
 return vh2PromoteLocalMirror(companion,timeline,status,flags);
}
async function vh2EmergencyLocalFailover(companion,timeline,status){
 if(!timeline.vh2.hostId)throw Error('This life is already on this device.');
 let cloudReachable=false;try{await vh2VerifyPrivateHost(vh2HostOptions(timeline),5000);cloudReachable=true;}catch(_){}
 if(cloudReachable)throw Error('The private cloud is reachable. Use “Switch back to this computer” so its final revision is synced and the cloud life is paused first.');
 const mirror=await vh2LocalMirrorStatus(timeline);if(!mirror.available)throw Error(mirror.error||'No local mirror has been saved for this life yet.');
 status.textContent='Cloud is unreachable. Promoting local mirror revision '+mirror.revision+' saved '+new Date(mirror.savedAt).toLocaleString()+'…';
 const flags={running:timeline.vh2.running!==false,autoReplies:timeline.vh2.autoReplies!==false};
 return vh2PromoteLocalMirror(companion,timeline,status,flags,{emergency:true});
}
function vh2GeneratePrivateServerKey(){
 const bytes=new Uint8Array(32);crypto.getRandomValues(bytes);
 return [...bytes].map(value=>value.toString(16).padStart(2,'0')).join('');
}
async function vh2CopyText(value){
 if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(value);return;}
 const temporary=document.createElement('textarea');temporary.value=value;temporary.setAttribute('readonly','');temporary.style.cssText='position:fixed;left:-10000px;top:0';document.body.append(temporary);temporary.select();
 try{if(!document.execCommand('copy'))throw Error('Copy is not available in this browser.');}finally{temporary.remove();}
}
function vh2PrivateHostFields(container,prefill={}){
 const fields=document.createElement('div');fields.className='vh-cloud-fields';
 const urlId='vh-cloud-url-'+crypto.randomUUID(),urlHelpId=urlId+'-help';
 const urlGroup=document.createElement('div');urlGroup.className='vh-cloud-field';
 const urlLabel=document.createElement('label');urlLabel.className='form-label';urlLabel.htmlFor=urlId;urlLabel.textContent='Server address';
 const url=document.createElement('input');url.id=urlId;url.type='url';url.className='form-input';url.placeholder='https://your-service.up.railway.app';url.value=prefill.baseUrl||'';url.autocomplete='url';url.required=true;url.setAttribute('aria-describedby',urlHelpId);
 const urlHint=document.createElement('small');urlHint.className='vh-cloud-field-hint';urlHint.id=urlHelpId;urlHint.textContent='Paste the HTTPS address your host created after the service deployed. For Railway, copy the generated public domain from Networking.';
 urlGroup.append(urlLabel,url,urlHint);
 const tokenId='vh-cloud-token-'+crypto.randomUUID(),tokenHelpId=tokenId+'-help';
 const tokenGroup=document.createElement('div');tokenGroup.className='vh-cloud-field';
 const tokenLabel=document.createElement('label');tokenLabel.className='form-label';tokenLabel.htmlFor=tokenId;tokenLabel.textContent='Private server key';
 const token=document.createElement('input');token.id=tokenId;token.type='password';token.className='form-input';token.autocomplete='off';token.placeholder='Paste the private key from host setup';token.required=true;token.minLength=32;token.setAttribute('aria-describedby',tokenHelpId);
 const tokenHint=document.createElement('small');tokenHint.className='vh-cloud-field-hint';tokenHint.id=tokenHelpId;tokenHint.textContent='Use the private key created during host setup—not your hosting password or AI key. It stays on this device and is omitted from exports.';
 tokenGroup.append(tokenLabel,token,tokenHint);fields.append(urlGroup,tokenGroup);container.append(fields);return {url,token};
}
function vh2StorageByteSize(bytes){
 const value=Math.max(0,Number(bytes)||0),units=['B','KB','MB','GB','TB'];let amount=value,index=0;
 while(amount>=1024&&index<units.length-1){amount/=1024;index++;}
 const digits=index===0?0:amount>=100?0:amount>=10?1:2;
 return amount.toLocaleString(undefined,{minimumFractionDigits:digits,maximumFractionDigits:digits})+' '+units[index];
}
function vh2RenderStorageControls(panel,timeline){
 const storage=document.createElement('section');storage.className='vh-life-storage';storage.setAttribute('aria-label','Life service storage');
 storage.innerHTML='<div class="vh-storage-heading"><span class="vh-storage-scope">Whole service</span><div><h3>Life service storage</h3><p>See what the active VH2 service is keeping, and resolve old engine detail without flattening the person.</p></div></div><div class="vh-storage-retention" aria-label="How life history is retained"><div><span>Recent detail</span><strong>Fine-grained engine steps</strong><p>A bounded recent window stays available for diagnosis.</p></div><div><span>Permanent</span><strong>Priority landmarks</strong><p>Important and tentpole changes remain in the life outline.</p></div><div><span>Current truth</span><strong>Verified checkpoint</strong><p>The complete present state remains replayable after resolution.</p></div></div><p class="vh-storage-durable"><strong>Kept exactly:</strong> the chat transcript, current person and relationships, authored facts, media, important memories, tentpoles and anything creator-pinned. Routine memories keep 30 days/up to 512 records; notable memories keep one year/up to 2,048. Old texture—like an ordinary dinner 100 nights ago—can resolve without erasing who this person is.</p>';
 const readout=document.createElement('div');readout.className='vh-storage-readout';readout.hidden=true;
 readout.innerHTML='<div class="vh-storage-metrics"><div><span>Service on disk</span><strong data-storage-total>—</strong><small data-storage-files></small></div><div><span>Space already reusable</span><strong data-storage-reclaimable>—</strong><small>Unused database pages; optimization can also resolve old detail.</small></div><div><span>This life’s media</span><strong data-storage-media>—</strong><small data-storage-service-media></small></div><div><span>This life’s current state</span><strong data-storage-state>—</strong><small data-storage-state-detail>The complete verified present, not a summary.</small></div></div><div class="vh-storage-history"><span class="vh-storage-history-icon" aria-hidden="true">↳</span><div><strong data-storage-detail>—</strong><p data-storage-resolution></p></div><div><strong data-storage-lifetime>—</strong><p>Lifetime revisions still count every accepted change.</p></div><div><strong data-storage-landmark-count>—</strong><p>Priority landmarks stay permanent.</p></div></div><div class="vh-storage-landmarks"><div class="vh-storage-subheading"><div><h4>Permanent landmarks</h4><p>Recent important and tentpole events, newest first.</p></div><span>Priority 2–3</span></div><ol data-storage-landmarks></ol><p class="vh-storage-empty" data-storage-landmark-empty hidden>No important landmarks yet. They will appear here as the life reaches meaningful turning points.</p></div>';
 const maintenance=document.createElement('div');maintenance.className='vh-storage-maintenance';
 maintenance.innerHTML='<div><h4>Resolve old detail and return space to disk</h4><p>This maintenance affects every life stored by this service. It replaces old low-level engine steps with verified checkpoints, removes stale routine/notable memory rows outside the visible retention policy, and compacts completed provider jobs; those records cannot be inspected afterward.</p><p data-storage-pause></p></div>';
 const actions=document.createElement('div');actions.className='vh-storage-actions';
 const refresh=document.createElement('button');refresh.type='button';refresh.className='tool-btn';refresh.textContent='Refresh storage';
 const optimize=document.createElement('button');optimize.type='button';optimize.className='btn btn-primary';optimize.textContent='Optimize service storage';
 actions.append(refresh,optimize);maintenance.append(actions);readout.append(maintenance);
 const status=document.createElement('p');status.className='vh-storage-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.textContent=timeline?.vh2?.worldId?'Storage details load when this panel opens.':'Start this life to inspect its service storage.';
 storage.append(readout,status);panel.append(storage);
 if(!timeline?.vh2?.worldId)return;
 let loaded=false,loading=false;
 const number=value=>(Math.max(0,Number(value)||0)).toLocaleString();
 const set=(selector,value)=>{const node=readout.querySelector(selector);if(node)node.textContent=value;};
 const renderLandmarks=items=>{
  const list=readout.querySelector('[data-storage-landmarks]'),empty=readout.querySelector('[data-storage-landmark-empty]');list.replaceChildren();
  const visible=(Array.isArray(items)?items:[]).slice(0,6);empty.hidden=visible.length>0;
  for(const item of visible){
   const row=document.createElement('li'),priority=document.createElement('span'),copy=document.createElement('div'),summary=document.createElement('strong'),meta=document.createElement('small');
   priority.className='vh-storage-priority is-'+(Number(item.priority)===3?'tentpole':'important');priority.textContent=Number(item.priority)===3?'Tentpole':'Important';
   summary.textContent=item.summary||String(item.kind||'Life landmark').toLowerCase().replaceAll('_',' ');
   const raw=Number(item.at)||0,date=new Date(raw>0&&raw<1e12?raw*1000:raw),dateText=Number.isFinite(date.getTime())?date.toLocaleString():'Time unavailable';
   meta.textContent=dateText+' · revision '+number(item.sequence);copy.append(summary,meta);row.append(priority,copy);list.append(row);
  }
 };
 const render=data=>{
  readout.hidden=false;
  set('[data-storage-total]',vh2StorageByteSize(data.serviceDiskBytes));
  const fileParts=[vh2StorageByteSize(data.databaseFileBytes)+' database'];if(Number(data.walBytes))fileParts.push(vh2StorageByteSize(data.walBytes)+' active write log');if(Number(data.sharedMemoryBytes))fileParts.push(vh2StorageByteSize(data.sharedMemoryBytes)+' shared memory');
  set('[data-storage-files]',fileParts.join(' · '));
  set('[data-storage-reclaimable]',vh2StorageByteSize(data.reclaimableBytes));
  set('[data-storage-media]',vh2StorageByteSize(data.photoBytes)+' · '+number(data.photoCount)+' file'+(Number(data.photoCount)===1?'':'s'));
  const captureBytes=Number(data.servicePhotoSnapshotBytes)||0,legacyCaptures=Number(data.serviceLegacyPhotoSnapshotCount)||0;
  let mediaDetail=vh2StorageByteSize(data.servicePhotoBytes)+' media across this service · '+vh2StorageByteSize(captureBytes)+' frozen photo context.';
  if(legacyCaptures)mediaDetail+=' '+number(legacyCaptures)+' legacy capture'+(legacyCaptures===1?' is':'s are')+' resolved during optimization.';
  else mediaDetail+=' New captures keep only the fields needed to reproduce the image.';
  mediaDetail+=' New image imports are resized, compressed and deduplicated; existing media is not degraded.';
  set('[data-storage-service-media]',mediaDetail);
  set('[data-storage-state]',vh2StorageByteSize(data.stateBytes));
  const memory=data.memoryPriorities||{};
  set('[data-storage-state-detail]','Complete verified present · '+number(data.memoryCount)+' indexed memories ('+number(memory.important)+' important, '+number(memory.tentpole)+' tentpole).');
  set('[data-storage-detail]',number(data.retainedEventRows)+' recent detailed step'+(Number(data.retainedEventRows)===1?'':'s'));
  set('[data-storage-lifetime]',number(data.lifetimeRevision)+' lifetime revision'+(Number(data.lifetimeRevision)===1?'':'s'));
  set('[data-storage-landmark-count]',number(data.landmarkCount)+' permanent landmark'+(Number(data.landmarkCount)===1?'':'s'));
  const over=Number(data.retainedEventRows)>Number(data.eventWindowLimit),resolved=Number(data.retainedEventRows)<=2&&Number(data.lifetimeRevision)>Number(data.retainedEventRows);
  set('[data-storage-resolution]',over?'Background resolution is pending; the recent-detail window is '+number(data.eventWindowLimit)+' steps.':resolved?'Older routine detail has been resolved into a verified checkpoint.':'Within the '+number(data.eventWindowLimit)+'-step recent-detail window.');
  const running=timeline.vh2.running!==false,pause=readout.querySelector('[data-storage-pause]');optimize.disabled=running;
  pause.className=running?'is-warning':'';pause.textContent=running?'Pause this life first. Every other life on this service must also be paused before optimization can begin.':'Ready on this life. Make sure every other life on this service is paused and provider work has finished.';
 };
 const load=async(force=false)=>{
  if(loading||loaded&&!force)return;loading=true;refresh.disabled=true;status.classList.remove('is-error','is-success');status.textContent='Reading storage totals and permanent landmarks…';
  try{
   const world=encodeURIComponent(timeline.vh2.worldId),[data,outline]=await Promise.all([
    vh2Request(timeline,'/vh2/storage?worldId='+world),
    vh2Request(timeline,'/vh2/landmarks?worldId='+world+'&minimumPriority=2'),
   ]);
   render(data);renderLandmarks(outline.landmarks);loaded=true;status.textContent='Storage totals are current for this service.';
  }catch(error){status.classList.add('is-error');status.textContent='Storage details could not be loaded. '+error.message;}
  finally{loading=false;refresh.disabled=false;}
 };
 refresh.onclick=()=>load(true);
 optimize.onclick=async()=>{
  if(timeline.vh2.running!==false)return;
  if(!confirm('Optimize storage for every life on this service?\n\nCurrent state, exact chats, relationships, authored facts, photos, important memories, tentpoles and creator-pinned memories are preserved. Old low-level engine steps, stale routine/notable memories and completed-job payloads are removed and cannot be inspected afterward. Every life must be paused.'))return;
  optimize.disabled=true;refresh.disabled=true;status.classList.remove('is-error','is-success');status.textContent='Optimizing the whole life service… Keep Horde Studio and the server open. A large database can take several minutes.';
  try{
   const result=await vh2Request(timeline,'/vh2/storage/optimize?worldId='+encodeURIComponent(timeline.vh2.worldId),{method:'POST',timeoutMs:1800000});
   loaded=false;await load(true);const reclaimed=vh2StorageByteSize(result.bytesReclaimed);status.classList.add('is-success');status.textContent='Optimization complete. '+reclaimed+' returned to disk; current state and durable human history were verified.';showToast('Life service storage optimized. '+reclaimed+' returned to disk.','success');
  }catch(error){status.classList.add('is-error');status.textContent='Storage was not optimized. '+error.message;showToast(error.message,'error');}
  finally{refresh.disabled=false;optimize.disabled=timeline.vh2.running!==false;}
 };
 panel.addEventListener('toggle',()=>{if(panel.open)load();});
}
function vh2RenderBackupControls(host,companion,timeline){
 const panel=document.createElement('details');panel.innerHTML='<summary>Private server & recovery</summary><p class="form-hint">Choose where this life actively runs. A private server can keep it living and replying while this computer is off.</p>';
 const archiveTools=document.createElement('section');archiveTools.className='vh-private-archive';archiveTools.innerHTML='<h3>Portable archive <span>Optional</span></h3><p class="form-hint">This is a downloadable recovery file, not cloud hosting. Use it to keep an offline snapshot or restore a timeline on this computer.</p>';
 if(timeline?.vh2?.worldId){
  const download=document.createElement('button');download.type='button';download.className='tool-btn';download.textContent='Download timeline backup';
  download.onclick=async()=>{download.disabled=true;try{const response=await vh2Fetch(timeline,'/vh2/backup?worldId='+encodeURIComponent(timeline.vh2.worldId));const url=URL.createObjectURL(await response.blob()),a=document.createElement('a');a.href=url;a.download='horde-vh2-'+timeline.vh2.worldId+'.vh2.gz';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}catch(error){showToast(error.message,'error');}finally{download.disabled=false;}};archiveTools.append(download);
 }
 const hosting=document.createElement('section');hosting.className='vh-private-hosting';hosting.setAttribute('aria-label','Private server hosting');
 const status=document.createElement('p');status.className='vh-cloud-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 if(timeline?.vh2?.hostId){
  const saved=state.globalSettings?.vh2SelfHosts?.[timeline.vh2.hostId];
  if(!saved?.baseUrl||!saved.accessToken){
   hosting.innerHTML='<div class="vh-cloud-heading"><span class="vh-cloud-state is-warning">Connection needed</span><div><h3>Reconnect this life’s private server</h3><p>The life is still assigned to its private server, but this computer no longer has the server address or token. Reconnecting does not upload, overwrite or start a second copy.</p></div></div>';
   const fields=vh2PrivateHostFields(hosting,saved||{}),reconnect=document.createElement('button');reconnect.type='button';reconnect.className='btn btn-primary';reconnect.textContent='Reconnect private server';
   reconnect.onclick=async()=>{reconnect.disabled=true;try{const config=vh2PrivateHostConfig(fields.url.value,fields.token.value);await vh2VerifyPrivateHost(config);state.globalSettings.vh2SelfHosts||={};state.globalSettings.vh2SelfHosts[timeline.vh2.hostId]={name:saved?.name||'Private VH2 host',...config,createdAt:saved?.createdAt||Date.now()};await persistGlobalSettingsOnly();fields.token.value='';status.textContent='Private host reconnected.';await vh2Poll(companion,timeline,{force:true,throwOnError:true});}catch(error){status.textContent=error.message;}finally{reconnect.disabled=false;}};hosting.append(reconnect);
  }else{
   hosting.innerHTML='<div class="vh-cloud-heading"><span class="vh-cloud-state is-connected">Private server is primary</span><div><h3>This life is running on your private server</h3><p>It keeps living and replying when this computer is off. This computer is not running a second copy.</p></div></div>';
   const runtime=document.createElement('div');runtime.className='vh-cloud-runtime';
   const primary=document.createElement('div');primary.className='vh-cloud-runtime-node is-primary';primary.innerHTML='<span>ACTIVE</span><strong>Private server</strong><small></small>';primary.querySelector('small').textContent=saved.baseUrl;
   const recovery=document.createElement('div');recovery.className='vh-cloud-runtime-node';recovery.innerHTML='<span>PAUSED</span><strong>This computer</strong><small>Recovery mirror only</small>';runtime.append(primary,recovery);hosting.append(runtime);
   const mirror=document.createElement('p');mirror.className='vh-cloud-mirror';mirror.textContent=timeline.vh2.localMirrorSavedAt?'Local recovery mirror · revision '+timeline.vh2.localMirrorRevision+' · updated '+new Date(timeline.vh2.localMirrorSavedAt).toLocaleString():(timeline.vh2.localMirrorError?'Local recovery mirror needs attention: '+timeline.vh2.localMirrorError:'Creating the first local recovery mirror…');hosting.append(mirror);
   const actions=document.createElement('div');actions.className='vh-private-host-actions';
   const test=document.createElement('button');test.type='button';test.className='tool-btn';test.textContent='Test private server';test.onclick=async()=>{test.disabled=true;try{await vh2VerifyPrivateHost(vh2HostOptions(timeline));status.textContent='Private server connected.';}catch(error){status.textContent=error.message;}finally{test.disabled=false;}};
   const sync=document.createElement('button');sync.type='button';sync.className='tool-btn';sync.textContent='Update local recovery mirror';sync.onclick=async()=>{sync.disabled=true;try{status.textContent='Saving the current cloud revision locally…';const result=await vh2SyncLocalMirror(timeline,{force:true});mirror.textContent='Local recovery mirror · revision '+result.revision+' · updated '+new Date(result.savedAt).toLocaleString();status.textContent='The local recovery mirror is current.';}catch(error){status.textContent=error.message;}finally{sync.disabled=false;}};
   const home=document.createElement('button');home.type='button';home.className='btn btn-primary';home.textContent='Switch back to this computer';home.onclick=async()=>{if(!confirm('Pause the cloud life, sync its final revision, and make this computer primary?'))return;home.disabled=true;try{await vh2BringHome(companion,timeline,status);showToast('This computer is now primary.','success');}catch(error){status.textContent=error.message;showToast(error.message,'error');}finally{home.disabled=false;}};
   actions.append(home,test,sync);hosting.append(actions);
   const emergency=document.createElement('details');emergency.className='vh-cloud-emergency';emergency.innerHTML='<summary>Recovery if the private server is offline</summary><p>Use the last local mirror only when the server cannot be recovered. This detaches the remote copy to prevent two versions of the same life from running.</p>';
   const fallback=document.createElement('button');fallback.type='button';fallback.className='tool-btn';fallback.textContent='Emergency: use local backup';fallback.onclick=async()=>{if(!confirm('Emergency failover uses the last saved local backup without contacting the cloud. Continue only if the cloud cannot be recovered. If it resumes later, it must remain detached to avoid two diverging lives.'))return;fallback.disabled=true;try{await vh2EmergencyLocalFailover(companion,timeline,status);showToast('Local backup promoted. The cloud copy is detached.','success');}catch(error){status.textContent=error.message;showToast(error.message,'error');}finally{fallback.disabled=false;}};emergency.append(fallback);hosting.append(emergency);
  }
 }else if(timeline?.vh2?.worldId){
  hosting.innerHTML='<div class="vh-cloud-heading"><span class="vh-cloud-state">Runs on this computer</span><div><h3>Keep this life running when this computer is off</h3><p>Move the active life to a private VH2 server you control. Its history, memory and current state move together; the server becomes the only active runtime.</p></div></div><div class="vh-cloud-not-backup"><strong>This moves the running life—it is not just a cloud backup.</strong><span>After the move, this computer pauses the original and keeps a recovery mirror you can switch back to.</span></div>';
  const progress=document.createElement('ol');progress.className='vh-cloud-progress';progress.setAttribute('aria-label','Private server setup progress');
  for(const label of ['Choose host','Connect','Move life']){const item=document.createElement('li');item.innerHTML='<span></span><strong></strong>';item.querySelector('strong').textContent=label;progress.append(item);}hosting.append(progress);
  const pages=[1,2,3].map(step=>{const page=document.createElement('section');page.className='vh-cloud-step';page.dataset.cloudStep=String(step);hosting.append(page);return page;});
  pages[0].innerHTML='<h4>Choose where this life will run</h4><p>Horde Studio is local-first. To keep one life active while this computer is off, you need a separate hosting account. Horde does not sell or operate that host.</p><div class="vh-cloud-host-options" role="group" aria-label="Hosting choices"><button type="button" class="vh-cloud-host-card is-recommended" data-cloud-host="railway"><span class="vh-cloud-host-badge">Recommended</span><strong>Set up with Railway</strong><small>Guided · no terminal or domain</small><p>Usually starts at $5/month. You create the account; Horde walks you through the exact dashboard clicks.</p></button><button type="button" class="vh-cloud-host-card" data-cloud-host="existing"><span class="vh-cloud-host-badge">Already set up</span><strong>Connect my server</strong><small>About 1 minute</small><p>Use this if somebody already gave you a running VH2 server address and private key.</p></button><button type="button" class="vh-cloud-host-card" data-cloud-host="advanced"><span class="vh-cloud-host-badge">Advanced</span><strong>Use my own Linux server</strong><small>Terminal, DNS and Docker required</small><p>For people who already administer a VPS. Every required file and command is explained.</p></button></div><p class="vh-cloud-free-note"><strong>Why there is no “free host” recommendation:</strong> free services commonly sleep or erase local storage. That is unsafe for an always-running life. A free trial is fine for testing, not permanent storage.</p><div class="vh-cloud-host-guide" data-cloud-host-guide hidden></div>';
  const studioOrigin=location.protocol==='http:'||location.protocol==='https:'?location.origin:'the exact Horde Studio URL shown in your browser';
  const localProvider=companionTextProviderId(companion)==='local';
  if(localProvider){const warning=document.createElement('p');warning.className='vh-cloud-provider-warning';warning.innerHTML='<strong>One change is required before the final move.</strong> This human’s current text provider runs only on this computer. Choose a cloud-capable text provider so the hosted life can reply while this computer is off.';pages[0].insertBefore(warning,pages[0].querySelector('[data-cloud-host-guide]'));}
  pages[1].innerHTML='<h4>Connect to the running VH2 server</h4><p>Paste the address created by your host. If you used the Railway walkthrough, the private key is already filled in. Testing only checks the connection; it does not upload or change this life.</p>';
  const fields=vh2PrivateHostFields(pages[1]),connectActions=document.createElement('div');connectActions.className='vh-private-host-actions';
  const backToPrepare=document.createElement('button');backToPrepare.type='button';backToPrepare.className='tool-btn';backToPrepare.textContent='Change host';
  const test=document.createElement('button');test.type='button';test.className='btn btn-primary';test.textContent='Test private server';connectActions.append(backToPrepare,test);pages[1].append(connectActions);
  pages[2].innerHTML='<h4>Review the move</h4><div class="vh-cloud-transfer"><div><span>MOVES TO YOUR SERVER</span><strong>Active life</strong><p>Timeline, conversations, memory, relationships, routines and current state.</p></div><div><span>STAYS ON THIS COMPUTER</span><strong>Paused recovery mirror</strong><p>It does not keep living here. You can switch the active life back later.</p></div></div><p class="vh-cloud-final-note"><strong>After you move:</strong> automatic activity and replies happen on the private server. Keep that server online and protect its access token.</p>';
  const destination=document.createElement('p');destination.className='vh-cloud-destination';destination.hidden=true;pages[2].append(destination);
  const moveActions=document.createElement('div');moveActions.className='vh-private-host-actions';
  const edit=document.createElement('button');edit.type='button';edit.className='tool-btn';edit.textContent='Edit connection';
  const move=document.createElement('button');move.type='button';move.className='btn btn-primary';move.textContent='Move running life to private server';move.disabled=true;moveActions.append(edit,move);pages[2].append(moveActions);
  const setStep=(step,focus=false)=>{hosting.dataset.cloudStep=String(step);pages.forEach((page,index)=>page.hidden=index!==step-1);[...progress.children].forEach((item,index)=>{item.classList.toggle('is-current',index===step-1);item.classList.toggle('is-complete',index<step-1);if(index===step-1)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');});if(focus){const heading=pages[step-1].querySelector('h4');heading?.setAttribute('tabindex','-1');heading?.focus({preventScroll:true});}};
  const hostGuide=pages[0].querySelector('[data-cloud-host-guide]'),setupKey=vh2GeneratePrivateServerKey();
  const markHostChoice=choice=>pages[0].querySelectorAll('[data-cloud-host]').forEach(button=>button.classList.toggle('is-selected',button.dataset.cloudHost===choice));
  const renderRailwayGuide=()=>{
   markHostChoice('railway');hostGuide.hidden=false;
   hostGuide.innerHTML='<div class="vh-cloud-host-guide-heading"><div><span>Recommended path</span><h5>Railway setup — about 5–10 minutes</h5><p>No terminal, custom domain, Docker commands or port configuration. Railway builds the included VH2 server and gives it HTTPS.</p></div><a class="vh-cloud-guide" href="https://railway.com/new" target="_blank" rel="noopener noreferrer">Open Railway ↗</a></div><ol class="vh-cloud-railway-steps"><li><span>1</span><div><strong>Create the service</strong><p>In Railway choose <b>New Project</b> → <b>Deploy from GitHub repo</b>, then select the Horde Studio repository. Authorize GitHub if asked.</p><code>https://github.com/ddkhan24/hordestudio</code></div></li><li><span>2</span><div><strong>Paste these four settings</strong><p>Open the new service → <b>Variables</b> → <b>Raw Editor</b>. Paste the block below exactly, then save. The long random value is this server’s private key; do not share it. The other lines select the VH2 server, let it write to permanent storage, and allow this copy of Studio to connect.</p><textarea class="vh-cloud-config" data-railway-config readonly aria-label="Railway configuration"></textarea><div class="vh-cloud-inline-actions"><button type="button" class="tool-btn" data-copy-config>Copy settings</button></div><small data-copy-result aria-live="polite"></small></div></li><li><span>3</span><div><strong>Add permanent storage</strong><p>Open your project canvas, right-click → <b>New</b> → <b>Volume</b>. Attach it to the service and set the mount path to <code>/data</code>. This is where the life survives restarts.</p></div></li><li><span>4</span><div><strong>Create its address</strong><p>Open <b>Settings</b> → <b>Networking</b> → <b>Generate Domain</b>. If Railway asks for a target port, enter <code>8080</code>. Wait until the deployment is green, then copy the complete <code>https://…up.railway.app</code> address.</p></div></li></ol><div class="vh-cloud-completion"><p><strong>Return with:</strong> the Railway address. Horde has already created and remembered the matching private key for this setup.</p><button type="button" class="btn btn-primary" data-railway-done>I have my Railway address</button></div><p class="vh-cloud-cost-note">Railway bills the hosting account directly. Check the price shown before deploying; its free trial is temporary and should not be treated as permanent life storage.</p>';
   const config=`RAILWAY_DOCKERFILE_PATH=/deploy/vh2-self-host/Dockerfile\nRAILWAY_RUN_UID=0\nHORDE_VH2_ACCESS_TOKEN=${setupKey}\nHORDE_VH2_ALLOWED_ORIGINS=${studioOrigin}`;
   const configField=hostGuide.querySelector('[data-railway-config]');configField.value=config;
   const result=hostGuide.querySelector('[data-copy-result]');
   hostGuide.querySelector('[data-copy-config]').onclick=async event=>{event.currentTarget.disabled=true;try{await vh2CopyText(config);result.textContent='Settings copied. Paste them into Railway’s Raw Editor.';}catch(error){result.textContent=error.message;}finally{event.currentTarget.disabled=false;}};
   hostGuide.querySelector('[data-railway-done]').onclick=()=>{fields.token.value=setupKey;setStep(2,true);fields.url.focus();status.textContent='Paste the Railway address, then test the connection. Nothing has moved yet.';};
   hostGuide.scrollIntoView({block:'nearest',behavior:'smooth'});
  };
  const renderAdvancedGuide=()=>{
   markHostChoice('advanced');hostGuide.hidden=false;
   hostGuide.innerHTML='<div class="vh-cloud-host-guide-heading"><div><span>Advanced path</span><h5>Run VH2 on your own Linux server</h5><p>Choose this only if you are comfortable using SSH, DNS and Docker. A domain alone cannot host VH2.</p></div></div><div class="vh-cloud-advanced-explainer"><p><strong>What “deployment files” means:</strong> clone or download the complete Horde Studio repository. The build needs the application code as well as <code>deploy/vh2-self-host/Dockerfile</code>, <code>compose.yaml</code>, <code>Caddyfile</code> and <code>.env.example</code>. Copying only those four files will not work.</p><p>The included Compose setup stores life data in a persistent Docker volume, runs VH2 on port 8080 internally, and uses Caddy to create HTTPS for your domain. The full guide explains the VM, DNS, firewall and commands in order.</p></div><div class="vh-private-host-actions"><a class="vh-cloud-guide" href="https://github.com/ddkhan24/hordestudio/tree/main/deploy/vh2-self-host" target="_blank" rel="noopener noreferrer">Open advanced server guide ↗</a><button type="button" class="btn btn-primary" data-advanced-done>My VH2 server is running</button></div>';
   hostGuide.querySelector('[data-advanced-done]').onclick=()=>setStep(2,true);
   hostGuide.scrollIntoView({block:'nearest',behavior:'smooth'});
  };
  pages[0].querySelector('[data-cloud-host="railway"]').onclick=renderRailwayGuide;
  pages[0].querySelector('[data-cloud-host="existing"]').onclick=()=>{markHostChoice('existing');setStep(2,true);};
  pages[0].querySelector('[data-cloud-host="advanced"]').onclick=renderAdvancedGuide;
  backToPrepare.onclick=()=>setStep(1,true);edit.onclick=()=>setStep(2,true);setStep(1);
  const resetTest=()=>{move.disabled=true;destination.hidden=true;if(hosting.dataset.cloudStep==='3')setStep(2);status.textContent='Connection details changed. Test the private server again.';};fields.url.addEventListener('input',resetTest);fields.token.addEventListener('input',resetTest);
  test.onclick=async()=>{test.disabled=true;move.disabled=true;status.textContent='Testing the server. Nothing is being uploaded…';try{const config=vh2PrivateHostConfig(fields.url.value,fields.token.value);await vh2VerifyPrivateHost(config);destination.textContent='Destination: '+config.baseUrl;destination.hidden=false;status.textContent=localProvider?'Server connected. Change this human to a cloud-capable text provider before moving.':'Server connected. Nothing has moved yet. Review the move before continuing.';move.disabled=localProvider;setStep(3,true);}catch(error){status.textContent=error.message;}finally{test.disabled=false;}};
  move.onclick=async()=>{if(!confirm('Move this complete life to your private server now? The server will become the only active runtime. This computer will pause its original and keep a recovery mirror.'))return;move.disabled=true;test.disabled=true;status.textContent='Starting the move…';try{await vh2MoveToPrivateHost(companion,timeline,{baseUrl:fields.url.value,accessToken:fields.token.value},status);fields.token.value='';showToast('Move complete. The private server is active and the local recovery mirror is current.','success');}catch(error){status.textContent=error.message;showToast(error.message,'error');move.disabled=localProvider;}finally{test.disabled=false;}};
 }else{
  hosting.innerHTML='<div class="vh-cloud-heading"><span class="vh-cloud-state">Not started</span><div><h3>Start this life before moving it</h3><p>Private hosting moves a real, running timeline. Start the persistent life first so its state, memory and history have a canonical source.</p></div></div>';
  const start=document.createElement('button');start.type='button';start.className='btn btn-primary';start.textContent='Go to life overview';start.onclick=()=>vhOpenWorkspace('overview');hosting.append(start);
 }
 hosting.append(status);panel.append(hosting);vh2RenderStorageControls(panel,timeline);panel.append(archiveTools);
 const label=document.createElement('label');label.className='form-label';label.textContent='Restore a timeline archive on this device';const file=document.createElement('input');file.type='file';file.accept='.gz,application/gzip';label.append(file);archiveTools.append(label);
 file.onchange=async()=>{const archive=file.files?.[0];if(!archive)return;file.disabled=true;try{
  const result=await mcpBridgeRequest('/vh2/restore',{method:'POST',body:archive,timeoutMs:120000});
  const projection=await mcpBridgeRequest('/vh2/projection?worldId='+encodeURIComponent(result.worldId)),snapshot=projection.state.truth.companion;
  const originalId=projection.state.integration?.sourceCompanionId;let target=originalId?getCompanion(originalId):null;
  if(!target){target=normalizeCompanion({...snapshot,id:originalId||crypto.randomUUID()});state.companions.push(target);ensureCompanionTimelineStore(target.id);}
  const restored=createCompanionTimeline(target,{name:'Recovered VH2 · '+target.name});restored.vh2={worldId:result.worldId,outbox:[],error:'',running:false};
  state.activeCompanionId=target.id;await saveVirtualHumansState();switchView('companionChat');await vh2Poll(target,restored);renderCompanionThread();showToast('Timeline restored and paused. Review provider settings before resuming.','success');
 }catch(error){showToast(error.message,'error');}finally{file.disabled=false;file.value='';}};
 host.append(panel);
}

function vh2ReadinessIssues(link){
    return typeof vhLifeReadiness==='function'?vhLifeReadiness(link).filter(item=>item.state==='action').map(item=>item.message):[];
}

function vh2PopulationPanel(host,companion,timeline){
 const link=timeline.vh2,r=link.population;if(!r)return;
 const panel=document.createElement('details'),title=document.createElement('summary');title.textContent='Local people & introductions';panel.append(title);
 const note=document.createElement('p');note.className='form-hint';note.textContent='Create residents she has not met yet. They can exchange names after sustained overlap at a nearby public place. These are authored local residents. Enable independent life below to give a resident needs, activity choices and travel before or after an introduction.';panel.append(note);
 const make=(parent,label,type,value)=>{const wrapper=document.createElement('label');wrapper.textContent=label;const input=document.createElement('input');input.type=type;if(type==='checkbox')input.checked=!!value;else input.value=value;wrapper.append(input);parent.append(wrapper);return input;};
 const settings=document.createElement('form'),enabled=make(settings,'Enable introductions','checkbox',r.enabled),openness=make(settings,'Character willingness to approach (0–100)','number',r.openness);openness.min=0;openness.max=100;
 const save=document.createElement('button');save.type='submit';save.textContent='Save introduction settings';settings.append(save);
 const send=async(type,body,button)=>{button.disabled=true;try{await vhUiCommand(timeline,type,body);}catch(error){showToast(error.message,'error');}finally{button.disabled=false;}};
 settings.onsubmit=e=>{e.preventDefault();send('configure_population',{enabled:enabled.checked,openness:Number(openness.value)},save);};panel.append(settings);
 const form=document.createElement('form'),name=make(form,'Resident name','text',''),description=make(form,'What they share when introduced','text','');name.required=true;name.maxLength=100;description.maxLength=500;
 const placeLabel=document.createElement('label');placeLabel.textContent='Public place';const place=document.createElement('select');
 for(const p of link.travelPlaces||[]){if(p.kind==='home'||p.encounterScope!=='nearby')continue;const option=document.createElement('option');option.value=p.id;option.textContent=p.label;place.append(option);}placeLabel.append(place);form.append(placeLabel);
 const start=make(form,'Available from (local time)','time','09:00'),end=make(form,'Until (local time)','time','17:00'),willing=make(form,'Their willingness to respond (0–100)','number',50);willing.min=0;willing.max=100;
 const days=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent='Days at this place';days.append(legend);const checks=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day=>make(days,day,'checkbox',true));form.append(days);
 const add=document.createElement('button');add.type='submit';add.textContent='Add resident';add.disabled=!place.options.length;form.append(add);
 if(!place.options.length){const hint=document.createElement('p');hint.className='form-hint';hint.textContent='Add a public recurring place with nearby encounter scope first.';form.append(hint);}
 const minutes=value=>{const [h,m]=value.split(':').map(Number);return h*60+m;};
 form.onsubmit=e=>{e.preventDefault();send('add_resident',{name:name.value,sharedDescription:description.value,placeId:place.value,start:minutes(start.value),end:minutes(end.value),days:checks.flatMap((check,i)=>check.checked?[i]:[]),openness:Number(willing.value)},add);};panel.append(form);
 for(const p of r.residents){const row=document.createElement('p');row.textContent=p.name+' · '+(p.introducedAt!=null?'Introduced':'Not yet met');if(p.introducedAt==null&&!link.people?.actors?.[p.id]){const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';remove.onclick=()=>send('remove_resident',{residentId:p.id},remove);row.append(remove);}panel.append(row);}
 host.append(panel);
}

function vh2PeoplePanel(host,companion,timeline){
 const link=timeline.vh2;if(!link.people)return;
 const panel=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Independent people & transport';panel.append(summary);
 const note=document.createElement('p');note.className='form-hint';note.textContent='Give a person their own needs, choices and movement. Authored routine blocks become obligations they try to reach. Routes must already exist; transit uses recorded route durations, not live timetables. Budgets are simulated local units.';panel.append(note);
 const people=new Map([...(link.knownPeople||[]),...(link.population?.residents||[])].map(p=>[p.id,p]));
 const choose=document.createElement('select');choose.className='form-input';choose.setAttribute('aria-label','Person for independent life');for(const [id,p] of people){const option=document.createElement('option');option.value=id;option.textContent=p.name;choose.append(option);}panel.append(choose);
 const container=document.createElement('div');panel.append(container);
 const render=()=>{
  container.replaceChildren();const id=choose.value;if(!id){container.textContent='Add a supporting person or local resident first.';return;}
  const a=link.people.actors[id],policy=a?.policy||{homePlaceId:'',foodPlaceIds:[],leisurePlaceIds:[],modes:['WALK','TRANSIT','RIDESHARE'],ownsCar:false,ownsBicycle:false,curiosity:50,conscientiousness:70,temperature:8,sleepStart:23,sleepEnd:7,mealCost:2,incomePerHour:0,paidPlaceIds:[],dailyExpense:0};
  if(a){const status=document.createElement('p');status.className='form-hint';status.textContent=a.journey?`${a.journey.mode}: ${a.journey.from} → ${a.journey.to}; arriving ${new Date(a.journey.arrivesAt).toLocaleTimeString()}`:`${a.action?.kind||'Considering options'} at ${a.placeId}. Budget ${a.balance.toFixed(2)}; income earned ${(a.earnedIncome||0).toFixed(2)}; unpaid expenses ${(a.unpaidExpenses||0).toFixed(2)}.`;container.append(status);if(a.blockedReason){const reason=document.createElement('p');reason.textContent=a.blockedReason;container.append(reason);}}
  const form=document.createElement('form');form.style.display='grid';form.style.gap='12px';const inputs={};
  const input=(key,label,type,value)=>{const row=document.createElement('label');row.textContent=label;const field=document.createElement('input');field.className='form-input';field.type=type;if(type==='checkbox')field.checked=value;else field.value=value;field.dataset.behaviorKey=key;row.append(field);form.append(row);inputs[key]=field;return field;};
  for(const [key,label,multiple] of [['homePlaceId','Home / usual sleeping place',false],['foodPlaceIds','Places to eat (optional, select multiple)',true],['leisurePlaceIds','Places to spend free time (select multiple)',true],['paidPlaceIds','Places where obligations earn income (select multiple)',true]]){const row=document.createElement('label');row.textContent=label;const field=document.createElement('select');field.className='form-input';field.multiple=multiple;for(const place of link.travelPlaces){const opt=document.createElement('option');opt.value=place.id;opt.textContent=place.label;opt.selected=multiple?policy[key].includes(place.id):policy[key]===place.id;field.append(opt);}row.append(field);form.append(row);inputs[key]=field;}
  for(const [key,label,min,max] of [['curiosity','Curiosity',0,100],['conscientiousness','Commitment to obligations',0,100],['temperature','Variation in choices',1,50],['sleepStart','Usual bedtime hour (local)',0,23],['sleepEnd','Usual waking hour (local)',0,23],['mealCost','Cost per meal in simulated local units',0,10000],['incomePerHour','Income per hour actually worked',0,100000],['dailyExpense','Recurring daily living expenses',0,100000]]){const field=input(key,label,'number',policy[key]);field.min=min;field.max=max;field.required=true;field.step=['mealCost','incomePerHour','dailyExpense'].includes(key)?'.01':'1';if(['sleepStart','sleepEnd'].includes(key)){field.type='time';field.removeAttribute('min');field.removeAttribute('max');field.step='3600';field.value=String(policy[key]).padStart(2,'0')+':00';}}
  input('ownsCar','Owns a car','checkbox',policy.ownsCar).disabled=!!a;input('ownsBicycle','Owns a bicycle','checkbox',policy.ownsBicycle).disabled=!!a;
  const modes=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent='Allowed transport';modes.append(legend);const modeInputs={};for(const mode of ['WALK','DRIVE','BICYCLE','TRANSIT','RIDESHARE']){const row=document.createElement('label');row.textContent=({WALK:'Walking',DRIVE:'Driving',BICYCLE:'Cycling',TRANSIT:'Public transport',RIDESHARE:'Taxi / rideshare'})[mode]||mode;const field=document.createElement('input');field.type='checkbox';field.checked=policy.modes.includes(mode);row.append(field);modes.append(row);modeInputs[mode]=field;}form.append(modes);
  if(!a){const field=input('startingBalance','Starting simulated budget','number',100);field.min=0;field.max=1000000;field.step='.01';}
  const save=document.createElement('button');save.type='submit';save.className='tool-btn';save.textContent=a?'Save independent life':'Enable independent life';save.disabled=!!a?.journey;form.append(save);
  form.onsubmit=async event=>{event.preventDefault();const next={};for(const key of ['curiosity','conscientiousness','temperature','sleepStart','sleepEnd','mealCost','incomePerHour','dailyExpense'])next[key]=['sleepStart','sleepEnd'].includes(key)?Number(inputs[key].value.split(':')[0]):Number(inputs[key].value);for(const key of ['ownsCar','ownsBicycle'])next[key]=inputs[key].checked;next.homePlaceId=inputs.homePlaceId.value;for(const key of ['foodPlaceIds','leisurePlaceIds','paidPlaceIds'])next[key]=Array.from(inputs[key].selectedOptions).map(x=>x.value);next.modes=Object.entries(modeInputs).filter(([,f])=>f.checked).map(([mode])=>mode);save.disabled=true;try{await vhUiCommand(timeline,'configure_person_life',{personId:id,policy:next,...(!a?{startingBalance:Number(inputs.startingBalance.value)}:{})});}catch(error){showToast(error.message,'error');}finally{save.disabled=false;}};
  container.append(form);
  if(a?.lastDecision){const trace=document.createElement('details'),title=document.createElement('summary');title.textContent='Why this action?';trace.append(title);for(const candidate of a.lastDecision.candidates){const row=document.createElement('p');row.className='form-hint';row.textContent=`${candidate.kind} at ${candidate.placeId}: score ${candidate.score.toFixed(1)}, chance ${Math.round(candidate.probability*100)}%`;trace.append(row);}container.append(trace);}
 };choose.onchange=render;render();host.append(panel);
}

function vh2SocialProgressionPanel(host,companion,timeline){
 const link=timeline.vh2,r=link.socialBonds;if(!r?.policy)return;
 const panel=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Friendships, contact & romantic progression';panel.append(summary);
 const note=document.createElement('p');note.className='form-hint';note.textContent='Progression requires recorded shared time. Potential romantic interest is optional, applies separately on each side, and never means current attraction or guaranteed agreement. This does not change the player relationship settings.';panel.append(note);
 const form=document.createElement('form');form.style.display='grid';form.style.gap='10px';const fields={};
 const labels={contactMeetings:'Meetings before exchanging contact details',contactDays:'Days before exchanging contact details',contactStartHour:'Contact availability starts (local hour)',contactEndHour:'Contact availability ends (local hour)',friendMeetings:'Meetings before friendship',friendDays:'Days before friendship',friendWarmth:'Warmth needed for friendship',datingMeetings:'Meetings before considering dating',datingDays:'Days before considering dating',partnerMeetings:'Meetings before considering partnership',partnerDays:'Days before considering partnership',strainThreshold:'Accumulated strain before estrangement or separation',quietDays:'Quiet days before earned closeness starts fading',distantDays:'Quiet days before a friendship becomes distant'};
 for(const [key,value] of Object.entries(r.policy)){if(!labels[key])continue;const row=document.createElement('label');row.textContent=labels[key];const input=document.createElement('input');input.type='number';input.className='form-input';input.value=value;input.required=true;row.append(input);form.append(row);fields[key]=input;}
 const save=document.createElement('button');save.type='submit';save.className='tool-btn';save.textContent='Save social progression';form.append(save);
 const send=async(type,body,button)=>{button.disabled=true;try{await vhUiCommand(timeline,type,body);}catch(error){showToast(error.message,'error');}finally{button.disabled=false;}};
 form.onsubmit=e=>{e.preventDefault();send('configure_social_progression',{policy:Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,Number(f.value)]))},save);};panel.append(form);
 const choose=document.createElement('select');choose.className='form-input';choose.setAttribute('aria-label','Person for romantic potential');for(const person of link.knownPeople||[]){const opt=document.createElement('option');opt.value=person.id;opt.textContent=person.name;choose.append(opt);}panel.append(choose);const editor=document.createElement('div');panel.append(editor);
 const render=()=>{editor.replaceChildren();if(!choose.value)return;const value=r.pairs[choose.value]?.lifecycle?.policy||{enabled:false,personAge:0,selfPotential:0,otherPotential:0};const form=document.createElement('form');form.style.display='grid';form.style.gap='10px';const fields={};for(const [key,label] of [['enabled','Allow adult romantic progression for this pair'],['personAge','Established age of this person'],['selfPotential','Character potential interest (0–100)'],['otherPotential','Other person potential interest (0–100)']]){const row=document.createElement('label');row.textContent=label;const input=document.createElement('input');input.className='form-input';input.type=key==='enabled'?'checkbox':'number';if(key==='enabled')input.checked=value[key];else input.value=value[key];row.append(input);form.append(row);fields[key]=input;}const save=document.createElement('button');save.type='submit';save.className='tool-btn';save.textContent='Save romantic potential';form.append(save);form.onsubmit=e=>{e.preventDefault();send('configure_romantic_potential',{personId:choose.value,policy:{enabled:fields.enabled.checked,personAge:Number(fields.personAge.value),selfPotential:Number(fields.selfPotential.value),otherPotential:Number(fields.otherPotential.value)}},save);};editor.append(form);};choose.onchange=render;render();host.append(panel);
}

function vh2OpenGifts(companion){return vhOpenGiftSheet(companion);}
function vh2GiftsPanel(host,companion,timeline){
 const link=timeline.vh2,g=link.gifts;if(!g)return;const p=g.policy;
 const panel=document.createElement('details');panel.id='vh2-gifts-panel';const title=document.createElement('summary');title.textContent='Gifts & money';panel.append(title);
 const note=document.createElement('p');note.className='form-hint';note.textContent=`For ${companion.name}. Simulated funds: ${g.currency} ${(g.playerBalance??p.playerBudget).toFixed(2)}. Money and deliveries exist only in this timeline.`;panel.append(note);
 const send=async(type,body,button)=>{button.disabled=true;try{await vhUiCommand(timeline,type,body);}catch(error){showToast(error.message,'error');}finally{button.disabled=false;}};
 const openGift=document.createElement('button');openGift.type='button';openGift.className='tool-btn';openGift.textContent='Open gifts & money';openGift.onclick=()=>vhOpenGiftSheet(companion);panel.append(openGift);
 const upload=document.createElement('details'),uploadTitle=document.createElement('summary');uploadTitle.textContent='Add an item or clothing reference';upload.append(uploadTitle);const uploadForm=document.createElement('form');uploadForm.style.display='grid';uploadForm.style.gap='10px';const name=document.createElement('input');name.className='form-input';name.required=true;name.maxLength=200;name.setAttribute('aria-label','Gift item name');name.placeholder='Item name';uploadForm.append(name);
 const category=document.createElement('select');category.className='form-input';category.setAttribute('aria-label','Gift item category');for(const value of ['top','bottom','dress','outerwear','underwear','shoes','accessory']){const opt=document.createElement('option');opt.value=value;opt.textContent=value;category.append(opt);}uploadForm.append(category);
 const tags=document.createElement('input');tags.className='form-input';tags.setAttribute('aria-label','Gift item tags');tags.placeholder='Tags, e.g. casual, cozy, sleep';uploadForm.append(tags);const file=document.createElement('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.setAttribute('aria-label','Gift item reference photo');uploadForm.append(file);const add=document.createElement('button');add.type='submit';add.className='tool-btn';add.textContent='Add gift item';uploadForm.append(add);
 uploadForm.onsubmit=async e=>{e.preventDefault();add.disabled=true;try{const photo=file.files[0]?await normalizeUploadedImage(file.files[0],960,.8):'';await send('add_gift_item',{name:name.value,category:category.value,tags:tags.value.split(',').map(t=>t.trim()).filter(Boolean),photo},add);}catch(error){showToast(error.message,'error');}finally{add.disabled=false;}};upload.append(uploadForm);panel.append(upload);
 for(const gift of g.records.slice(-8).reverse()){const row=document.createElement('p');row.className='form-hint';row.textContent=`${gift.kind==='cash'?'Money':gift.label} · ${gift.currency||g.currency} ${gift.value.toFixed(2)} · ${gift.status}`;panel.append(row);}
 const setup=document.createElement('details'),setupTitle=document.createElement('summary');setupTitle.textContent='Gift preferences & starting funds';setup.append(setupTitle);const settings=document.createElement('form');settings.style.display='grid';settings.style.gap='10px';const fields={};for(const [key,label] of [['enabled','Enable gifts'],['mailAllowed','Permission to receive mailed gifts'],['cashAllowed','Permission to receive money'],['minTrust','Minimum relationship trust'],['maxValue','Maximum accepted gift value'],['deliveryHours','Delivery time in simulated hours'],['playerBudget','Initial simulated sender funds']]){const row=document.createElement('label');row.textContent=label;const input=document.createElement('input');input.className='form-input';input.type=typeof p[key]==='boolean'?'checkbox':'number';if(input.type==='checkbox')input.checked=p[key];else input.value=p[key];if(key==='playerBudget'&&g.playerBalance!==null)input.disabled=true;row.append(input);settings.append(row);fields[key]=input;}
 const currencyLabel=document.createElement('label');currencyLabel.textContent='Currency label (no conversion)';const currency=document.createElement('input');currency.className='form-input';currency.value=g.currency;currency.maxLength=3;currency.disabled=!!g.records.length;currencyLabel.append(currency);settings.append(currencyLabel);const save=document.createElement('button');save.type='submit';save.className='tool-btn';save.textContent='Save gift preferences';settings.append(save);settings.onsubmit=e=>{e.preventDefault();send('configure_gifts',{currency:currency.value.toUpperCase(),policy:Object.fromEntries(Object.entries(fields).map(([key,f])=>[key,f.type==='checkbox'?f.checked:Number(f.value)]))},save);};setup.append(settings);panel.append(setup);host.append(panel);
}

function vh2TravelPanel(host,companion,timeline){
 const link=timeline.vh2,panel=document.createElement('details'),title=document.createElement('summary');title.textContent='Trips & temporary stays';panel.append(title);
 const active=link.travel?.trips?.find(t=>t.id===link.travel.activeId),note=document.createElement('p');note.className='form-hint';note.textContent=active?`${active.label}: ${active.status}. ${active.reason||''}`:'Plan a visit using configured places and routes. Travel uses time and simulated funds; no real bookings are made.';panel.append(note);
 const send=async(type,body,button)=>{button.disabled=true;try{await vhUiCommand(timeline,type,body);}catch(error){showToast(error.message,'error');}finally{button.disabled=false;}};
 if(active){const cancel=document.createElement('button');cancel.className='tool-btn';cancel.textContent=active.status==='travelling'?'End trip after arrival':'Cancel trip';cancel.onclick=()=>send('cancel_trip',{},cancel);panel.append(cancel);}
 else{
 const form=document.createElement('form');form.style.cssText='display:grid;gap:12px';
 const name=document.createElement('input');name.className='form-input';name.placeholder='Trip name';name.setAttribute('aria-label','Trip name');name.required=true;name.maxLength=120;form.append(name);
 const rows=document.createElement('div'),stops=[];
 const addRow=()=>{if(stops.length>=12)return;const row=document.createElement('div');row.style.cssText='display:flex;gap:8px;margin:8px 0';const place=document.createElement('select');place.className='form-input';place.setAttribute('aria-label','Trip stop');for(const p of link.travelPlaces||[]){const option=document.createElement('option');option.value=p.id;option.textContent=p.label;place.append(option);}const stay=document.createElement('input');stay.className='form-input';stay.type='number';stay.min=0;stay.max=43200;stay.value=60;stay.setAttribute('aria-label','Stay duration in minutes');const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';remove.className='tool-btn';const record={place,stay};remove.onclick=()=>{stops.splice(stops.indexOf(record),1);row.remove();};row.append(place,stay,remove);stops.push(record);rows.append(row);};addRow();form.append(rows);
 const add=document.createElement('button');add.type='button';add.textContent='Add stop';add.className='tool-btn';add.onclick=addRow;const submit=document.createElement('button');submit.type='submit';submit.className='tool-btn';submit.textContent='Plan trip';form.append(add,submit);form.onsubmit=e=>{e.preventDefault();send('plan_trip',{label:name.value,stops:stops.map(s=>({placeId:s.place.value,stayMinutes:Number(s.stay.value)}))},submit);};panel.append(form);
 }
 host.append(panel);
}

// Older snapshots may omit assets; an explicit empty reference is a removal.
function vh2RestorePhotoReferences(frozen,authored){
 const restore=(item,source)=>Object.prototype.hasOwnProperty.call(item,'photo')?item:{...item,photo:source?.photo};
 const authoredPlaces=authored.lifeProfile?.places||[];
 frozen.lifeProfile.places=(frozen.lifeProfile.places||[]).map(p=>restore(p,authoredPlaces.find(x=>x.id===p.id)));
 if(frozen.lifeProfile.world?.items)frozen.lifeProfile.world.items=frozen.lifeProfile.world.items.map(i=>restore(i,authored.lifeProfile?.world?.items?.find(x=>x.id===i.id)));
}

// Reference generation state belongs to the timeline, not to a button that polling replaces.
const vh2ReferenceJobs=new Map();
function vh2PendingReferenceCapture(timeline){return (timeline.vh2.photos||[]).find(p=>['captured','submitted'].includes(p.status));}
function vh2SetReferenceProgress(timeline,patch){
 const job={...(vh2ReferenceJobs.get(timeline.id)||{}),...patch};vh2ReferenceJobs.set(timeline.id,job);vh2PaintReferenceProgress(timeline);return job;
}
function vh2PaintReferenceProgress(timeline){
 const job=vh2ReferenceJobs.get(timeline.id),pending=vh2PendingReferenceCapture(timeline);
 const busy=vh2BibleGenerationLocks.has(timeline.id)||vh2PhotoLocks.has(timeline.id);
 for(const box of document.querySelectorAll('[data-reference-job]')){
  if(box.dataset.referenceJob!==timeline.id)continue;
  const button=box.querySelector('[data-reference-start]'),status=box.querySelector('[data-reference-status]'),actions=box.querySelector('[data-reference-recovery]');
  button.disabled=busy||!!pending||box.dataset.referenceEmpty==='true'||button.dataset.referenceEmpty==='true';button.textContent=busy?'Generating reference…':pending?'Resolve saved capture first':box.dataset.idleLabel;
  box.dataset.busy=String(busy);
  const detail=pending?.status==='submitted'?'A photo was submitted, but its result is not yet confirmed. It may still be processing or may have failed. Do not start another paid request.':pending?'A saved capture is waiting to be rendered. Review it, or abandon it before starting a new capture.':'';
  status.textContent=job?.running?job.message+(job.total?` (${job.completed||0} of ${job.total} saved for review)`:'')+' Keep this tab open; image generation can take several minutes.':job?.error?[job.message,detail].filter(Boolean).join(' '):detail||job?.message||'Ready. Progress and any errors will appear here.';
  status.dataset.state=job?.error||pending&&!busy?'attention':busy?'running':'ready';
  actions.hidden=busy||!pending;
  const review=actions.querySelector('[data-reference-resume]');review.hidden=pending?.status!=='captured';
  const abandon=actions.querySelector('[data-reference-abandon]');abandon.textContent=pending?.status==='submitted'?'Abandon capture · billing may still apply':'Abandon saved capture';
 }
 for(const button of document.querySelectorAll('[data-reference-generate]'))if(button.dataset.referenceGenerate===timeline.id)button.disabled=busy||!!pending;
}
function vh2ReferenceGenerationControl(host,companion,timeline,label,run){
 const box=document.createElement('section');box.className='vh-reference-progress';box.dataset.referenceJob=timeline.id;box.dataset.idleLabel=label;
 box.innerHTML='<button type="button" class="tool-btn" data-reference-start></button><p data-reference-status role="status" aria-live="polite" aria-atomic="true"></p><div data-reference-recovery hidden><button type="button" class="tool-btn" data-reference-resume>Review saved capture</button><button type="button" class="tool-btn" data-reference-media>Open capture in Media</button><button type="button" class="tool-btn" data-reference-abandon>Abandon saved capture</button></div>';
 box.querySelector('[data-reference-start]').onclick=run;
 box.querySelector('[data-reference-media]').onclick=()=>{if(getActiveCompanionTimeline(companion.id)!==timeline)activateCompanionTimeline(companion.id,timeline.id);vhOpenWorkspace('media',companion.id);};
 box.querySelector('[data-reference-resume]').onclick=async()=>{
  const photo=vh2PendingReferenceCapture(timeline);if(!photo||photo.status!=='captured')return;
  const study=photo.photoContext?.assetStudy;
  try{await vhOpenPhotoReview(companion,timeline,photo.id,study?async()=>{await vhUiCommand(timeline,'add_bible_asset',{role:study.role,entityId:study.entityId,label:study.view.replaceAll('_',' ')+' reference',tags:[study.view,...(study.view==='front_face'?['face']:[])],photoId:photo.id});vh2SetReferenceProgress(timeline,{running:false,error:false,message:'Reference saved. Review and approve it in the Reference Library.'});}:null);}
  catch(error){vh2SetReferenceProgress(timeline,{running:false,error:true,message:error.message});}
 };
 box.querySelector('[data-reference-abandon]').onclick=async()=>{
  const photo=vh2PendingReferenceCapture(timeline);if(!photo||vh2PhotoLocks.has(timeline.id)||vh2BibleGenerationLocks.has(timeline.id))return;
  vh2BibleGenerationLocks.add(timeline.id);vh2SetReferenceProgress(timeline,{running:true,message:'Abandoning saved capture…',total:0});
  try{await vhUiCommand(timeline,'abandon_photo',{photoId:photo.id});vh2SetReferenceProgress(timeline,{running:false,error:false,message:'Capture abandoned. You can start reference generation again.'});}
  catch(error){vh2SetReferenceProgress(timeline,{running:false,error:true,message:error.message});}
  finally{vh2BibleGenerationLocks.delete(timeline.id);vh2PaintReferenceProgress(timeline);}
 };
 host.append(box);vh2PaintReferenceProgress(timeline);
}
async function vh2GenerateReferenceViews(companion,timeline,requested,options={}){
 if(vh2BibleGenerationLocks.has(timeline.id)||vh2PhotoLocks.has(timeline.id)){vh2PaintReferenceProgress(timeline);return;}
 vh2BibleGenerationLocks.add(timeline.id);vh2SetReferenceProgress(timeline,{running:true,error:false,message:'Checking saved captures…',completed:0,total:0});
 try{
  // Read authoritative capture state before creating anything, including after a reload.
  await vh2Flush(timeline);
  const projection=await vh2Request(timeline,'/vh2/projection?worldId='+encodeURIComponent(timeline.vh2.worldId));
  timeline.vh2.photos=projection.state.photos||[];
  const pending=vh2PendingReferenceCapture(timeline);if(pending)throw Error('No new generation started. Resolve the existing capture below.');
  const entries=projection.state.truth.companion.vh2Assets?.entries||timeline.vh2.bible?.entries||[];
  const candidates=requested||[{role:'identity',entityId:timeline.vh2.entityId,view:'turnaround'}];
  const views=candidates.filter(selection=>options.regenerate||!entries.some(e=>e.role===selection.role&&e.entityId===selection.entityId&&!['archived','rejected'].includes(e.status)&&(e.tags||[]).includes(selection.view)));

  vh2SetReferenceProgress(timeline,{total:views.length});
  for(const [index,selection] of views.entries()){
   if(!selection.entityId)throw Error('Add a subject before generating its reference.');
   const name=selection.view.replaceAll('_',' '),report=message=>vh2SetReferenceProgress(timeline,{message:`${name}: ${message}`,completed:index});
   const seed=entries.filter(e=>e.role===selection.role&&e.entityId===selection.entityId&&['approved','pending'].includes(e.status)).sort((a,b)=>(b.status==='approved')-(a.status==='approved'))[0];
   report('capturing reference…');await vh2Enqueue(timeline,'capture_reference',{role:selection.role,entityId:selection.entityId,view:selection.view,description:(selection.description||'').slice(0,1200),...(seed?{seedEntryId:seed.id}:{})});await vh2Flush(timeline);
   const photoId=timeline.vh2.lastPhotoId;
   await vh2GeneratePhoto(companion,timeline,'','front_camera_selfie','reference',photoId,null,report);
   report('saving to Reference Library…');await vh2Enqueue(timeline,'add_bible_asset',{role:selection.role,entityId:selection.entityId,label:(selection.label||name+' reference').slice(0,120),tags:[selection.view,...(selection.view==='front_face'?['face']:[])],photoId});await vh2Flush(timeline);await vh2Poll(companion,timeline);
   const fresh=await vh2Request(timeline,'/vh2/projection?worldId='+encodeURIComponent(timeline.vh2.worldId));entries.splice(0,entries.length,...(fresh.state.truth.companion.vh2Assets?.entries||[]));
   vh2SetReferenceProgress(timeline,{completed:index+1});
  }
  vh2SetReferenceProgress(timeline,{running:false,error:false,message:views.length?`${views.length} reference${views.length===1?'':'s'} saved. Review and approve the images below.`:'These references already exist. Review any pending images below.'});
 }catch(error){
  try{const p=await vh2Request(timeline,'/vh2/projection?worldId='+encodeURIComponent(timeline.vh2.worldId));timeline.vh2.photos=p.state.photos||[];}catch(_){}
  vh2SetReferenceProgress(timeline,{running:false,error:true,message:'Generation stopped. '+error.message});
 }finally{vh2BibleGenerationLocks.delete(timeline.id);vh2PaintReferenceProgress(timeline);}
}

function vh2EcosystemPanels(host,companion,timeline){
 const link=timeline.vh2;
 const send=async(type,body,button)=>{button.disabled=true;try{await vhUiCommand(timeline,type,body);}catch(error){showToast(error.message,'error');}finally{button.disabled=false;}};
 const panel=title=>{const el=document.createElement('details'),summary=document.createElement('summary');summary.textContent=title;el.append(summary);host.append(el);return el;};
 const button=(label,action)=>{const b=document.createElement('button');b.className='tool-btn';b.type='button';b.textContent=label;b.onclick=()=>action(b);return b;};
 const input=(container,label,value,type='text')=>{const l=document.createElement('label');l.textContent=label;const f=document.createElement('input');f.className='form-input';f.type=type;if(type==='checkbox')f.checked=!!value;else f.value=value;l.append(f);container.append(l);return f;};
 const select=(container,label,items)=>{const l=document.createElement('label');l.textContent=label;const f=document.createElement('select');f.className='form-input';f.setAttribute('aria-label',label);for(const [id,name] of items){const o=document.createElement('option');o.value=id;o.textContent=name;f.append(o);}l.append(f);container.append(l);return f;};
 const note=(container,text)=>{const p=document.createElement('p');p.className='form-hint';p.textContent=text;container.append(p);};
 const explore=panel('Independent life & nearby choices');note(explore,link.geography?.enabled?'Independent life is on. Needs, interests, recorded travel, opening hours and commitments shape their next choice.':'Independent life is off. Enable it in Life settings.');explore.append(button('Open life settings',()=>vhOpenLifeActivity(companion)),button('Places & map',()=>vhOpenWorkspace('places',companion.id)));const last=link.geography?.decisions?.at(-1);if(last)note(explore,'Latest choice: '+(last.reason||last.label||last.kind||last.placeId||'Reviewed nearby possibilities'));
 const institutions=panel('Institutions & commitments');note(institutions,'Attach an authored attendance requirement and consequences to an existing scheduled commitment. This adds local rules without guessing them from nationality or occupation.');
 for(const rule of link.institutions?.rules||[]){note(institutions,`${rule.label}: ${Math.round(rule.minimumAttendance*100)}% attendance · session fee ${rule.fee}`);institutions.append(button('Remove '+rule.label,b=>send('remove_institution',{id:rule.id},b)));}
 const institutionName=input(institutions,'Institution name',''),commitment=select(institutions,'Institution commitment',(link.schedule||[]).filter(b=>b.endMinute>b.startMinute).map(b=>[b.id,b.activity||b.label||b.id])),attendance=input(institutions,'Required attendance fraction (0.01–1)',0.8,'number'),sessionFee=input(institutions,'Fee per completed session',0,'number'),missedStress=input(institutions,'Stress from missed commitment (0–20)',2,'number');institutions.append(button('Add institution rule',b=>send('configure_institution',{rule:{label:institutionName.value,scheduleId:commitment.value,minimumAttendance:Number(attendance.value),fee:Number(sessionFee.value),missedStress:Number(missedStress.value)}},b)));
 for(const outcome of (link.institutions?.events||[]).slice(-5))note(institutions,`${outcome.institution}: ${outcome.status} · ${outcome.attendedMinutes} minutes attended · paid ${outcome.paid}`);
 const flights=panel('Flight connection — Aviationstack');note(flights,'Optional authenticated flight listings. Add an Aviationstack feed below with two airport codes mapped to physical places. Keys stay in the local bridge and are excluded from timeline backups. Each refresh counts toward your provider quota, including failed requests. No booking or ticket purchase is made.');
 const steps=document.createElement('ol');for(const text of ['Create an Aviationstack account and copy its API key.','Paste the key below, set a daily request limit and enable requests.','Save, then return to World information → Flights to link two airports to saved places.']){const li=document.createElement('li');li.textContent=text;steps.append(li);}flights.append(steps);const docs=document.createElement('a');docs.href='https://docs.apilayer.com/aviationstack/docs/api-documentation';docs.target='_blank';docs.rel='noopener noreferrer';docs.textContent='Aviationstack account and API setup guide';flights.append(docs);
 const fp=link.flightProvider||{},flightEnabled=input(flights,'Enable Aviationstack requests',!!fp.enabled,'checkbox'),flightKey=input(flights,fp.hasKey?'Replace Aviationstack API key (leave blank to keep)':'Aviationstack API key','','password'),flightLimit=input(flights,'Maximum flight API requests per day',fp.dailyLimit||4,'number'),flightClear=input(flights,'Remove saved flight API key',false,'checkbox');note(flights,`${fp.hasKey?'API key configured':'API key missing'} · ${fp.usedToday||0} requests reserved today. Live feeds only refresh near current real time.`);
 flights.append(button('Save flight connection',async b=>{b.disabled=true;try{await vh2Request(timeline,'/vh2/flight-provider',{method:'POST',body:{scope:'horde:'+companion.id,enabled:flightEnabled.checked,apiKey:flightKey.value,clearKey:flightClear.checked,dailyLimit:Number(flightLimit.value)}});flightKey.value='';await vh2Poll(companion,timeline);}catch(error){showToast(error.message,'error');}finally{b.disabled=false;}}));
 const feeds=panel('World feeds & awareness');note(feeds,'Public HTTPS RSS/Atom, iCalendar, transit, flight-timetable and OpenLigaDB feeds refresh in the local bridge while this timeline runs, even with the browser closed. Flight JSON needs a compatible source; it is not a booking or aircraft-position feed. Feed publication is not an event date. A place scope is context. Only confirm a calendar venue for a feed whose events actually take place there; calendar entries need explicit start/end times. Unsupported recurrence and all-day entries are reported.');
 for(const source of link.signals?.sources||[]){const row=document.createElement('div');note(row,`${source.url} · ${source.warning||''} ${source.error|| (source.lastSuccessAt?`${source.itemCount} recent claims received`:'Waiting for refresh when running')}`);row.append(button('Remove feed',b=>send('remove_world_feed',{sourceId:source.id},b)));feeds.append(row);}
 const networks=panel('Supporting-person network');note(networks,'Optional private encounters between independently simulated people who share a place. Encounters can change boredom, stress and their recorded bond; they do not automatically become player knowledge.');
 const net=link.people?.network||{},network=input(networks,'Enable private supporting-person encounters',!!net.enabled,'checkbox');
 const networkFields={},networkDefinitions=[['encounterCooldownMinutes','Minutes between encounters with the same person',360],['friendMeetings','Encounters needed before friendship',8],['friendDays','Days needed before friendship',7],['friendWarmth','Warmth needed before friendship',6],['quietDays','Quiet days before friendship becomes distant',21],['planCooldownHours','Hours between invitations',24],['planDurationMinutes','Planned meeting duration (minutes)',30],['maxPlanTravelMinutes','Maximum travel per person (minutes)',60]];
 const groups=input(networks,'Allow small-group plans between established friends',!!net.policy?.groupPlansEnabled,'checkbox');
 for(const [key,label,value] of networkDefinitions)networkFields[key]=input(networks,label,net.policy?.[key]??value,'number');
 const traits={};for(const id of Object.keys(link.people?.actors||{})){const person=(link.knownPeople||[]).find(p=>p.id===id)||(link.population?.residents||[]).find(p=>p.id===id);const row=document.createElement('details'),summary=document.createElement('summary');summary.textContent=(person?.name||id)+' — social disposition';row.append(summary);traits[id]={};for(const [key,label] of [['openness','Openness'],['trustOpenness','Willingness to trust'],['sensitivity','Sensitivity to negative encounters'],['sociability','Sociability']])traits[id][key]=input(row,label+' (0–100)',net.dispositions?.[id]?.[key]??50,'number');networks.append(row);}
 networks.append(button('Save supporting-person network',b=>send('configure_person_network',{enabled:network.checked,policy:{groupPlansEnabled:groups.checked,...Object.fromEntries(Object.entries(networkFields).map(([key,f])=>[key,Number(f.value)]))},dispositions:Object.fromEntries(Object.entries(traits).map(([id,fields])=>[id,Object.fromEntries(Object.entries(fields).map(([key,f])=>[key,Number(f.value)]))]))},b)));
 note(networks,'Studio inspector: these private plans are not automatically known to the character. Invitations may be missed if needs, obligations or travel intervene.');
 const personName=id=>(link.knownPeople||[]).find(p=>p.id===id)?.name||(link.population?.residents||[]).find(p=>p.id===id)?.name||id;
 for(const p of (link.plans||[]).filter(p=>p.scope==='peers').slice(-8))note(networks,`${(p.people||p.participantIds||[]).map(personName).join(', ')} · ${(link.travelPlaces||[]).find(x=>x.id===p.placeId)?.label||p.placeId||'Remote conversation'} · ${p.status} · ${Math.round(p.sharedMinutes||0)} shared minutes`);

 const sportsResult=input(feeds,'Sports score result type ID (league-defined)',2,'number');
 const feedKind=select(feeds,'World feed format',[['rss','RSS, Atom or iCalendar'],['gtfs','GTFS timetable ZIP'],['gtfs_rt','GTFS realtime TripUpdates (protobuf)'],['flights_json','Flight timetable JSON (version 1)'],['aviationstack','Aviationstack live flights'],['openliga','OpenLigaDB sports JSON']]);
 const scheduleSource=select(feeds,'Realtime schedule source',(link.signals?.sources||[]).filter(s=>s.kind==='gtfs').map(s=>[s.id,s.url]));
 const stopFrom=input(feeds,'Departure terminal / stop ID',''),stopTo=input(feeds,'Arrival terminal / stop ID',''),mappedFrom=select(feeds,'Departure place',(link.travelPlaces||[]).map(p=>[p.id,p.label])),mappedTo=select(feeds,'Arrival place',(link.travelPlaces||[]).map(p=>[p.id,p.label])),fare=input(feeds,'Estimated timetable fare',0,'number');
 const zone=input(feeds,'Calendar timezone (IANA, optional)',''),venue=input(feeds,'Calendar events take place at the selected venue',false,'checkbox');const url=input(feeds,'Public feed URL','','url'),scope=select(feeds,'Feed place scope',[['','No place scope'],...(link.travelPlaces||[]).map(p=>[p.id,p.label])]),tags=input(feeds,'Feed interest tags',''),interval=input(feeds,'Refresh interval (minutes)',60,'number'),fresh=input(feeds,'Freshness (hours)',48,'number');feeds.append(button('Add world feed',b=>send('configure_world_feed',{kind:feedKind.value,departureIata:stopFrom.value.trim().toUpperCase(),arrivalIata:stopTo.value.trim().toUpperCase(),sportsResultType:Number(sportsResult.value),scheduleSourceId:feedKind.value==='gtfs_rt'?scheduleSource.value:null,stopMappings:['gtfs','flights_json','aviationstack'].includes(feedKind.value)?{[feedKind.value==='aviationstack'?stopFrom.value.trim().toUpperCase():stopFrom.value]:mappedFrom.value,[feedKind.value==='aviationstack'?stopTo.value.trim().toUpperCase():stopTo.value]:mappedTo.value}:{},fare:Number(fare.value),url:url.value,placeId:scope.value||null,timeZone:feedKind.value==='rss'?(zone.value||null):null,calendarVenueConfirmed:feedKind.value==='rss'&&venue.checked,tags:tags.value.split(',').map(x=>x.trim()).filter(Boolean),intervalMinutes:Number(interval.value),freshHours:Number(fresh.value)},b)));note(feeds,`${link.signals?.signals?.length||0} source claims · ${link.signals?.known?.length||0} noticed by the character. Feed text is unverified external information.`);
 const updateFeedFields=()=>{url.parentElement.hidden=feedKind.value==='aviationstack';sportsResult.parentElement.hidden=feedKind.value!=='openliga';const gtfs=['gtfs','flights_json','aviationstack'].includes(feedKind.value),rt=feedKind.value==='gtfs_rt';for(const f of [stopFrom,stopTo,mappedFrom,mappedTo,fare])f.parentElement.hidden=!gtfs;scheduleSource.parentElement.hidden=!rt;zone.parentElement.hidden=gtfs||rt;venue.parentElement.hidden=gtfs||rt;if(rt)interval.value='1';else if(Number(interval.value)<15)interval.value='60';};feedKind.onchange=updateFeedFields;updateFeedFields();
 const bible=panel('Asset bible');note(bible,'Generate a character sheet, supporting portraits, places and props in the Reference Library. These tools manage individual legacy references. Approve each reference before use. Photos freeze selected reference IDs and versions, so later edits cannot change an earlier capture.');
 const entries=link.bible?.entries||[];
 vh2ReferenceGenerationControl(bible,companion,timeline,'Generate character sheet',()=>vh2GenerateReferenceViews(companion,timeline));note(bible,'Generating a character sheet uses your configured image provider and credits. New images remain pending until approved.');note(bible,`${entries.filter(e=>e.status==='approved').length} approved references. Roles without approved coverage: ${['identity','place','person','garment','pose'].filter(r=>!entries.some(e=>e.role===r&&e.status==='approved')).join(', ')||'none'}.`);
 for(const e of entries.filter(e=>e.status!=='archived')){const row=document.createElement('div');row.className='vh-reference-tile';row.dataset.referenceOwner=e.entityId;row.dataset.referenceRole=e.role;row.dataset.referenceStatus=e.status;row.dataset.referenceLabel=e.label;row.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:12px 0';const img=document.createElement('img');img.src=vh2PhotoAssetUrl(link.worldId,e.assetId,timeline);img.alt=e.label;img.style.cssText='width:72px;height:72px;object-fit:cover;border-radius:8px';row.append(img);note(row,`${e.label} · ${e.role} · ${e.status} · v${e.version}`);if(e.status!=='approved')row.append(button('Approve reference',b=>send('review_bible_asset',{entryId:e.id,status:'approved'},b)));if(e.status!=='rejected')row.append(button('Reject reference',b=>send('review_bible_asset',{entryId:e.id,status:'rejected'},b)));row.append(button('Archive reference',b=>send('archive_bible_asset',{entryId:e.id},b)));bible.append(row);}
 const role=select(bible,'Reference role',['identity','place','zone','person','prop','garment','pose'].map(r=>[r,r])),owner=select(bible,'Reference subject',[]);
 const owners=()=>{owner.replaceChildren();const items=role.value==='identity'?[[link.entityId,companion.name]]:role.value==='pose'?[['pose','Identity-independent pose']]:role.value==='place'?(link.travelPlaces||[]).map(p=>[p.id,p.label]):role.value==='zone'?(link.visual?.zones||[]).map(z=>[z.id,z.label]):role.value==='person'?(link.knownPeople||[]).map(p=>[p.id,p.name]):(link.gifts?.items||[]).map(i=>[i.id,i.name]);for(const [id,name] of items){const o=document.createElement('option');o.value=id;o.textContent=name;owner.append(o);}};role.onchange=owners;owners();
 const label=input(bible,'Reference label',''),refTags=input(bible,'Reference tags (face, profile, mirror_selfie…)',''),photo=input(bible,'Upload reference image','','file');photo.accept='image/png,image/jpeg,image/webp';const generated=select(bible,'Or use a rendered timeline photo',[['','Upload a new image'],...(link.photos||[]).filter(p=>p.assetId).map(p=>[p.id,p.scene||p.id])]);
 bible.append(button('Add reference for review',async b=>{try{let image='';if(!generated.value)image=await vh2NormalizeUploadedImage(photo.files?.[0]);await send('add_bible_asset',{role:role.value,entityId:owner.value,label:label.value,tags:refTags.value.split(',').map(x=>x.trim()).filter(Boolean),...(generated.value?{photoId:generated.value}:{image})},b);}catch(error){showToast(error.message,'error');}}));
}

function vh2ImageSettingsFields(host,companion,timeline){
const p=timeline.vh2.imageProvider||{},feedback=document.createElement('p');feedback.setAttribute('role','status');
 const explanation=document.createElement('p');explanation.textContent='Spontaneous photos and explicit chat requests have separate daily caps. Manual Image Activity generation remains separate. Each cap resets at 00:00 UTC.';host.append(explanation);
 const providerSelect=document.createElement('select');providerSelect.className='form-input';providerSelect.setAttribute('aria-label','Background image provider');for(const id of ['openrouter','gemini','magnific','higgsfield']){const option=document.createElement('option');option.value=id;option.textContent=id==='gemini'?'Google Gemini (direct API)':id;providerSelect.append(option);}providerSelect.value=p.provider||'openrouter';host.append(providerSelect);
 const toolLabel=document.createElement('label');toolLabel.textContent='Image tool';const toolSelect=document.createElement('select');toolSelect.setAttribute('aria-label','Image tool');toolLabel.append(toolSelect);host.append(toolLabel);
 const geminiKey=document.createElement('input');geminiKey.type='password';geminiKey.autocomplete='off';geminiKey.className='form-input';geminiKey.placeholder='Gemini API key (blank keeps the saved key)';geminiKey.setAttribute('aria-label','Background Gemini API key');host.append(geminiKey);
 const controls={};for(const [key,label,value,type] of [['enabled','Allow spontaneous automatic photos',p.enabled||false,'checkbox'],['model','Image model',p.model||companion.imageModel||'','text'],['dailyLimit','Automatic photos per day',p.dailyLimit||100,'number'],['explicitDailyLimit','Explicit chat photo requests per day',p.explicitDailyLimit||100,'number'],['maxReferences','Model reference capacity',p.maxReferences||10,'number']]){const row=document.createElement('label');row.textContent=label;const input=document.createElement('input');input.className='form-input';input.type=type;if(type==='checkbox')input.checked=value;else input.value=value;row.append(input);host.append(row);controls[key]=input;}
 const modeRow=document.createElement('label');modeRow.textContent='Character photo behaviour';const mode=document.createElement('select');mode.className='form-input';mode.setAttribute('aria-label','Character photo behavior');for(const [value,label] of [['natural','Natural / Autonomous — occasional spontaneous photos'],['request_only','Request Only — only when you ask'],['photo_friendly','Photo Friendly — more willing to initiate']])mode.append(new Option(label,value));mode.value=companion.photoBehaviorMode||'natural';modeRow.append(mode);host.append(modeRow);const modeHelp=document.createElement('p');modeHelp.className='form-hint';modeHelp.textContent='Explicit requests work in every mode. All generated photos use the configured daily caps and provider safeguards.';host.append(modeHelp);controls.photoBehaviorMode=mode;
 const save=document.createElement('button');save.className='tool-btn';save.textContent='Save image settings';save.onclick=async()=>{save.disabled=true;try{const provider=providerSelect.value;const key=provider==='openrouter'?(providerAuthHeaders('openrouter').Authorization||'').replace(/^Bearer\s+/i,''):provider==='gemini'?geminiKey.value:'';if(['magnific','higgsfield'].includes(provider)&&!toolSelect.value)throw Error('Choose an image generation tool.');await vh2SaveImageProvider(companion,timeline,{...(provider===p.provider?{imageParameters:p.imageParameters||{},imageProviderOptions:p.imageProviderOptions||{},imageProviderTag:p.imageProviderTag||'',imageProviderSlug:p.imageProviderSlug||''}:{}),provider,tool:toolSelect.value||'',arguments:safeJsonClone(provider===p.provider?p.arguments||{}:companion.imageSource===provider?companion.mcpImageArguments||{}:{}),scope:'horde:'+companion.id,apiKey:key,enabled:controls.enabled.checked,model:controls.model.value||(['magnific','higgsfield'].includes(provider)?'provider default':''),dailyLimit:Number(controls.dailyLimit.value),explicitDailyLimit:Number(controls.explicitDailyLimit.value),maxReferences:Number(controls.maxReferences.value)});await saveVh2PhotoBehavior(companion,timeline,controls.photoBehaviorMode.value);feedback.textContent='Image settings saved. '+vh2ImageBudgetText(timeline.vh2.imageProvider);}catch(error){feedback.textContent=error.message;}finally{save.disabled=false;}};host.append(save,feedback);

 const models=document.createElement('datalist');models.id='vh-image-models-'+crypto.randomUUID();controls.model.setAttribute('list',models.id);host.append(models);let version=0,tools=[];
 const populateModels=()=>{models.replaceChildren();const tool=tools.find(t=>t.name===toolSelect.value),root=tool?.inputSchema||{},schema=root.properties?.params?.properties?root.properties.params:root;const fields=schema.properties||{},key=['model','model_id','modelId','model_name','mode'].find(k=>fields[k]?.enum);for(const value of fields[key]?.enum||[])models.append(new Option(String(value),String(value)));};toolSelect.onchange=populateModels;
 providerSelect.onchange=async()=>{const provider=providerSelect.value,epoch=++version,mcp=['magnific','higgsfield'].includes(provider);geminiKey.hidden=provider!=='gemini';toolLabel.hidden=!mcp;models.replaceChildren();toolSelect.replaceChildren();
  const current=provider===p.provider?p.tool:provider===companion.imageSource?companion.mcpImageTool:'';if(current)toolSelect.append(new Option(current,current));
  if(mcp){const args=provider===p.provider?p.arguments||{}:companion.mcpImageArguments||{},native=args.params||args;if(controls.model.value==='provider default')controls.model.value=native.model||native.mode||'';toolSelect.disabled=true;feedback.textContent='Loading available image tools…';try{const result=await mcpBridgeRequest('/providers/'+provider+'/tools',{timeoutMs:15000});if(epoch!==version)return;tools=result.tools||result;for(const tool of tools){const root=tool.inputSchema||{},schema=root.properties?.params?.properties?root.properties.params:root;if(!['prompt','text','description','positive_prompt'].some(k=>schema.properties?.[k]))continue;if(![...toolSelect.options].some(o=>o.value===tool.name))toolSelect.append(new Option(tool.title||tool.name,tool.name));}populateModels();feedback.textContent='';}catch(error){if(epoch===version)feedback.textContent='Could not load tool choices. '+error.message;}finally{if(epoch===version)toolSelect.disabled=false;}}
  else if(provider==='openrouter'&&typeof getCompanionOutputModels==='function'){try{const choices=await getCompanionOutputModels('image',false,'openrouter');if(epoch===version)for(const m of choices||[])models.append(new Option(m.name||m.id,m.id));}catch(error){if(epoch===version)feedback.textContent='Saved model kept. Model choices could not be refreshed.';}}
 };providerSelect.onchange();
 for(const key of ['dailyLimit','explicitDailyLimit']){controls[key].min=1;controls[key].max=100;}controls.maxReferences.min=1;controls.maxReferences.max=20;
}

function vh2BackgroundPanel(host,companion,timeline){
 vh2PersonalPreferencesPanel(host,companion,timeline);
 vh2HistoryImportPanel(host,companion,timeline);
 vh2ZonePanel(host,companion,timeline);
 vh2CommercePanel(host,companion,timeline);
 const apply=document.createElement('button');apply.className='tool-btn';apply.type='button';apply.textContent='Apply Studio personality, chat & photo settings';apply.onclick=async()=>{apply.disabled=true;try{const revision=await vhApplyExpression(companion,timeline);showToast('Expression active at revision '+revision+'.','success');}catch(error){showToast(error.message,'error');}finally{apply.disabled=false;}};host.append(apply);
 const link=timeline.vh2,p=link.imageProvider||{},panel=document.createElement('details');panel.innerHTML='<summary>Background images & routes</summary><p class="form-hint">Automatic camera moments can render while the browser is closed. Uses existing OpenRouter credentials, a direct Gemini key, or connected Magnific/Higgsfield MCP tools and their Studio arguments. Results return to the original captured moment. Unknown outcomes are never automatically retried. Live routes use Settings → Connections → Maps.</p>';
 vh2ImageSettingsFields(panel,companion,timeline);
 for(const job of (link.providerJobs||[]).slice(0,12)){const row=document.createElement('p');row.className='form-hint';row.textContent=`${job.kind}: ${job.status}${job.error?' · '+job.error:''}`;panel.append(row);}
 const health=document.createElement('p');health.className='form-hint';health.textContent=vh2ReadinessIssues(link).join(' · ')||'Configured systems are ready.';panel.prepend(health);host.append(panel);
}

function vh2LifestylePanels(host,companion,timeline){
 const link=timeline.vh2,send=async(type,body,b)=>{b.disabled=true;try{await vhUiCommand(timeline,type,body);}catch(error){showToast(error.message,'error');}finally{b.disabled=false;}};
 const panel=title=>{const p=document.createElement('details'),h=document.createElement('summary');h.textContent=title;p.append(h);host.append(p);return p;};
 const field=(p,label,value,type='text')=>{const l=document.createElement('label');l.textContent=label;const i=document.createElement('input');i.className='form-input';i.type=type;if(type==='checkbox')i.checked=value;else i.value=value;l.append(i);p.append(l);return i;};
 const button=(p,label,fn)=>{const b=document.createElement('button');b.type='button';b.className='tool-btn';b.textContent=label;b.onclick=()=>fn(b);p.append(b);return b;};
 const note=(p,text)=>{const n=document.createElement('p');n.className='form-hint';n.textContent=text;p.append(n);};
 const place=panel('Residence, hometown & local time'),select=document.createElement('select');select.className='form-input';select.setAttribute('aria-label','Place context');for(const p of link.travelPlaces||[]){const o=document.createElement('option');o.value=p.id;o.textContent=p.label;select.append(o);}place.append(select);
 const city=field(place,'City',''),country=field(place,'Country',''),zone=field(place,'IANA timezone','');const load=()=>{const context=link.travel?.places?.[select.value]||{};city.value=context.city||'';country.value=context.country||'';zone.value=context.timeZone||'';};select.onchange=load;load();
 button(place,'Save place context',b=>send('configure_place_context',{placeId:select.value,city:city.value,country:country.value,timeZone:zone.value},b));button(place,'Set hometown',b=>send('set_hometown',{placeId:select.value},b));button(place,'Make current residence',b=>send('set_residence',{placeId:select.value},b));note(place,'Residence changes require actual presence at a home place. Arrival changes the character’s local clock; people left behind keep their original clock.');
 note(place,`Residence: ${link.travelPlaces?.find(p=>p.id===link.travel?.residenceId)?.label||'initial home'} · Hometown: ${link.travelPlaces?.find(p=>p.id===link.travel?.hometownId)?.label||'not set'}`);
 const finance=panel('Finances & recurring costs'),fp=link.finance?.policy;
 if(fp){const controls={};for(const [key,label] of [['enabled','Enable recurring finances'],['incomePerHour','Income per hour of scheduled work'],['dailyIncome','Recurring daily income'],['dailyExpense','Recurring daily expenses'],['debtRepaymentRate','Percent of new income used for unpaid expenses']])controls[key]=field(finance,label,fp[key]??25,typeof fp[key]==='boolean'?'checkbox':'number');controls.debtRepaymentRate.min='0';controls.debtRepaymentRate.max='100';const work=[];for(const p of link.travelPlaces||[])work.push([p.id,field(finance,'Paid work place: '+p.label,fp.workPlaceIds.includes(p.id),'checkbox')]);button(finance,'Save finances',b=>send('configure_finances',{policy:{...Object.fromEntries(Object.entries(controls).map(([k,i])=>[k,i.type==='checkbox'?i.checked:Number(i.value)])),workPlaceIds:work.filter(([id,i])=>i.checked).map(([id])=>id)}},b));note(finance,`Currency: ${link.gifts?.currency||'USD'}. Unpaid expenses: ${(link.finance.unpaid||0).toFixed(2)}. Starting funds are not reset by this form.`);for(const e of (link.finance.ledger||[]).slice(-8).reverse())note(finance,`${e.kind.replaceAll('_',' ')}: ${e.currency} ${(e.amountMinor/100).toFixed(2)} · ${e.detail}`);}
 if(fp){const payment=field(finance,'Pay outstanding expenses',Math.min(link.finance.unpaid||0,link.gifts?.balance||0),'number');payment.min='0.01';payment.step='0.01';payment.setAttribute('aria-label','Pay outstanding expenses');button(finance,'Record expense payment',b=>send('settle_expenses',{amount:Number(payment.value),currency:link.gifts?.currency||'USD'},b));note(finance,'Uses existing simulated funds and reduces recorded debt. Does not create a real payment.');}
 const closet=panel('Procedural closet & style profiles'),cp=link.closet;
 if(cp){note(closet,'Style profiles describe garments already in the character’s broader closet. Pieces enter the same owned-item pool as uploaded and received clothing; selection considers context, warmth, laundry and recent wear. Saved outfits remain available; specific garments join the same closet.');const enabled=field(closet,'Enable procedural closet',cp.enabled,'checkbox'),repeat=field(closet,'Recent-wear repetition penalty',cp.repetitionPenalty,'number');button(closet,'Save closet policy',b=>send('configure_closet',{enabled:enabled.checked,repetitionPenalty:Number(repeat.value)},b));
 for(const s of cp.styles){note(closet,`${s.name} · ${s.context}`);button(closet,'Remove '+s.name,b=>send('remove_closet_style',{styleId:s.id},b));}
 const name=field(closet,'Style name',''),context=document.createElement('select');context.className='form-input';context.setAttribute('aria-label','Style context');for(const x of ['any','casual','home','work','fitness','active','sleep','social','formal']){const o=document.createElement('option');o.value=x;o.textContent=x;context.append(o);}closet.append(context);const tags=field(closet,'Style tags',''),warmth=field(closet,'Garment warmth (0–5)',1,'number'),pieces={};for(const category of ['top','bottom','dress','outerwear','underwear','shoes','accessory'])pieces[category]=field(closet,category+' options (separate with semicolons)','');button(closet,'Add style profile',b=>send('add_closet_style',{name:name.value,context:context.value,tags:tags.value.split(',').map(x=>x.trim()).filter(Boolean),warmth:Number(warmth.value),pieces:Object.fromEntries(Object.entries(pieces).map(([k,i])=>[k,i.value.split(';').map(x=>x.trim()).filter(Boolean)]))},b));}
}

function vh2GeographyPanel(host,companion,timeline){
 const link=timeline.vh2,panel=document.createElement('details');panel.innerHTML='<summary>Saved places & routes</summary><p class="form-hint">Add places directly to this persistent timeline. Route estimates and live departures use the same stable place IDs.</p>';host.append(panel);
 const field=(label,value='',type='text')=>{const row=document.createElement('label');row.textContent=label;const i=document.createElement('input');i.type=type;i.className='form-input';i.value=value;row.append(i);panel.append(row);return i;};
 const select=(label,options)=>{const row=document.createElement('label');row.textContent=label;const s=document.createElement('select');s.className='form-input';s.setAttribute('aria-label',label);for(const [id,name] of options){const o=document.createElement('option');o.value=id;o.textContent=name;s.append(o);}row.append(s);panel.append(row);return s;};
 const send=async(type,body,b)=>{b.disabled=true;try{await vhUiCommand(timeline,type,body);}catch(error){showToast(error.message,'error');}finally{b.disabled=false;}};
 const edit=select('Place to edit',[['','New place'],...(link.travelPlaces||[]).map(p=>[p.id,p.label])]),label=field('Saved place name'),kind=select('Place kind',['home','work','study','social','errand','outdoor','transit','other'].map(x=>[x,x])),lon=field('Longitude','','number'),lat=field('Latitude','','number'),providerId=field('Google place ID (optional)');edit.onchange=()=>{const p=link.travelPlaces.find(p=>p.id===edit.value);label.value=p?.label||'';kind.value=p?.kind||'other';lon.value=p?.mapCoordinates?.[0]??'';lat.value=p?.mapCoordinates?.[1]??'';providerId.value=p?.googlePlaceId||'';};providerId.oninput=()=>{const old=link.travelPlaces.find(p=>p.id===edit.value)?.googlePlaceId||'';if(providerId.value!==old){lon.value='';lat.value='';}};
 const source=select('Position source',[['listing','Use Google listing when supplied'],['coordinates','Use coordinates instead']]);const updateSource=()=>{if(source.value==='coordinates')providerId.value='';providerId.readOnly=source.value==='coordinates';lon.readOnly=lat.readOnly=source.value==='listing'&&!!providerId.value;};source.onchange=updateSource;const loadPlace=edit.onchange;edit.onchange=()=>{loadPlace();source.value=providerId.value?'listing':'coordinates';updateSource();};const changeProvider=providerId.oninput;providerId.oninput=()=>{changeProvider();updateSource();};updateSource();
 const save=document.createElement('button');save.className='tool-btn';save.textContent='Save timeline place';save.onclick=()=>send('upsert_place',{place:{...(edit.value?{id:edit.value}:{}),label:label.value,kind:kind.value,...(lon.value!==''&&lat.value!==''?{longitude:Number(lon.value),latitude:Number(lat.value)}:{}),googlePlaceId:source.value==='coordinates'?'':providerId.value}},save);panel.append(save);
 const choices=(link.travelPlaces||[]).map(p=>[p.id,p.label]),from=select('Route origin',choices),to=select('Route destination',choices),mode=select('Travel mode',['WALK','DRIVE','BICYCLE','TRANSIT','RIDESHARE'].map(x=>[x,x])),minutes=field('Estimated route minutes',15,'number'),cost=field('Simulated route fare',0,'number');
 const live=document.createElement('button');live.className='tool-btn';live.textContent='Calculate with configured Maps provider';live.onclick=async()=>{live.disabled=true;try{const a=link.travelPlaces.find(p=>p.id===from.value),b=link.travelPlaces.find(p=>p.id===to.value);const result=await mcpBridgeRequest('/maps/route',{method:'POST',body:{origin:a.googlePlaceId,destination:b.googlePlaceId,originCoordinates:a.mapCoordinates,destinationCoordinates:b.mapCoordinates,mode:mode.value}});const n=Number(String(result.routes?.[0]?.duration||'').replace(/s$/,''));if(!Number.isFinite(n)||n<=0)throw Error('The provider returned no usable route.');minutes.value=Math.ceil(n/60);}catch(error){showToast(error.message,'error');}finally{live.disabled=false;}};panel.append(live);
 const route=document.createElement('button');route.className='tool-btn';route.textContent='Save route estimate';route.onclick=()=>send('record_route',{from:from.value,to:to.value,mode:mode.value,minutes:Number(minutes.value),cost:Number(cost.value)},route);panel.append(route);
}

function vh2ExtendedTravelControls(host,companion,timeline){
 const link=timeline.vh2;
 const section=title=>{const p=document.createElement('details'),h=document.createElement('summary');h.textContent=title;p.append(h);host.append(p);return p;};
 const field=(p,title,value,type='text')=>{const label=document.createElement('label');label.textContent=title;const i=document.createElement('input');i.className='form-input';i.type=type;if(type==='checkbox')i.checked=!!value;else i.value=value;label.append(i);p.append(label);return i;};
 const select=(p,title,values)=>{const l=document.createElement('label');l.textContent=title;const i=document.createElement('select');i.className='form-input';i.setAttribute('aria-label',title);for(const [id,name] of values){const o=document.createElement('option');o.value=id;o.textContent=name;i.append(o);}l.append(i);p.append(l);return i;};
 const send=(p,title,type,body)=>{const b=document.createElement('button');b.type='button';b.className='tool-btn';b.textContent=title;b.onclick=async()=>{b.disabled=true;try{await vhUiCommand(timeline,type,body());}catch(error){showToast(error.message,'error');}finally{b.disabled=false;}};p.append(b);};
 const note=(p,text)=>{const n=document.createElement('p');n.className='form-hint';n.textContent=text;p.append(n);};
 const places=(link.travelPlaces||[]).map(p=>[p.id,p.label]),services=section('Scheduled transport');
 note(services,'Recorded train, flight, bus and ferry departures are simulated services, not bookings. Use saved terminal places and connecting local routes. Times below are UTC; the character uses each destination’s configured local time.');
 for(const s of link.transportServices||[]){note(services,`${s.label} · ${s.kind} · ${new Date(s.departsAt).toISOString()} · ${s.status}`);if(s.status==='scheduled')send(services,'Cancel service '+s.label,'cancel_transport_service',()=>({serviceId:s.id}));}
 const name=field(services,'Service name',''),kind=select(services,'Service type',['train','flight','bus','ferry'].map(x=>[x,x])),from=select(services,'Service origin',places),to=select(services,'Service destination',places),dep=field(services,'Departure UTC',new Date((link.simAt||Date.now())+3600000).toISOString().slice(0,16),'datetime-local'),arr=field(services,'Arrival UTC',new Date((link.simAt||Date.now())+7200000).toISOString().slice(0,16),'datetime-local'),buffer=field(services,'Boarding buffer minutes',15,'number'),cost=field(services,'Service fare',0,'number'),source=field(services,'Service provenance','user-authored');
 send(services,'Save scheduled service','save_transport_service',()=>({service:{label:name.value,kind:kind.value,from:from.value,to:to.value,departsAt:Date.parse(dep.value+'Z'),arrivesAt:Date.parse(arr.value+'Z'),boardingMinutes:Number(buffer.value),cost:Number(cost.value),source:source.value}}));
 if(link.travel?.trips?.some(t=>t.id===link.travel.activeId&&t.status==='blocked'))send(services,'Reconsider blocked trip','retry_trip',()=>({}));
 const recovery=section('Travel disruption recovery'),policy=link.travel?.recoveryPolicy||{enabled:false,reconsiderMinutes:5,maxAttempts:12,maxSpend:100,maxWaitMinutes:240};
 note(recovery,'Optional replacement-route decisions after blocked travel. Uses actual position, available vehicles, remaining funds and known departures. Past fares and paid stays are preserved; no real tickets or automatic refunds.');
 const rf={};for(const [key,label] of [['enabled','Find replacement routes automatically'],['reconsiderMinutes','Minutes between recovery reviews'],['maxAttempts','Maximum automatic recovery attempts'],['maxSpend','Maximum replacement transport spending'],['maxWaitMinutes','Maximum replacement wait minutes']])rf[key]=field(recovery,label,policy[key],key==='enabled'?'checkbox':'number');
 send(recovery,'Save travel recovery','configure_travel_recovery',()=>({policy:Object.fromEntries(Object.entries(rf).map(([k,f])=>[k,f.type==='checkbox'?f.checked:Number(f.value)]))}));
 const episodes=section('Overnight visits & vacations'),r=link.episodes;if(!r)return;
 note(episodes,'These are possible visits, not a schedule. The character decides using interest, needs, cost, time and personality. Accommodation permission, an affordable return route and freedom from existing commitments are required.');
 const controls={};for(const [key,label] of [['enabled','Enable autonomous overnight trips'],['curiosity','Travel curiosity'],['socialPull','Interest in visiting people'],['minEnergy','Minimum travel energy'],['maxHunger','Maximum travel hunger'],['maxStress','Maximum travel stress'],['reserveCash','Keep cash in reserve'],['maxSpend','Maximum trip spending'],['cooldownDays','Days between overnight trips'],['threshold','Overnight decision threshold']])controls[key]=field(episodes,label,r.policy[key],key==='enabled'?'checkbox':'number');
 send(episodes,'Save overnight policy','configure_episodes',()=>({policy:Object.fromEntries(Object.entries(controls).map(([k,i])=>[k,i.type==='checkbox'?i.checked:Number(i.value)]))}));
 for(const o of r.opportunities){note(episodes,`${o.label} · ${o.minNights}–${o.maxNights} nights · ${o.stayAllowed?'accommodation permitted':'accommodation not permitted'}`);send(episodes,'Remove opportunity '+o.label,'remove_trip_opportunity',()=>({opportunityId:o.id}));}
 const title=field(episodes,'Opportunity name',''),place=select(episodes,'Overnight destination',places),person=select(episodes,'Person to visit',[['','No specific person'],...(link.knownPeople||[]).map(p=>[p.id,p.name])]),start=field(episodes,'Available from UTC',new Date(link.simAt||Date.now()).toISOString().slice(0,16),'datetime-local'),end=field(episodes,'Available until UTC',new Date((link.simAt||Date.now())+30*86400000).toISOString().slice(0,16),'datetime-local'),low=field(episodes,'Minimum nights',1,'number'),high=field(episodes,'Maximum nights',2,'number'),nightly=field(episodes,'Nightly accommodation cost',0,'number'),interest=field(episodes,'Personal interest in this visit',50,'number'),allowed=field(episodes,'Accommodation is permitted',false,'checkbox');
 send(episodes,'Add overnight opportunity','save_trip_opportunity',()=>({opportunity:{label:title.value,placeId:place.value,personId:person.value||null,availableFrom:Date.parse(start.value+'Z'),availableUntil:Date.parse(end.value+'Z'),minNights:Number(low.value),maxNights:Number(high.value),nightlyCost:Number(nightly.value),interest:Number(interest.value),enabled:true,stayAllowed:allowed.checked}}));
 for(const d of (r.decisions||[]).slice(-3).reverse())note(episodes,`${new Date(d.at).toISOString()}: ${d.selected?'chose an overnight visit':'stayed'} · ${d.candidates.length} feasible options`);
}

function vh2ReferenceStudyControls(host,companion,timeline){
 const link=timeline.vh2,p=document.createElement('details');p.innerHTML='<summary>Build room, person, garment & pose references</summary><p class="form-hint">Generate a production reference through your configured image provider. It remains pending review in the Asset bible. Rooms and objects stay linked by ID; no reference study is posted as a life photograph.</p>';host.append(p);
 const select=(title)=>{const l=document.createElement('label');l.textContent=title;const s=document.createElement('select');s.className='form-input';s.setAttribute('aria-label',title);l.append(s);p.append(l);return s;},fill=(s,rows)=>{s.replaceChildren(...rows.map(([id,text])=>{const o=document.createElement('option');o.value=id;o.textContent=text;return o;}));};
 const role=select('Study role'),owner=select('Study subject'),view=select('Study view');fill(role,['identity','place','person','garment','pose'].map(x=>[x,x]));
 const views={identity:['front_face','three_quarter','profile','full_body'],person:['front_face','three_quarter','profile','full_body'],place:['establishing','reverse_angle','detail'],garment:['front','back','detail'],pose:['front_camera_selfie','mirror_selfie','full_body']};
 const refresh=()=>{const owners={identity:[[link.entityId,companion.name]],place:(link.travelPlaces||[]).map(x=>[x.id,x.label]),person:(link.knownPeople||[]).map(x=>[x.id,x.name]),garment:(link.gifts?.items||[]).map(x=>[x.id,x.name]),pose:[['pose','Identity-independent pose']]};fill(owner,owners[role.value]);fill(view,views[role.value].map(x=>[x,x.replaceAll('_',' ')]));};role.onchange=refresh;refresh();
 const label=document.createElement('label');label.textContent='Reference visual details';const details=document.createElement('textarea');details.className='form-input';details.maxLength=1200;label.append(details);p.append(label);
 vh2ReferenceGenerationControl(p,companion,timeline,'Generate reference for review',()=>vh2GenerateReferenceViews(companion,timeline,[{role:role.value,entityId:owner.value,view:view.value,description:details.value}]));
}

function vh2RenderPlayerProfile(companion,timeline,select,details){
 if(details?.contains(document.activeElement)&&document.activeElement?.matches('input, textarea'))return;
 const saved=timeline.vh2.playerProfile||{},template=saved.templateId??timeline.personaId??'';select.disabled=false;if(template&&!Array.from(select.options).some(o=>o.value===template)){const o=document.createElement('option');o.value=template;o.textContent=saved.name||'Saved chat profile';select.append(o);}select.value=template;
 if(details){details.innerHTML='<summary>Profile for this chat</summary><p class="form-hint">This profile is shared with this character as your own description. Changing it does not erase your conversation or remembered facts.</p><label>Profile name<input class="form-input" data-vh2-profile-name maxlength="160"></label><label>About you<textarea class="form-input" data-vh2-profile-text maxlength="6000" rows="4"></textarea></label><button class="tool-btn" type="button" data-vh2-profile-save>Save profile for this chat</button>';
 const name=details.querySelector('[data-vh2-profile-name]'),text=details.querySelector('[data-vh2-profile-text]');name.value=saved.name||state.personas.find(p=>p.id===template)?.name||'';text.value=saved.text??timeline.profileOverrides?.[template]??state.personas.find(p=>p.id===template)?.text??'';
 const save=async(profile)=>{await vhUiCommand(timeline,'configure_player_profile',{profile});};
 details.querySelector('[data-vh2-profile-save]').onclick=async e=>{e.target.disabled=true;try{await save({templateId:select.value,name:name.value,text:text.value});showToast('Saved for this chat.','success');}catch(error){showToast(error.message,'error');}};
 const relationship=document.createElement('section');relationship.className='vh-contact-relationship';relationship.innerHTML='<h3>Their connection to you</h3><p class="form-hint">Authored background for this persona. Learned trust and shared events stay intact.</p><label>Connection<select class="form-select" data-role></select></label><label>Known before this chat (days)<input class="form-input" type="number" min="0" max="36500" data-days></label><label>Background<textarea class="form-textarea" rows="3" maxlength="2000" data-context></textarea></label><button class="btn btn-ghost" type="button">Save connection</button><p role="status"></p>';
 const role=relationship.querySelector('[data-role]'),cfg=timeline.vh2.contactRelationship||{};
 for(const [id,label] of [['stranger','Just meeting'],['friend','Friend'],['best_friend','Best friend'],['partner','Partner'],['family','Family'],['colleague','Colleague'],['ex_partner','Former partner'],['custom','Other connection']])role.add(new Option(label,id));role.value=cfg.role; if(!role.value)role.value='custom';
 relationship.querySelector('[data-days]').value=cfg.knownBeforeDays||0;relationship.querySelector('[data-context]').value=cfg.context||'';
 relationship.querySelector('button').onclick=async e=>{e.target.disabled=true;try{await vhUiCommand(timeline,'configure_contact_relationship',{role:role.value,context:relationship.querySelector('[data-context]').value,knownBeforeDays:Number(relationship.querySelector('[data-days]').value)||0});relationship.querySelector('[role=status]').textContent='Connection saved for this persona.';}catch(error){relationship.querySelector('[role=status]').textContent=error.message;}finally{e.target.disabled=false;}};details.append(relationship);
 select.onchange=async()=>{const chosen=select.value;select.disabled=true;try{await vh2OpenPersonaConversation(companion,chosen);}catch(error){showToast(error.message,'error');select.value=template;select.disabled=false;}};
 }
}

function vh2PersonalPreferencesPanel(host,companion,timeline){
 if(!(Number(companion.age)>=18))return;
 const panel=document.createElement('details'),heading=document.createElement('summary');heading.textContent='Personal preferences & boundaries';panel.append(heading);
 const note=document.createElement('p');note.className='form-hint';note.textContent='Adult character settings for non-graphic conversation. These guide expression; they do not change consent, relationship history, physical drives or autonomous actions. Saved separately for this timeline.';panel.append(note);
 const saved=timeline.vh2.personalPreferences||{},controls={};
 for(const [key,label] of [['interests','Interests and welcome attention'],['aversions','Dislikes and unwelcome attention'],['boundaries','Firm boundaries'],['affectionStyle','How they express affection'],['contextNotes','Context: privacy, mood, stress and fatigue']]){
 const row=document.createElement('label');row.textContent=label;row.style.display='block';const field=document.createElement('textarea');field.className='form-input';field.maxLength=2000;field.rows=3;field.value=saved[key]||'';field.setAttribute('aria-label',label);row.append(field);panel.append(row);controls[key]=field;
 }
 const preview=document.createElement('p');preview.className='form-hint';
 const refresh=()=>{preview.textContent=`Expression guidance: openness ${controls.openness.value}/100, privacy ${controls.privacyPreference.value}/100, initiative ${controls.initiative.value}/100, restraint ${controls.restraint.value}/100. These are preferences, not probabilities or consent scores.`;};
 for(const [key,label] of [['openness','Openness in conversation'],['privacyPreference','Preference for privacy'],['initiative','Conversational initiative'],['restraint','Expressive restraint']]){
 const row=document.createElement('label');row.textContent=label;row.style.display='block';const field=document.createElement('input');field.className='form-input';field.type='number';field.min=0;field.max=100;field.value=saved[key]??50;field.setAttribute('aria-label',label);field.oninput=refresh;row.append(field);panel.append(row);controls[key]=field;
 }
 refresh();panel.append(preview);const save=document.createElement('button');save.type='button';save.className='tool-btn';save.textContent='Save personal preferences';save.onclick=async()=>{save.disabled=true;try{const profile=Object.fromEntries(Object.entries(controls).map(([key,field])=>[key,field.type==='number'?Number(field.value):field.value]));await vhUiCommand(timeline,'configure_personal_preferences',{profile});showToast('Personal preferences saved for this timeline.','success');}catch(error){showToast(error.message,'error');}finally{save.disabled=false;}};panel.append(save);host.append(panel);
}

function vh2HistoryImportPanel(host,companion,timeline){
 const link=timeline.vh2,panel=document.createElement('details'),heading=document.createElement('summary');heading.textContent='Bring prior conversation into VH2';panel.append(heading);host.append(panel);
 const note=document.createElement('p');note.className='form-hint';panel.append(note);
 if(link.legacyHistory){note.textContent=`Imported ${link.legacyHistory.count} historical messages from ${link.legacyHistory.sourceName}. Original source is retained in the timeline backup. Old jobs and physical state were not activated.`;return;}
 note.textContent='Pause life first. Select a portable .horde_human archive and explicitly map one source conversation to this player. Original data is preserved. Only already-read/delivered conversation becomes historical context; this is not a full runtime migration.';
 const file=document.createElement('input');file.type='file';file.accept='.horde_human,.json';file.setAttribute('aria-label','Prior human archive');panel.append(file);
 const choices=document.createElement('select');choices.className='form-input';choices.setAttribute('aria-label','Prior conversation');panel.append(choices);
 const review=document.createElement('p');review.className='form-hint';panel.append(review);
 const label=document.createElement('label'),checked=document.createElement('input');checked.type='checkbox';checked.setAttribute('aria-label','Confirm historical player mapping');label.append(checked,document.createTextNode('I reviewed this source and confirm it is the same character and player.'));panel.append(label);
 const button=document.createElement('button');button.type='button';button.className='tool-btn';button.textContent='Import reviewed conversation';button.disabled=true;panel.append(button);let sourceText='',report=null;
 const refresh=()=>{const session=report?.timelines.find(x=>x.id===choices.value);review.textContent=session?`${report.name}: ${session.name||session.id}, ${session.messages} source messages. Source player: ${session.personaId||'unspecified'} → target player: ${link.canonicalPersonaId}. ${report.issues.length} source warnings; historical runtime is preserved only.`:'';button.disabled=link.running||!checked.checked||!session||report.kind==='character-template'||report.issues.some(x=>x.severity==='error');};
 choices.onchange=()=>{checked.checked=false;refresh();};checked.onchange=refresh;
 file.onchange=async()=>{report=null;sourceText='';checked.checked=false;choices.replaceChildren();button.disabled=true;try{const selected=file.files[0];if(!selected)return;if(selected.size>12*1024*1024)throw Error('Archive limit is 12 MB.');sourceText=await selected.text();report=await vh2Request(timeline,'/vh2/migration/preview',{method:'POST',body:{sourceText}});for(const s of report.timelines){const o=document.createElement('option');o.value=s.id;o.textContent=s.name||s.id;choices.append(o);}refresh();if(report.issues.some(x=>x.severity==='error'))review.textContent=report.issues.filter(x=>x.severity==='error').map(x=>x.message).join(' ');}catch(error){review.textContent=error.message;}};
 button.onclick=async()=>{button.disabled=true;try{await vhUiCommand(timeline,'import_vh1_history',{sourceText,expectedDigest:report.archiveDigest,sessionId:choices.value,targetPersonaId:link.canonicalPersonaId,reviewed:checked.checked});showToast('Historical conversation attached. Life remains paused.','success');}catch(error){showToast(error.message,'error');refresh();}};
}

function vh2ZonePanel(host,companion,timeline){
 const v=timeline.vh2.visual||{zones:[]},panel=document.createElement('details'),title=document.createElement('summary');title.textContent='Room zones & visual continuity';panel.append(title);host.append(panel);
 const note=document.createElement('p');note.className='form-hint';note.textContent=`Outfit revision ${v.outfitRevision||0}. Current zone: ${v.zones.find(z=>z.id===v.zoneId)?.label||'not specified'}. Zone references are linked by ID in the Asset bible. Entering a zone requires presence at its place.`;panel.append(note);
 const place=document.createElement('select');place.className='form-input';place.setAttribute('aria-label','Zone parent place');for(const p of timeline.vh2.travelPlaces||[]){const o=document.createElement('option');o.value=p.id;o.textContent=p.label;place.append(o);}panel.append(place);
 const name=document.createElement('input');name.className='form-input';name.setAttribute('aria-label','Zone name');name.placeholder='Bedroom mirror';panel.append(name);const description=document.createElement('textarea');description.className='form-input';description.setAttribute('aria-label','Zone description');description.placeholder='Layout, furniture, materials and persistent objects';panel.append(description);
 const send=async(type,body)=>{try{await vhUiCommand(timeline,type,body);}catch(error){showToast(error.message,'error');}};
 const add=document.createElement('button');add.type='button';add.className='tool-btn';add.textContent='Add room zone';add.onclick=()=>send('save_place_zone',{placeId:place.value,label:name.value,description:description.value});panel.append(add);
 for(const z of v.zones){const row=document.createElement('p');row.textContent=z.label+' · revision '+z.revision+' ';const enter=document.createElement('button');enter.type='button';enter.className='tool-btn';enter.textContent='Enter '+z.label;enter.onclick=()=>send('enter_place_zone',{zoneId:z.id});row.append(enter);panel.append(row);}
}

function vh2CommercePanel(host,companion,timeline){
 const link=timeline.vh2,panel=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Purchases, currencies & wardrobe conversion';panel.append(summary);host.append(panel);
 const note=document.createElement('p');note.className='form-hint';note.textContent='Simulated purchases use existing funds. Foreign prices require a fresh Frankfurter reference rate; original amount, rate and accounting amount are recorded. No real payment occurs. Preset conversion is reviewed, preserving the original preset.';panel.append(note);
 const field=(label,value='')=>{const row=document.createElement('label');row.textContent=label;const i=document.createElement('input');i.className='form-input';i.value=value;i.setAttribute('aria-label',label);row.append(i);panel.append(row);return i;};
 const button=(label,type,body)=>{const b=document.createElement('button');b.type='button';b.className='tool-btn';b.textContent=label;b.onclick=async()=>{b.disabled=true;try{await vhUiCommand(timeline,type,body());}catch(e){showToast(e.message,'error');}finally{b.disabled=false;}};panel.append(b);};
 const currency=field('Purchase currency',link.gifts?.currency||'USD');button('Refresh exchange rate','refresh_fx_rate',()=>({currency:currency.value.trim().toUpperCase()}));
 const select=document.createElement('select');select.className='form-input';select.setAttribute('aria-label','Item to purchase');for(const item of link.gifts?.items||[]){if(item.owned)continue;const o=document.createElement('option');o.value=item.id;o.textContent=item.name;select.append(o);}panel.append(select);const amount=field('Purchase price','10');amount.type='number';amount.min='.01';amount.step='.01';button('Purchase with simulated funds','purchase_item',()=>({itemId:select.value,amount:Number(amount.value),currency:currency.value.trim().toUpperCase()}));
 for(const q of Object.values(link.commerce?.quotes||{})){const row=document.createElement('p');row.textContent=`${q.base} → ${q.quote}: ${q.rate} · ${q.source}, ${q.date}`;panel.append(row);}
 if(!(link.legacyPresets||[]).some(p=>!link.commerce?.convertedPresets?.includes(p.id)))return;
 const presets=document.createElement('select');presets.className='form-input';presets.setAttribute('aria-label','Saved outfit to turn into garments');for(const preset of link.legacyPresets||[]){if(link.commerce?.convertedPresets?.includes(preset.id))continue;const o=document.createElement('option');o.value=preset.id;o.textContent=preset.label||preset.description||preset.id;presets.append(o);}panel.append(presets);
 const pieces={};for(const category of ['top','bottom','dress','outerwear','underwear','shoes','accessory'])pieces[category]=field('Reviewed '+category+' from saved outfit');button('Add garments from this saved outfit','convert_wardrobe_preset',()=>({presetId:presets.value,pieces:Object.entries(pieces).filter(([k,i])=>i.value.trim()).map(([category,i])=>({category,name:i.value.trim()}))}));
}

async function vh2CallExchange(companion,call,text=null){
 const timeline=call.timeline;
 const current=()=>activeCompanionCall===call && state.activeCompanionId===companion.id && getActiveCompanionTimeline(companion.id)===timeline;
 if(!timeline?.vh2||!current())throw Error('The selected life changed.');
 await vh2SyncProvider(companion,{timeline});
 if(!current())throw Error('Call ended.');
 const callId=call.serviceCallId||crypto.randomUUID();
 try{
  await vhUiCommand(timeline,text===null?'start_call':'call_turn',{callId,...(text===null?{}:{text})});
 }catch(error){
  // A confirmed start must still be closed if the projection fetch failed.
  if(text===null&&(error.commandAcknowledged||timeline.vh2.outbox?.some(c=>c.callId===callId))){
   call.serviceCallId=callId;
   if(!current())await vhUiCommand(timeline,'end_call',{callId});
  }
  if(!current()||!error.commandAcknowledged)throw error;
  await vh2Poll(companion,timeline,{force:true,lightweight:true,throwOnError:true});
 }
 if(text===null){
  call.serviceCallId=callId;
  if(!current()){
   await vhUiCommand(timeline,'end_call',{callId});
   throw Error('Call ended.');
  }
 }
 const source=(timeline.vh2.callMessages||[]).filter(m=>m.role==='user'&&m.callId===call.serviceCallId).at(-1);
 if(!source)throw Error('Call turn receipt is missing. Check Life → Connections before retrying.');
 const deadline=Date.now()+90000;
 while(current()&&Date.now()<deadline){
  const reply=(timeline.vh2.callMessages||[]).find(m=>m.role==='assistant'&&m.callId===callId&&m.sourceMessageIds?.includes(source.id));
  if(reply)return reply.text;
  const job=timeline.vh2.replyJob;
  if(['failed','unknown','abandoned'].includes(job?.status))throw Error(job.reason||'The reply needs attention in Life → Connections.');
  if(timeline.vh2.call?.status!=='active')throw Error('The call has ended.');
  await new Promise(resolve=>setTimeout(resolve,900));
  if(!current())break;
  await vh2Poll(companion,timeline,{force:true,lightweight:true,throwOnError:true});
 }
 if(!current())throw Error('Call ended.');
 throw Error('Still awaiting their reply. It remains in the life transcript; do not resend the same turn.');
}

function vh2ImageJobSummary(link){
 const jobs=new Map((link.providerJobs||[]).filter(j=>j.kind==='image').map(j=>[j.photoId||j.id.slice(6),j]));
 const result={interrupted:[],running:[],waiting:[],saved:[]};
 for(const photo of link.photos||[]){
  if(!['captured','submitted'].includes(photo.status))continue;
  const job=jobs.get(photo.id),entry={photo,job};
  if(photo.origin==='autonomous'&&!photo.publicationIntent&&(!job||!['queued','submitted','rendered'].includes(job.status))){result.saved.push(entry);continue;}
  if(job&&['unknown','failed'].includes(job.status)||photo.status==='submitted'&&!job)result.interrupted.push(entry);
  else if(job&&['queued','submitted','rendered'].includes(job.status))result.running.push(entry);
  else if(photo.status==='captured')result.waiting.push(entry);
 }
 return result;
}
function vh2ImageJobPresentation(photo,job){
 if(photo?.referenceBinding?.status==='needs_attention')return {title:'Image saved · reference needs attention',detail:photo.referenceBinding.error||'The image is saved, but its reference-library entry could not be linked.',state:'ready'};
 if(photo?.assetId||job?.status==='succeeded')return {title:'Ready',detail:'Saved to this life.',state:'ready'};
 if(job?.status==='submitted'&&!job.providerAccepted&&job.referenceProgress)return {title:'Preparing references',detail:job.referenceProgress.message||'Uploading references before generation.',state:'working'};
 if(job?.status==='submitted'&&job.providerAccepted)return {title:'Generating image',detail:'Accepted by the provider. The result will save here automatically.',state:'working'};
 const states={queued:['Queued locally','Waiting for a worker. The provider has not accepted this request yet.','working'],submitted:['Submitting to provider','The request is in progress. Provider acceptance is not yet confirmed.','working'],rendered:['Saving image','The image has returned and is being imported.','working'],failed:['Could not generate',job?.error||'The generation failed.','failed'],unknown:['Outcome unconfirmed',job?.error||'The connection ended before a result was confirmed.','failed']};
 const value=states[job?.status]||(photo?.status==='abandoned'?['Dismissed','This attempt is closed.','closed']:photo?.status==='submitted'?['Interrupted','This saved capture has no recoverable result yet.','failed']:[photo?.origin==='autonomous'&&!photo?.publicationIntent?'Saved idea · not generating':'Ready to generate','Uses the saved moment and its original references.','waiting']);
 return {title:value[0],detail:value[1],state:value[2]};
}
function vh2ImageBudgetText(p={}){
 const b=p.autonomousBudget;
 const e=p.explicitBudget;
 return 'Automatic photos: '+(p.enabled?(b?`${b.used} / ${b.limit} today`:`up to ${p.dailyLimit||100} per day`):'off')+'. Explicit chat requests: '+(e?`${e.used} / ${e.limit} today`:`up to ${p.explicitDailyLimit||100} per day`)+'. Manual Image Activity generation is separate.';
}
async function vh2OpenImageSettings(companion,timeline){
 const d=vhProductDialog('Image settings','Choose the renderer for this life. Automatic photos have a daily allowance; images you generate yourself are separate.');
 d.classList.add('vh-image-settings');const form=d.querySelector('form');form.onsubmit=e=>e.preventDefault();
 vh2ImageSettingsFields(form,companion,timeline);
}
async function vh2OpenImageActivity(companion,timeline=getActiveCompanionTimeline(companion.id)){
 if(!timeline?.vh2)return;
 const d=vhProductDialog('Image activity','Follow each image from its saved moment to its result. You can close this window while generation continues.');d.classList.add('vh-image-activity');
 const form=d.querySelector('form'),status=d.querySelector('[role=status]');form.onsubmit=e=>e.preventDefault();status.setAttribute('aria-live','polite');
 const toolbar=document.createElement('div');toolbar.className='vh-image-toolbar';
 const info=document.createElement('div'),providerLabel=document.createElement('strong'),budget=document.createElement('p');info.append(providerLabel,budget);
 const settings=document.createElement('button');settings.type='button';settings.textContent='Image settings';settings.onclick=()=>vh2OpenImageSettings(companion,timeline);
 const refresh=document.createElement('button');refresh.type='button';refresh.textContent='Refresh';toolbar.append(info,settings,refresh);form.append(toolbar);
 const list=document.createElement('div');list.className='vh-image-list';form.append(list);const cards=new Map();let refreshing=false,busy=0,timer;
 function updateHeader(){const p=timeline.vh2.imageProvider||{};providerLabel.textContent=p.configured||p.provider?`${p.provider} · ${p.model==='provider default'?((p.arguments?.params||p.arguments||{}).model||(p.arguments?.params||p.arguments||{}).mode||'Tool model'):p.model||'Choose a model'}`:'Choose an image renderer';budget.textContent=vh2ImageBudgetText(p);}
 const paint=()=>{
  updateHeader();const photos=timeline.vh2.photos||[],jobs=timeline.vh2.providerJobs||[];
  const findJob=id=>jobs.find(j=>j.photoId===id||j.id==='image:'+id);
  for(const photo of photos.filter(p=>['captured','submitted'].includes(p.status)||p.referenceBinding?.status==='needs_attention'))if(!cards.has(photo.id)&&![...cards.values()].some(c=>c.id===photo.id))makeCard(photo,findJob(photo.id));
  for(const card of cards.values()){
   if(card.busy)continue;if(card.commandError){card.badge.textContent='Not submitted';card.detail.textContent=card.commandError;continue;}const photo=photos.find(p=>p.id===card.id);if(!photo)continue;
   const job=findJob(photo.id),view=vh2ImageJobPresentation(photo,job);card.row.dataset.state=view.state;card.badge.textContent=view.title;card.detail.textContent=view.detail;
   const posted=(timeline.vh2.socialPosts||[]).some(p=>p.photoId===photo.id&&p.status==='published');
   card.purpose.textContent=posted?'Shared on the social feed':photo.publicationIntent?'Selected for a social post · '+photo.publicationIntent.reason:photo.destination==='private_chat'?'Private photo for the conversation':photo.destination==='reference'?'Production reference for the character library':'Personal gallery idea · not posted or sent. Generation is optional.';
   card.meta.textContent=[photo.photoContext?.placeLabel,photo.at?new Date(photo.at).toLocaleString():'',photo.origin==='autonomous'?'Saved by the character':'Requested manually',job?.providerJobIds?.length?'Provider job: '+job.providerJobIds.join(', '):''].filter(Boolean).join(' · ');
   const canGenerate=['failed','waiting'].includes(view.state),bindingIssue=photo.referenceBinding?.status==='needs_attention';card.actions.hidden=!canGenerate&&!bindingIssue;card.generate.hidden=!canGenerate;card.actions.querySelector('[data-dismiss]').hidden=!canGenerate;card.recovery.hidden=view.state!=='failed';
   let repair=card.actions.querySelector('[data-binding-repair]');if(bindingIssue&&!repair){repair=document.createElement('button');repair.type='button';repair.dataset.bindingRepair='';repair.textContent='Open Reference Library';repair.onclick=()=>{d.close();vhOpenWorkspace('references',companion.id);};card.actions.append(repair);}if(repair)repair.hidden=!bindingIssue;
   card.generate.textContent=view.state==='waiting'?'Generate image':'Generate again';card.generate.dataset.command=view.state==='waiting'?'queue_photo_render':'retry_photo_render';
   card.uncertain.hidden=job?.status!=='unknown'&&!(photo.status==='submitted'&&!job);
  if(photo.assetId&&!card.row.querySelector('img')){const image=document.createElement('img');image.src=vh2PhotoAssetUrl(timeline.vh2.worldId,photo.assetId,timeline);image.alt=photo.scene||'Generated image';card.row.append(image);}
  }
  let empty=list.querySelector('.vh-image-empty');if(!cards.size&&!empty){empty=document.createElement('p');empty.className='vh-image-empty';empty.textContent='No unfinished images. New captures will appear here.';list.append(empty);}if(cards.size&&empty)empty.remove();
 };
 function makeCard(photo,job){
  const row=document.createElement('article');row.className='vh-activity-image-card';const heading=document.createElement('div');heading.className='vh-activity-image-heading';const title=document.createElement('h3');title.textContent=photo.scene||'Saved photo moment';const badge=document.createElement('span');badge.className='vh-image-state';heading.append(title,badge);
  const detail=document.createElement('p'),meta=document.createElement('small');detail.setAttribute('role','status');detail.setAttribute('aria-live','polite');const uncertain=document.createElement('p');uncertain.className='vh-image-caution';uncertain.textContent='The previous attempt may have used provider credits. Generate again creates a new paid attempt.';
  const actions=document.createElement('div');actions.className='vh-image-actions';const generate=document.createElement('button'),dismiss=document.createElement('button');generate.type=dismiss.type='button';generate.className='vh-image-primary';dismiss.textContent='Dismiss';dismiss.dataset.dismiss='';actions.append(generate,dismiss);
  const recovery=document.createElement('details');recovery.className='vh-image-recovery';const summary=document.createElement('summary');summary.textContent='Have the image already?';const label=document.createElement('label');label.textContent='Import an existing image';const file=document.createElement('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';label.append(file);recovery.append(summary,label);
  const purpose=document.createElement('p');purpose.className='vh-image-purpose';row.append(heading,meta,purpose,detail,uncertain,actions,recovery);list.append(row);const card={id:photo.id,row,badge,detail,meta,purpose,uncertain,actions,generate,recovery,busy:false};cards.set(photo.id,card);
  async function run(type,extra={}){
   card.commandError='';card.busy=true;busy++;row.querySelectorAll('button,input').forEach(b=>b.disabled=true);detail.textContent='Saving request…';badge.textContent='Saving';
   try{
    const receipt=await vhUiCommand(timeline,type,{photoId:card.id,...extra});
    if(type==='retry_photo_render'&&!receipt?.photoId)throw Error('The new attempt ID was not confirmed. Refresh activity before retrying.');
    if(receipt?.photoId)card.id=receipt.photoId;
    await refreshData();status.textContent=type==='dismiss_photo_render'?'Attempt dismissed.':type==='import_photo'?'Image imported.':'Request saved. Follow its status below.';
   }catch(error){if(error.commandAcknowledged&&error.receipt?.photoId){card.id=error.receipt.photoId;badge.textContent='Saved';detail.textContent='Request saved. Reconnecting for its status…';}else{card.commandError=error.message;detail.textContent=error.message;badge.textContent='Not submitted';}status.textContent=error.message;}
   finally{card.busy=false;busy--;row.querySelectorAll('button,input').forEach(b=>b.disabled=false);}
   // Paint only confirmed changes; keep command errors visible until the next refresh.
   if(status.textContent==='Request saved. Follow its status below.'||status.textContent==='Attempt dismissed.'||status.textContent==='Image imported.')paint();
  }
  generate.onclick=()=>run(generate.dataset.command);dismiss.onclick=()=>run('dismiss_photo_render');
  file.onchange=async()=>{const f=file.files?.[0];if(!f)return;try{detail.textContent='Optimizing image for storage…';await run('import_photo',{image:await vh2NormalizeUploadedImage(f)});}catch(error){detail.textContent=error.message;}};
 }
 async function refreshData(){
  if(refreshing)return;refreshing=true;refresh.disabled=true;
  try{await vh2Poll(companion,timeline,{force:true,throwOnError:true});if(d.isConnected)paint();}
  catch(error){status.textContent='Could not refresh: '+error.message;}
  finally{refreshing=false;refresh.disabled=false;}
 }
 refresh.onclick=refreshData;
 function schedule(){timer=setTimeout(async()=>{if(!d.open)return;if(!busy&&document.visibilityState!=='hidden')await refreshData();schedule();},4000);}
 d.addEventListener('close',()=>clearTimeout(timer),{once:true});paint();refreshData();schedule();
}
