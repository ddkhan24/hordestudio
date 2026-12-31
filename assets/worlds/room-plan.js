/* Room plans are ordinary World locations and exits. A symbol describes a use,
 * never a prop, an inventory item or permission to cross a wall. */
(function (root) {
    'use strict';
    const roles = {
        room: ['Room', 'room'], bedroom: ['Bedroom', 'room'], kitchen: ['Kitchen', 'room'],
        bathroom: ['Bathroom', 'room'], lounge: ['Living room', 'room'], hall: ['Hall', 'room'],
        stairs: ['Landing', 'room'], outside: ['Outside', 'outdoor'], building: ['Building', 'building'],
        street: ['Street', 'route'], area: ['Area', 'area'], region: ['Region', 'region']
    };
    const districts=['City block','Commercial district','Village'];
    const terrain=['Park','Forest','Woods','Lake','Sea','Pool','Field','Trail','Road','Street','Highway','Summer camp','Rural school'];
    const natural=(...names)=>[['Trailhead',...names.map(name=>['outside',name,1])]];
    const district=(...entries)=>[['Street',...entries.map(([key,count=1])=>['building',key,count])]];
    const stores={
        Shop:['Shopkeeper','Notebook','Batteries'], 'Vendor stall':['Vendor','Apple','Bread'],
        Pub:['Publican','Cider','Pie'], Bar:['Bartender','Lemonade','Olives'],
        Club:['Host','Entry ticket','Soda'], Restaurant:['Server','Soup','Lunch special']
    };
    const isDistrict=type=>districts.includes(type);
    const isOutdoor=type=>terrain.includes(type);
    const isRoute=type=>['Road','Street','Trail','Highway'].includes(type);
    const defaultMinutes=type=>({Highway:15,Road:8,Street:3,Trail:5,Lake:5,Sea:6,Pool:1,'Summer camp':4,'Rural school':10})[type]||2;
    const districtPart=label=>Object.hasOwn(presets,label)&&!isDistrict(label)&&label!=='Custom'?label:'Shop';
    // [hall name, [room purpose, display name, number of copies], ...]
    // Districts compose these same plans. No district may recursively contain itself.
    const presets = {
        House: [
            ['Hall',['lounge','Living room',1],['kitchen','Kitchen',1],['bathroom','Bathroom',1],['room','Study',1],['room','Dining room',1]],
            ['Landing',['bedroom','Bedroom',2],['bathroom','Bathroom',1]]
        ],
        Shop: [['Shop floor',['room','Stockroom',1],['room','Office',1],['bathroom','Washroom',1]]],
        Hospital: [
            ['Reception',['room','Triage',1],['room','Examination room',2],['room','Pharmacy',1]],
            ['Ward corridor',['bedroom','Patient room',4],['room','Nurses’ station',1],['bathroom','Washroom',1]]
        ],
        Park: [['Footpath',['outside','Clearing',1],['outside','Pond',1],['outside','Playground',1],['outside','Picnic area',1]]],
        Spaceship: [['Main deck',['bedroom','Crew quarters',2]]],
        'Boarding school': [
            ['Main hall',['room','Classroom',3],['room','Library',1],['kitchen','Dining hall',1],['room','Office',1]],
            ['Dormitory hall',['bedroom','Dormitory',4],['bathroom','Showers',2],['lounge','Common room',1]]
        ],
        'City block': [['Street',['building','House',3],['building','Shop',2],['building','Hospital',1],['outside','Park',1]]],
        'Rural school': natural('School gate','Lower field','Country bend','Village green'),
        'Summer camp': natural('Cabin bank','Swimming beach','Old jetty','Stream mouth','Pine cove','Mess porch'),
        Village: district(['House',3],['Shop'],['Pub'],['Park']),
        'Commercial district': district(['Shop',2],['Vendor stall'],['Restaurant'],['Bar'],['Pub'],['Club'],['Factory'],['Warehouse']),
        'Vendor stall': [['Counter',['room','Store cupboard',1]]],
        Restaurant: [['Dining room',['kitchen','Kitchen',1],['room','Pantry',1],['bathroom','Washroom',1]]],
        Pub: [['Taproom',['kitchen','Kitchen',1],['lounge','Snug',1],['room','Cellar',1]]],
        Bar: [['Bar counter',['lounge','Back booth',1],['bathroom','Washroom',1]]],
        Club: [['Lobby',['room','Dance floor',1],['lounge','Lounge',1],['room','Coat check',1]]],
        Factory: [['Assembly floor',['room','Workshop',2],['room','Receiving',1],['room','Office',1]]],
        Warehouse: [['Loading dock',['room','Storage aisle',3],['room','Dispatch',1]]],
        Forest: natural('Moss clearing','Trail fork','Old growth','Creek bank'),
        Woods: natural('Footbridge','Fallen oak','Glade'),
        Field: natural(),
        Pool: natural(),
        Sea: natural('Tide pools','Breakwater','Fishing pier','Headland'),
        Lake: natural('Pebble beach','Reed bed','Far shore','Fishing cove','Boat landing'),
        Trail: natural('Switchback','Stream crossing','Lookout'),
        Street: natural('Corner','Crosswalk','Square'),
        Road: natural('Junction','Bend','Crossroads'),
        Highway: natural('Interchange','Service stop','Off-ramp'),
        Custom: [['Hall',['room','Room',1]]]
    };
    const blueprint = name => presets[name].map(([hall,...rooms])=>({
        hall,rooms:rooms.map(([role,label,count])=>({role,label,count}))
    }));
    function attachments(type) {
        if(type==='Rural school')return [[1,'Boarding school','School'],[2,'Field','Pasture'],[4,'Village','High Street']];
        if(type==='Summer camp')return [[1,'Cabins','Cabin row'],[4,'Nature','Pine woods'],[6,'Dining','Mess hall']];
        return [];
    }
    function attachedPlan(key) {
        if(key==='Cabins')return ['Custom',[{hall:'Boardwalk',rooms:[{role:'bedroom',label:'Cabin',count:4},{role:'bathroom',label:'Wash house',count:1}]}]];
        if(key==='Dining')return ['Custom',[{hall:'Long tables',rooms:[{role:'kitchen',label:'Camp kitchen',count:1}]}]];
        if(key==='Nature')return ['Forest',[{hall:'Path',rooms:['Nature trail','Stream bend','Fern hollow','Cave mouth','Hidden grotto'].map(label=>({role:'outside',label,count:1}))}]];
        return [key,blueprint(key)];
    }
    const swimPresets = {Pool:'Pool lanes',Lake:'Lake shallows',Sea:'Sea shallows','Summer camp':'Swimming cove'};
    function checkBlueprint(type,floors) {
        const outdoors=isDistrict(type)||isOutdoor(type);
        if(!Object.hasOwn(presets,type) || !Array.isArray(floors) || !floors.length || floors.length>(outdoors?1:20))
            throw Error('Choose a valid set of floors.');
        let total=outdoors?0:1;
        if(Object.hasOwn(swimPresets,type)) total++;
        for(const f of floors) {
            if(!f.hall?.trim()) throw Error('Name each hall or path.');
            let count=0;
            total++;
            for(const r of f.rooms) {
                if(!Object.hasOwn(roles,r.role) || !r.label?.trim())throw Error('Give each room a name and purpose.');
                if(!Number.isInteger(r.count) || r.count<1 || r.count>20)throw Error('Use between 1 and 20 copies.');
                count+=r.count;
                if(isDistrict(type)){
                    const template = districtPart(r.label);
                    total+=checkBlueprint(template,blueprint(template))*r.count;
                }else total+=r.count;
            }
            for(const [index,key] of attachments(type)) {
                if(index>count) throw Error('Keep at least '+index+' landmarks for this plan.');
                total+=checkBlueprint(...attachedPlan(key));
            }
            if(count>20)throw Error('Use up to 20 rooms per floor. Add a floor for more space.');
        }
        return total;
    }

    function symbol(place) {
        const type = String(place.roomType || '').trim().toLowerCase();
        if (Object.hasOwn(roles, type)) return type;
        const name = (type || String(place.name || '')).replace(/\s+\d+$/, '');
        if (/\b(bedroom|dormitory|bedchamber|bunks?|sleeping quarters|sleep pod)\b/i.test(name)) return 'bedroom';
        if (/\b(kitchen|galley|mess hall|dining room)\b/i.test(name)) return 'kitchen';
        if (/\b(bathroom|washroom|showers?|lavatory)\b/i.test(name)) return 'bathroom';
        if (/\b(living room|lounge|common room)\b/i.test(name)) return 'lounge';
        if (/\b(stairs?|staircase|landing)\b/i.test(name)) return 'stairs';
        if (/\b(hall|hallway|corridor)\b/i.test(name)) return 'hall';
        return ({outdoor:'outside',route:'street',building:'building',region:'region',area:'area'})[place.mapType] || 'room';
    }

    // Edits are applied by the editor as a single history step. Always use the
    // standard connection factory on isolated endpoints so it cannot overwrite
    // an existing exit, then pair the physical doors in the full draft.
    // Stable, editable sensory details. Never imply an exit, a usable prop or a resident.
    function firstImpression(place) {
        const options = {
            bedroom:['The air is still and close.','A band of softer colour runs along one wall.'],
            bathroom:['The air smells faintly of soap.','Even a quiet breath sounds loud here.'],
            kitchen:['A trace of toasted spice hangs in the air.','The smell of a recent meal lingers here.'],
            lounge:['The floor is worn smooth in the middle.','Voices carry softly across the room.'],
            stairs:['Footsteps echo between the levels.'],
            hall:['A low echo follows each step.','The light fades towards the far end.'],
            outside:['A gust brushes the back of your neck.','A faint ripple passes through the air.','The ground feels uneven underfoot.'],
            building:['The light changes abruptly at the threshold.','Signs of wear cluster around the entrance.'],
            street:['The surface is smoother along the centre line.'],
            room:['There is a patch of wear just past the threshold.','A faint hum is louder near the wall.','Sounds here have a short, sharp echo.']
        };
        const choices=options[place.roomType] || options.room;
        const seed=Array.from(place.name).reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0);
        return choices[seed%choices.length];
    }
    function builder(world, ports) {
        const places = world.locations;
        const names = new Set(places.map(p => String(p.name || '').trim().toLowerCase()));
        const byId = new Map(places.map(p => [p.id, p]));
        function make(role, name, parent, floor, region) {
            if (places.length >= 2000) throw Error('This World has reached its limit of 2,000 places.');
            if (!Object.hasOwn(roles, role)) throw Error('Choose a room type.');
            const base = String(name || '').trim().slice(0,110) || roles[role][0];
            let label = base, i = 1;
            while (names.has(label.toLowerCase())) label = base + ' ' + (++i);
            names.add(label.toLowerCase());
            const place = ports.createWorldLocationRecord(world, region || parent?.regionId || '', parent?.id || '', roles[role][1]);
            Object.assign(place, { name: label, roomType: role, mapFloor: String(floor ?? ''),
                explicitAccessOnly: true });
            if (!place.description) place.description=firstImpression(place);
            places.push(place);
            byId.set(place.id, place);
            return place;
        }
        function join(from, to, kind = 'door', minutes = 1, key = '', service = {}) {
            if (!from || !to || from === to || !byId.has(from.id) || !byId.has(to.id)) throw Error('Choose two different places.');
            if (!Number.isInteger(minutes) || minutes < 1 || minutes > 100000) throw Error('Enter a whole travel time between 1 and 100,000 minutes.');
            if (key && kind !== 'door') throw Error('Only a door can require a key.');
            for (const [a,b] of [[from,to],[to,from]]) {
                if (a.exits?.length >= 500) throw Error(a.name + ' has too many exits.');
                if (a.exits?.some(exit => {
                    const ref = String(ports.getExitTargetName(exit)).toLowerCase();
                    return ref === b.id.toLowerCase() || ref === (b.name || '').trim().toLowerCase();
                })) throw Error('Already connected. Use Layout to change the existing route.');
            }
            const a = { id: from.id, name: from.name, exits: [] }, b = { id: to.id, name: to.name, exits: [] };
            ports.upsertWorldTravelConnection({locations:[a, b]}, a, b,
                {mode:['door','passage','stairs'].includes(kind)?'walk':kind, travelTime:minutes, routeName:kind === 'stairs' ? 'Stairs' : service.routeName || ''});
            const entries = [[from,a],[to,b]].map(([place,copy]) => {
                const exit = copy.exits[0];
                if (!exit) throw Error('The route could not be created.');
                if(service.fare && root.HordeWorldTransport?.mode(exit))exit.fare={...service.fare};
                if(kind==='stairs'){
                    const dest=place===from?to:from;
                    exit.direction=Number(dest.mapFloor)>Number(place.mapFloor)?'up':'down';
                    exit.text=exit.direction+' to '+dest.name;
                }
                const index = (place.exits ||= []).push(exit) - 1;
                return {from:place, exit, index};
            });
            root.HordeMapEditor.setConnectionLock(world, {entries},
                {lockable:kind === 'door', locked:!!key, key});
        }
        function add(from, role, label, link = {}) {
            const inside = from && ['building','area','region','route','outdoor'].includes(from.mapType)
                && !['building','area','region','route','outdoor'].includes(roles[role][1]);
            const parent = inside || (from && (['area','region'].includes(from.mapType)||from.mapTerrain)) ? from : byId.get(from?.parentLocationId);
            let floor = from?.mapFloor;
            if (role === 'stairs') floor = (Number(floor) || 0) + (link.down ? -1 : 1);
            const room = make(role, label, role==='building' && isStreet(from) ? from : parent, floor, from?.regionId);
            if (from) {
                const kind=role==='stairs'?'stairs':(role==='street'||role==='outside')&&link.kind==='door'&&!link.key?'passage':link.kind;
                join(from,room,kind,link.minutes,role==='stairs'?'':link.key,role==='stairs'?{}:link);
            }
            return room;
        }
        function house(from, name, parent) {
            const lobby = make('building', name || 'House', parent, '', from?.regionId);
            if (from) join(from, lobby);
            const hall = add(lobby, 'hall', '', {kind:'passage'});
            add(hall,'bedroom');
            add(hall,'kitchen');
            add(hall,'bathroom');
            return hall;
        }
        function kit(from, kind, name) {
            // A street connects to entrances. Never quietly add a way out
            // through a bedroom or any other interior wall.
            const anchor = byId.get(from?.parentLocationId);
            const origin = anchor?.mapType === 'building' ? anchor : from;
            if (kind === 'house') {
                const street = byId.get(origin?.parentLocationId);
                const front = origin?.mapType === 'building' && street?.mapType === 'route' ? street : origin;
                return house(front, name, front?.mapType === 'route' ? front : byId.get(front?.parentLocationId));
            }
            const road = make('street', name, byId.get(origin?.parentLocationId), '', origin?.regionId);
            if (origin) join(origin, road, 'passage');
            if(origin?.mapType==='building'&&!origin.parentLocationId)Object.assign(origin,{parentLocationId:road.id,explicitAccessOnly:true});
            house(road, '', road);
            house(road, '', road);
            return road;
        }
        function wrap(entry, role, label) {
            if (!entry) throw Error('Select the entrance first.');
            const group = make(role, label, byId.get(entry.parentLocationId), '', entry.regionId);
            const siblings = places.filter(p => p !== group && (p.parentLocationId || '') === (entry.parentLocationId || '')
                && (p.regionId || '') === (entry.regionId || ''));
            // Only group the connected component of the chosen entrance.
            const ids = new Set(siblings.map(p => p.id));
            const links = root.HordeMapEditor.connections({locations:siblings});
            const neighbors = adjacency(links);
            const included = new Set([entry.id]);
            for (const id of included) for (const peer of neighbors.get(id) || []) if (ids.has(peer)) included.add(peer);
            for (const id of included) Object.assign(byId.get(id), {parentLocationId:group.id, explicitAccessOnly:true});
            join(group, entry, role === 'building' ? 'door' : 'passage');
            return group;
        }
        function entrance(place) {
            let current=place;
            const seen=new Set();
            while(current && !seen.has(current.id)) {
                if(isStreet(current)||current.mapTerrain||current.mapType==='outdoor')return current;
                seen.add(current.id);
                const parent=byId.get(current.parentLocationId);
                if(!parent)break;
                current=parent;
            }
            return byId.get(place?.parentLocationId)?.mapType==='building'?byId.get(place.parentLocationId):place;
        }
        // A swimming area has one real entry and return. It never connects other banks by proximity.
        function swimmingSpot(from, kind, label, minutes=1) {
            if (!from || from.mapWater || from.vehicleLine || !['Lake','Pool','Sea'].includes(kind))
                throw Error('Choose a deck, beach or shore first.');
            const parent=from.mapTerrain || ['area','region','building'].includes(from.mapType) ? from : byId.get(from.parentLocationId);
            const spot=make('outside',String(label||'').trim() || swimPresets[kind],parent,from.mapFloor,from.regionId);
            spot.mapWater=kind;
            spot.mapGlyph='swimmer';
            spot.description=kind==='Pool' ? 'Lane ropes bob beside you. A ladder leads back to the deck.'
                : kind==='Sea' ? 'A swell lifts you. Beyond the surf the tide line gleams on the beach.'
                : 'The water gets cooler below the surface. Small waves lap against the bank.';
            join(from,spot,'swim',minutes);
            return spot;
        }
        function construct(from,type,label,floors,options={}) {
            const count=checkBlueprint(type,floors);
            const blank=from && world.locations.length===1 && from.name==='The Void' && !from.exits?.length
                && from.description==='A blank canvas waiting for your creation.' && !world.entities?.length;
            if (places.length+count-(blank?1:0)>2000) throw Error('This would exceed 2,000 places. Reduce room or floor counts.');
            const anchor = blank?null:entrance(from);
            const park=isOutdoor(type), block=isDistrict(type);
            const rootRole=block?'street':park?'outside':'building';
            const name=String(label || '').trim() || (block?'Main Street':type);
            const parent=anchor && (isStreet(anchor) || anchor.mapTerrain || ['area','region','outdoor'].includes(anchor.mapType)) ? anchor:byId.get(anchor?.parentLocationId);
            const door=blank ? from : make(rootRole,name,parent,'',anchor?.regionId);
            if (blank) {
                names.delete(from.name.toLowerCase());
                names.add(name.toLowerCase());
                Object.assign(door,{roomType:rootRole,name,mapType:roles[rootRole][1],description:'',explicitAccessOnly:true});
            }
            if (!door.description) door.description=firstImpression(door);
            if(anchor)join(anchor,door,block||park?'passage':'door',options.connectionMinutes ?? 1);
            if(block) {
                if (anchor?.mapType==='building' && !anchor.parentLocationId) {
                    anchor.parentLocationId=door.id;
                    anchor.explicitAccessOnly=true;
                }
                for(const r of floors[0].rooms)for(let i=0;i<r.count;i++) {
                    const preset=districtPart(r.label);
                    construct(door,preset,r.label,blueprint(preset),{staff:options.staff});
                }
                return door;
            }
            if(park) {
                door.mapTerrain=type;
                door.description=({
                    Lake:'A low bank of smooth pebbles slopes into the lake. A footpath follows the shore.',
                    Sea:'Waves leave a lace of foam on the sand. A path runs along the coast.',
                    Pool:'The deck tiles are warm underfoot. A ladder leads down between the lane ropes.',
                    Forest:'A trail leads away from the verge, winding between the trees.'
                })[type] || door.description || firstImpression(door);
                const stops=[door];
                const minutes=options.minutes ?? defaultMinutes(type);
                const mode=options.mode || (type==='Highway'?'car':type==='Rural school'?'bus':'walk');
                for(const r of floors[0].rooms)for(let i=0;i<r.count;i++){
                    const p=make('outside',r.label,door,'',door.regionId);
                    if(['Lake','Summer camp','Sea'].includes(type))
                        p.mapGlyph=/jetty|pier|boat landing/i.test(p.name)?'pier':'outside';
                    if(isRoute(type))p.mapGlyph=type==='Trail'?'outside':'street';
                    const prior=stops.at(-1);
                    join(prior,p,mode==='walk'?'passage':mode,minutes,'',options);
                    stops.push(p);
                }
                if(['Lake','Summer camp','Park','Field'].includes(type)&&stops.length>2)join(stops.at(-1),door,mode==='walk'?'passage':mode,minutes,'',options);
                if(Object.hasOwn(swimPresets,type)) {
                    const camp=type==='Summer camp';
                    swimmingSpot(camp?stops[2]:door,camp?'Lake':type,swimPresets[type],type==='Pool'?minutes:1);
                }
                for(const [n,key,name] of attachments(type)){
                    const [child,blue]=attachedPlan(key);
                    const p=construct(stops[n],child,name,blue,{staff:options.staff});
                    stops[n].mapGlyph=key==='Nature'?'forest':key==='Field'?'field':key==='Village'?'street':'building';
                    if(key==='Nature'){
                        const [,stream,fern,mouth,grotto]=places.filter(r=>r.parentLocationId===p.id);
                        // A second path loops back to camp. Exploration of the cave is optional.
                        join(fern,stops[5],'passage',6);
                        grotto.hidden=true;
                        grotto.discoveryFrom=mouth.id;
                        stream.description='A narrow stream crosses the trail between exposed roots.';
                        mouth.description='A draught stirs the ferns at the back of the cave. Search here to find a way through.';
                    }
                }
                return door;
            }
            let first, last=door;
            for(const [index,f] of floors.entries()){
                const hall=make(index?'stairs':'hall',f.hall,door,index,door.regionId);
                if(!index)first=hall;
                join(last,hall,index?'stairs':'passage');
                last=hall;
                for(const r of f.rooms)for(let i=0;i<r.count;i++){
                    const p=make(r.role,r.label,door,index,door.regionId);
                    join(hall,p,'door');
                }
            }
            if(options.staff!==false && Object.hasOwn(stores,type)) {
                const [role,...wares]=stores[type];
                first.shop=wares.map((item,i)=>({item,price:2+i*3,quantity:8,maxQuantity:8,regenPerTurn:0}));
                first.staffedCounter=true;
                const entities=world.entities ||= [];
                if(entities.length>=5000)throw Error('No room for another vendor. Turn off staffed counters.');
                let id='vendor_'+first.id, suffix=0;
                while(entities.some(e=>e.id===id))id='vendor_'+first.id+'_'+(++suffix);
                entities.push({id,type:'npc',name:(role+' · '+door.name).slice(0,100),startLocation:first.id,homeLocation:first.id,
                    vendorFor:first.id,playerDescription:'The '+role.toLowerCase()+' behind the counter.',
                    description:'Works at '+door.name+'. Knows the stock and the regulars.',
                    schedule:[{time:'00:00',locationId:first.id,activity:'Serving customers'}]});
            }
            return first;
        }

        return {make, join, add, kit, wrap, construct, entrance, swimmingSpot};
    }

    function adjacency(links) {
        const adjacent = new Map();
        for (const {sourceId:a, targetId:b} of links) {
            if (!adjacent.has(a)) adjacent.set(a,new Set());
            if (!adjacent.has(b)) adjacent.set(b,new Set());
            adjacent.get(a).add(b);
            adjacent.get(b).add(a);
        }
        return adjacent;
    }
    const floorOf = p => String(p?.mapFloor || '0').trim() || '0';
    const floorName = value => value === '0' ? 'Ground' : /^-?\d+$/.test(value) ? 'Level '+value : value;
    const isStreet = p => !!p && (p.mapType === 'route' || symbol(p) === 'street');
    const roleWeight = p => ({bathroom:.75, hall:1, lounge:1.4, building:1.2, kitchen:1.1})[symbol(p)] || 1;
    const padding = 32;
    function rect(points,place,x,y,w,h,type='room') {
        const box={place,x:x+w/2,y:y+h/2,w,h,type};
        if(place.mapWater)box.icon='swimmer';
        points.set(place.id,box);
        return box;
    }
    // In each row, allocate frontage by use, then partition the depth for
    // rooms attached to rooms. A bedroom with an en suite keeps its own hall
    // door. Adjacency on the drawing alone never cuts an opening.
    function partition(points,branch,x,y,w,h,side) {
        const [p,...rest]=branch;
        const depth = Math.min(h,rest.length ? Math.max(110,h/(1+Math.ceil(rest.length/2))) : h);
        rect(points,p,x,side>0?y:y+h-depth,w,depth);
        if (!rest.length) return;
        const count = Math.min(2,rest.length);
        for(let i=0;i<count;i++) {
            partition(points,rest.filter((_,j)=>j%count===i),x+i*w/count,side>0?y+depth:y,w/count,h-depth,side);
        }
    }
    function floorPlan(rooms,adj,byId,base,group,levels,level) {
        const points = new Map();
        const adjacent = id => adj.get(id) || new Set();
        const order = p => (['hall','stairs'].includes(symbol(p)) ? 1000 : 0)+adjacent(p.id).size;
        const hall = rooms.reduce((a,p)=>order(p)>order(a)?p:a,rooms[0]);
        const branches = rooms.filter(p=>p!==hall && adjacent(hall.id).has(p.id)).map(p=>[p]);
        const pending = rooms.filter(p=>p!==hall && !adjacent(hall.id).has(p.id));
        // Attach deeper rooms to the frontage reached through their actual exit.
        while(pending.length){
            const i=pending.findIndex(p=>branches.some(b=>b.some(q=>adjacent(p.id).has(q.id))));
            if(i<0) { branches.push(...pending.map(p=>[p])); break; }
            const p=pending.splice(i,1)[0];
            branches.find(b=>b.some(q=>adjacent(p.id).has(q.id))).push(p);
        }
        // Long routes and richly connected floor plans need a bounded
        // subdivision depth. Show excess peers as separate frontages.
        for(const b of branches) if(b.length>3) branches.push(b.splice(3));
        const bands=[[],[]], sizes=[0,0];
        for(const b of branches) {
            const index=sizes[0]<=sizes[1]?0:1;
            const weight=b.length>2?1.95:roleWeight(b[0]);
            bands[index].push({branch:b,weight});
            sizes[index]+=weight;
        }
        const depths = bands.map(row=>row.length?Math.max(...row.map(({branch})=>Math.ceil(Math.log2(1+branch.length))))*132:0);
        const hasLevels = levels.length>1;
        const span = Math.max(320, Math.round(184*Math.max(...sizes)),hasLevels?Math.min(base,7)*184:0);
        const hallHeight = branches.length?94:164;
        const middle = padding+depths[0];
        const axis = rect(points,hall,padding,middle,span,hallHeight,branches.length?'hall':'room');
        for(const [index,row] of bands.entries()) {
            let left=padding;
            for(const {branch,weight} of row) {
                const w=weight*span/sizes[index];
                partition(points,branch,left,index?middle+hallHeight:padding,w,depths[index],index?1:-1);
                left+=w;
            }
        }
        const stairs = [];
        for(const p of rooms) for(const id of adjacent(p.id)){
            const to=byId.get(id);
            if (to && levels.includes(floorOf(to)) && floorOf(to)!==level
                && (!group || to.parentLocationId===group.id || to===group)) {
                stairs.push({from:p,to,up:levels.indexOf(floorOf(to))>levels.indexOf(level)});
            }
        }
        const shaft = stairs.length ? 94 : 0;
        const height=depths[0]+depths[1]+hallHeight;
        if (shaft) {
            // Put a stair core on the same side of every landing.
            for (const p of points.values()) if(p!==axis && Math.abs(p.x+p.w/2-(padding+span))<.01) {
                p.w+=shaft; p.x+=shaft/2;
            }
        }
        return {kind:'building', points, stairs, axis, shaft, group, levels, level,
            width:span+shaft+padding*2,height:height+padding*2};
    }
    // The road is one walkable place. Each pair of lots extends the same
    // curved frontage. Buildings have addresses and distinct physical doors.
    function streetPlan(road,others,group) {
        const points=new Map();
        const pairs=Math.max(2,Math.ceil(others.length/2));
        const bend=Math.min(100,Math.max(-100,Number(road.mapBend ?? 60)||0));
        const span=pairs*212, amplitude=bend*.9, mid=238+Math.abs(amplitude);
        const street=rect(points,road,padding,mid-38,span,76,'street');
        const yAt=x=>mid+amplitude*Math.sin(2*Math.PI*(x-padding)/span);
        street.yAt=yAt;
        street.spine=Array.from({length:Math.ceil(span/4)+1},(_,i)=>{
            const x=padding+i*span/Math.ceil(span/4);
            return [x,yAt(x)];
        });
        for(const [i,p] of others.entries()){
            const side=i%2===0?-1:1;
            const x=padding+(Math.floor(i/2)+.5)*span/pairs;
            const w=164+(i%3)*10, h=128+(i%2)*12;
            const y=yAt(x);
            const range = street.spine.filter(([px])=>Math.abs(px-x)<=w/2+2).map(([,py])=>py);
            const verge = side===1 ? Math.max(...range): Math.min(...range);
            const cy=verge+side*(72+h/2);
            const box=rect(points,p,x-w/2,cy-h/2,w,h,'lot');
            box.drive = [[x,cy-side*h/2],[x,y+side*28]];
            box.side=side;
        }
        return {kind:'street',terrain:terrainOf(road)||'City',points,axis:street,bend,group:group||road,levels:[],width:span+2*padding,height:mid*2};
    }
    // Resolve visual terrain only from known geography. Never use private prose,
    // plot tags or inaccessible neighbours to infer a map. A visual override
    // cannot make a parent traversable or change the room builder hierarchy.
    const terrainChoices = ['Field','Forest','Lake','Sea','Pool','Marsh','Coast','Hills','Desert','Village','City','Plain'];
    function terrainOf(place) {
        if (!place) return '';
        const override = place.visuals?.terrain;
        if (terrainChoices.includes(override)) return override;
        if (terrain.includes(place.mapTerrain)) return place.mapTerrain;
        if (['Lake','Sea','Pool'].includes(place.mapWater)) return place.mapWater;
        if (place.mapType === 'room') return '';
        const name = String(place.name || '').replace(/[_-]/g,' ');
        if (/\b(marsh|marshes|swamp|wetlands?|bog|fen|bayou|reed bed|causeway)\b/i.test(name)) return 'Marsh';
        if (/\b(lake|lakeside|pond|reservoir|loch|lagoon)\b/i.test(name)) return 'Lake';
        if (/\b(coast|coastal|shore|beach|dock|bay|sea|ocean|island|pier|port|harbou?r|wharf|river|canal|jetty|marina)\b/i.test(name)) return 'Coast';
        if (/\b(desert|dunes?|mesa|oasis|wasteland)\b/i.test(name)) return 'Desert';
        if (/\b(mountains?|ridge|hills?|hillside|peak|plateau|cliffs?|valley|ravine)\b/i.test(name)) return 'Hills';
        if (/\b(forest|grove|woods|woodland|glade|pines?|trail|clearing|park|campground)\b/i.test(name)) return 'Forest';
        if (/\b(meadow|farm|grassland|field|fields|orchard|pasture|garden|country|countryside)\b/i.test(name)) return 'Field';
        if (/\b(village|hamlet|village green|town square)\b/i.test(name)) return 'Village';
        if (/\b(city|district|downtown|avenue|metro|plaza|boulevard|alley|crosswalk)\b/i.test(name)) return 'City';
        return '';
    }
    function scenery(group,places) {
        const terrain = terrainOf(group);
        if (terrain) return terrain;
        // Stable for the same set of known places regardless of the selection.
        const hints = new Set(places.map(terrainOf));
        return ['Pool','Sea','Marsh','Lake','Coast','Hills','Desert','Forest','Village','City','Field']
            .find(kind=>hints.has(kind)) || 'Field';
    }
    function landmark(place) {
        if (place.mapWater) return 'swimmer';
        if (place.mapGlyph) return place.mapGlyph;
        if (place.mapType === 'building') return 'building';
        const terrain = terrainOf(place);
        if (['Lake','Coast','Marsh','Sea','Pool'].includes(terrain)) return 'lake';
        if (['Forest','Woods','Park','Trail'].includes(terrain)) return 'forest';
        if (['City','Village'].includes(terrain)) return 'village';
        if (['Field','Hills','Desert'].includes(terrain)) return 'field';
        return symbol(place);
    }


    function landscape(group, places, adj) {
        const points=new Map(), terrain=scenery(group, places);
        const coastal=['Coast','Sea','Marsh'].includes(terrain);
        const linear=coastal || isRoute(terrain)||['Rural school','Woods','Forest'].includes(terrain);
        const lake=['Lake','Summer camp','Pool'].includes(terrain);
        const water=places.filter(p=>p.mapWater);
        const land=places.filter(p=>!p.mapWater);
        const n=land.length;
        const width=Math.max(linear?Math.max(460,n*211+40):Math.max(700,n*83+240),
            (water.length-1)* (coastal?210:410) + 400);
        const height=linear?(coastal && water.length ? 478:418):Math.max(438,n*49+178);
        const separate=!!water.length && !lake && !coastal;
        for(const [i,p] of land.entries()){
            const angle=Math.PI+2*Math.PI*i/n;
            const x=n===1&&!lake?width/2:linear?112+i*(width-224)/(n-1):width/2+(width/2-115)*Math.cos(angle);
            const y=coastal?height*.325+49*Math.sin(i*2.2-.8):
                n===1?height/2:linear?height/2+98*Math.sin(i*2.2-.8):height/2+(height/2-70)*Math.sin(angle);
            const box=rect(points,p,x-90,y-46,180,92,'landmark');
            box.linear=linear;
            box.icon=landmark(p);
            if(lake)box.shore={angle,center:[width/2,height/2],n};
        }
        // Keep dry landmarks in their original order. Paths to the water are
        // straight, while the ring between adjacent banks follows the shore.
        const bank=p=>points.get([...(adj.get(p.id)||[])].find(id=>points.has(id)));
        water.sort((a,b)=>(bank(a)?.x||0)-(bank(b)?.x||0));
        for(const [i,p] of water.entries()) {
            const entry=bank(p);
            const angle=entry?.shore?.angle;
            const offset=water.length===1 && angle!=null && terrain!=='Pool';
            const x=water.length===1 && coastal && entry ? entry.x :
                width/2+(i-(water.length-1)/2)*200+(offset ? .068*width*Math.cos(angle):0);
            const y=separate ? height+72 : coastal ? height*.79 : height/2+(offset ? .064*height*Math.sin(angle):0);
            const box=rect(points,p,x-90,y-46,180,92,'landmark');
            box.icon='swimmer';
        }
        return {kind:'landscape',group,terrain,points,levels:[],width,height:height+(separate?162:0),lake,linear};
    }
    function layout(places, links, start, limit = 24, outside = false) {
        const byId=new Map(places.map(p=>[p.id,p]));
        const focus=byId.get(start)||places[0];
        if(!focus) return {points:new Map(),levels:[],width:0,height:0};
        const adj=adjacency(links);
        const parent=byId.get(focus.parentLocationId);
        const inside=places.some(p=>p.parentLocationId===focus.id);
        const group=inside&&!outside?focus:parent;
        const local=places.filter(p=>group ? p===group || p.parentLocationId===group.id : !byId.has(p.parentLocationId));
        if (!local.includes(focus)) local.push(focus);
        const level=floorOf(focus);
        const floors=new Map();
        for(const p of local) {
            const key=floorOf(p);
            if(!floors.has(key)) floors.set(key,[]);
            floors.get(key).push(p);
        }
        const levels=[...floors.keys()].sort((a,b)=>Number.isFinite(Number(a)) && Number.isFinite(Number(b))
            ? Number(a)-Number(b) : a.localeCompare(b,undefined,{numeric:true}));
        const rooms=floors.get(level)||[focus];
        const nearby=adj.get(focus.id)||new Set();
        if(focus.vehicleLine)return {kind:'ride',points:new Map(),levels:[],group:focus,width:630,height:350};
        if(group?.mapTerrain) {
            const priority=new Set([focus.id,...nearby,group.id]);
            const first=local.filter(p=>priority.has(p.id));
            const chosen=new Set([focus,...first,...local]);
            const visible=new Set([...chosen].slice(0,limit));
            return landscape(group,local.filter(p=>visible.has(p)),adj);
        }
        const street = isStreet(group) ? group : isStreet(focus) ? focus :
            rooms.find(p=>isStreet(p) && nearby.has(p.id) && (!group || group.mapType==='outdoor'));
        if(street) {
            const lots=adj.get(street.id)||new Set();
            const front=places.filter(p=>p!==street && lots.has(p.id) && floorOf(p)===level);
            if(focus!==street && !front.includes(focus)) front.push(focus);
            const selected=front.slice(0,limit-1);
            if(focus!==street && !selected.includes(focus)) selected[selected.length-1]=focus;
            return streetPlan(street,selected,group || street);
        }
        // On large or flat legacy maps choose a connected local slice. Keep
        // distant places reachable via search and the list of real exits.
        const ids=new Set(rooms.map(p=>p.id));
        const included=new Set([focus.id]);
        for(const id of included) {
            if(included.size>=limit) break;
            for(const other of adj.get(id)||[]) {
                if(included.size>=limit) break;
                if(ids.has(other)) included.add(other);
            }
        }
        if(group && rooms.length<=limit) rooms.forEach(p=>included.add(p.id));
        const visible=rooms.filter(p=>included.has(p.id));
        const interiors = group && (group.mapType === 'building' || rooms.some(p=>p.mapType==='room' && p.parentLocationId));
        const outdoors = p => ['outdoor','region','transit'].includes(p?.mapType) ||
            (p?.mapType !== 'room' && p?.mapType !== 'building' && (p?.mapType==='area' || !!terrainOf(p)));
        if (!interiors && levels.length <= 1 && (outdoors(group) || visible.some(outdoors)) &&
            (group || !visible.some(p=>p.mapType==='room' && !p.vehicleLine)))
            return landscape(group,visible,adj);
        const base=Math.ceil((Math.max(...[...floors.values()].map(f=>f.length))-1)/2);
        return floorPlan(visible,adj,byId,base,group,levels,level);
    }
    // Shared edges are candidates for an opening, never proof of one.
    function threshold(a,b) {
        for(const horizontal of [true,false]){
            const [x,y,w,h]=horizontal?['x','y','w','h']:['y','x','h','w'];
            const distance=b[y]-a[y];
            if(Math.abs(Math.abs(distance)-(a[h]+b[h])/2)>.1)continue;
            const lo=Math.max(a[x]-a[w]/2,b[x]-b[w]/2);
            const hi=Math.min(a[x]+a[w]/2,b[x]+b[w]/2);
            if(hi-lo<36)continue;
            const mid=(lo+hi)/2;
            const edge=a[y]+Math.sign(distance)*a[h]/2;
            return {x:horizontal?mid:edge,y:horizontal?edge:mid,horizontal,sign:Math.sign(distance)};
        }
        return null;
    }
    function route(a,b,crossing=false) {
        if(a.type==='landmark'&&b.type==='landmark'){
            const start=a.shore?.angle, last=b.shore?.angle;
            const angle=(last-start+3*Math.PI)%(2*Math.PI)-Math.PI;
            return Array.from({length:31},(_,i)=>{
                const t=i/30;
                if(crossing && a.shore && b.shore) {
                    // Bow a boat crossing around the central swimming marker.
                    // Stable endpoint ordering keeps both directions on the same curve.
                    const [cx,cy]=a.shore.center;
                    const dx=b.x-a.x,dy=b.y-a.y;
                    const distance=Math.hypot(dx,dy)||1;
                    const side=(dx*(a.y-cy)-dy*(a.x-cx))/distance;
                    const sign=Math.abs(side)<1 ? (a.place.id<b.place.id?1:-1) : -Math.sign(side);
                    const bow=sign*Math.min(.25*distance,Math.max(80,Math.abs(side)))*Math.sin(Math.PI*t);
                    return [a.x+t*dx-bow*dy/distance,a.y+t*dy+bow*dx/distance];
                }
                if(a.shore && b.shore && a.shore.n>1 && Math.abs(angle)<=2*Math.PI/a.shore.n+.0001) {
                    const [x,y]=a.shore.center;
                    return [x+(x-115)*Math.cos(start+t*angle),y+(y-70)*Math.sin(start+t*angle)];
                }
                const u=a.linear?t*t*(3-2*t):t;
                return [a.x+t*(b.x-a.x),a.y+u*(b.y-a.y)];
            });
        }
        const lot=a.type==='street'?b:b.type==='street'?a:null;
        if(lot?.drive) return a===lot?lot.drive:lot.drive.slice().reverse();
        const edge=threshold(a,b);
        if(!edge) return null;
        const dx=edge.horizontal?0:edge.sign;
        const dy=edge.horizontal?edge.sign:0;
        return [[edge.x-dx*35,edge.y-dy*35],[edge.x+dx*35,edge.y+dy*35]];
    }

    function actorMark(person, state, minute) {
        if (!state) return null;
        const trip = state.journey;
        if (!trip) return state.location ? {id:person.id,name:person.name,at:state.location} : null;
        const k = Number(trip.progressIndex) || 0;
        const at = trip.path?.[k] || trip.originId, to = trip.path?.[k+1] || trip.destinationId;
        const start = Number(trip.segmentStartMinute ?? trip.departureMinute);
        const span = Number(trip.legTravelMinutes?.[k] ?? (trip.arrivalMinute-start));
        return {id:person.id, name:person.name, at, to,
            progress:span > 0 && Number.isFinite(start) ? Math.max(0,Math.min(1,(minute-start)/span)) : 0};
    }
    root.HordeRoomPlan = { roles, terrainOf, terrainChoices, symbol, builder, presets, stores, isDistrict, isOutdoor, isRoute, defaultMinutes, blueprint, checkBlueprint, layout, threshold, route, actorMark, floorOf, floorName, padding };
    if (typeof module !== 'undefined') module.exports = root.HordeRoomPlan;
})(globalThis);
