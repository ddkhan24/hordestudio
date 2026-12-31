/* A small, monochrome projection of World locations. No simulation clock,
 * movement inference, object creation or second copy of the World lives here. */
(function (root) {
    'use strict';
    const plan = root.HordeRoomPlan;
    const drafts = new WeakMap();
    const glyphs = {
        forest: 'M7 0h2v2h2v2h2v2h-2v1h2v2h2v2H9v4H7v-4H1V9h2V7h2V6H3V4h2V2h2z',
        lake: 'M1 4h3V2h2v2h4V2h2v2h3v2h-3V4h-2v2H6V4H4v2H1zM1 10h3V8h2v2h4V8h2v2h3v2h-3v-2h-2v2H6v-2H4v2H1z',
        field: 'M1 4h2v3h2v3h2V1h2v9h2V7h2V4h2v5h-2v3H9v3H7v-3H3V9H1z',
        bedroom: 'M1 3h2v6h10V7h2v7h-2v-2H3v2H1zM4 6h3v2H4zM8 5h4v1h1v2H8z',
        bathroom: 'M2 7V3h1V2h4v1h1v2H6V4H4v3h11v2h-1v2h-1v1h-1v2h-2v-2H6v2H4v-2H3v-1H2V9H1V7z',
        kitchen: 'M2 2h1v4h1V2h1v4h1V2h1v6H6v1H5v6H3V9H2V8H1V2zM12 2h2v13h-2V9h-2V5h1V3h1z',
        lounge: 'M3 4h1V3h8v1h1v3h-2v2H5V7H3zM1 8h3v2h8V8h3v5h-1v1h-2v-1H4v1H2v-1H1z',
        hall: 'M1 4h14v2H1zM1 10h14v2H1zM2 7h2v2H2zM7 7h2v2H7zM12 7h2v2h-2z',
        stairs: 'M1 12h3V9h3V6h3V3h5v2h-3v3H9v3H6v3H1z',
        outside: 'M7 1h2v2H7zM7 13h2v2H7zM1 7h2v2H1zM13 7h2v2h-2zM6 5h4v1h1v4h-1v1H6v-1H5V6h1zM3 3h2v2H3zM11 3h2v2h-2zM11 11h2v2h-2zM3 11h2v2H3z',
        building: 'M2 14V2h12v12h-4v-4H6v4zM4 4v3h3V4zM9 4v3h3V4z',
        room: 'M2 2h12v12H9v-2h3V4H4v8h3v2H2z',
        area: 'M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z',
        region: 'M1 2h6v4H1zM9 2h6v8H9zM1 8h6v6H1zM9 12h6v2H9z',
        street: 'M3 1h2v14H3zM11 1h2v14h-2zM7 1h2v3H7zM7 7h2v2H7zM7 12h2v3H7z',
        lock: 'M4 7V4h1V2h6v2h1v3h2v8H2V7zM6 7h4V4H6zM7 10v3h2v-3z',
        door: 'M3 1h10v14H3zM5 3v10h6V3zM8 8h2v2H8z'
    };
    function el(tag, parent, className, label) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (label != null) node.textContent = label;
        parent?.append(node);
        return node;
    }
    function svg(parent, tag, attrs, label) {
        const node = document.createElementNS('http://www.w3.org/2000/svg',tag);
        for (const [key,val] of Object.entries(attrs)) node.setAttribute(key, String(val));
        if (label != null) node.textContent = label;
        parent.append(node);
        return node;
    }
    function icon(parent, role, x, y, size = 24) {
        return svg(parent,'path',{ d:glyphs[role] || glyphs.room, 'fill-rule':'evenodd',
            transform:'translate(' + x+' '+y+') scale('+size/16+')', fill:'currentColor',
            'shape-rendering':'crispEdges','data-symbol':role });
    }
    function button(parent, label, fn, hint, cls) {
        const node = el('button',parent,cls,label);
        node.type = 'button';
        node.onclick = fn;
        if (hint) node.title = hint;
        return node;
    }
    function field(parent, hint, value = '', type = 'text') {
        const input = el('input',parent);
        input.type = type;
        input.placeholder = hint;
        input.setAttribute('aria-label',hint);
        input.value = value;
        return input;
    }
    function choices(parent, name, entries) {
        const select = el('select',parent);
        select.setAttribute('aria-label',name);
        for (const [id,label] of entries) el('option',select,'',label).value=id;
        return select;
    }
    const title = p => p?.name || 'Unnamed place';
    const cut = (s,n) => [...String(s)].length > n ? [...String(s)].slice(0,n-1).join('')+'…' : s;
    const row = (parent, cls='') => el('div',parent,'rm-row '+cls);
    const caption = (parent,text) => el('h4',parent,'rm-caption',text);
    function routeState(link, live) {
        const entry = link.entries[0];
        const req = live?.requirement(entry);
        const locked = req ? !req.ok || req.canUnlock : root.HordeMapEditor.connectionLock(link).locked;
        const door = entry.exit?.physicalDoor || req?.open || req?.closed;
        return { locked, door, req };
    }

    function path(parent,d,style={}) {
        return svg(parent,'path',{d,fill:'none',stroke:'currentColor',...style});
    }
    function doorway(surface,x,y,angle,link,live) {
        const {locked,door} = routeState(link,live);
        const g=svg(surface,'g',{transform:'translate('+x+' '+y+') rotate('+angle+')',
            class:'rm-opening','data-locked':!!locked});
        path(g,'M-15 0h30',{stroke:'#26272d','stroke-width':8});
        path(g,'M-16 -4v8M16 -4v8',{'stroke-width':2});
        if (door && !locked) {
            path(g,'M-14 0v-28',{'stroke-width':2.5});
            path(g,'M-14 -28A28 28 0 0 1 14 0',{'stroke-width':1,'stroke-dasharray':'2 2'});
        }
        if(locked) {
            path(g,'M-15 0h30',{'stroke-width':3});
            const badge=svg(g,'g',{transform:'rotate('+(-angle)+')'});
            svg(badge,'rect',{x:-11,y:-11,width:22,height:22,fill:'#101115'});
            icon(badge,'lock',-8,-8,16);
        }
        if (link.isOneWay && (!live || link.entries[0].exit?.isOneWay || live.director))
            path(g,'M-5 7l5 6 5-6',{'stroke-width':2});
    }
    function terrain(surface,scene) {
        const {width:w,height:h}=scene;
        const grove=['Forest','Woods','Summer camp','Park','Rural school'].includes(scene.terrain);
        // Reproducible pixel textures. No images, labels or implied exits.
        for(let i=0;i<w*h/4000;i++){
            const x=14+((i+19)*167)%Math.floor(w-32),y=12+((i+1)*257)%Math.floor(h-32);
            if([...scene.points.values()].some(p=>Math.abs(p.x-x)<104&&Math.abs(p.y-y)<64))continue;
            const tree=grove&&i%3;
            path(surface,'M'+x+' '+y+(tree?'h4v4h4v4h3v4h-7v5h-4v-5h-7v-4h3v-4h4z':'v4h4v-7m4 4v4'),
                {stroke:'#42434b','stroke-width':2,fill:tree?'#313238':'none','shape-rendering':'crispEdges'});
        }
        if(scene.lake) {
            const water=svg(surface,'g',{transform:'translate('+w/2+' '+h/2+') scale('+((w/2-216)/130)+' '+((h/2-136)/80)+')'});
            path(water,'M-130 4Q-128 -56 -68 -62T26 -76Q126 -64 130 -9T70 59Q35 60 3 75T-78 58Q-130 36 -130 4Z',
                {fill:'#282a31',stroke:'#82838c','stroke-width':2,'stroke-dasharray':'9 3'});
            for(let i=-2;i<3;i++)for(let j=-1;j<2;j++)
                path(water,'M'+(j*57-12+i*5)+' '+i*19+'h6v-3h6v3h6v-3h6',{stroke:'#858690','stroke-width':2});
        }
    }
    function drawRoute(surface, scene, link, live, extra) {
        const {points}=scene;
        const a=points.get(link.sourceId), b=points.get(link.targetId);
        if(!a||!b) return;
        if(scene.kind==='landscape'){
            const d='M'+plan.route(a,b).join(' L');
            const road=['Road','Highway','Street','Rural school'].includes(scene.terrain);
            if(road){
                path(surface,d,{stroke:'#6d6e75','stroke-width':32});
                path(surface,d,{stroke:'#292b31','stroke-width':28});
            }
            path(surface,d,{stroke:'#b2b3bb','stroke-width':road?2:4,'stroke-dasharray':road?'15 12':'6 6'});
            return;
        }
        const edge=plan.threshold(a,b);
        if(scene.kind==='street' && (a===scene.axis || b===scene.axis)) {
            const lot=a===scene.axis?b:a;
            if(!lot.drive)return;
            const [x,y]=lot.drive[0];
            path(surface,'M'+lot.drive.join(' L'),{stroke:'#767882','stroke-width':22});
            path(surface,'M'+lot.drive.join(' L'),{stroke:'#292a30','stroke-width':18});
            doorway(surface,x,y,lot.side>0?180:0,link,live);
        } else if(edge && scene.kind!=='street') {
            // Swing the door into a room instead of taking space out of the corridor.
            const sign=(a===scene.axis || b.type==='hall' && a.type!=='hall' && link.isOneWay) ? -edge.sign : edge.sign;
            const angle=edge.horizontal ? (sign>0?0:180) : (sign>0?-90:90);
            doorway(surface,edge.x,edge.y,angle,link,live);
        } else {
            // Two distant rooms may be linked by a bridge, lift or an
            // arbitrary imported exit. Match endpoints, never draw a line
            // through someone else's room or invent a new intervening door.
            const n=++extra.next;
            for(const pt of [a,b]){
                const slot=extra.counts.get(pt)||0;
                extra.counts.set(pt,slot+1);
                if(slot>=Math.floor((pt.w-28)/30))continue;
                const x=pt.x-pt.w/2+19+slot*30, y=pt.y-pt.h/2+15;
                const badge=svg(surface,'g',{'class':'rm-portal'});
                svg(badge,'rect',{x:x-12,y:y-9,width:24,height:17,fill:'#101115',stroke:'#888a92'});
                svg(badge,'text',{x,y:y+3,'text-anchor':'middle',class:'rm-label'},n);
                svg(badge,'title',{},title(a.place)+' ↔ '+title(b.place));
            }
            extra.numbers.set(link.key,n);
        }
    }
    function drawPlace(surface, pt, selected, select, people, childCount) {
        const {x,y,place,w,h,type} = pt;
        const group = svg(surface,'g',{transform:'translate('+x+' '+y+')',role:'button',tabindex:0,
            'aria-label':title(place),'aria-pressed':selected,'data-id':place.id,'class':'semantic-map-node rm-place rm-'+type});
        svg(group,'title',{},title(place));
        const box={x:-w/2,y:-h/2,width:w,height:h};
        if(type==='landmark'){
            svg(group,'rect',{...box,fill:'transparent'});
            svg(group,'circle',{cx:0,cy:-12,r:21,class:'rm-floor'});
            svg(group,'rect',{x:-w/2,y:10,width:w,height:people.length?57:26,rx:5,fill:'#101115'});

        } else if(type==='street'){
            const line='M'+pt.spine.map(([px,py])=>[px-x,py-y]).join(' L');
            path(group,line,{class:'rm-road-edge','stroke-width':82});
            path(group,line,{class:'rm-road','stroke-width':70});
            path(group,line,{stroke:'#a1a2aa','stroke-width':1.5,'stroke-dasharray':'14 10'});
            svg(group,'rect',{x:-94,y:-25,width:188,height:50,fill:'#1c1d23',stroke:'#747681'});
        } else {
            if(type==='lot') {
                svg(group,'rect',{x:-w/2-9,y:-h/2-9,width:w+18,height:h+18,fill:'#16171b',
                    stroke:'#74767e','stroke-dasharray':'5 5'});
            }
            svg(group,'rect',{...box,class:'rm-floor'});
            if (type==='lot') svg(group,'rect',{x:box.x+7,y:box.y+7,width:w-14,height:h-14,class:'rm-trim'});
            if(selected) {
                const dx=w/2-8,dy=h/2-8;
                for(const i of [-1,1])for(const j of [-1,1])
                    path(group,'M'+(dx-17)*i+' '+dy*j+'h'+17*i+'v'+(-17*j),{class:'rm-corners'});
            }
        }
        const wide=type==='hall'||type==='street';
        const labelY=type==='landmark'?28:wide?(people.length?-10:5):people.length?3:18;
        if(type==='landmark')icon(group,glyphs[pt.icon]?pt.icon:plan.symbol(place),-11,-23,22);
        else if(!wide)icon(group,plan.symbol(place),-12,people.length?-33:-25,24);
        if(childCount && !wide && (type==='lot'||type==='landmark'))
            svg(group,'text',{x:w/2-18,y:-h/2+26,'text-anchor':'end',class:'rm-tiny'},'+'+childCount);
        const maxWidth=wide?166:w-32;
        const name=title(place);
        const chars=Math.max(8,Math.floor(maxWidth/7.6));
        const label=svg(group,'text',{'text-anchor':'middle',class:'rm-name',x:0,y:labelY},cut(name,chars));
        if(name.length*8.5>maxWidth) {label.setAttribute('textLength',maxWidth);label.setAttribute('lengthAdjust','spacingAndGlyphs');}
        const count=type==='street'?1:2;
        people.slice(0,count).forEach((person,i)=>{
            const oy=type==='landmark'?43+i*15:wide?11+i*16:23+i*16;
            const dot=svg(group,'g',{class:'rm-actor','data-person':person.id});
            svg(dot,'title',{},person.name);
            const start=-Math.min(w/2-20,54);
            svg(dot,'circle',{cx:start,cy:oy-4,r:4,fill:person.player?'#fff':'#c3c4cf'});
            if(person.player) svg(dot,'circle',{cx:start,cy:oy-4,r:6,stroke:'#fff',fill:'none'});
            const more=i===count-1 && people.length>count?' +'+(people.length-count):'';
            svg(dot,'text',{class:'rm-label',x:start+11,y:oy},cut(person.name,Math.max(4,Math.floor(-start*2/7.3)-more.length))+more);
        });
        group.onclick=()=>select(place.id);
        group.onkeydown=e=>{
            if(e.key==='Enter'||e.key===' '){e.preventDefault();select(place.id,true);}
        };
        return group;
    }
    function stairCore(surface,scene,select) {
        if(!scene.stairs?.length)return;
        const a=scene.axis, w=scene.shaft, h=a.h;
        const first=scene.stairs[0];
        const delta=first.up?-1:1;
        const x=a.x+a.w/2,y=a.y-h/2;
        const titleText=(first.up?'Up to ':'Down to ')+plan.floorName(plan.floorOf(first.to));
        const g=svg(surface,'g',{class:'rm-stair',role:'button',tabindex:0,transform:'translate('+x+' '+y+')',
            'aria-label':titleText});
        svg(g,'title',{},titleText+' · '+title(first.to));
        svg(g,'rect',{x:0,y:0,width:w,height:h,stroke:'#babbc0','stroke-width':4,fill:'#22232a'});
        path(g,'M0 30v34',{stroke:'#25262d','stroke-width':8});
        for(let i=1;i<=9;i++)path(g,'M14 '+(i*8+7)+'h43',{stroke:'#9698a2','stroke-width':1.5});
        path(g,'M14 8v78M57 8v78',{stroke:'#9698a2','stroke-width':1.5});
        path(g,'M72 '+(h/2-delta*24)+'v'+delta*48+'m-6 '+(-delta*8)+'l6 '+delta*8+' 6 '+(-delta*8),{'stroke-width':2.5});
        g.onclick=()=>select(first.to.id,true);
        g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();g.onclick();}};
    }

    function journeys(surface, marks, points, previous, time) {
        const visible = new Map(), positions = new Map();
        for (const mark of marks) {
            if (!mark.to || !points.has(mark.at) || !points.has(mark.to)) continue;
            const k = JSON.stringify([mark.at,mark.to,Math.round(mark.progress*20)]);
            if (!visible.has(k)) visible.set(k,[]);
            visible.get(k).push(mark);
        }
        for (const travelers of visible.values()) {
            const mark = travelers[0];
            const key=JSON.stringify([mark.at,mark.to]);
            const path = plan.route(points.get(mark.at),points.get(mark.to));
            if (!path) continue;
            const rail = svg(surface,'path',{d:'M'+path.join(' L'),fill:'none',stroke:'none'});
            const {x,y} = rail.getPointAtLength(rail.getTotalLength()*mark.progress);
            const g = svg(surface,'g',{transform:'translate('+x+' '+y+')','class':'rm-moving','data-person':mark.id});
            const prev = previous?.get(mark.id);
            if (prev && prev.time !== time && prev.key === key && prev.path === path.join(' ')
                && !root.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                const move = svg(g,'animateTransform',{attributeName:'transform',type:'translate',
                    from:prev.x+' '+prev.y,to:x+' '+y,begin:'indefinite',dur:'0.45s',fill:'freeze'});
                move.beginElement();
            }
            positions.set(mark.id,{x,y,time,key,path:path.join(' ')});
            svg(g,'circle',{r:7,fill:'white',stroke:'#121216','stroke-width':3});
            const name = cut(mark.name,10)+(travelers.length>1?' +'+(travelers.length-1):'');
            const w = name.length*7+14;
            svg(g,'rect',{x:-w/2,y:-28,width:w,height:18,fill:'#f3f3f3'});
            svg(g,'text',{x:0,y:-15,'text-anchor':'middle','class':'rm-tag'},name);
        }
        return positions;
    }

    function create(ports) {
        function render(host, world, api) {
            const {architect, live} = api;
            host.classList.remove('semantic-map-host','is-cartographic');
            host.classList.add('rm-host');
            host.style.backgroundImage = '';
            host.dataset.mapMode = 'rooms';
            host.replaceChildren();
            let state = live?.state || drafts.get(world);
            if (!state) {
                state = { history:root.HordeMapEditor.history(world, () => {
                    ports.ensureWorldDoorIds(world);
                    ports.queueWorldStructureSync(world);
                    ports.updateWorldTokenCount();
                    if (ports.worldRecordInspector?.kind === 'location') ports.renderWorldLocations();
                }) };
                drafts.set(world,state);
            }
            const board = el('div',host,'rm-board');
            const toolbar = row(board,'rm-toolbar');
            const main = el('div',board,'rm-main');
            const left = el('div',main,'rm-left');
            const strip = row(left,'rm-strip');
            const viewport = el('div',left,'rm-viewport');
            const aside = el('div',main,'rm-inspector');
            const status = el('div',board,'rm-status');
            status.setAttribute('role','status');
            const message = text => {status.textContent = text;};
            const modes = row(toolbar,'rm-modes');
            button(modes,'Rooms',() => focus(state.selected,true),'Center this room').setAttribute('aria-pressed','true');
            if (!live?.director) {
                button(modes,'Layout',()=>api.onMode('map'),'Free placement and connections');
                button(modes,'Graph',()=>api.onMode('graph'),'Overview of connections');
            }
            const finder = el('div',toolbar,'rm-finder');
            const search = field(finder,live?'Find a place or person':'Find a place','','search');
            const results = el('div',finder,'rm-results');
            const right = row(toolbar,'rm-right');
            if (live) {
                el('strong',right,'rm-clock',live.time);
                if (live.wait) {
                    const wait = button(right,'Wait 1 min',async () => {
                        wait.disabled=true;
                        try { await live.wait(); }
                        catch (error) { message(error.message); }
                        finally { wait.disabled=false; }
                    },'Advance the World clock one minute');
                }
                if (live.switchView) button(right,live.director?'Player view':'Director · spoilers',live.switchView);
            }
            if (architect) {
                button(right,'+ Build a place',buildingDialog,'Generate a building, park or street','rm-primary');
                for (const key of ['undo','redo']) {
                    const b = button(right,key === 'undo'?'Undo':'Redo',() => {
                        try {
                            if (ports.state.editingWorld !== world) return;
                            state.history[key]();
                            refresh();
                        } catch (error) { message(error.message); }
                    });
                    b.dataset.history=key;
                }
            }

            let byId, links, children, byPlace, scene, places, zoom, surface, extra;
            const marks = live?.people || [];
            const listAt = id => byPlace.get(id) || [];
            const selected = () => byId.get(state.selected);
            function refresh() {
                places = world.locations || [];
                byId = new Map(places.map(p=>[p.id,p]));
                links = root.HordeMapEditor.connections(world);
                children = new Map();
                for (const p of places) if (byId.has(p.parentLocationId)) {
                    if (!children.has(p.parentLocationId)) children.set(p.parentLocationId,[]);
                    children.get(p.parentLocationId).push(p);
                }
                byPlace = new Map();
                for (const mark of marks) if (!mark.to) {
                    if (!byPlace.has(mark.at)) byPlace.set(mark.at,[]);
                    byPlace.get(mark.at).push(mark);
                }
                if (!byId.has(state.selected)) state.selected = [api.currentLocationId,world.startLocationId,places[0]?.id].find(id=>byId.has(id));
                for (const b of right.querySelectorAll('[data-history]'))
                    b.disabled = b.dataset.history === 'undo' ? !state.history.canUndo : !state.history.canRedo;
                if (state.follow) {
                    const actor = marks.find(m=>m.id===state.follow);
                    if (actor && byId.has(actor.at)) state.selected = actor.at;
                    else delete state.follow;
                }
                draw(true);
            }
            function adjust(center) {
                if (!surface || !scene?.width) return;
                const fit=Math.min(1.48,viewport.clientWidth/scene.width,viewport.clientHeight/scene.height);
                const minimum=scene.kind==='ride'?0:scene.kind==='landscape'&&viewport.clientWidth>520 ? .54 : .64;
                zoom = state.zoom || (state.fit ? fit : Math.max(minimum,fit));
                surface.style.width = Math.ceil(scene.width*zoom)+'px';
                surface.style.height = Math.ceil(scene.height*zoom)+'px';
                if (center) {
                    const pt = scene.points.get(state.selected);
                    if (!pt) return;
                    viewport.scrollLeft = pt.x*zoom-viewport.clientWidth/2;
                    viewport.scrollTop = pt.y*zoom-viewport.clientHeight/2;
                }
            }
            function focus(id, center=false, keyboard=false, follow='') {
                if (!byId.has(id)) return;
                if (state.selected===id && children.has(id)) center=true;
                state.follow=follow;
                state.selected=id;
                draw(center || !scene?.points.has(id));
                if (keyboard) surface?.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
                if (live && !live.director) api.onNodeSelect({id,location:selected()});
            }
            function edit(fn,keep=false,people=false) {
                if (!architect || ports.state.editingWorld !== world) return;
                const before = state.history.capture(true,people);
                try {
                    const place = fn(plan.builder(world,ports),selected());
                    state.history.commit(before,true);
                    if (!keep || !state.selected) state.selected=place.id;
                    refresh();
                } catch(error) {
                    state.history.restore(before);
                    refresh();
                    message(error.message);
                }
            }
            function draw(center) {
                strip.replaceChildren();
                const place = selected();
                if (center || !scene) scene = plan.layout(places,links,state.selected);
                const group = scene.group;
                const parent = byId.get(group ? group.parentLocationId : place?.parentLocationId);
                if (scene.kind!=='ride' && group && (parent || places.some(p=>p!==group && !p.parentLocationId && p!==scene.axis?.place))) button(strip,'↑ '+(parent ? title(parent) : 'Outside'),() => {
                    if (parent) focus(parent.id,true);
                    else {
                        scene = plan.layout(places,links,group.id,24,true);
                        state.selected=group.id;
                        draw(false);
                        adjust(true);
                    }
                },'Show the surrounding area');
                el('strong',strip,'rm-scope',group ? title(group) : world.name || 'World');
                if (scene.levels.length>1) {
                    const floors=row(strip,'rm-floors');
                    for(const level of scene.levels) {
                        const b=button(floors,plan.floorName(level),()=>{
                            const next=places.filter(p=>plan.floorOf(p)===level && (group ? p.parentLocationId===group.id||p===group : !p.parentLocationId));
                            const destination=next.find(p=>['stairs','hall'].includes(plan.symbol(p))) || next[0];
                            if(destination)focus(destination.id,true);
                        },'Show this floor');
                        b.setAttribute('aria-pressed',String(level===scene.level));
                    }
                } else if (scene.kind!=='ride' && scene.points.size<places.length) el('span',strip,'rm-count',scene.points.size+' / '+places.length);
                if (live && state.follow) button(strip,'Following '+cut(marks.find(m=>m.id===state.follow)?.name || '',10)+' ×',
                    ()=>focus(state.selected,true),'Stop following');
                if (live) button(strip,'You',()=>focus(api.currentLocationId,true),'Center on your location');
                const scale = row(strip,'rm-scale');
                for (const [label,delta] of [['−',-.2],['Fit',0],['+',.2]]) button(scale,label,()=>{
                    state.fit = !delta;
                    state.zoom = delta ? Math.min(2,Math.max(.4,zoom+delta)) : 0;
                    adjust(true);
                },delta ? delta>0?'Zoom in':'Zoom out':'Fit the neighborhood');
                const x = viewport.scrollLeft, y = viewport.scrollTop;
                viewport.replaceChildren();
                surface=null;
                if (!place) {
                    el('p',viewport,'rm-empty',architect?'Add a first room or start with a house.':'No known places yet.');
                } else {
                    surface = svg(viewport,'svg',{viewBox:'0 0 '+scene.width+' '+scene.height,'class':'rm-drawing',
                        role:'group','aria-label':'Connected rooms'});
                    extra={next:0,counts:new Map(),numbers:new Map()};
                    if(scene.kind==='ride'){
                        const trip=live?.trip;
                        const active=place.id===api.currentLocationId;
                        const progress=active && trip ? trip.progress:0;
                        const text=(x,y,content,align='middle')=>svg(surface,'text',{x,y,'text-anchor':align,class:'rm-name'},content);
                        text(315,76,active && trip ? (trip.atStop?'Stopped':trip.remaining+' min left'):cut(place.name,46));
                        path(surface,'M62 182H568',{stroke:'#888a93','stroke-width':3,'stroke-dasharray':'6 6'});
                        for(const x of [62,568])svg(surface,'circle',{cx:x,cy:182,r:9,fill:'#141519',stroke:'#eff0f2','stroke-width':3});
                        const vehicle=svg(surface,'g',{transform:'translate('+(62+506*progress)+' 182)',class:'rm-vehicle'});
                        svg(vehicle,'circle',{r:15,fill:'#efeff1',stroke:'#151619','stroke-width':4});
                        svg(vehicle,'rect',{x:-4,y:-4,width:8,height:8,fill:'#151619'});
                        if(active&&trip) {
                            text(52,220,cut(trip.from,28),'start');
                            text(578,220,cut(trip.to,28),'end');
                            text(315,145,'You · '+cut(place.name,34));
                        }

                    }
                    if (scene.kind==='building') svg(surface,'rect',{x:plan.padding,y:plan.padding,
                        width:scene.width-2*plan.padding,height:scene.height-2*plan.padding,fill:'#16171c',stroke:'#ededf0','stroke-width':11});
                    if(scene.kind==='landscape') {
                        terrain(surface,scene);
                        for (const link of links) drawRoute(surface,scene,link,live,extra);
                    }
                    for (const pt of scene.points.values()) drawPlace(surface,pt,pt.place.id===state.selected,
                        (id,keyboard)=>focus(id,false,keyboard),listAt(pt.place.id),children.get(pt.place.id)?.length);
                    if(scene.kind!=='landscape') for (const link of links) drawRoute(surface,scene,link,live,extra);
                    stairCore(surface,scene,focus);
                    state.positions=journeys(surface,marks,scene.points,state.positions,live?.time);
                    adjust(center);
                    if (!center) {viewport.scrollLeft=x;viewport.scrollTop=y;}
                }
                aside.replaceChildren();
                aside.scrollTop=0;
                if (place) {
                    const parent = byId.get(place.parentLocationId);
                    const meta = row(aside,'rm-breadcrumb');
                    if (parent && parent!==scene.group) button(meta,'↑ '+title(parent),()=>focus(parent.id,true));
                    if (place.mapFloor !== '' && place.mapFloor != null) el('span',meta,'','Level '+place.mapFloor);
                    const heading=row(aside,'rm-heading');
                    el('h3',heading,'',title(place));
                    if (children.has(place.id) && scene.group!==place) button(heading,'Inside →',()=>focus(place.id,true));
                    if (architect) button(heading,'Details',()=>api.onOpen(place.id));
                }
                if (scene.stairs?.length) {
                    for(const stair of scene.stairs) button(aside, (stair.up?'↑ ':'↓ ')+plan.floorName(plan.floorOf(stair.to))+' · '+title(stair.to),
                        ()=>focus(stair.to.id,true),'Show the other end of these stairs','rm-exit');
                }
                if (architect) editor(place);
                else if (place) inspect(place);
                message('');
            }
            function serviceFields(parent,mode) {
                const group=el('div',parent,'rm-service');
                const route=field(group,'Route name (optional)');
                route.maxLength=100;
                const payment=row(group);
                const prices=(world.hudConfig?.stats||[]).filter(p=>/^[a-zA-Z][a-zA-Z0-9_-]{0,119}$/.test(p.id||''));
                const currency=choices(payment,'Fare currency',[['','Free ride'],...prices.map(p=>[p.id,p.name||p.id])]);
                const fare=field(payment,'Fare per leg','1','number');
                fare.min='1';
                fare.hidden=true;
                currency.onchange=()=>{fare.hidden=!currency.value;};
                if(!prices.length)el('small',group,'rm-hint','Add a currency stat to charge a fare.');
                const show=()=>{group.hidden=mode.hidden||!root.HordeWorldTransport?.mode({mode:mode.value,travelTime:1});};
                mode.addEventListener('change',show);
                show();
                const read=()=>{
                    if(group.hidden)return {};
                    const amount=Number(fare.value);
                    if(currency.value&&(!Number.isSafeInteger(amount)||amount<1))throw Error('Enter a positive whole fare per leg.');
                    return {routeName:route.value.trim(),fare:currency.value?{resourceId:currency.value,amount}:null};
                };
                return {show,read};
            }
            function buildingDialog() {
                const dialog=el('dialog',board,'rm-dialog');
                dialog.setAttribute('aria-label','Build a place');
                const header=row(dialog,'rm-dialog-head');
                el('h3',header,'','Build a place');
                const close=()=>dialog.close();
                button(header,'Cancel',close);
                const content=el('div',dialog,'rm-blueprint');
                const presets=row(content,'rm-presets');
                const anchor=plan.builder(world,ports).entrance(selected());
                const origin=anchor?.name==='The Void' && places.length===1 ? null : anchor;
                const name=field(content,'Place name');
                name.maxLength=110;
                const hint=el('p',content,'rm-hint');
                const travel=row(content,'rm-parameters');
                el('span',travel,'','Minutes per leg');
                const duration=field(travel,'Minutes per leg','2','number');
                duration.min='1';duration.max='100000';
                const mode=choices(travel,'Travel mode',['walk','bus','taxi','car','train','boat','ferry'].map(m=>[m,m==='car'?'Drive':m]));
                const service=serviceFields(content,mode);
                const staffRow=el('label',content,'rm-staff');
                const staff=field(staffRow,'Staff counters','','checkbox');
                staff.checked=true;
                el('span',staffRow,'','Add vendors and stock. Trading uses the World’s commerce rules.');
                const floors=el('div',content,'rm-floor-list');
                const footer=row(dialog,'rm-dialog-foot');
                const total=el('span',footer,'');
                total.setAttribute('aria-live','polite');
                const build=button(footer,'Build',()=>{
                    if(!validate())return;
                    const model=plan.builder(world,ports);
                    const street=plan.symbol(model.entrance(selected())||{})==='street';
                    close();
                    edit((factory,from)=>{
                        const place=factory.construct(from,type,name.value,levels,{staff:staff.checked,minutes:Number(duration.value),mode:mode.hidden?'walk':mode.value,...service.read()});
                        return street && !plan.isDistrict(type)&&!plan.isOutdoor(type)?factory.entrance(from):place;
                    },false,staff.checked&&!staffRow.hidden);
                },'Create this plan in the draft','rm-primary');
                let type,levels;
                function validate() {
                    try {
                        service.read();
                        const n=plan.checkBlueprint(type,levels);
                        if(n+places.length-(origin?0:places.length)>2000)throw Error('Too many places for this World.');
                        if(!travel.hidden&&(!Number.isInteger(Number(duration.value))||duration.value<1||duration.value>100000))
                            throw Error('Enter whole minutes for each leg.');
                        total.textContent=n+' connected '+(n===1?'place':'places');
                        build.disabled=false;
                        return true;
                    }catch(error) {total.textContent=error.message;build.disabled=true;return false;}
                }
                function redraw() {
                    floors.replaceChildren();
                    const city=plan.isDistrict(type),park=plan.isOutdoor(type);
                    travel.hidden=!park;
                    mode.hidden=!plan.isRoute(type)&&type!=='Rural school';
                    service.show();
                    staffRow.hidden=!(city||type==='Rural school'||Object.hasOwn(plan.stores,type));
                    name.placeholder=city?'Street name':'Name this '+(type==='Custom'?'building':type.toLowerCase());
                    hint.textContent=(origin?'Connect to '+title(origin)+'. ':'Start a new plan. ')+(city?'Each address includes its interior or paths.':
                        type==='Summer camp'?'A shore loop with cabins, a mess hall and a forest trail. Search the cave for a hidden passage.':
                        type==='Rural school'?'School at stop 1, fields at 2 and a village at 4. Choose how to travel the country road.':
                        type==='Lake'?'Each stop follows the shore. Join opposite banks separately for a crossing.':
                        park?'Add landmarks in travel order. Leave the list empty for a single open space.':'Each floor gets a hall. Stairs connect the floors.');
                    for(const [index,f] of levels.entries()){
                        const card=el('section',floors,'rm-level');
                        const head=row(card);
                        el('strong',head,'',city?'Buildings':park?'Landmarks':type==='Spaceship'?'Deck '+(index+1):plan.floorName(String(index)));
                        if(!city&&!park) {
                            const input=field(head,park?'Path name':'Hall name',f.hall);
                            input.maxLength=110;
                            input.oninput=()=>{f.hall=input.value;validate();};
                        }
                        if(index>0)button(head,'Remove floor',()=>{levels.splice(index,1);redraw();});
                        for(const [j,r] of f.rooms.entries()) {
                            const entry=row(card,'rm-room-row');
                            if(city) {
                                const preset=choices(entry,'Building type',Object.keys(plan.presets).filter(p=>!plan.isDistrict(p)&&!['Custom','Rural school'].includes(p))
                                    .map(p=>[p,p]));
                                preset.value=r.label;
                                preset.onchange=()=>{
                                    r.label=preset.value;r.role=r.label==='Park'?'outside':'building';validate();
                                };
                            }else{
                                const title=field(entry,'Room name',r.label);
                                title.maxLength=110;
                                title.oninput=()=>{r.label=title.value;validate();};
                                const purpose=choices(entry,'Room purpose',['room','bedroom','bathroom','lounge','kitchen','outside']
                                    .map(key=>[key,plan.roles[key][0]]));
                                purpose.hidden=park;
                                purpose.value=r.role;
                                purpose.onchange=()=>{ r.role=purpose.value; };
                            }
                            const count=field(entry,'Copies',r.count,'number');
                            count.min='1';count.max='20';
                            count.oninput=()=>{r.count=Number(count.value);validate();};
                            const remove=button(entry,'×',()=>{f.rooms.splice(j,1);redraw();});
                            remove.setAttribute('aria-label','Remove '+r.label);
                        }
                        button(card,city?'+ Building':park?'+ Landmark':'+ Room',()=>{
                            f.rooms.push({role:city?'building':park?'outside':'room',label:city?'House':park?'Garden':'Room',count:1});
                            redraw();
                        });
                    }
                    if(!city && !park && levels.length<20) button(floors,type==='Spaceship'?'+ Deck':'+ Floor',()=>{
                        levels.push({hall:type==='Spaceship'?'Deck '+(levels.length+1):'Landing',rooms:[]});
                        redraw();
                        content.scrollTop=content.scrollHeight;
                    });
                    for(const b of presets.children)b.setAttribute('aria-pressed',String(b.textContent===type));
                    validate();
                }
                content.addEventListener('input',validate);
                content.addEventListener('change',validate);
                const order=['House','Shop','Hospital','Spaceship','Boarding school','Custom','Summer camp','Rural school','Village','City block','Commercial district','Vendor stall','Pub','Bar','Club','Restaurant','Warehouse','Factory','Park','Forest','Woods','Field','Lake','Trail','Street','Road','Highway'];
                for(const p of order)button(presets,p,()=>{
                    type=p;levels=plan.blueprint(p);duration.value=plan.defaultMinutes(p);mode.value=p==='Highway'?'car':p==='Rural school'?'bus':'walk';redraw();
                });
                type='House';levels=plan.blueprint(type);
                redraw();
                dialog.onclose=()=>dialog.remove();
                dialog.onkeydown=e=>e.stopPropagation();
                dialog.showModal();
                name.focus();
            }

            function editor(place) {
                if (scene.kind==='street') {
                    const road=scene.axis.place;
                    const shape=row(aside,'rm-shape');
                    for(const [name,bend] of [['Auto',60],['Straight',0],['Curve',100],['Reverse',-100]])
                        button(shape,name,()=>edit(()=>{ road.mapBend=bend;return road; },true)).setAttribute('aria-pressed',String(scene.bend===bend));
                }
                const label = field(aside,'Name for the new place');
                label.maxLength=110;
                const joinRow = row(aside,'rm-join');
                const kind = choices(joinRow,'Connection type',[['door','Door'],['passage','Passage'],['stairs','Stairs'],['car','Drive'],['bus','Bus'],['taxi','Taxi'],['train','Train'],['boat','Boat'],['ferry','Ferry']]);
                const minutes=field(joinRow,'Travel minutes','1','number');
                minutes.min='1'; minutes.max='100000';
                el('span',joinRow,'','min');
                const key=field(aside,'Key item to lock door (optional)');
                kind.onchange=()=>{ key.hidden=kind.value!=='door'; };
                const service=serviceFields(aside,kind);
                const link = () => ({kind:kind.value,minutes:Number(minutes.value),key:key.hidden?'':key.value.trim(),...service.read()});
                if(place && (place.mapTerrain||place.mapType==='outdoor'||place.mapType==='route')){kind.value='passage';kind.onchange();}
                if (!place) { joinRow.hidden=true;key.hidden=true; }
                caption(aside,place?'Attach to '+title(place):'First place');
                const buttons = el('div',aside,'rm-add');
                for (const role of ['room','bedroom','bathroom','kitchen','lounge','hall','stairs','down','outside','building','street','area']) {
                    const b = button(buttons,'+ '+(role==='stairs'?'Upstairs':role==='down'?'Downstairs':role==='street'?'Path':plan.roles[role][0]),()=>{
                        const stay=['hall','stairs','street'].includes(place && plan.symbol(place))
                            && !['hall','stairs','down','street'].includes(role);
                        edit((build,from)=>build.add(from,role==='down'?'stairs':role,label.value,{...link(),down:role==='down'}),stay);
                    });
                    b.dataset.add=role;
                }
                if (place) {
                    const existing = places.filter(p=>p.id!==place.id);
                    if (existing.length) {
                        caption(aside,'Connect existing places');
                        const line = row(aside);
                        const target = choices(line,'Destination',existing.map(p=>[p.id,title(p)]));
                        button(line,'Join',()=>edit((build,from)=>{
                            const dest=byId.get(target.value);
                            const l=link();
                            build.join(from,dest,l.kind,l.minutes,l.key,l);
                            return from;
                        }));
                    }
                }
                caption(aside,'Add connected rooms');
                const kits=row(aside);
                for (const type of ['house','street']) button(kits,type==='house'?'+ House':'+ Street',
                    ()=>edit((build,from)=>build.kit(from,type,label.value)),
                    type==='house'?'Entrance, hall, bedroom, bathroom and kitchen':'Street with two houses');
                if (!place) return;
                caption(aside,'Group connected neighbors');
                const wrap = row(aside);
                const type=choices(wrap,'Group type',[['building','Building'],['area','Area'],['street','Street'],['region','Region']]);
                button(wrap,'Group',()=>edit((build,from)=>build.wrap(from,type.value,label.value)),
                    'This place becomes the entrance to the group');
                exits(place);
            }
            function exits(place) {
                const routes = links.flatMap(link=>link.entries.filter(e=>e.from.id===place.id)
                    .map(e=>({...e,number:extra?.numbers.get(link.key)})));
                if (!routes.length) return;
                caption(aside,'Exits');
                for (const entry of routes) {
                    const {locked,req,door} = routeState({entries:[entry]},live);
                    const text = [locked ? (req?.canUnlock?'Key ready':'Locked') : req?.closed ? 'Closed' : door ? 'Door' : '',
                        root.HordeWorldTransport?.label(entry.exit)||(entry.exit?.travelTime ? entry.exit.travelTime+' min':''),
                        entry.exit?.fare ? entry.exit.fare.amount+' '+entry.exit.fare.resourceId : ''].filter(Boolean).join(' · ');
                    const b=button(aside,(entry.number?'['+entry.number+'] ':'→ ')+title(entry.to),()=>focus(entry.to.id,true),'Select destination','rm-exit');
                    el('small',b,'',text);
                }
            }
            function inspect(place) {
                if(place.vehicleLine && place.id===api.currentLocationId && live.trip)
                    el('p',aside,'rm-description',live.trip.direction);
                else if (place.description && !live.director) el('p',aside,'rm-description',place.description);
                const crowd = listAt(place.id);
                if (crowd.length) {
                    caption(aside,'Here · '+crowd.length);
                    const list = el('div',aside,'rm-people');
                    for (const p of crowd) {
                        if (live.director && !p.player) button(list,'● '+p.name,()=>focus(p.at,true,false,p.id),'Follow on the map');
                        else el('span',list,'','● '+p.name);
                    }
                }
                exits(place);
                const trips=marks.filter(p=>p.to && (p.at===place.id || p.to===place.id));
                if (trips.length) {
                    caption(aside,'On the move');
                    for (const p of trips) button(aside,p.name+' → '+title(byId.get(p.to)),()=>focus(p.at,true,false,p.id),
                        'Follow on the map','rm-exit');
                }
                const inside=children.get(place.id);
                if (inside?.length) {
                    caption(aside,'Inside');
                    for (const p of inside) button(aside,title(p),()=>focus(p.id,true),'Inspect room','rm-exit');
                }
            }
            search.oninput = () => {
                results.replaceChildren();
                const q=search.value.trim().toLowerCase();
                if (!q) return;
                const matches=[...places.map(p=>({id:p.id,label:title(p)})), ...marks.filter(m=>byId.has(m.at)).map(m=>({
                    id:m.at,actor:m.id,label:m.name+' · '+title(byId.get(m.at))+(m.to?' → '+title(byId.get(m.to)):'')
                }))].filter(item=>item.label.toLowerCase().includes(q));
                matches.sort((a,b)=>Number(b.label.toLowerCase()===q)-Number(a.label.toLowerCase()===q));
                for (const m of matches.slice(0,30)) button(results,m.label,()=>{
                    search.value=''; results.replaceChildren(); focus(m.id,true,true,m.actor);
                });
                if (!matches.length) el('span',results,'','No matches');
                if (matches.length>30) el('span',results,'','Type more to narrow '+matches.length+' matches.');
            };
            search.onkeydown = e => {
                if (e.key==='Enter') {e.preventDefault();results.querySelector('button')?.click();}
                if (e.key==='Escape' && results.childElementCount) {e.stopPropagation(); search.value='';results.replaceChildren();}
            };
            finder.onfocusout = e => { if (!finder.contains(e.relatedTarget)) results.replaceChildren(); };
            search.onfocus = search.oninput;
            refresh();
            const observer = new ResizeObserver(()=>adjust(true));
            observer.observe(viewport);
            host._mapDispose = () => {
                observer.disconnect();
                host.classList.remove('rm-host');
                host._mapDispose=null;
            };
            return {board,viewport};
        }
        return {render};
    }
    root.HordeRoomMap = {create};
})(globalThis);
