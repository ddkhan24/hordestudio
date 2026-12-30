(function (root) {
'use strict';

function createCedarStationWorld() {
    const route = (targetLocationId, text, direction, extra = {}) => ({
        targetLocationId, text, direction, travelTime: 2, physicalDoor: false, ...extra
    });
    const studioDoor = { doorId: 'cs_studio_door', physicalDoor: true,
        doorInitialState: 'closed', requiredItem: 'Studio Key' };
    const place = (id, name, mapType, description, exits, extra = {}) => ({
        id, name, region: 'Cedar Station', mapType, description, exits, ...extra
    });
    const object = (id, name, type, locationId, extra = {}) => ({
        id, name, type, locationId, startLocation: locationId, ...extra
    });
    return {
        id: 'cedar_station', name: 'Cedar Station', icon: '🚉',
        description: 'An after-hours community radio station with two floors, shared doors, and a signal that should have gone silent.',
        intro: 'Rain drums on the platform canopy. You have one hour to get Cedar Station ready for the evening broadcast. Through the lobby window you can see a worktable, a cabinet, and a stairwell. The studio upstairs still has its old lock.',
        dmPrompt: 'You run a small community radio station on the edge of a storm. Keep the viewpoint with the player. The studio is upstairs, past the landing. Samira, the sound engineer, follows her shift schedule. The station ledger records real movement, object placement and door changes. Ground narration in those facts. A stray signal is a mystery to investigate, not an excuse to move the player or add equipment.',
        outputLanguage: 'en',
        startLocationId: 'cs_platform',
        locations: [
            place('cs_platform', 'Rain Platform', 'outdoor', 'A canopy shelters the old platform and the station entrance.',
                [route('cs_lobby', 'inside to the Lobby', 'inside'), route('cs_yard', 'east to the Service Yard', 'east')]),
            place('cs_lobby', 'Lobby', 'room', 'A scarred worktable, a cabinet with a brass latch and a stairwell sit beside the entrance.',
                [route('cs_platform', 'out to the Rain Platform', 'out'), route('cs_landing', 'up to the Landing', 'up')], { mapFloor: '1' }),
            place('cs_landing', 'Landing', 'room', 'The stairs end at the studio door. A strip of daylight reaches across the landing.',
                [route('cs_lobby', 'down to the Lobby', 'down'), route('cs_studio', 'east to the Studio', 'east', studioDoor)], { mapFloor: '2' }),
            place('cs_studio', 'Studio', 'room', 'The mixing desk overlooks the tracks. A red needle moves on one of the meters.',
                [route('cs_landing', 'west to the Landing', 'west', studioDoor)], { mapFloor: '2' }),
            place('cs_yard', 'Service Yard', 'outdoor', 'A gravel yard framed by cables and runoff grates.',
                [route('cs_platform', 'west to the Rain Platform', 'west')])
        ],
        entities: [
            object('cs_table', 'Worktable', 'interactable', 'cs_lobby', { aliases: ['table'], properties: { supportsItems: true } }),
            object('cs_cabinet', 'Cabinet', 'interactable', 'cs_lobby', {
                interactable: { initialState: 'closed', states: ['closed', 'open'],
                    transitions: [{ from: 'closed', to: 'open' }, { from: 'open', to: 'closed' }] }
            }),
            object('cs_mug', 'Blue Mug', 'item', 'cs_lobby', {
                playerDescription: 'Blue stoneware. The glaze stops just short of the rough foot ring.'
            }),
            object('cs_key', 'Studio Key', 'item', 'cs_lobby', { properties: { containerId: 'cs_cabinet' } }),
            object('cs_samira', 'Samira Vale', 'npc', 'cs_lobby', {
                persona: 'An exacting sound engineer. Direct, dry, and careful with borrowed equipment.',
                schedule: [{ time: '17:00', locationId: 'cs_lobby', activity: 'checking the shift sheet' },
                    { time: '17:10', locationId: 'cs_landing', activity: 'walking upstairs' },
                    { time: '17:20', locationId: 'cs_studio', activity: 'checking the broadcast desk' }]
            })
        ],
        scheduledEvents: [{
            id: 'cs_yard_closure', title: 'Service Yard flooded', dueMinute: 17 * 60 + 20,
            locationId: 'cs_yard', conditionOnTrigger: 'Service Yard route impassable after flooding',
            description: 'The storm backs up the drains and washes out the path from the platform.'
        }],
        hudConfig: { timeStep: 5, startTimeHours: 17, startTimeMinutes: 0, enableSchedules: true, showClock: true, showInventory: true },
        gameRules: { profileId: 'slice_of_life', modules: {
            stats: false, health: false, conditions: false, checks: false, inventory: true,
            equipment: false, commerce: false, quests: false, relationships: true, schedules: true, livingWorld: true
        } },
        kernel: { enabled: true, sceneDrafts: true, sceneDraftProtocol: 'scene_draft_v2' },
        worldAgent: { enabled: false }
    };
}

root.HordeCedarStationWorld = { createCedarStationWorld };
})(globalThis);
