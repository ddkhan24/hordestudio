/* World clock minutes are the only time source. A water area is an ordinary
 * location. Never infer a route or a swimmer from the illustration. */
(function(root){
'use strict';
const enabled=(w,key)=>w.actionRules?.water?.[key]===true;
const minute=(w,s)=>root.HordeWorldTime.getWorldTimeData(w,{...s}).currentTotalMinutes;
function conditions(w,p,now) {
    const open=p?.mapWater==='Sea';
    const tidal=open && enabled(w,'tides');
    const phase=Math.floor(now/180)%4;
    const strong=tidal && (phase===1 || phase===3);
    const deep=enabled(w,'depth') && (p?.waterDepth==='deep' ||
        (p?.waterDepth!=='shallow' && (p?.mapWater==='Pool'||tidal && phase===2)));
    return {rate:1+Number(deep)+Number(strong),deep,strong,
        tide:tidal?['Low tide','Rising tide','High tide','Falling tide'][phase]:''};
}
// Integrate across changes of tide, including midnight. No per-minute work.
function exertion(w,p,start,end) {
    let total=0;
    for(let t=start;t<end && total<30;){
        const next=Math.min(end,(Math.floor(t/180)+1)*180);
        total+=(next-t)*conditions(w,p,t).rate;
        t=next;
    }
    return total;
}
function remaining(w,s,p,now){
    const r=s.swimState;
    if(!r)return 30;
    if(r.inside===p?.id && p?.mapWater)
        return Math.max(0,r.energy-exertion(w,p,r.at,now));
    return Math.min(30,r.energy+Math.max(0,now-r.at)*2);
}
function transfer(w,s,from,to,duration) {
    if(!from?.mapWater&&!to?.mapWater)return;
    if(!enabled(w,'stamina')&&!enabled(w,'clothes'))return;
    const now=minute(w,s), at=now+duration;
    s.swimState={inside:to.mapWater?to.id:null,at,
        energy:enabled(w,'stamina')?remaining(w,s,from,now):30,
        wetUntil:enabled(w,'clothes')?at+30:0, outfit:s.outfit||''};
}
function report(w,s,p) {
    if(!w?.actionRules?.water || !s)return '';
    p ||= w.locations.find(place=>place.id===s.playerLocation);
    const now=minute(w,s),parts=[];
    const spot=p?.mapWater?p:w.locations.find(l=>l.mapWater && p?.exits?.some(e=>e.mode==='swim' && !e.hidden && e.targetLocationId===l.id) && !l.hidden && !l.secret && !l.sessionOrigin);
    if(spot){
        const c=conditions(w,spot,now);
        if(enabled(w,'depth'))parts.push(c.deep?'Deep water':'Shallow water');
        if(c.tide)parts.push(c.tide+(c.strong?' · Strong current':''));
        if(enabled(w,'stamina'))parts.push('Endurance '+remaining(w,s,p,now)+'/30',c.rate+' per min');
    }
    const r=s.swimState;
    if(enabled(w,'clothes') && r?.outfit && r.outfit===s.outfit && (p?.mapWater||r.wetUntil>now))
        parts.push(p?.mapWater?'Wet outfit':'Dry in '+(r.wetUntil-now)+' min');
    return parts.join(' · ');
}
function canSwim(w,s,p,duration){
    if(!enabled(w,'stamina'))return true;
    const now=minute(w,s);
    return remaining(w,s,p,now)>=exertion(w,p,now,now+duration) &&
        duration<=30;
}
function leisure(ports,w,s,npc,actor,now,from,batch) {
    if(!actor||!ports.isNpcActive(actor))return false;
    const route=(a,b)=>ports.worldActorTravelLeg(w,s,npc.id,a,b,{swimming:true,explore:true});
    // Finish a swim even if the author disabled future departures.
    if(actor.journey?.source==='swimming')ports.advanceNpcJourney(w,s,npc,now,batch);
    if(actor.journey?.source==='swimming')return true;
    const plan=actor.swimPlan;
    if(plan){
        if(actor.location===plan.water){
            if(now>=plan.until){
                const back=route(plan.water,plan.bank);
                if(!back || back.mode!=='swim'||back.fare) {
                    actor.currentActivity='Waiting for the return route to open';
                    plan.until=now+1;
                    return true;
                }
                launch(plan.bank,back,plan.until,'Drying off');
                ports.advanceNpcJourney(w,s,npc,now,batch);
            }
            if(actor.journey || actor.location===plan.water)return true;
        }
        delete actor.swimPlan;
        return false;
    }
    if(!enabled(w,'npc') || npc.swimsForLeisure!==true || now<=from || actor.journey || actor.followingPlayer ||
        ['departed','sleeping','asleep','unconscious'].includes(actor.status) || actor.errand || actor.asleep || actor.unconscious || actor.goalActionProposal || actor.goal || actor.goalAutonomy==='paused' ||
        npc.schedule?.length || s.npcScheduleOverrides?.[npc.id] || ports.isNpcPinned(s,actor) ||
        root.HordeRpgSimulation?.profile(w,npc.id) || actor.nextSwim>now || now%1440<480 || now%1440>=1080)return false;
    const place=ports.getLocationRef(w,actor.location);
    if(!place || place.mapWater)return false;
    const exits=root.HordeWorldPlayerView.allowedExits(w,s,place,ports.resolveWorldExitTarget,new Set());
    for(const {exit,target} of exits){
        if(exit.mode!=='swim'||!target.mapWater || target.discoveryFrom || target.sessionOrigin)continue;
        const c=conditions(w,target,now);
        if(c.strong || target.mapWater!=='Pool' && ports.getWorldWeather(w,s).id==='storm')continue;
        const leg=route(place.id,target.id),back=route(target.id,place.id);
        if(leg?.mode!=='swim'||back?.mode!=='swim'||leg.fare||back.fare||!leg.travelTime||!back.travelTime)continue;
        const until=now+leg.travelTime+Math.floor(10/c.rate);
        if(now%1440+until-now+back.travelTime>1080)continue;
        actor.swimPlan={bank:place.id,water:target.id,until};
        actor.nextSwim=now+180;
        launch(target.id,leg,now,'Swimming');
        return true;
    }
    return false;
    function launch(to,leg,at,activity){
        const id=actor.location;
        actor.lastKnownLocation=id;
        actor.journey={source:'swimming',originId:id,destinationId:to,path:[id,to],legTravelMinutes:[leg.travelTime],
            departureMinute:at,arrivalMinute:at+leg.travelTime,explore:true,activity};
        actor.location=null;
        actor.currentActivity='Swimming';
        actor.currentActivitySource='journey';
    }
}
root.HordeSwimming={enabled,conditions,report,transfer,remaining,canSwim,leisure};
})(globalThis);
