/* Starting pressures, not scripts. Sharing the deciding object, moving it
 * somewhere else or taking it out of play are all valid outcomes. */
(function (root) {
'use strict';

const newcomer = (id, name, playerLabel, persona, goal, schedule) => ({
    id, type: 'npc', name, playerLabel, playerDescription: playerLabel,
    persona, goal, goalAutonomy: 'medium', schedule: schedule.map(([time, locationId, activity]) =>
        ({ time, locationId, activity }))
});
const rival = (id, drive, purpose, surface) => ({ id, drive, purpose, surface });
const worlds = {
    heron_lake_water_rules: {
        room: 'loc_1798737181675_udocsj', key:'hl_tag', item:'Brass Number Tag',
        detail:'A little brass tag stamped 17, the wire loop freshly snipped.',
        bids:[rival('hl_sal',75,'check the tag against the empty trophy case','Maintenance Tray'),
              rival('hl_mo',68,'match the number to an unclaimed sports bag','Lost Property Box')],
        cast:[newcomer('hl_mo','Mo Reed','a porter with a split eyebrow',
            'Gives the time of day to the minute. Never says somebody stole something.',
            'Get the lost property back before the last bus.',
            [['14:00','loc_1798737181675_udocsj','sorting bags'],['16:10','loc_1798737181675_456inr','filing lost property']])],
        ties:[['hl_sal','hl_mo',26,'gate duty','They take turns covering wet afternoons.'],
            ['hl_jon','lake_local',31,'winter swimmers','They once towed a buoy ashore in a gale.'],
            ['vendor_loc_1798737181676_n2z0b6','vendor_loc_1798737181676_uxgai9',-8,'neighbours','Both claim the alley delivery slot.'],
            ['hl_sal','hl_jon',14,'relay alumni','They swam the last leg on different teams.']]
    },
    world_stillwater_last_summer_2006: {
        room:'sw_arrivals', key:'sw_register', item:'Carbon Copy',
        detail:'The blue impression of a cabin list. One name has been rubbed out.',
        bids:[rival('sw_npc_leah',76,'challenge a cabin change before roll call','Appeals Tray'),
              rival('sw_npc_priya',69,'compare the missing name with the bus list','Check-in Folder')],
        ties:[['sw_npc_leah','sw_npc_priya',15,'bus neighbours','They saved each other seats at the rest stop.'],
              ['sw_npc_nina','sw_npc_jo',28,'first aid team','They run dock drills together.']]
    },
    world_vaelora_living_realm: {
        room: 'vs_manor', key: 'vs_seal', item: 'Last Waiver Seal',
        detail: 'The steward has cut one disc of red wax. Two petitions wait for it.',
        bids: [
            rival('vs_reeve', 70, 'put off the audit until rents come in', 'Audit Petition'),
            rival('vs_lady_mara', 78, 'spare the tenants a second levy', 'Rent Petition')
        ],
        ties: [
            ['vs_reeve','vs_lady_mara',-16,'uneasy stewards','Each blames the other for the winter shortfall.'],
            ['vs_reeve','vs_brother',28,'correspondents','He checks the reeve’s figures against the abbey books.'],
            ['vs_reeve','vs_elin',-35,'arrears','He collected the last sack she had put aside for seed.'],
            ['vs_lady_mara','vs_elin',26,'old neighbors','They once pulled a sow out of the millrace together.'],
            ['vs_queen','vs_ysabet',-19,'reluctant creditors','The guild wants a permanent seat for a temporary loan.'],
            ['vs_queen','vs_chancellor',36,'old confidants','He kept the succession papers under his floorboards.'],
            ['vs_ser_calder','vs_wina',32,'veterans','They took turns keeping the bridge watch through the ice.'],
            ['vs_brother','vs_mother',21,'keepers of the archives','They disagree about who should see the old grants.'],
            ['vs_nessa','vs_admiral',-38,'rivals at sea','A seized cargo left six crews without pay.'],
            ['vs_rook','vs_hound',19,'former tent mates','One paid the other’s way across the ford.'],
            ['vs_tamsin','vs_brother',18,'source and printer','He let her copy the margins of an old rent roll.'],
            ['vs_jarl','vs_queen',-11,'wary allies','The levy took his raiders and left the pass bare.']
        ]
    },
    world_bellwether_2005: {
        room: 'bw_home_maple_1_1', key: 'bw_bennett', item: 'Prepaid Phone Card',
        detail: 'The silver strip is scratched to bits. Somebody pencilled “6 min” in the corner.',
        bids: [
            rival('bw_resident_1_a', 76, 'call the roofer before work', 'Household Bills'),
            rival('bw_resident_1_y', 69, 'call about a ride to school', 'School Binder')
        ],
        ties: [
            ['bw_core_reporter','bw_core_editor',-12,'frayed newsroom partnership','The editor spiked a story the night before print.'],
            ['bw_core_mayor','bw_core_librarian',19,'former campaign volunteers','They spent a wet weekend knocking on doors.'],
            ['bw_core_coach','bw_core_principal',-21,'budget rivals','One bus cannot serve two away games and a field trip.']
        ]
    },
    world_aldenmere: {
        room: 'loc_square', key: 'ald_pass', item: 'Last Ferry Token',
        detail: 'A square of bone with a hole through one corner. Good for one crossing.',
        bids: [
            rival('ent_quill', 66, 'get a sample across before market closes', 'Merchant Sample Case'),
            rival('ent_pip', 72, 'get a message across before the riders', 'Stable Post Tray')
        ],
        ties: [
            ['ent_quill','ent_pip',-31,'unpaid informant','A tip about a late caravan brought the stablehand half the fee.'],
            ['ent_pip','ent_brannoc',19,'odd jobs','The smith feeds the horses when the stable is short-handed.'],
            ['ent_quill','ent_maera',26,'regular and host','The innkeeper once found him a driver when the roads froze.'],
            ['ent_maera','ent_odo',42,'quiet allies','She kept a seat for him the winter he could barely speak.'],
            ['ent_rowena','ent_brannoc',28,'old friends','They rang the warning bell together when the barns burned.'],
            ['ent_grizzel','ent_elowen',-24,'opposing claims','Both claim the same stretch of timber.'],
            ['ent_sable','ent_yew',17,'trading partners','A parcel of roots buys a week of news.'],
            ['ent_kaelen','ent_vane',-25,'broken oath','A watch was abandoned before relief arrived.']
        ]
    },
    cedar_station: {
        room: 'cs_yard', key: 'cs_cover', item: 'Canvas Rain Cover',
        detail: 'A waxed square with brass eyelets. It will just cover one load.',
        bids: [
            rival('cs_otis', 75, 'keep the cable reel dry', 'Cable Reel'),
            rival('cs_ren', 71, 'keep the last mail run dry', 'Mail Cart')
        ],
        cast: [
            newcomer('cs_otis', 'Otis Bell', 'a porter with orange bootlaces',
                'Counts losses in hours of overtime. Short questions, dry punchlines. Hates owing a favor.',
                'Protect the loaned recording gear before the rain gets in.',
                [['17:00','cs_yard','testing the cable sheath'],['17:24','cs_platform','counting coils'],['18:15','cs_yard','putting tools away']]),
            newcomer('cs_ren', 'Ren Shaw', 'a cyclist with one rolled trouser leg',
                'Clipped, precise. Repeats a single word when annoyed. Knows the post by weight.',
                'Keep the evening mail readable and catch the last train.',
                [['17:00','cs_yard','sorting envelopes'],['17:15','cs_platform','watching for headlights'],['18:30','cs_yard','oiling the chain']])
        ],
        ties: [
            ['cs_otis','cs_ren',-18,'former partners','The porter was left holding a claim for water damage.'],
            ['cs_samira','cs_otis',34,'sound crew','They salvaged a recording after a platform flood.'],
            ['cs_ren','cs_samira',14,'regular customers','The cyclist gets her tapes to the studio on time.']
        ]
    },
    linnet_reach: {
        room: 'lr_lamp', key: 'lr_spare', item: 'Spare Oil Flask',
        detail: 'A thumb of oil sloshes below the stopper. It will feed one light until dawn.',
        bids: [
            rival('lr_lena', 80, 'keep the service lamp burning overnight', 'Wick Rack'),
            rival('lr_nell', 75, 'light the clinic steps for the night shift', 'Clinic Supply Tray')
        ],
        cast: [
            newcomer('lr_nell', 'Nell Pym', 'a runner in a patched green jersey',
                'Speaks in directions and distances. One job at a time, no sympathy for excuses.',
                'Keep the clinic steps lit on the late shift.',
                [['17:00','lr_lamp','scraping soot off a lantern'],['17:21','lr_clinic','counting the stair treads'],['18:05','lr_lamp','cleaning glass']])
        ],
        ties: [
            ['lr_nell','lr_lena',32,'shift partners','Each has covered a night watch for the other.'],
            ['lr_nell','lr_ada',39,'clinic volunteers','They carried a stretcher over the roofs last flood.'],
            ['lr_sil','lr_jun',26,'dock neighbors','One brings back cups, the other puts the kettle on early.'],
            ['lr_ivo','lr_mara',-11,'competing clerks','Only one copy of the last dispatch was legible.']
        ]
    },
    world_policy_panic_bramble_pike: {
        room: 'loc_bullpen', key: 'bp_booking', item: 'Projector Booking Card',
        detail: 'There is only one morning slot. The box for a department is still blank.',
        bids: [
            rival('npc_prudence', 76, 'show the reserve figures before sign-off', 'Accounts In-Tray'),
            rival('npc_connor', 79, 'pitch the county account before lunch', 'Sales In-Tray')
        ],
        ties: [['npc_prudence','npc_eli',29,'unofficial mentor','She showed him which totals to check twice.']]
    }
};

function install(world, result) {
    if (!Object.hasOwn(worlds, world?.id) || world.socialRevision || world.socialRules != null
        || !Array.isArray(world.entities) || !Array.isArray(world.locations)) return;
    const { room, key, item, detail, bids, cast = [], ties } = worlds[world.id];
    const ids = new Set(world.entities.map(entity => entity?.id));
    const actors = new Set(world.entities.filter(entity => entity?.type === 'npc' && !entity.sessionOrigin).map(n => n.id));
    const places = new Set(world.locations.map(place => place?.id));
    if (!places.has(room) || !bids.every(b => actors.has(b.id) || cast.some(n => n.id === b.id))
        || !cast.every(n => n.schedule.every(s => places.has(s.locationId)))) return;
    const surfaces = bids.map((bid, index) => ({ id: key + '_stand_' + index,
        name: bid.surface, type: 'interactable', properties: { supportsItems: true } }));
    const additions = [...cast, { id: key + '_item', name: item, type: 'item',
        description: detail, playerDescription: detail }, ...surfaces];
    if (additions.some(entity => ids.has(entity.id))) return;
    for (const entity of additions) {
        world.entities.push({ ...JSON.parse(JSON.stringify(entity)), startLocation: room, locationId: room });
        if (entity.type === 'npc') actors.add(entity.id);
    }
    const bonds = Array.isArray(world.relationships) ? world.relationships : [];
    const pair = (a, b) => [a, b].sort().join('|');
    const known = new Set(bonds.map(row => pair(row?.a || row?.from || row?.sourceNpcId, row?.b || row?.to || row?.targetNpcId)));
    function add(a, b, score, label, reason) {
        if (actors.has(a) && actors.has(b) && !known.has(pair(a,b))) {
            bonds.push({ a, b, score, label, reason });
            known.add(pair(a, b));
        }
    }
    for (const tie of ties) add(...tie);
    // Older installs discarded the sourceNpcId / targetNpcId form. Restore
    // only matching households and leave any edited relationship alone.
    if (world.id === 'world_bellwether_2005') {
        const byId = new Map(world.entities.map(n => [n.id, n]));
        add('bw_resident_1_a','bw_core_banker',31,'bank colleagues','They often compare notes after work.');
        for (let i = 1; i <= 12; i++) {
            const [early,mid,late] = [i,i + 12,i + 24].map(n => 'bw_worker_' + n);
            add(early,mid,26,'shift partners','They covered each other’s weekend hours all winter.');
            add(mid,late,-19,'competing for hours','Both need the next extra shift.');
        }
        for (const [a,b,score,label,reason] of [
            ['dj','organizer',37,'old collaborators','They pulled together a benefit broadcast in one afternoon.'],
            ['chief','firecaptain',28,'first responders','A string of false alarms taught them to compare notes.'],
            ['mallmgr','owner',-20,'lease rivals','Neither will concede the loading hours.'],
            ['pastor','doctor',32,'volunteers','They share a late rota for home visits.'],
            ['banker','clerk',15,'former colleagues','They shared a drawer at the old branch.'],
            ['studentpres','skater',-13,'rival petitioners','Both need the gym on the same Friday.'],
            ['retiree','hoa',-22,'neighbors','An unsigned complaint cost a month of yard work.']
        ]) add('bw_core_' + a,'bw_core_' + b,score,label,reason);
        for (let i = 0; i < 120; i++) {
            const a = 'bw_resident_' + (i + 1) + '_a', b = a.slice(0, -1) + 'y';
            if (byId.get(a)?.homeLocation && byId.get(a).homeLocation === byId.get(b)?.homeLocation)
                add(a, b, 38 + i % 20, i % 4 ? 'close family' : 'loving but strained family',
                    'They share a home, history, obligations and affection that survives ordinary friction.');
        }
    }
    world.relationships = bonds;
    // Familiar meeting places, not live tracking. Residents can miss one
    // another, get turned back at a door, or ask somebody else instead.
    const contacts = {
        heron_lake_water_rules:[['hl_sal','hl_jon','loc_1798737181676_najsd2']],
        world_stillwater_last_summer_2006:[['sw_npc_leah','sw_npc_ruby','sw_field'],['sw_npc_priya','sw_npc_nico','sw_music']],
        world_vaelora_living_realm: [['vs_reeve','vs_brother','vs_abbey'],['vs_lady_mara','vs_elin','vs_field']],
        world_bellwether_2005: [['bw_resident_1_a','bw_core_banker','bw_bank']],
        world_aldenmere: [['ent_quill','ent_maera','loc_griffin_tap'],['ent_pip','ent_brannoc','loc_forge']],
        cedar_station: [['cs_ren','cs_samira','cs_lobby'],['cs_otis','cs_samira','cs_lobby']],
        linnet_reach: [['lr_nell','lr_ada','lr_clinic'],['lr_lena','lr_tessa','lr_pump']],
        world_policy_panic_bramble_pike: [['npc_prudence','npc_mara','loc_claims'],['npc_connor','npc_denton','loc_denton']]
    };
    world.socialRules = { enabled: true, contacts: contacts[world.id]
        .filter(([actor,other,place]) => actors.has(actor) && actors.has(other) && places.has(place))
        .map(([actor,other,place]) => ({actor,other,place})), disputes: [{ room, itemId: key + '_item',
        bids: bids.map(({ id, drive, purpose }, index) => ({ id, drive, purpose, stand: surfaces[index].id })) }] };
    world.socialRevision = 1;
    result.changed = true;
    result.applied.push('socialRules');
}
root.HordeBundledSocial = { install };
if (typeof module !== 'undefined' && module.exports) module.exports = root.HordeBundledSocial;
})(globalThis);
