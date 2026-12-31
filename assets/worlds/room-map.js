/* A small, monochrome projection of World locations. No simulation clock,
 * movement inference, object creation or second copy of the World lives here. */
(function (root) {
    'use strict';
    const plan = root.HordeRoomPlan;
    const drafts = new WeakMap();
    const glyphs = {
        swimmer:'M11 2h3v3h-3zM1 6l4-4 6 5-2 2-4-4-2 2zM0 10h3V9h2v1h5V9h2v1h4v2h-4v-1h-2v1H5v-1H3v1H0zM2 14h4v1H2zm7 0h5v1H9z',
        pier:'M1 4h14v3H1zM3 1h2v10H3zm8 0h2v10h-2zM1 13h4v-1h2v1h5v-1h2v2H1z',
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
        village:'M0 6h3V3h3v3h2v8H5v-4H3v4H0zM8 3h3V0h2v3h3v11h-2V8h-3v6H9V5H8z',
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
        const entry = link.entries.find(e=>e.from.id===live?.currentLocationId) || link.entries[0];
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
    // Small orthographic tiles in one ink family. Scenery has no hit targets,
    // routes or world IDs. The only navigable lines come from plan.route().
    const stamps = {
        tree:'M-1 -12h3v3h2v3h2v3h-2v2h3v3h2v3H2v4h-4V5h-7V2h2v-3h3v-2h-2v-3h2v-3h3Z',
        grass:'M-6 -3h2v4h-2zM-2 -6h2v7h-2zM2 -2h2v3H2z',
        reed:'M-7 -5h2v6h-2zM-2 -10h2v11h-2zM3 -7h2v8H3zM-8 3H6v1H-8z',
        wave:'M-9 0h5v-2h5v2h5v-2h5v2H6v2H1V0h-5v2h-5Z',
        roof:'M-11 -3h3v-3h3v-3h3v-3h4v3h3v-2h3v8h3v3h-3v9H2V3h-4v6h-6V0h-3Z M-6 2v3h2V2Z M4 2v3h2V2Z',
        blocks:'M-12 10V-6h6v-5h10v7h7v14Z M-3 -8v3h3v-3Z M-3 -2v3h3v-3Z M-3 4v3h3V4Z M6 -1v2h2v-2Z M6 4v3h2V4Z',
        hill:'M-14 6v-3h3V0h3v-4h3v-4h3v-4h4v4h3v4h3v4h3v3h3v3Z M-8 3h4v-4h3v-5h-2v3h-2v3h-3Z',
        dune:'M-12 2h5v-3h5v-3h5v3h4v3h6v2h-7V2H2v-3h-3v3h-5v2h-6Z'
    };
    function terrain(surface,scene,small=false,selectWater=null) {
        const {width:w,height:h,terrain:kind}=scene;
        if (kind==='Plain') return;
        const layer=svg(surface,'g',{'aria-hidden':true,'pointer-events':'none',
            'data-ground':kind,'shape-rendering':'crispEdges'});
        const unit=small?1:2;
        const snap=x=>Math.round(x/unit)*unit;
        const lake=scene.lake, pool=kind==='Pool', coast=['Coast','Marsh','Sea'].includes(kind);
        const waterPlaces=[...scene.points.values()].filter(p=>p.place?.mapWater);
        function waterShape(shape) {
            if (!selectWater || waterPlaces.length!==1) return;
            const hit=shape.cloneNode(false);
            hit.setAttribute('fill','transparent');
            hit.setAttribute('stroke','none');
            hit.setAttribute('cursor','pointer');
            hit.setAttribute('data-water-target',waterPlaces[0].place.id);
            hit.onclick=()=>selectWater(waterPlaces[0].place.id);
            surface.append(hit);
        }
        const waterOnly=kind==='Crossing';
        const forest=['Park','Forest','Woods','Summer camp','Rural school','Trail'].includes(kind);
        const city=['City','Street'].includes(kind);
        const land='#263831', shade='#2f443b', water='#172b2d', bank='#829582';
        svg(layer,'rect',{width:w,height:h,fill:waterOnly?water:land});
        // A fixed grid keeps shorelines and vegetation stable across clock ticks.
        const step=small?5:10;
        const edge=x=>snap(h*((kind==='Sea' ? .55:.62)+.04*Math.cos(8*x/w)+.026*Math.sin(18*x/w)));
        const shore=y=>snap(w*(.122+.033*Math.cos(8*y/h)+.02*Math.sin(23*y/h)));
        const radius=(x,y)=>Math.hypot((x-w/2)/(.24*w),(y-h/2)/(.22*h));
        const wet=(x,y)=>waterOnly ? x>shore(y) && w-x>shore(h-y) :
            coast ? y>=edge(x) : pool ? Math.abs(x-w/2)<.24*w && Math.abs(y-h/2)<.285*h : lake && radius(x,y)<1+.07*Math.sin(23*x/w);
        const outline=(size,fn,vertical)=>{
            let d='M0 0';
            for(let a=0;a<size;a+=step)d+=(vertical?'H':'V')+fn(a)+(vertical?'V':'H')+Math.min(size,a+step);
            return d;
        };
        if (waterOnly) {
            for (const reverse of [false,true]) {
                const shape=outline(h,shore,true)+' H0Z';
                path(layer,shape,{fill:shade,stroke:bank,'stroke-width':unit,transform:reverse?'translate('+w+' '+h+') rotate(180)':''});
            }
        } else if(coast) {
            const bankLine=outline(w,edge,false).slice(4);
            const shape='M0 '+h+bankLine+' V'+h+'Z';
            if(kind==='Sea')path(layer,shape,{fill:water,stroke:'#817758','stroke-width':small?5:18});
            waterShape(path(layer,shape,{fill:water,stroke:bank,'stroke-width':unit}));
        } else if(pool) {
            waterShape(svg(layer,'rect',{x:w*.26,y:h*.215,width:w*.48,height:h*.57,fill:water,
                stroke:bank,'stroke-width':small?2:7}));
            for(let lane=1;lane<4;lane++)
                path(layer,'M'+w*.26+' '+h*(.215+.57*lane/4)+'h'+w*.48,
                    {stroke:'#446566','stroke-width':unit,'stroke-dasharray':'9 5'});
        } else if(lake) {
            let d='';
            for(let i=0;i<80;i++){
                const a=i*Math.PI/40, r=1+.08*Math.sin(5*a)+.06*Math.sin(3*a+1);
                d+=(i?'H':'M')+snap(w*(.5+.24*Math.cos(a)*r))+(i?'V':' ')+snap(h*(.5+.22*Math.sin(a)*r));
            }
            waterShape(path(layer,d+'Z',{fill:water,stroke:bank,'stroke-width':unit}));
        }
        if (!lake && !coast && !small) {
            for(const pt of waterPlaces) {
                const shape=svg(layer,'rect',{x:pt.x-94,y:pt.y-65,width:188,height:130,
                    rx:pt.place.mapWater==='Pool'?1:58,stroke:bank,'stroke-width':2,fill:water});
                waterShape(shape);
            }
        }
        const sets=new Map();
        const add=(key,x,y,size,fill)=>{
            const id=key+fill+size;
            const group=sets.get(id)||{size,fill,pieces:[]};
            group.pieces.push([snap(x)/size,snap(y)/size,key]);
            sets.set(id,group);
        };
        // Absolute glyph coordinates are local to each tile. Group repeated
        // motifs with one transform per stamp and cap the work for big maps.
        const stride=small?17:Math.max(30,Math.ceil(Math.sqrt(w*h/550)));
        let seed=425;
        const roll=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
        const occupied=[...scene.points.values()];
        for(let row=0;row<h/stride;row++) for(let col=0;col<w/stride;col++) {
            const x=snap((col+.25+.5*roll())*stride),y=snap((row+.35+.5*roll())*stride);
            const n=roll();
            if (x>w-8 || y>h-5 || x<8 || y<7)continue;
            if (occupied.some(p=>Math.abs(p.x-x)<(small?16:30) && Math.abs(p.y-y)<(small?16:37)))continue;
            const size=small ? .5 : 1;
            if (wet(x,y)) {
                if (n<.36) add('wave',x,y,size,'#506b68');
                continue;
            }
            if(pool)continue;
            const clump=Math.sin(x/stride*.93)+Math.cos(y/stride*1.41);
            const main=city?'blocks':kind==='Village'?'roof':kind==='Desert'?'dune':kind==='Hills'?'hill':
                kind==='Marsh' && y>h*.45?'reed':forest||waterOnly||coast||lake?'tree':'grass';
            if (n<.24+clump*.19 && (main!=='roof'||n<.2)) {
                add(main,x,y,n<.1?size*1.5:size,n<.18?'#59745d':'#425f50');
            } else if (n<.68) add(city||kind==='Desert'?'dune':'grass',x,y,size,shade);
        }
        for(const {size,fill,pieces} of sets.values()){
            const batch=svg(layer,'g',{fill,transform:'scale('+size+')','fill-rule':'evenodd'});
            for(const [x,y,key] of pieces)svg(batch,'path',{transform:'translate('+x+' '+y+')',d:stamps[key]});
        }
    }

    function journey(surface,trip,small) {
        const w=small?300:630, h=small?132:350;
        const water=['ferry','boat'].includes(trip.mode);
        terrain(surface,{width:w,height:h,terrain:water?'Crossing':trip.mode==='train'?'Hills':'Rural school',points:new Map()},small);
        const d=small?'M24 71 C102 -12 186 145 276 60':'M56 188 C215 46 412 343 574 158';
        if (!water) {
            path(surface,d,{stroke:'#718573','stroke-width':small?10:24});
            path(surface,d,{stroke:'#21302d','stroke-width':small?8:20});
        }
        const curve=path(surface,d,{stroke:'#d6d6b8','stroke-width':small?1.6:3,
            'stroke-dasharray':trip.mode==='train'?'2 4':small?'4 4':'8 7'});
        const length=curve.getTotalLength();
        const t=Math.max(0,Math.min(1,Number(trip.progress)||0));
        for(const step of [0,1]) {
            const {x,y}=curve.getPointAtLength(length*step);
            svg(surface,'circle',{cx:x,cy:y,r:small?5:9,fill:'#f7e7b7',stroke:'#172b2d','stroke-width':2});
        }
        const point=curve.getPointAtLength(length*t);
        const vehicle=svg(surface,'g',{transform:'translate('+point.x+' '+point.y+') scale('+(small?1:1.75)+')',
            class:'rm-vehicle', 'data-you':true});
        svg(vehicle,'circle',{r:14,fill:'#172b2d',stroke:'#eabe72','stroke-width':1.3});
        const shape=water?'M-10 2H10L5 8H-6Z M-1 -9H0V0H-1Z M1 -8L8 0H1Z':
            trip.mode==='car'?'M-10 -2H-7L-4 -6H4L7 -2H10V4H-10Z M-7 5H-3V7H-7Z M3 5H7V7H3Z':
            'M-10 -7H8L11 2V5H-10Z M-8 -5V0H-4V-5Z M-2 -5V0H2V-5Z M4 -5V0H8L7 -5Z M-7 6H-3V8H-7Z M4 6H8V8H4Z';
        path(vehicle,shape,{stroke:'none',fill:'#ffca71','fill-rule':'evenodd'});
        const text=(x,y,content,align='middle')=>svg(surface,'text',{x,y,'text-anchor':align,
            fill:'#fff8dc','font-size':small?12:17,'font-weight':600,stroke:'#192e28','stroke-width':4,'paint-order':'stroke'},content);
        text(small?9:20,small?113:260,cut(trip.from,small?17:26),'start');
        text(w-(small?9:20),small?23:98,cut(trip.to,small?17:26),'end');
        if (!small || t>.21) text(point.x,point.y+(small?25:44),'You');
    }

    const boatRoute=link=>link.entries.some(entry=>['ferry','boat'].includes(entry.exit?.mode));
    function drawRoute(surface, scene, link, live, extra) {
        const {points}=scene;
        const a=points.get(link.sourceId), b=points.get(link.targetId);
        if(!a||!b) return;
        if(scene.kind==='landscape'){
            const boat=boatRoute(link);
            const d='M'+plan.route(a,b,boat).join(' L');
            const swim=link.entries.some(entry=>entry.exit?.mode==='swim');
            const road=!swim && !boat && ['Road','Highway','Street','Rural school','Village','City','Marsh'].includes(scene.terrain);
            const {locked}=routeState(link,live);
            if(road){
                path(surface,d,{stroke:'#788674','stroke-width':24});
                path(surface,d,{stroke:'#23332f','stroke-width':20});
            }
            const track=path(surface,d,{'pointer-events':'none',stroke:locked?'#e9a597':boat?'#aed2e9':swim?'#8bd9d4':'#e7ddba','stroke-width':road?2:4,
                'stroke-dasharray':locked?'3 8':boat?'12 7 2 7':road?'15 12':'6 6'});
            if(locked){
                const pos=track.getPointAtLength(track.getTotalLength()/2);
                const mark=svg(surface,'g',{color:'#ffc7ac'});
                svg(mark,'circle',{cx:pos.x,cy:pos.y,r:14,fill:'#2b241e'});
                icon(mark,'lock',pos.x-9,pos.y-9,18);
            }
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
            svg(group,'circle',{cx:0,cy:-12,r:22,class:'rm-floor'});
            if(selected)svg(group,'circle',{cx:0,cy:-12,r:26,stroke:'#ffcf71',fill:'none','stroke-width':3});
            svg(group,'rect',{x:-w/2,y:10,width:w,height:people.length?57:26,rx:4,fill:'#172720'});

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
        else if(!wide)icon(group,place.mapWater?'swimmer':plan.symbol(place),-12,people.length?-33:-25,24);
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

    // Read-only inset. The caller supplies a player projection, never the director's
    // locations or roster. Keep the same topology and floor choice as the full map.
    function preview(host, known, at, people, trip, blocked) {
        const links = root.HordeMapEditor.connections(known);
        const scene = plan.layout(known.locations, links, at, 7);
        const points = [...scene.points.values()];
        if (!trip && !scene.points.has(at)) {
            host.replaceChildren();
            host.hidden = true;
            return;
        }
        const fragment = document.createDocumentFragment();
        const surface = svg(fragment, 'svg', {viewBox:'0 0 300 132', 'aria-hidden':'true'});
        const ink = '#c6d4be', paper = '#263832', gold = '#ffcf71';
        const label = (x,y,name,align='middle') => svg(surface,'text',{
            x,y,fill:'#f4f0dc',stroke:paper,'stroke-width':3,'paint-order':'stroke',
            'text-anchor':align,'font-size':12,'font-weight':600
        }, name);
        const marker = (x,y) => {
            svg(surface,'circle',{cx:x,cy:y,r:10,fill:gold,stroke:paper,'stroke-width':2});
            svg(surface,'circle',{cx:x,cy:y,r:4,fill:paper,'data-you':'true'});
            const count = Math.min(people.length,4);
            for (let i=0;i<count;i++) {
                const angle=(i-1.5)*.68;
                svg(surface,'circle',{cx:x+16*Math.cos(angle),cy:y+16*Math.sin(angle),r:3.6,
                    fill:'#f6f2e6',stroke:paper,'stroke-width':1.4,'data-companion':i});
            }
        };
        if (trip) {
            journey(surface,trip,true);
        } else {
            const bounds = axis => {
                const values=points.map(p=>p[axis]);
                return [Math.min(...values), Math.max(...values)];
            };
            const [left,right]=bounds('x'), [top,bottom]=bounds('y');
            const sx=Math.min(.62,218/(right-left || 1)), sy=Math.min(.55,74/(bottom-top || 1));
            const open=scene.kind==='landscape' || scene.kind==='street';
            const xy=(x,y)=>open ? [17+x/scene.width*266,7+y/scene.height*110] :
                [150+(x-(left+right)/2)*sx,60+(y-(top+bottom)/2)*sy];
            if(open) {
                const dots=points.map(p=>{const [x,y]=xy(p.x,p.y);return {x,y};});
                terrain(surface,{...scene,points:dots,width:300,height:132},true);
                if(scene.kind==='street') {
                    const line='M'+scene.axis.spine.map(([x,y])=>xy(x,y)).join(' L');
                    path(surface,line,{stroke:'#657762','stroke-width':10});
                    path(surface,line,{stroke:'#172b2d','stroke-width':7});
                }
            }
            for (const link of links) {
                const a=scene.points.get(link.sourceId), b=scene.points.get(link.targetId);
                if (!a || !b) continue;
                const closed=(a.place.id===at && blocked.has(b.place.id)) || (b.place.id===at && blocked.has(a.place.id));
                const via=plan.route(a,b,boatRoute(link));
                const route=scene.kind==='street' && via ? via : [[a.x,a.y],...(via || []),[b.x,b.y]];
                svg(surface,'path',{d:'M'+route.map(([x,y])=>xy(x,y).join(',')).join(' L'),fill:'none',
                    stroke:closed?'#e9a597':boatRoute(link)?'#aed2e9':ink,'stroke-width':3,'stroke-dasharray':closed?'4 4':boatRoute(link)?'5 4':'none'});
            }
            for (const point of points) {
                const [x,y]=xy(point.x,point.y);
                const focus=point.place.id===at;
                const w=Math.max(32,Math.min(96,(point.w||84)*sx-3));
                const h=Math.max(25,Math.min(48,(point.h||60)*sy-3));
                const group=svg(surface,'g',{transform:'translate('+x+' '+y+')',color:ink});
                svg(group,'title',{},point.place.name);
                if(open){
                    if(!focus){
                        svg(group,'circle',{r:12,fill:paper,stroke:ink,'stroke-width':1.4});
                        icon(group,glyphs[point.icon]?point.icon:plan.symbol(point.place),-7,-7,14);
                    }
                    continue;
                }
                svg(group,'rect',{x:-w/2,y:-h/2,width:w,height:h,rx:scene.kind==='building'?0:4,
                    fill:focus?'#405047':paper,stroke:focus?gold:ink,'stroke-width':focus?2:1.25});
                if (!focus) icon(group, glyphs[point.icon]?point.icon:plan.symbol(point.place),-9,-9,18);
            }
            const focus=scene.points.get(at);
            const [x,y]=xy(focus.x,focus.y);
            marker(x,y);
            // Put text in the margins of a narrow north/south plan. In a busy
            // floor plan the gold marker and key keep all doorways legible.
            if(open) {
                const boxes=[];
                for (const point of [focus,...points.filter(p=>p!==focus)]) {
                    const [px,py]=xy(point.x,point.y);
                    const name=point===focus?'You':cut(point.place.name,16);
                    const size=3.65*name.length+3;
                    const mid=Math.max(size+2,Math.min(298-size-2,px));
                    for (const dy of [23,-19]) {
                        const line=py+dy;
                        if (line<12||line>130||boxes.some(b=>Math.abs(b.mid-mid)<b.size+size&&Math.abs(b.line-line)<14)) continue;
                        if (points.some(p=>{const [xx,yy]=xy(p.x,p.y);return Math.abs(xx-mid)<size+12&&Math.abs(yy-line+4)<17;})) continue;
                        label(mid,line,name);
                        boxes.push({mid,size,line});
                        break;
                    }
                }
            } else if (right === left && points.length <= 4) {
                for (const point of points) {
                    const [,row] = xy(point.x,point.y);
                    const me = point === focus;
                    label(me?93:205,row+4,me?'You':cut(point.place.name,13),me?'end':'start');
                }
            } else if (points.length <= 3 && bottom === top) {
                for (const point of points) {
                    const [column,row] = xy(point.x,point.y);
                    label(column,row+39,point===focus?'You':cut(point.place.name,10));
                }
            }
        }
        const caption=el('span',fragment,'world-map-key');
        const party = people.length ? ' · '+people.length+' nearby' : '';
        caption.textContent=trip ? Math.round(100*trip.progress)+'% travelled' + party :
            '◉ You' + party + (blocked.size ? ' · Blocked route' : '');
        host.setAttribute('aria-label', 'Open full map. ' + (trip ? trip.heading : scene.points.get(at).place.name) + party);
        el('span',caption,'','Full map ↗');
        host.replaceChildren(fragment);
        host.hidden=false;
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
                        role:'group','aria-label':scene.kind==='building'?'Connected rooms':scene.kind==='ride'?'Journey':'Known places'});
                    extra={next:0,counts:new Map(),numbers:new Map()};
                    if(scene.kind==='ride'){
                        const trip=live?.trip;
                        const active=place.id===api.currentLocationId;
                        if(active && trip) {
                            journey(surface,trip,false);
                            svg(surface,'text',{x:315,y:42,'text-anchor':'middle',class:'rm-name'},
                                cut(place.name,34)+' · '+(trip.atStop?'Stopped':trip.remaining+' min left'));
                        } else svg(surface,'text',{x:315,y:165,'text-anchor':'middle',class:'rm-name'},cut(place.name,46));
                    }
                    if(scene.kind==='street')terrain(surface,scene);
                    if (scene.kind==='building') svg(surface,'rect',{x:plan.padding,y:plan.padding,
                        width:scene.width-2*plan.padding,height:scene.height-2*plan.padding,fill:'#16171c',stroke:'#ededf0','stroke-width':11});
                    if(scene.kind==='landscape') {
                        terrain(surface,scene,false,id=>focus(id));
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
                        type==='Summer camp'?'Cabins, forest trails and a hidden grotto. Stop 2 includes a swimming cove with a route back to the beach.':
                        type==='Pool'?'Start on the deck. Swim to the lanes and climb out by the ladder. Minutes apply each way.':
                        type==='Sea'?'Follow the coast or swim in the shallows. Return to the same beach.':
                        type==='Rural school'?'School at stop 1, fields at 2 and a village at 4. Choose how to travel the country road.':
                        type==='Lake'?'Swim from the starting bank or walk the shore. A crossing needs its own route.':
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
                const order=['House','Shop','Hospital','Spaceship','Boarding school','Custom','Summer camp','Rural school','Village','City block','Commercial district','Vendor stall','Pub','Bar','Club','Restaurant','Warehouse','Factory','Park','Forest','Woods','Field','Lake','Sea','Pool','Trail','Street','Road','Highway'];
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
                if(place && !place.mapWater && !place.vehicleLine) {
                    const water=el('div',aside,'rm-swim');
                    const select=choices(water,'Water type',[['Pool','Pool'],['Lake','Lake'],['Sea','Sea']]);
                    const hint=place.mapTerrain || plan.terrainOf(byId.get(place.parentLocationId)) || plan.terrainOf(place);
                    select.value=['Sea','Coast'].includes(hint)?'Sea':['Lake','Summer camp'].includes(hint)?'Lake':'Pool';
                    const swim=button(water,'+ Swimming area',()=>{
                        edit((build,from)=>build.swimmingSpot(from,select.value,label.value,Number(minutes.value)));
                    },'Create a swimming area with a way back to this spot.');
                    swim.dataset.add='swim';
                    const summary=el('small',water);
                    const update=()=>{
                        const dest=label.value.trim() || ({Pool:'Pool lanes',Sea:'Sea shallows',Lake:'Lake shallows'})[select.value];
                        summary.textContent=title(place)+' ↔ '+dest+' · '+(minutes.value||'–')+' min each way';
                    };
                    for(const input of [label,select,minutes])input.addEventListener('input',update);
                    update();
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
                    const text = [locked ? (req?.closure || (req?.canUnlock?'Key ready':'Locked')) : req?.closed ? 'Closed' : door ? 'Door' : '',
                        entry.exit?.mode==='swim' ? (entry.to.mapWater?'Swim':'Get out') : '',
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
    root.HordeRoomMap = {create, preview};
})(globalThis);
