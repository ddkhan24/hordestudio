(function (root) {
'use strict';

function createLinnetReachWorld() {
    const route = (targetLocationId, text, direction, extra = {}) => ({
        targetLocationId, text, direction, travelTime: 1, physicalDoor: false, ...extra
    });
    const place = (id, name, mapType, description, exits, extra = {}) => ({
        id, name, regionId: 'lr_district', mapType, description, exits, ...extra
    });
    const entity = (id, name, type, locationId, description, extra = {}) => ({
        id, name, type, locationId, startLocation: locationId, description, ...extra
    });
    const item = (id, name, placeId, description, properties = {}) =>
        entity(id, name, 'item', placeId, description, { properties });
    const surface = (id, name, placeId, description) =>
        entity(id, name, 'interactable', placeId, description, { properties: { supportsItems: true } });
    const fixture = (id, name, placeId, description, initialState, transitions) =>
        entity(id, name, 'interactable', placeId, description, {
            interactable: { initialState, states: [...new Set([initialState, ...transitions.map(step => step.to)])], transitions }
        });
    const cabinet = (id, name, placeId, description, initialState = 'closed') =>
        fixture(id, name, placeId, description, initialState, [
            { from: 'closed', to: 'open' }, { from: 'open', to: 'closed' }
        ]);
    const move = (label, actor_id, to_location_id) => ({
        label, effect: { type: 'actor_move', payload: { actor_id, to_location_id } }
    });
    const transfer = (label, actor_id, item_id, from_id, to_id, placement = {}) => ({
        label, effect: { type: 'item_transfer', payload: { actor_id, item_id, from_id, to_id, ...placement } }
    });
    const toggle = (label, actor_id, target_id, to_state) => ({
        label, effect: { type: 'interactable_transition', payload: { actor_id, target_id, to_state } }
    });
    const at = (time, locationId, activity) => ({ time, locationId, activity });
    const topic = (topic, reply) => ({ topic, reply });
    const npc = (id, name, placeId, playerLabel, description, persona, factionId, agenda) =>
        entity(id, name, 'npc', placeId, description, {
            playerLabel, playerDescription: description, persona, factionId, goalAutonomy: 'high',
            ...agenda
        });
    const readingRoomDoor = {
        doorId: 'lr_registry_door', physicalDoor: true, doorInitialState: 'locked',
        requiredItem: 'Registry Key',
        closedListenText: 'Rain ticks against the glass. When it lets up, you listen for the scrape of a shoe or the turn of a page. Nothing you can make out through the door.'
    };

    return {
        id: 'linnet_reach', linnetReachRevision: 5, name: 'Linnet Reach', icon: '🕯️',
        description: 'A neighborhood on the tidal steps. Trace the evidence of a flood decision, then decide whose names the public notice will carry.',
        outputLanguage: 'en',
        narrationStyle: 'A working riverside district in the rain. Let the way people mend, mark and reuse things carry the history. Use short, precise local phrasing. Use one concrete detail that matters now, then leave space for the player.',
        intro: 'A bell rope knocks against a post at Ferry Square. The last boat is close enough to hear its engine, too far away to see who is aboard. On the dispatch board, someone has crossed out the word WEATHER in red pencil. A clerk holding that same pencil studies the correction.\n\n“The press in Dispatch House has one slot left before the night copy goes out. Bring the flood ledger if you want a public hearing. Bring a witness slip if you want a protected review. Once it prints, the first dispatch stands.”',
        dmPrompt: [
            'You narrate Linnet Reach, a working tidal neighborhood with a ferry, pump station, rented rooms, and a civic dispatch house. This is a grounded mystery about a flood, how a community learns what happened, and the costs of public accountability.',
            'Write in second person, close to the player’s viewpoint. Let facts surface through sights, sounds, material evidence and what a present speaker actually says. Describe strangers by observable traits until they identify themselves. Leave space for dialogue and choices. Never narrate the player’s private thoughts, words, consent or decisions.',
            'A handheld Flood Ledger can authorize the press to post a public hearing. A Witness Slip can authorize a protected review. Both are legitimate choices with different consequences. The first notice printed on the Dispatch Press is final. Treat the press state, item possession, doors, time and NPC actions as canonical. Do not choose an ending, move evidence, or disclose a testimony from outside the scene through prose.',
            'The rain, tide and other people keep their own time. The public path emphasizes traceable discrepancies. The protected path emphasizes attribution and fear of retaliation. Keep those tensions personal and concrete. Use brief atmospheric passages for small actions and detailed dialogue when players engage.'
        ].join('\n\n'),
        authorNote: 'Let the neighborhood show its history through worn things and disagreeing people. A public hearing gives the district leverage while exposing signed entries. A protected review keeps the witness unnamed while asking residents to trust the review board. Continue from the actual dispatch if play goes on.',
        startLocationId: 'lr_square',
        regions: [{
            id: 'lr_district', name: 'Linnet Reach',
            placeAwareness: { includeChildren: true, factions: { lr_neighbors: 'know', lr_crew: 'know', lr_clerks: 'know' } }
        }],
        locations: [
            place('lr_square', 'Ferry Square', 'outdoor', 'A rail hems in the tidal steps. A hand-painted district board leans above today’s notice. The dispatch office and a tea stall face each other across the bricks.', [
                route('lr_dispatch', 'inside to Dispatch House', 'inside'),
                route('lr_tea', 'west to Steam & Salt', 'west'),
                route('lr_market', 'north to Market Passage', 'north'),
                route('lr_lower_quay', 'down to Lower Quay', 'down')
            ], { mapX: 0, mapY: 0 }),
            place('lr_dispatch', 'Dispatch House', 'room', 'Three bulbs illuminate a brass hand press. The two settings on its card are PUBLIC HEARING and PROTECTED REVIEW. Through the front windows you can see the ferry board.', [
                route('lr_square', 'out to Ferry Square', 'out'),
                route('lr_council_stairs', 'up to Council Landing', 'up')
            ], { mapFloor: '1' }),
            place('lr_council_stairs', 'Council Landing', 'room', 'The brass knob at the end of the stair rail is worn flat on one side. Rain ticks against the stairwell window. Past the turn, a painted notice hangs beside the Registry Room lock.', [
                route('lr_dispatch', 'down to Dispatch House', 'down'),
                route('lr_registry', 'east to Registry Room', 'east', readingRoomDoor)
            ], { mapFloor: '2' }),
            place('lr_registry', 'Registry Room', 'room', 'Past years of rain are penciled on the window frame. A clerk’s desk overlooks the ferry steps. The cabinet has a fraying paper handle labelled WITNESSES.', [
                route('lr_council_stairs', 'west to Council Landing', 'west', readingRoomDoor)
            ], { mapFloor: '2' }),
            place('lr_tea', 'Steam & Salt', 'room', 'The copper kettle speaks for the room between customers. A damp chalkboard offers tea on account until the first of the month.', [
                route('lr_square', 'east to Ferry Square', 'east'),
                route('lr_linen', 'north to Linen Court', 'north')
            ]),
            place('lr_market', 'Market Passage', 'outdoor', 'Shop awnings have been lashed to their posts with different sorts of rope. A set of white arrows leads to the transfer yard and is fresh enough to show the brush marks.', [
                route('lr_square', 'south to Ferry Square', 'south'),
                route('lr_linen', 'west to Linen Court', 'west'),
                route('lr_transfer', 'east to Transfer Court', 'east'),
                route('lr_clinic', 'north to Clinic Porch', 'north')
            ]),
            place('lr_linen', 'Linen Court', 'outdoor', 'A washing line spans two brick walls. Rain beads along the shirts. From the alley you can see the unlit window of the insurer’s intake office.', [
                route('lr_market', 'east to Market Passage', 'east'),
                route('lr_tea', 'south to Steam & Salt', 'south'),
                route('lr_intake', 'inside to Intake Office', 'inside'),
                route('lr_rooftop', 'up to Rooftop Walk', 'up')
            ]),
            place('lr_rooftop', 'Rooftop Walk', 'outdoor', 'A narrow wooden boardwalk joins two roofs above the tea stall. You can see the pump house clock from here, between two vents that smell of soap.', [
                route('lr_linen', 'down to Linen Court', 'down'),
                route('lr_clinic', 'east to Clinic Porch', 'east')
            ], { mapFloor: '2' }),
            place('lr_intake', 'Intake Office', 'room', 'Insurance forms curl on improvised shelves. The records case has a waterline halfway up its legs. A dated policy card says residents can inspect district records held here.', [
                route('lr_linen', 'out to Linen Court', 'out'),
                route('lr_transfer', 'east to Transfer Court', 'east')
            ]),
            place('lr_transfer', 'Transfer Court', 'outdoor', 'A stout transfer table stands beneath yellow canvas. Tin tags mark the racks for the clinic, the pump crew and the intake office. Small handcarts take the uphill route.', [
                route('lr_market', 'west to Market Passage', 'west'),
                route('lr_intake', 'inside to Intake Office', 'inside'),
                route('lr_loading', 'south to Loading Shed', 'south'),
                route('lr_pump_walk', 'east to Pump Walk', 'east')
            ]),
            place('lr_loading', 'Loading Shed', 'room', 'Flaking numbers run along the beam above a deep shelf. A place on the shelf is free of dust. The far doors face the tide.', [
                route('lr_transfer', 'north to Transfer Court', 'north'),
                route('lr_lower_quay', 'west to Lower Quay', 'west')
            ]),
            place('lr_lower_quay', 'Lower Quay', 'outdoor', 'Water taps the underside of the last stone step. A red line on the post marks when the lower route is out of use. The higher streets remain reachable along the square.', [
                route('lr_square', 'up to Ferry Square', 'up'),
                route('lr_loading', 'east to Loading Shed', 'east'),
                route('lr_pump_walk', 'north to Pump Walk', 'north', { travelTime: 2 })
            ]),
            place('lr_pump_walk', 'Pump Walk', 'outdoor', 'Old rivets shine on the iron walkway. Two paths fork around the pump wheels. Water beneath the grating moves in the opposite direction from the ferry wake.', [
                route('lr_transfer', 'west to Transfer Court', 'west'),
                route('lr_lower_quay', 'south to Lower Quay', 'south', { travelTime: 2 }),
                route('lr_pump', 'inside to Pump House', 'inside'),
                route('lr_lamp', 'north to Lamplighter Nook', 'north')
            ]),
            place('lr_pump', 'Pump House', 'room', 'A pressure dial ticks in its iron collar. Tools are arranged by use on one bench and by size on another. The test bell hangs on a hook above the log window.', [
                route('lr_pump_walk', 'out to Pump Walk', 'out')
            ]),
            place('lr_lamp', 'Lamplighter Nook', 'room', 'A narrow maintenance office shelters a clean pane of glass and a row of wick tins. You can hear the pump bells here without seeing which person pulls the rope.', [
                route('lr_pump_walk', 'south to Pump Walk', 'south'),
                route('lr_clinic', 'west to Clinic Porch', 'west')
            ]),
            place('lr_clinic', 'Clinic Porch', 'outdoor', 'Two dry blankets wait on a bench with a chipped basin. On the side wall a clean sign distinguishes a flood warning from a transfer bell.', [
                route('lr_market', 'south to Market Passage', 'south'),
                route('lr_rooftop', 'west to Rooftop Walk', 'west'),
                route('lr_lamp', 'east to Lamplighter Nook', 'east')
            ])
        ],
        entities: [
            { aliases: ['press', 'dispatch slot', 'settings card'], ...fixture('lr_press', 'Dispatch Press', 'lr_dispatch',
                'A brass press with one dispatch slot. Someone has underlined the last line on the settings card twice.\n\nPUBLIC HEARING needs the signed Flood Ledger. The gate times and signatures go up on the public board.\n\nPROTECTED REVIEW needs the Witness Slip. Inspectors get the claim. You get a sealed receipt. The witness stays unnamed.\n\nThe first notice printed is the one that goes out.', 'ready', [
                    {
                        from: 'ready', to: 'public hearing', requiredItem: 'lr_flood_ledger', explicitChoice: true,
                        actionLabel: 'Post a public hearing',
                        resultText: 'Public hearing posted. The press prints the signed gate times, with a copy ready for the square board. Residents can cite the entries openly, and the people whose names are printed will have to answer for them. The slot is spent. No second notice can go out.'
                    },
                    {
                        from: 'ready', to: 'protected review', requiredItem: 'lr_witness_slip', explicitChoice: true,
                        actionLabel: 'File a protected review',
                        resultText: 'Protected review filed. The press prints a sealed receipt and keeps the witness unnamed. Inspectors have a claim to investigate, while the people at the ferry board have to wait for the account. The slot is spent. No second notice can go out.'
                    }
                ]) },
            surface('lr_front_desk', 'Dispatch Counter', 'lr_dispatch', 'The countersunk edge keeps papers from sliding under the press.'),
            cabinet('lr_dispatch_drawer', 'Key Drawer', 'lr_dispatch', 'A small public drawer labelled REGISTRY VISITORS.'),
            item('lr_registry_key', 'Registry Key', 'lr_dispatch',
                'A square brass key. Its paper tab reads REGISTRY and RETURN TO DISPATCH.', { containerId: 'lr_dispatch_drawer', visibleDescription: 'A square brass key with a paper return tab.' }),
            cabinet('lr_witness_cabinet', 'Witness Cabinet', 'lr_registry', 'A frayed paper handle is threaded through two holes in the cabinet door. WITNESSES is written along its fold.'),
            item('lr_witness_slip', 'Witness Slip', 'lr_registry',
                'The box for a name has been cut out. Through the hole you can see the grain of the paper behind it. A clerk has stamped the margin CERTIFIED. The witness says a gate order was relayed before the warning bell. The slip authorizes a protected review and keeps the witness off the public notice.', { containerId: 'lr_witness_cabinet', readable: true, visibleDescription: 'A neat rectangle has been cut through the slip where a name should go. The cut has left a fringe of paper fibres at one corner.' }),
            item('lr_access_register', 'Access Register', 'lr_registry',
                'Two names signed in to the pump station before the tide came in. A later entry reads “wrong gate corrected,” with a gap where the time should be. The signature line for dispatch is blank.',
                { readable: true, visibleDescription: 'The Access Register lies on the clerk’s desk. The ink on the cover has run down the cloth spine.' }),
            surface('lr_log_shelf', 'Log Shelf', 'lr_loading', 'Fresh pencil marks bracket the place where the flood ledger normally rests.'),
            surface('lr_transfer_table', 'Transfer Table', 'lr_transfer', 'A pencilled arrow routes unsigned notes to the clinic and the flood ledger to Intake Office.'),
            cabinet('lr_intake_case', 'Records Case', 'lr_intake',
                'A public case for signed district evidence. The filing card lists the flood ledger by name.', 'open'),
            item('lr_flood_ledger', 'Flood Ledger', 'lr_loading',
                'The signed times do not match. Under EAST GATE, a line in blue ink says to hold it open through the ferry warning. A later hand has squeezed three words into the margin. “Closed before warning.”\n\nThe signatures are hard to read, but both end in the same crooked loop. Rain has blurred both clock times. This original can authorize a public hearing.', { anchorId: 'lr_log_shelf', spatialRelation: 'on', readable: true, visibleDescription: 'Rain has drawn the blue ink into fine branching lines. The signatures end in the same crooked loop.' }),
            surface('lr_pump_bench', 'Pump Bench', 'lr_pump', 'A broad iron work surface with a clean space for a gauge chart.'),
            cabinet('lr_gauge_cabinet', 'Gauge Cabinet', 'lr_pump', 'The locker rattles in its frame. A blue label reads GAUGES.'),
            item('lr_gauge_chart', 'Gauge Chart', 'lr_pump',
                'The outgoing tide should have lowered the pressure at 16:50. The ink recorded a rise instead. There is no signature on this copy.', { containerId: 'lr_gauge_cabinet', readable: true }),
            fixture('lr_test_bell', 'Test Bell', 'lr_pump',
                'One brass stroke calls for a pressure check. A card by the rope says that a single stroke carries only to the nearby walk and the lamplighter.',
                'silent', [{ from: 'silent', to: 'rung', actionLabel: 'Ring the test bell' }]),
            surface('lr_clinic_bench', 'Clinic Bench', 'lr_clinic', 'A painted oak bench. Space beside the blankets has been cleared for fresh gauze.'),
            item('lr_gauze', 'Gauze Packet', 'lr_tea',
                'Clean rolled gauze in bakery paper. The tea keeper has drawn the clinic’s blue bowl on the wrapper.',
                { visibleDescription: 'The drawing of a blue bowl curves around the clean bakery paper wrapper.' }),
            surface('lr_tea_table', 'Tea Table', 'lr_tea', 'A ring-marked table by the counter. Fresh chalk identifies a shelf for cups people mean to return.'),
            surface('lr_washstand', 'Washstand', 'lr_linen', 'Damp rings mark the slats beside a basin. A strip of green glaze is pinned above the draining board.'),
            item('lr_bun', 'Last Currant Bun', 'lr_pump_walk',
                'The paper bag has a black tide mark where one currant stuck. Someone pencilled “help yourself” across the fold.',
                { visibleDescription: 'One currant has left a black tide mark across the fold of the paper bag.',
                    npcConsumable: true, needEffects: [{ need: 'sustenance', cause: 'hunger', delta: -60 }] }),
            item('lr_green_cup', 'Green Cup', 'lr_tea', 'A thumb-smoothed green cup with a hairline crack under the handle.',
                { visibleDescription: 'Green glaze, a smooth thumb rest and a hairline crack under the handle.' }),
            fixture('lr_service_lamp', 'Service Lamp', 'lr_lamp',
                'The old clear glass lens sends a white stripe across Pump Walk when the lamp is lit.', 'off', [
                    { from: 'off', to: 'on', actionLabel: 'Light the service lamp' },
                    { from: 'on', to: 'off', actionLabel: 'Put out the service lamp' }
                ]),
            item('lr_ferry_timetable', 'Ferry Timetable', 'lr_square',
                'A ferry runs at the quarter hour until the water touches the red line on Lower Quay. Upper roads stay open. The last line is in pencil. Check the red mark before boarding.', { readable: true }),
            item('lr_council_notice', 'Council Notice', 'lr_council_stairs',
                'Public hearings make the underlying signed evidence available to every resident. Protected reviews use coded receipts. Both start an inquiry. The dispatch choice cannot be withdrawn after posting.', { readable: true }),
            npc('lr_mara', 'Mara Vale', 'lr_square', 'a clerk with a red pencil',
                'The red pencil barely clears her knuckles. The side of her little finger is stained pink.',
                'Speaks in clean clauses. Separates what she saw from what someone told her. Used to proof notices for the district and learned the hard way that a printed name can change a lease.',
                'lr_clerks', {
                    goal: 'Prepare the Registry Key for visiting residents.',
                    goalActionSteps: [
                        move('crossed the square into Dispatch House', 'lr_mara', 'lr_dispatch'),
                        toggle('opened the visitor key drawer', 'lr_mara', 'lr_dispatch_drawer', 'open')
                    ],
                    goalPool: [{ goal: 'Return to the public notice board.',
                        actionSteps: [move('returned to the notice board', 'lr_mara', 'lr_square')] }],
                    dialogueTopics: [
                        topic('your name', 'I’m Mara Vale. I check what the public notices actually say.'),
                        topic('the correction', 'I struck out WEATHER. You can blame rain for wet paper. You can’t blame it for a gate order. I left the space blank until I see who signed.'),
                        topic('the risk', 'It’s the signatures in the ledger that go up on the board. Not your name for bringing it in. Once the neighbors can read the times, they can demand answers. They can also go knocking on the signers’ doors. A protected review gives the inspectors a lead and keeps the witness unnamed. The neighbors have to take the inspectors’ word for it.'),
                        topic('the notice', 'Take an original signed ledger to the press for a public hearing, or a witness slip for protected review. The first print is final. There is space under my awning if you need a minute to decide.'),
                        topic('the registry', 'The visitor key is in Dispatch House. The cabinet upstairs has a certified statement. Read the terms on the stair before taking it.')
                    ]
                }),
            npc('lr_dax', 'Dax Ormond', 'lr_loading', 'a courier in a salt-stained coat',
                'A battered satchel rides high against his ribs. His coat’s hem is pale with dried salt.',
                'Says where and when rather than why. Volunteers for ugly delivery routes if they save someone younger a trip. Has nothing against the investigator and a great deal against promises without dates.',
                'lr_crew', {
                    goal: 'Keep the signed original dry and get it to the transfer table.',
                    needProfile: { enabled: true, needs: { sustenance: { start: 72, rate: 2 } } },
                    goalActionSteps: [
                        transfer('lifted the Flood Ledger off the Log Shelf', 'lr_dax', 'lr_flood_ledger', 'lr_loading', 'lr_dax'),
                        move('carried the signed original to Transfer Court', 'lr_dax', 'lr_transfer'),
                        transfer('left the Flood Ledger on the Transfer Table for intake', 'lr_dax', 'lr_flood_ledger',
                            'lr_dax', 'lr_transfer', { anchor_id: 'lr_transfer_table', relation: 'on' }),
                        move('walked on to Pump Walk to collect another route slip', 'lr_dax', 'lr_pump_walk')
                    ],
                    dialogueTopics: [
                        topic('your name', 'I’m Dax Ormond. If the case has wheels, it usually comes through me.'),
                        topic('the ledger', 'Signed papers from the Loading Shed go to the Transfer Table. If the table is empty, look in Intake. They are supposed to keep the public case unlocked.')
                    ]
                }),
            npc('lr_ivo', 'Ivo Saye', 'lr_intake', 'a man with an ink-stained cuff',
                'Violet ink stains his left cuff. A neat row of pinholes follows the crease.',
                'An intake custodian. Knows safe filing looks like disappearance to people used to being ignored. Likes exact receipts and resents anyone treating dates as decorative. Will close a case against damp and leave it unlocked.',
                'lr_clerks', {
                    goal: 'Bring the original ledger indoors before the rain spoils it.',
                    goalActionSteps: [
                        // Take the public inspection route out. This gives a player at
                        // the table one turn to intervene before the return trip.
                        move('stepped into Linen Court to check the high route', 'lr_ivo', 'lr_linen'),
                        move('followed the painted arrows along Market Passage', 'lr_ivo', 'lr_market'),
                        move('walked to Transfer Court to collect the district record', 'lr_ivo', 'lr_transfer'),
                        transfer('picked up the Flood Ledger from the transfer yard', 'lr_ivo', 'lr_flood_ledger', 'lr_transfer', 'lr_ivo'),
                        move('carried the record back to Intake Office', 'lr_ivo', 'lr_intake'),
                        transfer('put the Flood Ledger in the Records Case', 'lr_ivo', 'lr_flood_ledger', 'lr_ivo',
                            'lr_intake', { container_id: 'lr_intake_case' }),
                        toggle('closed the unlocked Records Case against the rain', 'lr_ivo', 'lr_intake_case', 'closed')
                    ],
                    dialogueTopics: [
                        topic('your name', 'I’m Ivo Saye. The forms say registry agent. Intake custodian is nearer to it.'),
                        topic('the ledger', 'You are allowed to open the Records Case. I close it against the rain, not against you. An original ledger and a certified statement do different jobs.')
                    ]
                }),
            npc('lr_tessa', 'Tessa Venn', 'lr_pump', 'an engineer with a split leather glove',
                'The seam on her one leather glove has split as far as the second knuckle. The other hand is bare.',
                'A pump mechanic with a thin sense of humor and no patience for imprecise blame. Describes what instruments do and refuses to say what they intended. Her father’s burial was paid from the district emergency fund.',
                'lr_crew', {
                    goal: 'Open the gauge cabinet and signal the pressure check.',
                    goalActionSteps: [
                        toggle('opened the gauge cabinet to compare the chart', 'lr_tessa', 'lr_gauge_cabinet', 'open'),
                        toggle('rang the single-stroke test bell', 'lr_tessa', 'lr_test_bell', 'rung')
                    ],
                    goalPool: [{ goal: 'Walk outside to check the water below the grating.',
                        actionSteps: [move('stepped onto Pump Walk to read the tide marks', 'lr_tessa', 'lr_pump_walk')] }],
                    dialogueTopics: [
                        topic('your name', 'I’m Tessa Venn. Nobody ever remembers the second n on the forms.'),
                        topic('the bell', 'One stroke for a test. Two for keep clear. The lamplighter can hear it from the nook, but she couldn’t tell you who pulled the rope.'),
                        topic('the chart', 'The chart is in the Gauge Cabinet. A pressure rise is evidence of a pressure rise. For the operator’s name and gate order, get a signed record.')
                    ]
                }),
            npc('lr_jun', 'Jun Fen', 'lr_tea', 'a tea keeper in a flour-dusted apron',
                'There’s a clean patch in the flour on his apron, exactly the width of his hand.',
                'Knows which debts people are actually ashamed of. Helps through practical favors and pretends they are stock control. Lost a back room in the flood and kept the rent receipts.',
                'lr_neighbors', {
                    goal: 'Restock the clinic’s open bench before the ferry shift.',
                    goalActionSteps: [
                        transfer('picked up the clean gauze packet', 'lr_jun', 'lr_gauze', 'lr_tea', 'lr_jun'),
                        move('crossed Ferry Square with the clinic supplies', 'lr_jun', 'lr_square'),
                        move('took the upper Market Passage', 'lr_jun', 'lr_market'),
                        move('reached Clinic Porch with the gauze', 'lr_jun', 'lr_clinic'),
                        transfer('left the Gauze Packet on the clinic bench', 'lr_jun', 'lr_gauze',
                            'lr_jun', 'lr_clinic', { anchor_id: 'lr_clinic_bench', relation: 'on' })
                    ],
                    dialogueTopics: [
                        topic('your name', 'I’m Jun Fen. People call me Jun even when I owe them money.'),
                        topic('the flood', 'It did not wash away everyone’s forms equally. If you have the choice, decide whether a name on the notice will protect somebody or make them easier to find.')
                    ]
                }),
            npc('lr_lena', 'Lena Moss', 'lr_lamp', 'a lamplighter with a wick tin',
                'The corners of her wick tin have worn bright. A trace of soot follows the line of one eyebrow.',
                'Wary of big statements. Trusts physical direction over confident voices. Can tell whether a bell is upwind. Does not infer the identity of the hand on the rope.',
                'lr_neighbors', {
                    goal: 'Light the service lamp before the lower quay goes under.',
                    goalActionSteps: [toggle('lit the Service Lamp', 'lr_lena', 'lr_service_lamp', 'on')],
                    schedule: [at('17:00', 'lr_lamp', 'checking the glass for cracks'), at('17:36', 'lr_pump_walk', 'looking along the high route')],
                    dialogueTopics: [
                        topic('your name', 'I’m Lena Moss. The lamp is district property, but I get the complaints.'),
                        topic('the bell', 'Sound carries along the ironwork. I can count strokes here. I cannot see the rope from this window.')
                    ]
                }),
            npc('lr_ada', 'Ada Renn', 'lr_clinic', 'a medic with darned cuffs',
                'Her coat cuffs are darned in three colors. Each line of stitches is exactly the same length.',
                'Talks gently until someone calls a neighbor collateral. Maintains a credible account of what landed on her porch and what she did with it. Would prefer fewer affidavits and more stairs that stay dry.',
                'lr_neighbors', {
                    // She is already tired when the story opens. Keep the first
                    // break at 17:08 without sending her back every hour.
                    needProfile: { enabled: true, needs: { rest: { start: 69.5, rate: 3.75 } } },
                    goal: 'Take a dry route down from the porch to check the public notices.',
                    goalActionSteps: [
                        move('crossed the rooftops above the low water', 'lr_ada', 'lr_rooftop'),
                        move('went down the stairs to Linen Court', 'lr_ada', 'lr_linen'),
                        move('walked past the stalls to Market Passage', 'lr_ada', 'lr_market')
                    ],
                    dialogueTopics: [
                        topic('your name', 'I’m Ada Renn. If you need a dry place to sit, the porch is open.'),
                        topic('the review', 'Protected paperwork may persuade a person to testify who otherwise won’t. It also asks everybody to wait for someone with a key to a filing cabinet.')
                    ]
                }),
            npc('lr_sil', 'Sil Calder', 'lr_lower_quay', 'a ferryman checking a wet rope',
                'A coil of soaked rope hangs from his forearm. A dark line runs all the way to his elbow.',
                'Uses river directions and simple nouns. The bell sounds like a bell to him, regardless of which faction describes it. There is a measure for every current, he thinks, and no good one for shame.',
                'lr_crew', {
                    sparringPartner: true,
                    goal: 'Get to the square before the lower quay closes.',
                    goalActionSteps: [move('climbed off the Lower Quay to Ferry Square', 'lr_sil', 'lr_square')],
                    schedule: [at('17:00', 'lr_square', 'taking the last boat’s names'), at('17:30', 'lr_tea', 'draining his boots by the stove')],
                    dialogueTopics: [
                        topic('your name', 'I’m Sil Calder. If you hear anyone say captain, they are trying to sell you something.'),
                        topic('practice', 'We play for taps on the shoulder. It’s how the deck crew learns to keep their feet. First to three. You can stop any time.'),
                        topic('the tide', 'Stay on the high streets once the tide reaches the quay’s red mark. Market Passage and Transfer Court still connect the two sides.')
                    ]
                })
        ],
        factions: [
            { id: 'lr_neighbors', name: 'Quay Neighbors', goal: 'Keep access open and protect vulnerable witnesses.', influence: 45, territory: [] },
            { id: 'lr_crew', name: 'Tidal Works Crew', goal: 'Keep the pumps and ferry operating through high water.', influence: 50, territory: [] },
            { id: 'lr_clerks', name: 'Dispatch Registry', goal: 'Publish exactly one verified night dispatch.', influence: 40, territory: [] }
        ],
        relationships: [
            { a: 'lr_dax', b: 'lr_ivo', label: 'strained colleagues', score: -22, reason: 'A water-damaged dispatch once went missing between them.' },
            { a: 'lr_mara', b: 'lr_ada', label: 'longtime allies', score: 41, reason: 'They helped neighbors replace lost flood notices.' },
            { a: 'lr_tessa', b: 'lr_lena', label: 'work friends', score: 25, reason: 'They keep the high route usable without saying much about it.' }
        ],
        lorebook: [
            { keyword: 'Flood Ledger / gate order', text: 'The signed original is accepted as authority for a public hearing. A register or chart can corroborate a detail but cannot substitute for the original.', weight: 'knowledge' },
            { keyword: 'Witness Slip / protected review', text: 'A certified but unnamed witness statement authorizes protected review. Its contents should be accessible only when the slip is found or the player learns them through testimony.', weight: 'knowledge' }
        ],
        perception: { channels: {
            hearing: { enabled: true, maxHops: 2, threshold: 1, edgeAttenuation: 1, closedDoorAttenuation: 3 },
            sight: { enabled: true, maxHops: 0, threshold: 1 }
        } },
        perceptionRules: [
            { id: 'lr_hear_test_bell', on: { type: 'environment', target_id: 'lr_test_bell', action: 'rung' }, stimuli: [{
                channel: 'hearing', strength: 3, kind: 'test_bell', tags: ['pump_signal'],
                text: 'The Pump House test bell sounded one measured stroke.',
                remoteText: 'A single test bell stroke came along the ironwork from the Pump House.',
                remoteInterpretation: { subject: 'the bell', value: 'a warning about the tide' }
            }] },
            { id: 'lr_see_ledger_move', on: { type: 'inventory', actor_id: 'lr_ivo', item: 'lr_flood_ledger', action: 'place' }, stimuli: [{
                channel: 'sight', strength: 2, kind: 'ledger_delivery', tags: ['signed_evidence'],
                text: 'The flood ledger was put inside the public Records Case in Intake Office.'
            }] }
        ],
        scheduledEvents: [{
            id: 'lr_high_water', title: 'High water at the Lower Quay', dueMinute: 17 * 60 + 22,
            locationId: 'lr_lower_quay', conditionOnTrigger: 'Lower Quay impassable at high water',
            description: 'The tide covers the last stone steps. The high streets through Market Passage still connect the district.'
        }],
        startingQuests: [{
            id: 'lr_night_dispatch', title: 'The Night Dispatch',
            description: 'Find an authorized way to start an inquiry into the flood. The signed original permits a public hearing. The certified witness slip permits a protected review. Choose at the Dispatch Press.',
            objectives: [{ id: 'lr_file_notice', type: 'interactable_state', target: 'lr_press',
                expected: 'public hearing | protected review', text: 'Print one authorized notice on the Dispatch Press.' }]
        }],
        actionRules: { unified: true, minutes: 1, minutePlans: true, residents: {
            lr_dax: {
                homeId: 'lr_loading', useSupplies: true,
                shifts: [{ start: '17:00', end: '17:25', locationId: 'lr_pump_walk', activity: 'drying the inside of his satchel with a sleeve' }],
                breaks: [{ need: 'sustenance', threshold: 70, locationId: 'lr_tea', minutes: 8, activity: 'taking a meal break with his satchel across his knees' }]
            },
            lr_jun: {
                homeId: 'lr_tea',
                shifts: [
                    { start: '06:00', end: '18:00', locationId: 'lr_tea', activity: 'rubbing chalk off the counter with his sleeve' },
                    { start: '18:00', end: '18:30', locationId: 'lr_market', activity: 'counting out the change for tomorrow’s milk' }
                ],
                returns: [{ itemId: 'lr_green_cup', fromId: 'lr_tea_table', surfaceId: 'lr_washstand' }]
            },
            lr_ada: {
                homeId: 'lr_clinic',
                shifts: [{ start: '17:00', end: '17:18', locationId: 'lr_market', activity: 'pinning a corner of the wet notice flat with her wrist' }],
                breaks: [{ need: 'rest', threshold: 70, locationId: 'lr_tea', minutes: 6, activity: 'sitting on a folded coat, easing one boot off by the heel' }]
            }
        } },
        hudConfig: { timeStep: 1, startTimeHours: 17, startTimeMinutes: 0,
            enableSchedules: true, showInventory: true, showQuests: true, showClock: true },
        gameRules: { profileId: 'mystery', modules: { checks: false } },
        kernel: { enabled: true, sceneDrafts: true, sceneDraftProtocol: 'scene_draft_v3' },
        worldAgent: { enabled: false }
    };
}

// Existing installs store the definition separately from timeline shards.
// Patch only known shipping values, never live object positions, histories,
// edits to descriptions, author-created transitions or deleted entities.
function updateInstalled(world) {
    const result = { changed: false, applied: [], skipped: [] };
    if (world?.id !== 'linnet_reach' || ![1, 2, 3, 4].includes(world.linnetReachRevision ?? 1)
        || world.startLocationId !== 'lr_square' || !world.actionRules?.minutePlans
        || !Array.isArray(world.locations) || !Array.isArray(world.entities)) return result;
    const source = createLinnetReachWorld();
    const old = {
        lr_council_stairs: 'The stair rail ends in a brass knob rubbed bare by palms. Past the narrow turn the Registry Room door has a painted notice and a real lock.',
        lr_press: 'A brass press with one authorized dispatch slot. Public hearing needs the signed Flood Ledger. Protected review needs the Witness Slip. The first notice printed is the one that goes out.',
        lr_witness_cabinet: 'A linen-lined box with one unmarked envelope.',
        lr_gauge_cabinet: 'A rattling locker for the dry gauges and the week’s chart.',
        lr_witness_slip: 'A clerk certified the statement without recording a name here. The witness says a gate order was relayed before the warning bell. The slip authorizes a protected review and keeps the witness off the public notice.',
        lr_access_register: 'Two names signed in to the pump station before the tide came in. A later entry reads “wrong gate corrected,” with a gap where the time should be. This is a clue rather than authority to dispatch.',
        lr_flood_ledger: 'The signed times do not match. An early entry holds the east gate open. A later margin note says the gate was closed before the ferry warning. The signature beside the two entries is the same. This original can authorize a public hearing.',
        lr_ferry_timetable: 'A ferry runs at the quarter hour until the water touches the red line on Lower Quay. Upper roads stay open. The night copy is prepared early enough that visitors can take either investigation route.',
        lr_mara: 'A clerk marks the margin with the end of a short red pencil. When the rain runs over her figures she starts again.'
    };
    const records = new Map([...world.locations, ...world.entities].filter(Boolean).map(row => [row.id, row]));
    const set = (record, key, value, label) => {
        record[key] = value;
        result.applied.push(label + '.' + key);
        result.changed = true;
    };
    for (const id of ['lr_registry_key','lr_flood_ledger','lr_witness_slip']) {
        const current = records.get(id);
        const fresh = source.entities.find(row => row.id === id);
        if (current?.type === 'item' && !current.sessionOrigin && current.name === fresh.name
            && current.description === fresh.description && current.properties && !current.playerDescription
            && !Object.hasOwn(current.properties,'visibleDescription'))
            set(current.properties,'visibleDescription',fresh.properties.visibleDescription,id);
    }
    if (world.linnetReachRevision === 4) {
        set(world, 'linnetReachRevision', source.linnetReachRevision, world.id);
        return result;
    }
    if (world.actionRules.residents === undefined) {
        const fresh = id => source.entities.find(entity => entity.id === id);
        const same = id => {
            const entity = records.get(id);
            return entity && !entity.sessionOrigin && entity.type === fresh(id).type
                && entity.name === fresh(id).name && entity.description === fresh(id).description
                && entity.goal === fresh(id).goal && !entity.schedule?.length;
        };
        if (['lr_tea', 'lr_linen', 'lr_market', 'lr_clinic'].every(id => records.has(id))) {
            const residents = {};
            if (same('lr_dax') && !records.get('lr_dax').needProfile && records.has('lr_pump_walk')
                && records.has('lr_loading') && !records.has('lr_bun')) {
                set(records.get('lr_dax'), 'needProfile', fresh('lr_dax').needProfile, 'lr_dax');
                world.entities.push(fresh('lr_bun'));
                residents.lr_dax = source.actionRules.residents.lr_dax;
            }
            if (same('lr_jun') && same('lr_green_cup') && same('lr_tea_table') && !records.has('lr_washstand')) {
                world.entities.push(fresh('lr_washstand'));
                residents.lr_jun = source.actionRules.residents.lr_jun;
            }
            if (same('lr_ada') && !records.get('lr_ada').needProfile) {
                set(records.get('lr_ada'), 'needProfile', fresh('lr_ada').needProfile, 'lr_ada');
                residents.lr_ada = source.actionRules.residents.lr_ada;
            }
            if (Object.keys(residents).length) set(world.actionRules, 'residents', residents, world.id);
        }
    }
    if (world.linnetReachRevision === 3) {
        set(world, 'linnetReachRevision', source.linnetReachRevision, world.id);
        return result;
    }
    const oldAppearance = {
        lr_mara: 'A clerk checks a stack of notices with a short red pencil. The side of her little finger is stained pink.',
        lr_dax: 'A courier tests the knot on a battered satchel. His coat’s hem is pale with dried salt.',
        lr_ivo: 'A man thumbs a stack of forms. The corner of his left cuff is stained with violet ink.',
        lr_tessa: 'A worker with one leather glove unbuttons the cuff to run a finger beneath the pressure dial.',
        lr_jun: 'A tea keeper knocks flour from his apron before he touches the handle of a cup.',
        lr_lena: 'A lamplighter opens and closes an empty wick tin while she listens to the ironwork outside.',
        lr_ada: 'A medic folds two blankets to the same width. One has been darned in three colors.',
        lr_sil: 'A ferryman coils a soaked rope around his forearm. He counts the loops under his breath.'
    };
    for (const fresh of source.entities.filter(actor => Object.hasOwn(oldAppearance, actor.id))) {
        const row = records.get(fresh.id);
        if (!row || row.type !== 'npc' || row.name !== fresh.name || row.sessionOrigin) continue;
        for (const field of ['description', 'playerDescription']) {
            if (row[field] === oldAppearance[row.id]) set(row, field, fresh[field], row.id);
        }
        if (row.id === 'lr_ada' && row.playerLabel === 'a medic folding two dry blankets')
            set(row, 'playerLabel', fresh.playerLabel, row.id);
    }
    const cup = records.get('lr_green_cup');
    if (cup?.type === 'item' && !cup.sessionOrigin && cup.name === 'Green Cup'
        && cup.description === 'A thumb-smoothed green cup with a hairline crack under the handle.'
        && cup.properties?.visibleDescription == null) {
        const detail = source.entities.find(item => item.id === cup.id).properties.visibleDescription;
        set(cup, 'properties', { ...cup.properties, visibleDescription: detail }, cup.id);
    }
    const packet = records.get('lr_gauze');
    const freshPacket = source.entities.find(item => item.id === 'lr_gauze');
    if (packet?.type === 'item' && !packet.sessionOrigin && packet.name === freshPacket.name
        && packet.description === freshPacket.description && packet.properties?.visibleDescription == null)
        set(packet, 'properties', { ...packet.properties, visibleDescription: freshPacket.properties.visibleDescription }, packet.id);
    if (world.linnetReachRevision === 2) {
        set(world, 'linnetReachRevision', source.linnetReachRevision, world.id);
        return result;
    }
    for (const fresh of [...source.locations, ...source.entities]) {
        const row = records.get(fresh.id);
        if (!row || row.type !== fresh.type) continue;
        for (const field of ['description', 'playerDescription']) {
            if (!fresh[field] || !old[fresh.id] || row[field] === fresh[field]) continue;
            if (row[field] === old[fresh.id]) set(row, field, fresh[field], fresh.id);
            else result.skipped.push(fresh.id + '.' + field);
        }
        if (fresh.properties?.readable && row.properties?.readable == null && row.description === fresh.description)
            set(row, 'properties', { ...row.properties, readable: true }, fresh.id);
        if (fresh.properties?.visibleDescription && row.description === fresh.description
            && row.properties?.visibleDescription == null)
            set(row.properties, 'visibleDescription', fresh.properties.visibleDescription, fresh.id);
        if (fresh.id === 'lr_press') {
            if (!row.aliases?.length && row.description === fresh.description)
                set(row, 'aliases', fresh.aliases, fresh.id);
            for (const step of row.interactable?.transitions || []) {
                const original = fresh.interactable.transitions.find(next => next.from === step.from && next.to === step.to);
                if (original && step.resultText === original.resultText.split(' The slot is spent.')[0])
                    set(step, 'resultText', original.resultText, 'lr_press.' + step.to);
            }
        }
        if (fresh.id === 'lr_mara' && Array.isArray(row.dialogueTopics)) {
            for (const topic of fresh.dialogueTopics.filter(item => ['the correction', 'the risk'].includes(item.topic)))
                if (!row.dialogueTopics.some(item => item.topic === topic.topic)) {
                    row.dialogueTopics.push(topic);
                    result.applied.push('lr_mara.' + topic.topic);
                }
        }
        for (const exit of fresh.exits || []) {
            if (!exit.closedListenText) continue;
            const existing = row.exits?.find(item => item?.doorId === exit.doorId
                && item.targetLocationId === exit.targetLocationId && item.physicalDoor !== false);
            if (existing && existing.closedListenText == null)
                set(existing, 'closedListenText', exit.closedListenText, fresh.id);
        }
    }
    if (world.hudConfig?.timeStep === 2 && world.actionRules.minutes === 1)
        set(world.hudConfig, 'timeStep', 1, world.id);
    if (world.narrationStyle == null) set(world, 'narrationStyle', source.narrationStyle, world.id);
    set(world, 'linnetReachRevision', source.linnetReachRevision, world.id);
    return result;
}

const api = { createLinnetReachWorld, updateInstalled };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.HordeLinnetReachWorld = api;
})(globalThis);
