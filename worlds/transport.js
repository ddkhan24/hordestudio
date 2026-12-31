/* Travel owns access, cost and boarding. A cabin is an ordinary timeline
 * location with no walking exits. Only the World clock determines the stop. */
(function(root) {
'use strict';
const modes = new Map([['bus','bus'],['taxi','taxi'],['cab','taxi'],['car','car'],
    ['drive','car'],['driving','car'],['train','train'],['boat','boat'],['ferry','ferry']]);
function mode(exit) {
    return Number(exit?.travelTime)>0 ? modes.get(String(exit.mode||'').trim().toLowerCase())||'' : '';
}
// A public address such as “the driver” lets the player talk to a real
// witness. A single driver stays with this timeline's bus or taxi.
const crewed = m=>m==='bus'||m==='taxi';
const noun = m => m==='car'?'Car':m[0].toUpperCase()+m.slice(1);
function label(exit) {
    const m=mode(exit);
    return m ? (m==='car'?'Drive':noun(m))+' · '+Math.ceil(exit.travelTime)+' min' : '';
}
function status(world,s) {
    const t=s?.vehicleTrip;
    if(!t||s.playerLocation!==t.cabinId||!modes.has(t.mode))return null;
    const now=root.HordeWorldTime.getWorldTimeData(world,{...s}).currentTotalMinutes;
    const remaining=Math.max(0,Math.ceil(t.arrival-now));
    const who=t.mode==='car'?'You are driving':'You are aboard the '+t.mode;
    const atStop=remaining===0;
    const heading=atStop?'Stopped at '+t.to:t.from+' → '+t.to+' · '+remaining+' min left';
    const direction=atStop?'You are still inside the '+t.mode+' at '+t.to+'. Check the stop before getting out.':
        who+' from '+t.from+' toward '+t.to+'. '+remaining+' min until the stop. You are between stops.';
    const progress=Math.min(1,Math.max(0,1-remaining/Math.max(1,t.arrival-t.departure)));
    return {mode:t.mode,remaining,atStop,heading,direction,progress,from:t.from,to:t.to,
        instruction:direction+(t.driverId?' The driver is at the wheel. Use the supplied driver role for speech.':'')+' Only the occupants are present. Describe the ride from inside. Do not narrate an exit, boarding, a new driver, an arrival ahead of the clock or contact with people at a stop.'};
}
// Handle a clear leading transport command followed by speech separately.
// Never treat a quotation, plan, negation or conditional as consent to move.
function withSpeech(ports,world,s,text) {
    const match=/^\s*([^,.;!?“”"\n]{1,145}?)(?:\s*,\s*(?:and |then )?|\s+(?:and |then )|[.!]\s+)((?:I\s+)?(?:ask|tell|say|whisper|mutter|call|shout|reply)\b[^\n]+|["“][^"”\n]+["”][.!?]?)\s*$/iu.exec(text);
    if(!match)return null;
    const action=parse(ports,world,s,match[1]);
    if(!action||!['travel','continueRide','disembark','blocked'].includes(action.kind))return null;
    return {...action,speech:match[2]};
}
function parse(ports,world,s,text) {
    const line=String(text||'').trim().replace(/^I\s+/i,'').replace(/[.!]$/,'').trim();
    if(!line||line.length>210||/[\n?!;"“”*]|\b(then|when|while|if|unless|and|instead|until after)\b/i.test(line))return null;
    const source=s.playerLocation;
    const trip=status(world,s);
    const blocked=message=>({kind:'blocked',message,source});
    if(trip) {
        const onward=/^(?:stay (?:aboard|on(?: (?:the )?(bus|train|ferry|boat|taxi|cab))?)|keep driving|drive on|continue (?:the ride|driving))(?: to (.+))?$/i.exec(line);
        if(onward && trip.atStop){
            if((onward[1] && modes.get(onward[1].toLowerCase())!==trip.mode)
                || (/driv/i.test(line)&&trip.mode!=='car'))return blocked(trip.direction);
            const choices=continuations(ports,world,s).filter(option=>!onward[2] ||
                option.target.name.toLowerCase()===onward[2].toLowerCase());
            if(choices.length!==1)return blocked(choices.length?'Choose the next stop below.':'No onward service here. Check the stop before getting out.');
            return choices[0].action;
        }
        if(/^(?:get (?:off|out)(?: of)?|exit|leave|step (?:off|out)(?: of)?|disembark|alight)(?: (?:the |my )?(bus|taxi|cab|car|train|boat|ferry))?$/i.test(line)){
            const vehicle=modes.get(line.split(' ').at(-1).toLowerCase());
            if(vehicle&&vehicle!==trip.mode)return blocked(trip.direction);
            return {kind:'disembark',source};
        }
        if(/^(?:ride to (?:the )?(?:next )?stop|wait (?:until|till) (?:we |i )?(?:arrive|arrival|the next stop)|finish (?:the )?(?:trip|drive|ride)|continue (?:driving|the ride)|keep driving|next stop)$/i.test(line))
            return trip.remaining ? {kind:'wait',source,minutes:Math.min(trip.remaining,1440)}:blocked(trip.direction);
        if(/^(?:where am i|look (?:out(?: of)? (?:the )?window|around)|look)$/i.test(line))return {kind:'look',source};
        const wait=/^wait(?: for)? (\d+) ?(?:m|mins?|minutes?)$/i.exec(line);
        if(wait)return {kind:'wait',source,minutes:Number(wait[1])};
    }
    const ride=/^(?:(?:get (?:on|in|into)|hop (?:on|in|into)|board|catch|take|ride|grab|enter) (?:the |a |my )?(bus|taxi|cab|car|train|boat|ferry)|drive(?: (?:the |my )?car)?)(?: (?:to|toward|towards) (.+))?$/i.exec(line);
    if(!ride)return null;
    if(trip)return blocked(trip.direction);
    const view=ports.worldForSession(world,s);
    const origin=view.locations.find(p=>p.id===source);
    const vehicle=modes.get((ride[1]||'car').toLowerCase());
    const normalize=value=>String(value||'').toLowerCase().replace(/^the /,'').trim();
    const options=root.HordeWorldPlayerView.allowedExits(view,s,origin,ports.resolveWorldExitTarget)
        .filter(({exit,target})=>mode(exit)===vehicle && (!ride[2]||normalize(target.name)===normalize(ride[2])));
    if(!options.length&&!view.locations.some(p=>p.exits?.some(e=>mode(e))))return null;
    if(!options.length)return blocked('No matching '+vehicle+' route leaves here. Check the exits for stops and transport.');
    if(options.length>1)return blocked('Which stop? Choose a '+vehicle+' route in Exits.');
    const {target,exit,index}=options[0];
    return {kind:'travel',source,locationId:target.id,exitIndex:index,exit};
}
// A stop is an opportunity to change routes, never an automatic visit.
// Recheck the live exits on execution, including the passenger permissions.
function continuations(ports,world,s) {
    if(!status(world,s)?.atStop)return [];
    const t=s.vehicleTrip;
    const view=ports.worldForSession(world,s);
    const stop=view.locations.find(p=>p.id===t.toId);
    const access=stopAccess(ports,world,s);
    if(!stop||!access.open(t.toId))return [];
    return root.HordeWorldPlayerView.allowedExits(view,s,stop,ports.resolveWorldExitTarget)
        .filter(({target,exit})=>target.id!==t.fromId && target.id!==t.toId && !target.vehicleLine
            && mode(exit)===t.mode && (t.mode==='car'||String(exit.routeName||'').trim()===(t.routeName||''))
            && access.open(target.id) && ports.worldExitRequirement(s,exit,stop.id,'',view).ok)
        .map(({target,exit,index})=>({target,exit,action:{kind:'continueRide',source:t.cabinId,
            stopId:t.toId,locationId:target.id,exitIndex:index,exit:JSON.parse(JSON.stringify(exit))}}));
}
function prepare(world,s,leg,through=false) {
    const m=mode(leg);
    const duration=Math.ceil(leg.travelTime);
    if(!Number.isSafeInteger(duration)||duration>100000)return {error:'invalid_duration'};
    const time=root.HordeWorldTime.getWorldTimeData(world,{...s}).currentTotalMinutes;
    const line=m==='car'?'car':JSON.stringify([m,leg.routeName,leg.routeName||[leg.from.id,leg.to.id].sort()]);
    const prior=world.locations.find(p=>p.sessionOrigin===s.id && p.mapType==='transit' &&
        (through ? p.id===s.playerLocation : p.vehicleLine===line));
    if(through&&!prior)return {error:'aboard'};
    if(prior?.parkedAt && prior.parkedAt!==leg.from.id)return {error:'car_elsewhere'};
    if(!prior&&world.locations.length>=2000)return {error:'world_full'};
    let n=0;
    while(!prior&&world.locations.some(p=>p.id==='cabin_'+n))n++;
    const base=noun(m)+(leg.routeName?' · '+leg.routeName:'');
    let name=base, suffix=1;
    while(!prior&&world.locations.some(p=>(!p.sessionOrigin||p.sessionOrigin===s.id)&&p.name===name))name=base+' '+(++suffix);
    const cabin=prior||{id:'cabin_'+n,name,vehicleLine:line,sessionOrigin:s.id,explicitAccessOnly:true,
        exits:[],mapType:'transit',description:'Inside the '+m+'.'};
    let driver=null,driverId=cabin.driverId;
    if(!driverId&&crewed(m)){
        if(world.entities.length>=5000)return {error:'world_full'};
        driverId='driver_'+cabin.id;
        while(world.entities.some(n=>n.id===driverId))driverId='driver_'+cabin.id+'_'+(++suffix);
        const role=m==='bus'?'Bus driver':'Taxi driver';
        driver={id:driverId,name:role+' '+cabin.id.slice(6),type:'npc',playerLabel:'The driver',
            playerDescription:'The driver at the wheel.',description:'Drives this '+m+'. Knows the route and only what passengers share.',
            persona:'Keep replies short while driving. Use the next stop and the road ahead. Do not invent a stop or decide for a passenger.',
            startLocation:cabin.id,sessionOrigin:s.id,vehicleCrew:cabin.id,goalAutonomy:'paused'};
    }
    if(driverId && !driver && (s.entityStates?.[driverId]?.location!==cabin.id ||
        ['dead','gone','departed','asleep','unconscious'].includes(s.entityStates?.[driverId]?.status)))
        return {error:'no_driver'};
    return {cabin,prior,driver,trip:{cabinId:cabin.id,mode:m,routeName:leg.routeName,driverId,fromId:leg.from.id,toId:leg.to.id,from:leg.from.name,to:leg.to.name,
        departure:time,arrival:time+duration}};
}
function board(world,s,ready,followers) {
    const {cabin,prior,trip,driver}=ready;
    if(!prior)world.locations.push(cabin);
    if(driver){
        cabin.driverId=driver.id;
        world.entities.push(driver);
        (s.entityStates ||= {})[driver.id]={location:cabin.id,observations:[],currentActivity:'At the wheel.'};
    }
    delete cabin.parkedAt;
    s.vehicleTrip=trip;
    relocate(s,cabin.id,followers,'Riding in the '+trip.mode+'.');
    return {ok:true,moved:true,boarding:true,previousLocation:trip.fromId,destination:cabin.id,
        path:[trip.fromId,cabin.id],followersMoved:followers,travelMinutes:0,travelLegs:[],doorChanges:[]};
}
function relocate(s,id,followers,activity) {
    const from=s.playerLocation;
    s.playerLocation=id;
    s.playerMovementSerial=(Number(s.playerMovementSerial)||0)+1;
    for(const actor of followers){
        Object.assign(s.entityStates[actor],{lastKnownLocation:from,location:id,currentActivity:activity});
        root.HordeWorldLore?.rememberPlace(s,actor,id);
    }
}
function stopAccess(ports,world,s){
    const t=s.vehicleTrip;
    const view=ports.worldForSession(world,s);
    const group=view.entities.filter(p=>p.type==='npc' && p.vehicleCrew!==t.cabinId && s.entityStates?.[p.id]?.location===t.cabinId
        && !['dead','gone','departed'].includes(s.entityStates[p.id].status)).map(p=>p.id);
    const open=id=>view.locations.some(p=>p.id===id)&&!ports.worldLocationTravelBlock(s,id)
        && ['player',...group].every(actor=>ports.worldActorEntryPermission(view,s,actor,id).allowed);
    return {open,group};
}
function disembark(ports,world,s,back=false) {
    const trip=status(world,s), t=s.vehicleTrip;
    if(!trip?.atStop)return {error:trip?.direction||'You are not aboard.'};
    const {open,group}=stopAccess(ports,world,s);
    if(back) {
        if(open(t.toId)||!open(t.fromId))return {error:'A return is only available when the stop is closed and the origin is open.'};
        const start=ports.getWorldTimeData(world,s).currentTotalMinutes;
        s.vehicleTrip={...t,fromId:t.toId,toId:t.fromId,from:t.to,to:t.from,departure:start,arrival:start+t.arrival-t.departure};
        return {returning:true};
    }
    if(!open(t.toId))return {error:'This stop is closed or entry is restricted. Wait for it to reopen or return to the previous stop.'};
    const cabin=world.locations.find(p=>p.id===t.cabinId && p.sessionOrigin===s.id);
    if(!cabin)return {error:'This vehicle is no longer in this timeline.'};
    if(t.mode==='car')cabin.parkedAt=t.toId;
    relocate(s,t.toId,group,'Got out at '+t.to+'.');
    delete s.vehicleTrip;
    return {ok:true,moved:true,disembarked:true,previousLocation:cabin.id,destination:t.toId,
        path:[cabin.id,t.toId],followersMoved:group,travelMinutes:0,travelLegs:[],doorChanges:[]};
}
root.HordeWorldTransport=Object.freeze({status,mode,label,parse,withSpeech,continuations,prepare,board,stopAccess,disembark});
})(globalThis);
