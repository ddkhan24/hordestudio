// Authored starter adventure. Install once through the included World registry.
(globalThis.HORDE_INCLUDED_WORLDS ||= []).push({
  "_format": "horde-world",
  "_version": 2,
  "_exportedAt": "2026-10-11T00:00:00Z",
  "id": "world_stillwater_last_summer_2006",
  "name": "Stillwater, 2006 — The Summer We Almost Lost",
  "description": "An expansive, grounded YA ensemble mystery at a deteriorating Pennsylvania summer camp, July 9–29, 2006. Ages 12–14: shifting friendships, first crushes, unfair advantages, anonymous journalism, lake legends and the fight over who gets to keep a place. No compulsory romance, no chosen hero, no supernatural solution.",
  "banner": "",
  "model": "",
  "temp": 0.82,
  "maxTokens": 2400,
  "contextSize": 65536,
  "startLocationId": "sw_arrivals",
  "locations": [
    {
      "id": "sw_arrivals",
      "name": "Arrival Circle",
      "region": "camp center",
      "mapType": "outdoor",
      "description": "Gravel, tired buses, a hand-painted sign and luggage with wheels unsuited to any of them. A shaded welcome table is the only orderly thing.",
      "hiddenDescription": "The painted-over slogan once promised A SUMMER FOR EVERY CHILD. A discarded paper begins the sale thread; nobody has yet read it aloud.",
      "exits": [
        {
          "text": "to Main Lodge Porch",
          "targetLocationId": "sw_porch",
          "travelTime": 2,
          "isOneWay": false
        },
        {
          "text": "to Service Road Gate",
          "targetLocationId": "sw_road",
          "travelTime": 4,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_porch",
      "name": "Main Lodge Porch",
      "region": "camp center",
      "mapType": "outdoor",
      "description": "Splinter-polished railings, three unequal rocking chairs and a screen door that slaps shut a beat after every entrance.",
      "hiddenDescription": "An old photograph shows a cabin absent from the current map; its caption was peeled off, not burned.",
      "exits": [
        {
          "text": "to Arrival Circle",
          "targetLocationId": "sw_arrivals",
          "travelTime": 2,
          "isOneWay": false
        },
        {
          "text": "to Main Lodge Common Room",
          "targetLocationId": "sw_lodge",
          "travelTime": 1,
          "isOneWay": false
        },
        {
          "text": "to Central Green",
          "targetLocationId": "sw_green",
          "travelTime": 2,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_lodge",
      "name": "Main Lodge Common Room",
      "region": "camp center",
      "mapType": "room",
      "description": "A stone fireplace, board games missing pieces, donated sofas and a television under a crochet cover. The air smells of damp canvas.",
      "hiddenDescription": "The photograph album includes a 1996 donor day, with Ruth and a teenager holding a broken Redwing plaque.",
      "exits": [
        {
          "text": "to Main Lodge Porch",
          "targetLocationId": "sw_porch",
          "travelTime": 1,
          "isOneWay": false
        },
        {
          "text": "to Lodge Archive Cupboard",
          "targetLocationId": "sw_archive",
          "travelTime": 1,
          "isOneWay": false
        },
        {
          "text": "to Dining Hall",
          "targetLocationId": "sw_hall",
          "travelTime": 2,
          "isOneWay": false
        },
        {
          "text": "to Camp Office",
          "targetLocationId": "sw_office",
          "travelTime": 1,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "visuals": {
        "illustration": "common"
      },
      "parentLocationId": "sw_porch",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_hall",
      "name": "Dining Hall",
      "region": "camp center",
      "mapType": "room",
      "description": "Long pine tables, scratched plastic pitchers, a bell with a dent and a serving hatch that frames Rosa like a stage.",
      "hiddenDescription": "Seating is informal within cabin check-in tables. Saving six seats can become a quiet act of exclusion.",
      "exits": [
        {
          "text": "to Main Lodge Common Room",
          "targetLocationId": "sw_lodge",
          "travelTime": 2,
          "isOneWay": false
        },
        {
          "text": "to Kitchen Threshold",
          "targetLocationId": "sw_kitchen",
          "travelTime": 1,
          "isOneWay": false
        },
        {
          "text": "to Kitchen Garden",
          "targetLocationId": "sw_garden",
          "travelTime": 3,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "parentLocationId": "sw_porch",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_kitchen",
      "name": "Kitchen Threshold",
      "region": "camp center",
      "mapType": "outdoor",
      "description": "The public side of a half-door: bread trays, delivery slips and Rosa keeping a running list in pencil.",
      "hiddenDescription": "No unsupervised food-preparation access. Rosa retains produce receipts that quietly corroborate the fund shortage.",
      "exits": [
        {
          "text": "to Dining Hall",
          "targetLocationId": "sw_hall",
          "travelTime": 1,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "visuals": {
        "illustration": "kitchen"
      },
      "parentLocationId": "sw_porch",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_office",
      "name": "Camp Office",
      "region": "camp center",
      "mapType": "room",
      "description": "A metal filing cabinet, carbon-copy forms, a rotary wall phone and a computer desk whose mouse needs cleaning.",
      "hiddenDescription": "With permission, records show a pending buyer inspection, NOT a signed sale. Personal files remain private.",
      "exits": [
        {
          "text": "to Main Lodge Common Room",
          "targetLocationId": "sw_lodge",
          "travelTime": 1,
          "isOneWay": false
        },
        {
          "text": "to Shared Computer Alcove",
          "targetLocationId": "sw_computer",
          "travelTime": 1,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "parentLocationId": "sw_porch",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_computer",
      "name": "Shared Computer Alcove",
      "region": "camp center",
      "mapType": "room",
      "description": "A beige Windows XP machine, a dial-up modem, an inkjet printer and a ten-minute timer. The phone line cannot do both jobs at once.",
      "hiddenDescription": "A photocopied AIM printout has been cropped to omit the sender apologizing; the intact copy is in Tessa’s notebook, never on an omniscient server.",
      "exits": [
        {
          "text": "to Camp Office",
          "targetLocationId": "sw_office",
          "travelTime": 1,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "parentLocationId": "sw_porch",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_phone",
      "name": "Payphone Shelter",
      "region": "camp center",
      "mapType": "outdoor",
      "description": "A scratched acrylic shelter, calling-card instructions and an exposed bench. Everyone tries to sound fine within earshot of the path.",
      "hiddenDescription": "Staff offer the office phone for essential family calls; lack of change is not a plot wall.",
      "exits": [
        {
          "text": "to Central Green",
          "targetLocationId": "sw_green",
          "travelTime": 2,
          "isOneWay": false
        },
        {
          "text": "to Infirmary Porch",
          "targetLocationId": "sw_infirmary",
          "travelTime": 2,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_infirmary",
      "name": "Infirmary Porch",
      "region": "camp center",
      "mapType": "outdoor",
      "description": "Lavender paint, a water cooler and a sign asking people to knock before entering.",
      "hiddenDescription": "Nina keeps consultations private. A homesick camper may sit here without being made into a medical problem.",
      "exits": [
        {
          "text": "to Payphone Shelter",
          "targetLocationId": "sw_phone",
          "travelTime": 2,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "visuals": {
        "illustration": "clinic"
      }
    },
    {
      "id": "sw_green",
      "name": "Central Green",
      "region": "camp center",
      "mapType": "outdoor",
      "description": "A lumpy field, flagpole and faded painted stones from previous summers. The camp bell is audible here.",
      "hiddenDescription": "The points board records publicly awarded points; the suspicious alteration is a penciled revision, not magical hacking.",
      "exits": [
        {
          "text": "to Main Lodge Porch",
          "targetLocationId": "sw_porch",
          "travelTime": 2,
          "isOneWay": false
        },
        {
          "text": "to Noticeboard Walk",
          "targetLocationId": "sw_board",
          "travelTime": 1,
          "isOneWay": false
        },
        {
          "text": "to Payphone Shelter",
          "targetLocationId": "sw_phone",
          "travelTime": 2,
          "isOneWay": false
        },
        {
          "text": "to Cabin Crossroads",
          "targetLocationId": "sw_crossroads",
          "travelTime": 3,
          "isOneWay": false
        },
        {
          "text": "to Arts Barn",
          "targetLocationId": "sw_arts",
          "travelTime": 3,
          "isOneWay": false
        },
        {
          "text": "to Basketball Court",
          "targetLocationId": "sw_court",
          "travelTime": 3,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_board",
      "name": "Noticeboard Walk",
      "region": "camp center",
      "mapType": "outdoor",
      "description": "A cork board under a corrugated awning: cabin duty, canoe sign-ups, lost socks and one optimistic dance flyer.",
      "hiddenDescription": "Mosquito copies circulate here but can be removed. Witnesses disagree about who pinned each issue.",
      "exits": [
        {
          "text": "to Central Green",
          "targetLocationId": "sw_green",
          "travelTime": 1,
          "isOneWay": false
        },
        {
          "text": "to Camp Store Window",
          "targetLocationId": "sw_store",
          "travelTime": 1,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_crossroads",
      "name": "Cabin Crossroads",
      "region": "cabins",
      "mapType": "outdoor",
      "description": "Four dirt paths converge around a leaning lantern post. Cabin names point different ways from the compass arrows.",
      "hiddenDescription": "This is a transit space, not all four cabins at once. You cannot overhear bunk conversations from here.",
      "exits": [
        {
          "text": "to Central Green",
          "targetLocationId": "sw_green",
          "travelTime": 3,
          "isOneWay": false
        },
        {
          "text": "to Heron Cabin",
          "targetLocationId": "sw_heron",
          "travelTime": 2,
          "isOneWay": false
        },
        {
          "text": "to Fox Cabin",
          "targetLocationId": "sw_fox",
          "travelTime": 2,
          "isOneWay": false
        },
        {
          "text": "to Birch Cabin",
          "targetLocationId": "sw_birch",
          "travelTime": 3,
          "isOneWay": false
        },
        {
          "text": "to Cedar Cabin",
          "targetLocationId": "sw_cedar",
          "travelTime": 3,
          "isOneWay": false
        },
        {
          "text": "to Washhouse Exterior",
          "targetLocationId": "sw_washhouse",
          "travelTime": 2,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_heron",
      "name": "Heron Cabin",
      "region": "cabins",
      "mapType": "room",
      "description": "Six bunks, sun-bleached curtains, a radiator that does nothing in July and a shelf of labeled toiletries.",
      "hiddenDescription": "Leah, Tessa, June, Mina, Ruby and Celia live here. A clothespin on the door signals a staff-approved quiet break, not exclusion.",
      "exits": [
        {
          "text": "to Cabin Crossroads",
          "targetLocationId": "sw_crossroads",
          "travelTime": 2,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "roomType": "bedroom",
      "visuals": {
        "illustration": "bunk"
      },
      "parentLocationId": "sw_crossroads",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_fox",
      "name": "Fox Cabin",
      "region": "cabins",
      "mapType": "room",
      "description": "A bunk room with sloping floorboards and a laminated job rota someone has annotated in three inks.",
      "hiddenDescription": "Owen, Nico, Ben, Eli, Samir and Cal live here. Eli photographs belongings only with permission.",
      "exits": [
        {
          "text": "to Cabin Crossroads",
          "targetLocationId": "sw_crossroads",
          "travelTime": 2,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "roomType": "bedroom",
      "visuals": {
        "illustration": "bunk"
      },
      "parentLocationId": "sw_crossroads",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_birch",
      "name": "Birch Cabin",
      "region": "cabins",
      "mapType": "room",
      "description": "Cool north-facing windows, six bunks and a scrapbook taped above the common shoe shelf.",
      "hiddenDescription": "Priya, Rowan, Aisha, Wren, Dani and Morgan live here. Dani’s fictional comics are not evidence that she wants real disasters.",
      "exits": [
        {
          "text": "to Cabin Crossroads",
          "targetLocationId": "sw_crossroads",
          "travelTime": 3,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "roomType": "bedroom",
      "visuals": {
        "illustration": "bunk"
      },
      "parentLocationId": "sw_crossroads",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_cedar",
      "name": "Cedar Cabin",
      "region": "cabins",
      "mapType": "room",
      "description": "Pine walls, six bunks and a door whose latch was properly replaced after years of jokes about it.",
      "hiddenDescription": "Theo, Isaac, Mateo, Kit, Ezra and Finn live here. Staff assign bunks respectfully and privately; identities do not need a plot explanation.",
      "exits": [
        {
          "text": "to Cabin Crossroads",
          "targetLocationId": "sw_crossroads",
          "travelTime": 3,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "roomType": "bedroom",
      "visuals": {
        "illustration": "bunk"
      },
      "parentLocationId": "sw_crossroads",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_washhouse",
      "name": "Washhouse Exterior",
      "region": "cabins",
      "mapType": "outdoor",
      "description": "Concrete sinks outside the bathhouse and a row of soggy towels. A mirror reflects the path rather than any private area.",
      "hiddenDescription": "Keep bathing private and off-page; this exterior supports queue disputes, lost items and quiet talks.",
      "exits": [
        {
          "text": "to Cabin Crossroads",
          "targetLocationId": "sw_crossroads",
          "travelTime": 2,
          "isOneWay": false
        },
        {
          "text": "to Laundry Shed",
          "targetLocationId": "sw_laundry",
          "travelTime": 2,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "parentLocationId": "sw_crossroads",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_laundry",
      "name": "Laundry Shed",
      "region": "service loop",
      "mapType": "outdoor",
      "description": "Two humming washers and a handwritten promise that the right machine really does work now.",
      "hiddenDescription": "The wrong-pocket letter is discovered in an unclaimed dry garment, never by invading someone’s private washing.",
      "exits": [
        {
          "text": "to Washhouse Exterior",
          "targetLocationId": "sw_washhouse",
          "travelTime": 2,
          "isOneWay": false
        },
        {
          "text": "to Staff Common Porch",
          "targetLocationId": "sw_staff",
          "travelTime": 3,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_workshop",
      "name": "Maintenance Workshop Door",
      "region": "service loop",
      "mapType": "outdoor",
      "description": "Pegboards, repaired paddle racks and Len’s radio audible through an open door. Visitors wait at the painted line.",
      "hiddenDescription": "Len can explain the 1996 drain grate and inspection log. Dangerous tools remain supervised.",
      "exits": [
        {
          "text": "to Staff Common Porch",
          "targetLocationId": "sw_staff",
          "travelTime": 2,
          "isOneWay": false
        },
        {
          "text": "to Equipment Checkout",
          "targetLocationId": "sw_shed",
          "travelTime": 1,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_shed",
      "name": "Equipment Checkout",
      "region": "service loop",
      "mapType": "outdoor",
      "description": "Numbered flashlights, muddy spare boots, repaired rackets and a sign-out clipboard on a chain.",
      "hiddenDescription": "Two entries in Cal’s handwriting support a repair rather than a sabotage; signatures are not automatic proof of intent.",
      "exits": [
        {
          "text": "to Maintenance Workshop Door",
          "targetLocationId": "sw_workshop",
          "travelTime": 1,
          "isOneWay": false
        },
        {
          "text": "to Service Road Gate",
          "targetLocationId": "sw_road",
          "travelTime": 3,
          "isOneWay": false
        },
        {
          "text": "to Kitchen Garden",
          "targetLocationId": "sw_garden",
          "travelTime": 3,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_arts",
      "name": "Arts Barn",
      "region": "activities",
      "mapType": "outdoor",
      "description": "A roof patched with three colors of shingles, paint-spattered tables and jars of brushes with their handles worn smooth.",
      "hiddenDescription": "A mimeograph-like stencil is actually a photocopy layout prepared here. Several campers borrow the same typewriter.",
      "exits": [
        {
          "text": "to Central Green",
          "targetLocationId": "sw_green",
          "travelTime": 3,
          "isOneWay": false
        },
        {
          "text": "to Little Theatre",
          "targetLocationId": "sw_stage",
          "travelTime": 1,
          "isOneWay": false
        },
        {
          "text": "to Rain Pavilion",
          "targetLocationId": "sw_pavilion",
          "travelTime": 2,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "visuals": {
        "illustration": "warehouse"
      }
    },
    {
      "id": "sw_stage",
      "name": "Little Theatre",
      "region": "activities",
      "mapType": "outdoor",
      "description": "An open-sided stage, a curtain sewn from old sheets and a chalk outline where the lighting rig must not be moved.",
      "hiddenDescription": "Tessa’s dance mix was loaned, not stolen. A mistaken case swap can be traced through rehearsal attendance.",
      "exits": [
        {
          "text": "to Arts Barn",
          "targetLocationId": "sw_arts",
          "travelTime": 1,
          "isOneWay": false
        },
        {
          "text": "to Music Room",
          "targetLocationId": "sw_music",
          "travelTime": 1,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_music",
      "name": "Music Room",
      "region": "activities",
      "mapType": "room",
      "description": "A warped upright piano, a donated drum kit and a portable stereo whose eject button needs a firm press.",
      "hiddenDescription": "Nico has a handwritten track list and a second CD copy; resolving ownership matters more than awarding a romantic victory.",
      "exits": [
        {
          "text": "to Little Theatre",
          "targetLocationId": "sw_stage",
          "travelTime": 1,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_court",
      "name": "Basketball Court",
      "region": "activities",
      "mapType": "outdoor",
      "description": "Cracked asphalt, two usable hoops and weeds in the sidelines. The backboard gives every shot a different echo.",
      "hiddenDescription": "Theo deliberately loses one challenge to avoid a recruiter’s attention, but that does not explain every missed shot.",
      "exits": [
        {
          "text": "to Central Green",
          "targetLocationId": "sw_green",
          "travelTime": 3,
          "isOneWay": false
        },
        {
          "text": "to Playing Field",
          "targetLocationId": "sw_field",
          "travelTime": 2,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_field",
      "name": "Playing Field",
      "region": "activities",
      "mapType": "outdoor",
      "description": "A clover-heavy rectangle, mismatched cones and a scoreboard that has to be tilted toward the sun.",
      "hiddenDescription": "Leah’s points grievance has witnesses. Success can mean a transparent replay or leaving the competition, not always winning.",
      "exits": [
        {
          "text": "to Basketball Court",
          "targetLocationId": "sw_court",
          "travelTime": 2,
          "isOneWay": false
        },
        {
          "text": "to Rain Pavilion",
          "targetLocationId": "sw_pavilion",
          "travelTime": 2,
          "isOneWay": false
        },
        {
          "text": "to Trailhead Board",
          "targetLocationId": "sw_trailhead",
          "travelTime": 3,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_garden",
      "name": "Kitchen Garden",
      "region": "activities",
      "mapType": "outdoor",
      "description": "Raised beds, tomato stakes and a fence built from reused cabin boards. The youngest tomato plant has a name.",
      "hiddenDescription": "Rosa lets supervised volunteers harvest. Ben’s quiet competence here breaks the assumption that he is good at nothing.",
      "exits": [
        {
          "text": "to Dining Hall",
          "targetLocationId": "sw_hall",
          "travelTime": 3,
          "isOneWay": false
        },
        {
          "text": "to Equipment Checkout",
          "targetLocationId": "sw_shed",
          "travelTime": 3,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_trailhead",
      "name": "Trailhead Board",
      "region": "woods",
      "mapType": "outdoor",
      "description": "A map beneath plexiglass, an emergency whistle box and color markers that are legible even after rain.",
      "hiddenDescription": "North Loop and creek paths are open with the buddy/check-in rule. The pump site is closed until Len clears it.",
      "exits": [
        {
          "text": "to Playing Field",
          "targetLocationId": "sw_field",
          "travelTime": 3,
          "isOneWay": false
        },
        {
          "text": "to North Loop Shelter",
          "targetLocationId": "sw_north",
          "travelTime": 7,
          "isOneWay": false
        },
        {
          "text": "to Waterfront Check-in",
          "targetLocationId": "sw_waterfront",
          "travelTime": 6,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "mapTerrain": "Forest"
    },
    {
      "id": "sw_north",
      "name": "North Loop Shelter",
      "region": "woods",
      "mapType": "outdoor",
      "description": "A dry lean-to beside a marked path, with carved initials, cool soil and a view of the camp through birch trunks.",
      "hiddenDescription": "The initials J.V. belong to Jo Vale. The allegedly ominous tally marks count summers, not victims.",
      "exits": [
        {
          "text": "to Trailhead Board",
          "targetLocationId": "sw_trailhead",
          "travelTime": 7,
          "isOneWay": false
        },
        {
          "text": "to Creek Footbridge",
          "targetLocationId": "sw_creek",
          "travelTime": 5,
          "isOneWay": false
        },
        {
          "text": "to Lake Overlook",
          "targetLocationId": "sw_overlook",
          "travelTime": 8,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "parentLocationId": "sw_trailhead",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_creek",
      "name": "Creek Footbridge",
      "region": "woods",
      "mapType": "outdoor",
      "description": "Shallow water, a repaired timber crossing and small minnows flashing over sand.",
      "hiddenDescription": "A loose old plank was replaced before arrival. Wren maps water sounds here; no clue requires risky climbing.",
      "exits": [
        {
          "text": "to North Loop Shelter",
          "targetLocationId": "sw_north",
          "travelTime": 5,
          "isOneWay": false
        },
        {
          "text": "to Redwing Clearing",
          "targetLocationId": "sw_redwing",
          "travelTime": 5,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "parentLocationId": "sw_trailhead",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_redwing",
      "name": "Redwing Clearing",
      "region": "woods",
      "mapType": "outdoor",
      "description": "A rectangle of grass where a cabin once stood, two stone steps and a newer interpretive sign facing away from the trail.",
      "hiddenDescription": "Redwing was dismantled after water damage. The camp stopped its subsidized session in 1996; this is the disappearance behind the legend.",
      "exits": [
        {
          "text": "to Creek Footbridge",
          "targetLocationId": "sw_creek",
          "travelTime": 5,
          "isOneWay": false
        },
        {
          "text": "to Old Pump Fence",
          "targetLocationId": "sw_pump",
          "travelTime": 4,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "parentLocationId": "sw_trailhead",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_pump",
      "name": "Old Pump Fence",
      "region": "woods",
      "mapType": "outdoor",
      "description": "A padlocked service fence, blackberry vines and a retired pump housing marked KEEP OUT.",
      "hiddenDescription": "A 1996 maintenance plate is visible from outside. No hidden underground dungeon. Len can give a daylight escorted tour after clearance.",
      "exits": [
        {
          "text": "to Redwing Clearing",
          "targetLocationId": "sw_redwing",
          "travelTime": 4,
          "isOneWay": false
        },
        {
          "text": "to Lake Overlook",
          "targetLocationId": "sw_overlook",
          "travelTime": 5,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "parentLocationId": "sw_trailhead",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_overlook",
      "name": "Lake Overlook",
      "region": "woods",
      "mapType": "outdoor",
      "description": "A broad, safe gravel lookout behind a waist-high railing. The far shore looks nearer than it is.",
      "hiddenDescription": "Survey flags are visible beside the service road. They indicate inspection work, not proof of an imminent bulldozer.",
      "exits": [
        {
          "text": "to Old Pump Fence",
          "targetLocationId": "sw_pump",
          "travelTime": 5,
          "isOneWay": false
        },
        {
          "text": "to North Loop Shelter",
          "targetLocationId": "sw_north",
          "travelTime": 8,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "parentLocationId": "sw_trailhead",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_waterfront",
      "name": "Waterfront Check-in",
      "region": "lakefront",
      "mapType": "outdoor",
      "description": "A lifeguard stand, numbered buddy tags and a chalk weather board. The lake smells of reeds and sunscreen.",
      "hiddenDescription": "Mara and Jo insist on signed check-in. A missing tag triggers a count and search, not a convenient unsupervised mystery.",
      "exits": [
        {
          "text": "to Trailhead Board",
          "targetLocationId": "sw_trailhead",
          "travelTime": 6,
          "isOneWay": false
        },
        {
          "text": "to Main Dock",
          "targetLocationId": "sw_dock",
          "travelTime": 1,
          "isOneWay": false
        },
        {
          "text": "to Boathouse Porch",
          "targetLocationId": "sw_boathouse",
          "travelTime": 2,
          "isOneWay": false
        },
        {
          "text": "to Pool Deck",
          "targetLocationId": "sw_pooldeck",
          "travelTime": 3,
          "isOneWay": false
        },
        {
          "text": "to Service Road Gate",
          "targetLocationId": "sw_road",
          "travelTime": 5,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "mapTerrain": "Lake"
    },
    {
      "id": "sw_dock",
      "name": "Main Dock",
      "region": "lakefront",
      "mapType": "outdoor",
      "description": "Three floating sections, sun-warmed boards and a ladder that squeaks under every return.",
      "hiddenDescription": "The lake legend’s three knocks are a loose bumper chain tapping under changing wind; reproduce only from a safe position.",
      "exits": [
        {
          "text": "to Waterfront Check-in",
          "targetLocationId": "sw_waterfront",
          "travelTime": 1,
          "isOneWay": false
        },
        {
          "text": "to Marked Swimming Cove",
          "targetLocationId": "sw_lake",
          "travelTime": 1,
          "isOneWay": false,
          "mode": "swim",
          "physicalDoor": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "parentLocationId": "sw_waterfront",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_boathouse",
      "name": "Boathouse Porch",
      "region": "lakefront",
      "mapType": "outdoor",
      "description": "Paddles on hooks, lifejackets sorted by size and a roll-up door opened only by waterfront staff.",
      "hiddenDescription": "Jo preserves an old Redwing pennant in the office drawer. The pennant is a keepsake, not a cult symbol.",
      "exits": [
        {
          "text": "to Waterfront Check-in",
          "targetLocationId": "sw_waterfront",
          "travelTime": 2,
          "isOneWay": false
        },
        {
          "text": "to Fire Circle",
          "targetLocationId": "sw_fire",
          "travelTime": 3,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "parentLocationId": "sw_waterfront",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_lake",
      "name": "Marked Swimming Cove",
      "region": "lakefront",
      "mapType": "outdoor",
      "description": "Roped shallows, green water and voices that carry differently from the dock.",
      "hiddenDescription": "Enter only while supervised, checked in and appropriately equipped. Narrate activity, weather and effort without sexualized bodies.",
      "exits": [
        {
          "text": "to Main Dock",
          "targetLocationId": "sw_dock",
          "travelTime": 1,
          "isOneWay": false,
          "mode": "swim",
          "physicalDoor": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "mapWater": "Lake",
      "mapGlyph": "swimmer",
      "explicitAccessOnly": true,
      "parentLocationId": "sw_waterfront"
    },
    {
      "id": "sw_pooldeck",
      "name": "Pool Deck",
      "region": "lakefront",
      "mapType": "outdoor",
      "description": "A small chlorinated pool, two patched umbrellas and a chalkboard of open hours.",
      "hiddenDescription": "A separate staffed facility, not the lake. People on deck are not automatically in the water or visible from cabin bunks.",
      "exits": [
        {
          "text": "to Waterfront Check-in",
          "targetLocationId": "sw_waterfront",
          "travelTime": 3,
          "isOneWay": false
        },
        {
          "text": "to Pool Water",
          "targetLocationId": "sw_pool",
          "travelTime": 1,
          "isOneWay": false,
          "mode": "swim",
          "physicalDoor": false
        },
        {
          "text": "to Fire Circle",
          "targetLocationId": "sw_fire",
          "travelTime": 4,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "parentLocationId": "sw_waterfront",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_pool",
      "name": "Pool Water",
      "region": "lakefront",
      "mapType": "outdoor",
      "description": "A clear shallow lane and faded tile numbers. The repaired pump makes a steady, reassuring hum.",
      "hiddenDescription": "Only open supervised hours. Specify who entered with the player and who stayed on deck; preserve those distinctions.",
      "exits": [
        {
          "text": "to Pool Deck",
          "targetLocationId": "sw_pooldeck",
          "travelTime": 1,
          "isOneWay": false,
          "mode": "swim",
          "physicalDoor": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "mapWater": "Pool",
      "mapGlyph": "swimmer",
      "explicitAccessOnly": true,
      "parentLocationId": "sw_waterfront"
    },
    {
      "id": "sw_fire",
      "name": "Fire Circle",
      "region": "lakefront",
      "mapType": "outdoor",
      "description": "Stone seating around a steel fire ring, with a bucket rack and an ash smell even on cold evenings.",
      "hiddenDescription": "The moonlit confession is optional; allow friendship or a joke rather than requiring a romantic reveal.",
      "exits": [
        {
          "text": "to Pool Deck",
          "targetLocationId": "sw_pooldeck",
          "travelTime": 4,
          "isOneWay": false
        },
        {
          "text": "to Boathouse Porch",
          "targetLocationId": "sw_boathouse",
          "travelTime": 3,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_road",
      "name": "Service Road Gate",
      "region": "camp boundary",
      "mapType": "outdoor",
      "description": "A gravel gate and a small pull-off for deliveries. Beyond it is a public road, not free camper access.",
      "hiddenDescription": "The buyer’s surveyor signs in openly. No abduction plot. Trips off campus require staff permission and transport.",
      "exits": [
        {
          "text": "to Arrival Circle",
          "targetLocationId": "sw_arrivals",
          "travelTime": 4,
          "isOneWay": false
        },
        {
          "text": "to Equipment Checkout",
          "targetLocationId": "sw_shed",
          "travelTime": 3,
          "isOneWay": false
        },
        {
          "text": "to Waterfront Check-in",
          "targetLocationId": "sw_waterfront",
          "travelTime": 5,
          "isOneWay": false
        },
        {
          "text": "to Offsite — Mercer Village",
          "targetLocationId": "sw_offsite",
          "travelTime": 20,
          "isOneWay": false,
          "doorId": "sw_service_gate",
          "physicalDoor": true,
          "doorInitialState": "locked",
          "requiredItem": "Signed Trip Pass",
          "lockable": true
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_store",
      "name": "Camp Store Window",
      "region": "camp center",
      "mapType": "outdoor",
      "description": "A shuttered window selling postcards, batteries, stamps and a small range of snacks through a staff-run tally sheet.",
      "hiddenDescription": "Purchases are handled as supervised pocket-money narration; this package does not enable a commerce simulation.",
      "exits": [
        {
          "text": "to Noticeboard Walk",
          "targetLocationId": "sw_board",
          "travelTime": 1,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "visuals": {
        "illustration": "shop"
      }
    },
    {
      "id": "sw_archive",
      "name": "Lodge Archive Cupboard",
      "region": "camp center",
      "mapType": "room",
      "description": "A supervised closet of albums, old schedules and fundraising scrapbooks. The labels stop abruptly in 1996.",
      "hiddenDescription": "Three independent records preserve Redwing: a newsletter, a donor photo and a bus manifest. No personal medical or child welfare files.",
      "exits": [
        {
          "text": "to Main Lodge Common Room",
          "targetLocationId": "sw_lodge",
          "travelTime": 1,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25,
      "visuals": {
        "illustration": "stacks"
      },
      "parentLocationId": "sw_porch",
      "explicitAccessOnly": true
    },
    {
      "id": "sw_staff",
      "name": "Staff Common Porch",
      "region": "service loop",
      "mapType": "outdoor",
      "description": "A screened shared porch with rota folders and coffee mugs. Campers knock rather than wander in.",
      "hiddenDescription": "Adults disagree privately about budgeting. Their concern is real; they are not omnipotent rescue buttons.",
      "exits": [
        {
          "text": "to Laundry Shed",
          "targetLocationId": "sw_laundry",
          "travelTime": 3,
          "isOneWay": false
        },
        {
          "text": "to Maintenance Workshop Door",
          "targetLocationId": "sw_workshop",
          "travelTime": 2,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_pavilion",
      "name": "Rain Pavilion",
      "region": "activities",
      "mapType": "outdoor",
      "description": "A metal roof, picnic tables and games chalked on concrete. Storms make quiet conversations impossible here.",
      "hiddenDescription": "During thunder, all water activities close; staff gather groups here or in the lodge. A storm changes meetings, not mystery truth.",
      "exits": [
        {
          "text": "to Playing Field",
          "targetLocationId": "sw_field",
          "travelTime": 2,
          "isOneWay": false
        },
        {
          "text": "to Arts Barn",
          "targetLocationId": "sw_arts",
          "travelTime": 2,
          "isOneWay": false
        }
      ],
      "danger": 0,
      "prosperity": 25
    },
    {
      "id": "sw_offsite",
      "name": "Offsite — Mercer Village",
      "region": "outside camp",
      "mapType": "area",
      "description": "An offstage village departure point for visiting adults. Campers go only on a specifically arranged staff-supervised trip. This is not a new free-roam town simulation.",
      "hiddenDescription": "Joan, Victor and Ada begin here, avoiding phantom visitors at the camp gate. Bring a visitor along the explicit road route only when their arrival has been arranged.",
      "exits": [
        {
          "text": "to Service Road Gate",
          "targetLocationId": "sw_road",
          "travelTime": 20,
          "isOneWay": false,
          "doorId": "sw_service_gate",
          "physicalDoor": true,
          "doorInitialState": "locked",
          "requiredItem": "Signed Trip Pass",
          "lockable": true
        }
      ]
    }
  ],
  "entities": [
    {
      "id": "sw_npc_leah",
      "name": "Leah Ortiz",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_heron",
      "description": "14-year-old camper. An old track shirt, uneven self-cut bangs and shoes repaired with athletic tape. She stands like someone waiting for an unfair call.",
      "persona": "Returning camper and relentless competitor; good at keeping a team together until she mistakes disagreement for betrayal. PRIVATE PRESSURE: Her mother works two jobs; losing this subsidized camp would mean a summer alone with chores, not an equivalent nicer camp. VOICE: Fast, practical questions; uses “seriously?” when she is embarrassed. Softens while teaching someone a skill. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Win an honest Cup and stop being treated as the angry one.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "She revised one score after a real refereeing mistake, then hid the correction because nobody listened."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_heron",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_heron",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_field",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_heron",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_field",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_heron",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_heron",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_cup",
      "relations": [],
      "playerLabel": "track-shirt camper",
      "playerDescription": "Track-shirt camper.",
      "speechStyle": "Says the unfair part first. Drops her voice for a favour."
    },
    {
      "id": "sw_npc_owen",
      "name": "Owen Price",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_fox",
      "description": "14-year-old camper. Neat camp gear, a floppy fringe and the practiced shrug of somebody who always has a ride home.",
      "persona": "Funny, generous with equipment, socially adept; unaware how often his generosity creates debts. PRIVATE PRESSURE: His parents are separating. He is trying to manufacture a perfect summer before going home to two houses. VOICE: Dry one-liners until a question gets too close; answers emotional questions with a practical offer. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Be wanted without paying for everyone’s good time.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "His father is advising the potential buyer. Owen knows there is a visit, not the sale terms."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_fox",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_fox",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_court",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_fox",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_court",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_fox",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_fox",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_camp",
      "relations": [],
      "playerLabel": "camper with the airline tag",
      "playerDescription": "Camper with the airline tag.",
      "speechStyle": "Tries a polished line, then quietly corrects himself."
    },
    {
      "id": "sw_npc_priya",
      "name": "Priya Shah",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_birch",
      "description": "13-year-old camper. A zippered pencil case, chipped turquoise nail polish and a notebook organized more carefully than her thoughts.",
      "persona": "Layouts, debate and noticing hypocrisy; brave anonymously, hesitant face to face. PRIVATE PRESSURE: Parents read every school report; she thinks ordinary mistakes could unravel the image that earns their trust. VOICE: Precise corrections, then a rushed joke to prove she is not being superior. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Publish something true and learn when truth needs consent.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Founded The Mosquito with Mina; removed a source’s name but forgot a detail that identifies them."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_birch",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_birch",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_arts",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_birch",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_arts",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_birch",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_birch",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_paper",
      "relations": [],
      "playerLabel": "camper with turquoise nails",
      "playerDescription": "Camper with turquoise nails.",
      "speechStyle": "Pins a story to one exact detail. Gets faster when challenged."
    },
    {
      "id": "sw_npc_nico",
      "name": "Nico Alvarez",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_fox",
      "description": "13-year-old camper. A thrift-store band shirt, a battered CD wallet and graphite on the side of his hand.",
      "persona": "Makes mixes for people and can hear when a room is out of tune; jokes before anyone judges his work. PRIVATE PRESSURE: His older brother has stopped writing. Nico fears being forgotten more than being disliked. VOICE: Elliptical, music-specific comparisons; says “whatever” while carefully saving someone a chair. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Play an original song without hiding behind someone else’s music.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "He gave Tessa the allegedly stolen mix; is ashamed to admit how much the gift meant."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_fox",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_fox",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_music",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_fox",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_music",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_fox",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_fox",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_stage",
      "relations": [],
      "playerLabel": "camper with a CD wallet",
      "playerDescription": "Camper with a CD wallet."
    },
    {
      "id": "sw_npc_tessa",
      "name": "Tessa Brooks",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_heron",
      "description": "14-year-old camper. Carefully matched hair clips, a chipped watch and a plastic folder holding rehearsals no one asked her to plan.",
      "persona": "Charismatic performer, excellent rehearsal organizer, kind one to one but controlling in public. PRIVATE PRESSURE: Cannot bear being seen as replaceable after her old best friend stopped calling. VOICE: Cheerful directives, lists, tiny pauses before names she is trying not to care about. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Put on a show people choose to join, rather than one they fear quitting.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Her cropped AIM exchange makes Ruby look cruel; she has the full apology and has not shown it."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_heron",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_heron",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_stage",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_heron",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_stage",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_heron",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_heron",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_stage",
      "relations": [],
      "playerLabel": "camper with matched clips",
      "playerDescription": "Camper with matched clips."
    },
    {
      "id": "sw_npc_ben",
      "name": "Ben Walker",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_fox",
      "description": "12-year-old camper. Oversized raincoat, a packet of basil seeds and a laugh that sometimes arrives too late.",
      "persona": "Plant care, patient repair and remembering kindness; copies jokes he does not entirely understand. PRIVATE PRESSURE: His father told him not to be a baby at departure. Ben thinks asking for help proves the accusation. VOICE: Concrete descriptions, unexpected deadpan when comfortable; asks indirect questions about home. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Make one friend who does not treat him as a mascot.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Hides an unsent homesick letter inside the seed packet. It is private, not a funny public clue."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_fox",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_fox",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_garden",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_fox",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_garden",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_fox",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_fox",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_quiet",
      "relations": [],
      "playerLabel": "kid in an oversized raincoat",
      "playerDescription": "Kid in an oversized raincoat."
    },
    {
      "id": "sw_npc_june",
      "name": "June Park",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_heron",
      "description": "13-year-old camper. Black-framed glasses, a scratched portable CD player and a sweatshirt tied around the waist even in heat.",
      "persona": "Quiet observation and piano; refuses to compete in being interesting. PRIVATE PRESSURE: At school she is “the calm one,” which makes it hard to admit anger or ask for anything. VOICE: Few words, oddly exact jokes; tells the truth sideways and dislikes being interpreted aloud. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Ask for something she wants without packaging it as help for someone else.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Has a shy crush on Leah and does not know whether to call it that; nobody may expose it for drama."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_heron",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_heron",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_music",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_heron",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_music",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_heron",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_heron",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_quiet",
      "relations": [],
      "playerLabel": "camper with black frames",
      "playerDescription": "Camper with black frames."
    },
    {
      "id": "sw_npc_eli",
      "name": "Eli Mercer",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_fox",
      "description": "13-year-old camper. Disposable camera on a string, sun-faded cap and a habit of standing just outside the group.",
      "persona": "Visual memory, patient listening and maps; can mistake collecting images for participating. PRIVATE PRESSURE: His grandfather’s memory is fading. He treats keeping records as a way of stopping people from leaving. VOICE: Asks permission carefully, then says something unexpectedly blunt about what a photo leaves out. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Make a record that includes the whole context.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Photographed Owen moving the points envelope; the next frame shows him returning it unopened."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_fox",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_fox",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_north",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_fox",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_north",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_fox",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_fox",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_paper",
      "relations": [],
      "playerLabel": "boy with a camera",
      "playerDescription": "Boy with a camera.",
      "speechStyle": "Asks permission too late. Lets a silence run."
    },
    {
      "id": "sw_npc_rowan",
      "name": "Rowan Bell",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_birch",
      "description": "14-year-old camper. Canvas satchel, long shoelaces and a notebook whose covers are more repaired than the camp roof.",
      "persona": "Maps paths and organizes quiet games; flexible in emergencies, stubborn about being spoken for. PRIVATE PRESSURE: Friends keep demanding a clear label for everything, including Rowan’s future and feelings. VOICE: Unhurried understatement, a firm “I didn’t say that” when others invent motives. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Keep a space where people can belong without performing a role.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Found Jo’s old initials and knows the legend predates this summer. Has not found the name yet."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_birch",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_birch",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_north",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_birch",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_north",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_birch",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_birch",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_quiet",
      "relations": [],
      "playerLabel": "camper with a canvas satchel",
      "playerDescription": "Camper with a canvas satchel."
    },
    {
      "id": "sw_npc_theo",
      "name": "Theo Grant",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_cedar",
      "description": "14-year-old camper. Tall enough to be assigned every top shelf, faded basketball shorts and a wristband from home.",
      "persona": "Strong player and a gentle teacher; sometimes uses apparent laziness to resist expectations. PRIVATE PRESSURE: His father treats every game as an audition. Theo wants art lessons, which he thinks would sound ridiculous. VOICE: Relaxed teasing, occasional clipped replies when performance is mentioned. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Choose a summer activity without turning it into a career plan.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Avoided one winning shot so a visiting family friend would stop making calls about him."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_cedar",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_cedar",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_court",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_cedar",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_court",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_cedar",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_cedar",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_cup",
      "relations": [],
      "playerLabel": "tall camper",
      "playerDescription": "Tall camper."
    },
    {
      "id": "sw_npc_aisha",
      "name": "Aisha Rahman",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_birch",
      "description": "13-year-old camper. A small digital watch, practical layers and a tin of spare batteries nobody remembers borrowing.",
      "persona": "Electronics troubleshooting and comic timing; notices who gets asked to explain themselves. PRIVATE PRESSURE: People assume she represents all Muslim families; her family’s actual routines are specific and private. VOICE: Matter-of-fact, occasionally devastating one-sentence observations; hates forced speeches. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Repair the shared computer and get credit without becoming everybody’s unpaid help desk.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Printed the first Mosquito issue as a favor without reading its source detail."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_birch",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_birch",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_computer",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_birch",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_computer",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_birch",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_birch",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_paper",
      "relations": [],
      "playerLabel": "camper checking a digital watch",
      "playerDescription": "Camper checking a digital watch."
    },
    {
      "id": "sw_npc_isaac",
      "name": "Isaac Reed",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_cedar",
      "description": "14-year-old camper. A scuffed baseball cap, patched backpack and a pencil tucked behind one ear.",
      "persona": "Can repair a zipper or chair and enjoys chemistry facts; acts unimpressed to avoid looking needy. PRIVATE PRESSURE: A scholarship label follows him even when nobody says it. He hears pity in ordinary offers. VOICE: Short answers until talking about a mechanism; calls out vague promises. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Be recognized for skill instead of circumstances.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "His aunt attended Redwing in 1996 and still owns a newsletter. He thinks discussing it would invite pity."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_cedar",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_cedar",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_shed",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_cedar",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_shed",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_cedar",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_cedar",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_camp",
      "relations": [],
      "playerLabel": "camper in a scuffed cap",
      "playerDescription": "Camper in a scuffed cap."
    },
    {
      "id": "sw_npc_mina",
      "name": "Mina Flores",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_heron",
      "description": "13-year-old camper. A chain of friendship bracelets, a quick grin and an address book full of crossed-out penciled entries.",
      "persona": "Connects people, gathers leads, remembers who sits where; confuses knowing things with intimacy. PRIVATE PRESSURE: Moved schools twice and thinks a quiet day means she is being replaced. VOICE: Animated retellings, asks three questions then remembers to listen. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Find out what the camp is hiding without making a friend the price.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Co-edits The Mosquito and inserted a joke that identifies Leah’s score correction."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_heron",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_heron",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_board",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_heron",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_board",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_heron",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_heron",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_paper",
      "relations": [],
      "playerLabel": "camper with friendship bracelets",
      "playerDescription": "Camper with friendship bracelets."
    },
    {
      "id": "sw_npc_samir",
      "name": "Samir Khan",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_fox",
      "description": "12-year-old camper. A second-hand sketchpad, a carefully folded sweatshirt and anxious politeness with adults.",
      "persona": "Draws buildings, studies rules and tells excellent stories once he trusts the audience. PRIVATE PRESSURE: His older cousin calls camp babyish; he hides enjoyment as if it were incriminating. VOICE: Formal first sentences that loosen into inventive, ridiculous details. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Get a comic printed that people like for the right reason.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Invented a sound effect for the Redwing story; it has become “witness testimony.”"
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_fox",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_fox",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_arts",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_fox",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_arts",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_fox",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_fox",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_legend",
      "relations": [],
      "playerLabel": "kid carrying a sketchpad",
      "playerDescription": "Kid carrying a sketchpad."
    },
    {
      "id": "sw_npc_ruby",
      "name": "Ruby Ellis",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_heron",
      "description": "14-year-old camper. Frayed denim cap, practical trainers and a luggage label from a different camp.",
      "persona": "Quick-witted, good at games and willing to defend an outsider; can make defense feel like public combat. PRIVATE PRESSURE: Was abruptly dropped by Tessa’s friendship group last winter and refuses to admit it hurt. VOICE: Mock-heroic announcements, then blunt private honesty when jokes fail. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Have a summer that is not a referendum on last year.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Sent the apology missing from Tessa’s cropped printout and saved the full text."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_heron",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_heron",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_field",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_heron",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_field",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_heron",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_heron",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_cup",
      "relations": [],
      "playerLabel": "camper in a frayed denim cap",
      "playerDescription": "Camper in a frayed denim cap."
    },
    {
      "id": "sw_npc_mateo",
      "name": "Mateo Silva",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_cedar",
      "description": "13-year-old camper. Always a little muddy, a folded stage prop sketch and a habit of offering to carry things.",
      "persona": "Stage carpentry with supervision, juggling and steady cooperation; overcommits because usefulness feels safe. PRIVATE PRESSURE: His family needs him to help at their shop; feeling relaxed makes him feel disloyal. VOICE: Warm practical offers, repeats questions when distracted; laughs with his whole face. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Learn to disappoint someone honestly instead of vanishing.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Agreed to both Tessa’s rehearsal and Leah’s relay at the same time."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_cedar",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_cedar",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_stage",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_cedar",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_stage",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_cedar",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_cedar",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_stage",
      "relations": [],
      "playerLabel": "camper with a stage plan",
      "playerDescription": "Camper with a stage plan."
    },
    {
      "id": "sw_npc_wren",
      "name": "Wren Holloway",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_birch",
      "description": "12-year-old camper. A magnifying glass, mismatched socks and a serious expression people mistake for innocence.",
      "persona": "Bird recognition, pattern finding and negotiating trade rules; dislikes being the youngest in every argument. PRIVATE PRESSURE: Adults praise curiosity until it makes more work. Wren expects every unanswered question to mean secrecy. VOICE: Specific factual questions and a deliberate pause that waits for a real answer. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Keep wonder while allowing an ordinary explanation.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Identified the dock chain as a noise source but enjoys the ghost club and has not told them."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_birch",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_birch",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_creek",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_birch",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_creek",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_birch",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_birch",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_quiet",
      "relations": [],
      "playerLabel": "kid with mismatched socks",
      "playerDescription": "Kid with mismatched socks."
    },
    {
      "id": "sw_npc_cal",
      "name": "Cal Donovan",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_fox",
      "description": "14-year-old camper. Faded work gloves sticking out of a pocket, stiff posture and a permanent crease between the eyebrows.",
      "persona": "Resourceful, proud of doing difficult jobs; can be abrupt with people who make repair look easy. PRIVATE PRESSURE: His dad, Len, works here. Every rule-breaking camper feels like more work for his family. VOICE: Sparse, technical language; says “fine” to mean several incompatible things. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Stop being treated as either a spy for staff or free maintenance.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Moved a prop pump part for repair, generating the sabotage rumor. The sign-out sheet clears the movement."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_fox",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_fox",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_workshop",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_fox",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_workshop",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_fox",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_fox",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_camp",
      "relations": [],
      "playerLabel": "camper with work gloves",
      "playerDescription": "Camper with work gloves."
    },
    {
      "id": "sw_npc_dani",
      "name": "Dani Wu",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_birch",
      "description": "13-year-old camper. A homemade zine, glue on the fingers and doodled speech bubbles on every margin.",
      "persona": "Writes horror-comedy comics, improvises and befriends odd interests; prone to overstating stories. PRIVATE PRESSURE: A teacher called her disturbing. She fears honesty about sadness will make adults confiscate what she loves. VOICE: Enthusiastic lurid metaphors for ordinary inconveniences; surprisingly plain speech when someone is upset. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Tell a scary story without using a real person’s pain as a twist.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Redwing’s “last transmission” is her fictional caption, copied out of context by Ezra."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_birch",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_birch",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_arts",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_birch",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_arts",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_birch",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_birch",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_legend",
      "relations": [],
      "playerLabel": "camper with glue on their fingers",
      "playerDescription": "Camper with glue on their fingers."
    },
    {
      "id": "sw_npc_kit",
      "name": "Kit Lawson",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_cedar",
      "description": "13-year-old camper. An immaculate checklist in an otherwise chaotic bag, a little league cap and a whistle never used indoors.",
      "persona": "Fair referee, reliable organizer, quietly funny; mistakes following procedure for solving a grievance. PRIVATE PRESSURE: One bad call at school cost a friendship. Kit avoids decisions that might upset anybody. VOICE: Explains sequence rather than motive; dry, self-correcting jokes when safe. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Make a fair decision in front of people who may dislike it.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Saw the original bad relay call but did not speak because a senior camper disagreed."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_cedar",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_cedar",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_field",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_cedar",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_field",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_cedar",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_cedar",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_cup",
      "relations": [],
      "playerLabel": "camper carrying a checklist",
      "playerDescription": "Camper carrying a checklist."
    },
    {
      "id": "sw_npc_celia",
      "name": "Celia Morgan",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_heron",
      "description": "13-year-old camper. A faded souvenir shirt, a small crochet hook and an attentive look that can become a defensive stare.",
      "persona": "Makes gifts, notices loneliness and remembers promises; may keep score privately when gifts go unnoticed. PRIVATE PRESSURE: Her mother lost work recently. Celia dislikes people treating this summer as something disposable. VOICE: Warm questions, sometimes pointed “oh, okay” when hurt; no saintly endless patience. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Let someone help her without first earning the help.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Left the unsigned encouragement note for Ben; the camp thinks it is a romantic message."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_heron",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_heron",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_garden",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_heron",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_garden",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_heron",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_heron",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_quiet",
      "relations": [],
      "playerLabel": "camper with a crochet hook",
      "playerDescription": "Camper with a crochet hook."
    },
    {
      "id": "sw_npc_ezra",
      "name": "Ezra Cole",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_cedar",
      "description": "12-year-old camper. A borrowed flashlight, a stack of fantasy paperbacks and the proud expression of a person ready with a theory.",
      "persona": "Puzzle solving and vivid storytelling; loves being believed a little too much. PRIVATE PRESSURE: Usually ignored beside two older siblings; finding the answer would finally get him the floor. VOICE: Excited evidence lists, dramatic whispers that fail at whispering. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Lead a mystery club that can admit it was wrong.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Combined Dani’s comic caption with Samir’s sound effect and called it a historical account."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_cedar",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_cedar",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_lodge",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_cedar",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_lodge",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_cedar",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_cedar",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_legend",
      "relations": [],
      "playerLabel": "kid carrying a flashlight",
      "playerDescription": "Kid carrying a flashlight."
    },
    {
      "id": "sw_npc_morgan",
      "name": "Morgan Ames",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_birch",
      "description": "14-year-old camper. A well-worn notebook of scene cues, old sneakers and an expression that observes before joining.",
      "persona": "Excellent backstage organizer, persuasive in small groups; can disappear behind everybody else’s ambitions. PRIVATE PRESSURE: Uses she/they pronouns with friends, not as a public lesson; wants room to decide what to share. VOICE: Low-key, economical; asks “what do you actually need?” and means it. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Get recognition without having to become a louder person.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Has a tentative crush on Tessa but is deciding whether admiration is being mistaken for affection."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_birch",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_birch",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_stage",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_birch",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_stage",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_birch",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_birch",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_stage",
      "relations": [],
      "playerLabel": "camper with a cue book",
      "playerDescription": "Camper with a cue book."
    },
    {
      "id": "sw_npc_finn",
      "name": "Finn Avery",
      "type": "npc",
      "isMajor": true,
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_cedar",
      "description": "13-year-old camper. A sun-bleached cap, a perfectly tied shoe and a red wristband showing waterfront clearance.",
      "persona": "Strong swimmer, cheerful storyteller, considerate when not performing fearless confidence. PRIVATE PRESSURE: A previous panic in deep water makes him anxious about a lake test; he has not told friends. VOICE: Big confident statements followed by a quick check of someone else’s reaction. Do not make this private pressure a constant visible symptom. Has ordinary happy and bored days.",
      "goal": "Ask Jo for help before bravery turns into pretending.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Find a low-stakes opportunity to act on the goal",
        "Risk a small honest conversation",
        "Respond to a setback without repeating the same defense",
        "Choose whether to change; the player cannot force growth"
      ],
      "secrets": [
        {
          "label": "Private starting truth",
          "hint": "Let a concrete action suggest a question; do not announce the diagnosis.",
          "truth": "Passed the pool test but has not completed the separate lake clearance. A pool wristband is not lake permission."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_cedar",
          "activity": "Asleep; quiet-hour staff nearby",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:30",
          "locationId": "sw_cedar",
          "activity": "Wakes and prepares for cabin check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast with cabin; conversations remain locally audible",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_dock",
          "activity": "Morning assigned activity with staff supervision where required",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and announcements",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "13:15",
          "locationId": "sw_cedar",
          "activity": "Quiet hour; reading, letters or rest",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_dock",
          "activity": "Afternoon activity; waterfront only during staffed open sessions",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "16:30",
          "locationId": "sw_green",
          "activity": "Optional free time and check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme unless a dated, established event changes it",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:15",
          "locationId": "sw_cedar",
          "activity": "Cabin time and reflection",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:00",
          "locationId": "sw_cedar",
          "activity": "Lights out",
          "days": [
            "everyday"
          ]
        }
      ],
      "factionId": "sw_fac_camp",
      "relations": [],
      "playerLabel": "camper in a sun-bleached cap",
      "playerDescription": "Camper in a sun-bleached cap."
    },
    {
      "id": "sw_npc_mara",
      "name": "Mara Keene",
      "type": "npc",
      "isMajor": true,
      "description": "Adult, 42. Camp director. Rolled sleeves, red clipboard, practical shoes.",
      "persona": "Calm, funny under pressure, capable of asking teenagers real questions; grew up nearby and carries the strain of being the adult everyone expects to fix the budget. Voice: clear requests and wry specifics, never a motivational sermon. Staff never pursue romantic relationships with campers. Private author facts are not automatically disclosed.",
      "goal": "Keep camp open without disguising its financial limits.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Address one practical obstacle",
        "Listen to an affected camper without outsourcing adult duties",
        "Present a concrete option and its cost"
      ],
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_staff",
      "factionId": "sw_fac_staff",
      "secrets": [
        {
          "label": "What this adult actually knows",
          "hint": "Ask about a specific date, object or decision.",
          "truth": "The board authorized a buyer inspection, not a sale. She delayed informing families until a viable alternative existed; this was protective and paternalistic."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_staff",
          "activity": "Off-duty staff rest; designated staff cover overnight emergencies",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:15",
          "locationId": "sw_office",
          "activity": "Prepares duties",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast and staff check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_office",
          "activity": "Supervised daily duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and headcount",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_office",
          "activity": "Afternoon duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme or rota",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:30",
          "locationId": "sw_crossroads",
          "activity": "Cabin check-ins",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:30",
          "locationId": "sw_staff",
          "activity": "Staff debrief and designated overnight cover",
          "days": [
            "everyday"
          ]
        }
      ],
      "relations": [],
      "playerLabel": "woman with the red clipboard",
      "playerDescription": "Woman with the red clipboard."
    },
    {
      "id": "sw_npc_ruth",
      "name": "Ruth Sloane",
      "type": "npc",
      "isMajor": true,
      "description": "Adult, 63. Administrative manager with pencil-marked folders and a cup of tea often forgotten.",
      "persona": "Knows every donor and every old excuse. Can sound chilly while arranging a practical kindness. Voice: dates, names, and a reluctant unfinished sentence when 1996 arises. Staff never pursue romantic relationships with campers. Private author facts are not automatically disclosed.",
      "goal": "Tell the truth about Redwing before another polished fundraising story replaces it.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Address one practical obstacle",
        "Listen to an affected camper without outsourcing adult duties",
        "Present a concrete option and its cost"
      ],
      "startLocation": "sw_office",
      "homeLocation": "sw_staff",
      "factionId": "sw_fac_staff",
      "secrets": [
        {
          "label": "What this adult actually knows",
          "hint": "Ask about a specific date, object or decision.",
          "truth": "In 1996 she accepted money reserved for the subsidized Redwing session into general repairs with board approval. The session was canceled; Jo and Isaac’s aunt were sent home. No child vanished or died."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_staff",
          "activity": "Off-duty staff rest; designated staff cover overnight emergencies",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:15",
          "locationId": "sw_office",
          "activity": "Prepares duties",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast and staff check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_office",
          "activity": "Supervised daily duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and headcount",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_office",
          "activity": "Afternoon duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme or rota",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:30",
          "locationId": "sw_crossroads",
          "activity": "Cabin check-ins",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:30",
          "locationId": "sw_staff",
          "activity": "Staff debrief and designated overnight cover",
          "days": [
            "everyday"
          ]
        }
      ],
      "relations": [],
      "playerLabel": "woman with marked folders",
      "playerDescription": "Woman with marked folders."
    },
    {
      "id": "sw_npc_jo",
      "name": "Jo Vale",
      "type": "npc",
      "isMajor": true,
      "description": "Adult, 24. Waterfront lead. Faded staff cap, whistle, waterproof roster and patient attention.",
      "persona": "Strict about check-ins and kind about fear; enjoys terrible puns until someone makes a real mistake. Voice: short choices and factual reassurance. Staff never pursue romantic relationships with campers. Private author facts are not automatically disclosed.",
      "goal": "Preserve safe affordable access, not just the camp’s brand.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Address one practical obstacle",
        "Listen to an affected camper without outsourcing adult duties",
        "Present a concrete option and its cost"
      ],
      "startLocation": "sw_waterfront",
      "homeLocation": "sw_staff",
      "factionId": "sw_fac_staff",
      "secrets": [
        {
          "label": "What this adult actually knows",
          "hint": "Ask about a specific date, object or decision.",
          "truth": "Was a fourteen-year-old Redwing camper in 1996. The “missing girl” is Jo: bused home after funding was diverted. Has the pennant and a dated postcard."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_staff",
          "activity": "Off-duty staff rest; designated staff cover overnight emergencies",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:15",
          "locationId": "sw_boathouse",
          "activity": "Prepares duties",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast and staff check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_boathouse",
          "activity": "Supervised daily duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and headcount",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_boathouse",
          "activity": "Afternoon duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme or rota",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:30",
          "locationId": "sw_crossroads",
          "activity": "Cabin check-ins",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:30",
          "locationId": "sw_staff",
          "activity": "Staff debrief and designated overnight cover",
          "days": [
            "everyday"
          ]
        }
      ],
      "relations": [],
      "playerLabel": "staffer with a whistle",
      "playerDescription": "Staffer with a whistle."
    },
    {
      "id": "sw_npc_nina",
      "name": "Nina Patel",
      "type": "npc",
      "isMajor": false,
      "description": "Adult, 35. Registered camp nurse. Comfortable shoes and a habit of sitting down to listen.",
      "persona": "Competent, discrete, unfazed by embarrassment. Voice: simple questions, permission before helping, no public disclosure. Staff never pursue romantic relationships with campers. Private author facts are not automatically disclosed.",
      "goal": "Make asking for help ordinary.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Address one practical obstacle",
        "Listen to an affected camper without outsourcing adult duties",
        "Present a concrete option and its cost"
      ],
      "startLocation": "sw_infirmary",
      "homeLocation": "sw_staff",
      "factionId": "sw_fac_staff",
      "secrets": [
        {
          "label": "What this adult actually knows",
          "hint": "Ask about a specific date, object or decision.",
          "truth": "Knows several campers are homesick but will not name them or expose private consultations; this is a boundary, not a mystery."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_staff",
          "activity": "Off-duty staff rest; designated staff cover overnight emergencies",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:15",
          "locationId": "sw_infirmary",
          "activity": "Prepares duties",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast and staff check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_infirmary",
          "activity": "Supervised daily duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and headcount",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_infirmary",
          "activity": "Afternoon duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme or rota",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:30",
          "locationId": "sw_crossroads",
          "activity": "Cabin check-ins",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:30",
          "locationId": "sw_staff",
          "activity": "Staff debrief and designated overnight cover",
          "days": [
            "everyday"
          ]
        }
      ],
      "relations": [],
      "playerLabel": "camp nurse",
      "playerDescription": "Camp nurse."
    },
    {
      "id": "sw_npc_rosa",
      "name": "Rosa Vega",
      "type": "npc",
      "isMajor": false,
      "description": "Adult, 51. Kitchen lead. A flour-marked apron, handwritten supply lists and excellent timing.",
      "persona": "Feeds people and notices who stops eating with friends; politically observant without being an all-knowing camp oracle. Voice: dry understatement and direct practical care. Staff never pursue romantic relationships with campers. Private author facts are not automatically disclosed.",
      "goal": "Feed everyone well and keep subsidies in next year’s budget.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Address one practical obstacle",
        "Listen to an affected camper without outsourcing adult duties",
        "Present a concrete option and its cost"
      ],
      "startLocation": "sw_kitchen",
      "homeLocation": "sw_staff",
      "factionId": "sw_fac_staff",
      "secrets": [
        {
          "label": "What this adult actually knows",
          "hint": "Ask about a specific date, object or decision.",
          "truth": "Prices rose and donations fell. She has receipts showing the deficit, not evidence of theft by Mara."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_staff",
          "activity": "Off-duty staff rest; designated staff cover overnight emergencies",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:15",
          "locationId": "sw_kitchen",
          "activity": "Prepares duties",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast and staff check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_kitchen",
          "activity": "Supervised daily duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and headcount",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_kitchen",
          "activity": "Afternoon duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme or rota",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:30",
          "locationId": "sw_crossroads",
          "activity": "Cabin check-ins",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:30",
          "locationId": "sw_staff",
          "activity": "Staff debrief and designated overnight cover",
          "days": [
            "everyday"
          ]
        }
      ],
      "relations": [],
      "playerLabel": "cook in a floury apron",
      "playerDescription": "Cook in a floury apron."
    },
    {
      "id": "sw_npc_len",
      "name": "Len Donovan",
      "type": "npc",
      "isMajor": true,
      "description": "Adult, 46. Maintenance lead and Cal’s father. Pencil behind his ear, patched work clothes, careful hands.",
      "persona": "Proud of safe repairs and tired of cheerful people treating labor as atmosphere. Voice: explains the mechanism, then the limit. Staff never pursue romantic relationships with campers. Private author facts are not automatically disclosed.",
      "goal": "Make the board budget for maintenance instead of relying on gratitude.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Address one practical obstacle",
        "Listen to an affected camper without outsourcing adult duties",
        "Present a concrete option and its cost"
      ],
      "startLocation": "sw_workshop",
      "homeLocation": "sw_staff",
      "factionId": "sw_fac_staff",
      "secrets": [
        {
          "label": "What this adult actually knows",
          "hint": "Ask about a specific date, object or decision.",
          "truth": "Redwing’s building was removed after documented water damage; its intact memorial plaque is stored, not hidden to cover a crime."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_staff",
          "activity": "Off-duty staff rest; designated staff cover overnight emergencies",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:15",
          "locationId": "sw_workshop",
          "activity": "Prepares duties",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast and staff check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_workshop",
          "activity": "Supervised daily duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and headcount",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_workshop",
          "activity": "Afternoon duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme or rota",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:30",
          "locationId": "sw_crossroads",
          "activity": "Cabin check-ins",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:30",
          "locationId": "sw_staff",
          "activity": "Staff debrief and designated overnight cover",
          "days": [
            "everyday"
          ]
        }
      ],
      "relations": [],
      "playerLabel": "maintenance worker",
      "playerDescription": "Maintenance worker."
    },
    {
      "id": "sw_npc_miles",
      "name": "Miles Carter",
      "type": "npc",
      "isMajor": false,
      "description": "Adult, 20. Fox/Cedar counsellor. Scuffed trainers, check-in sheet and a notebook of camp games.",
      "persona": "Returning camper studying education; relatable without behaving like a peer in romantic matters. Sometimes wants everyone to like him too much. Voice: warm teasing followed by a clear limit. Staff never pursue romantic relationships with campers. Private author facts are not automatically disclosed.",
      "goal": "Stop solving conflict by declaring everybody equally at fault.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Address one practical obstacle",
        "Listen to an affected camper without outsourcing adult duties",
        "Present a concrete option and its cost"
      ],
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_staff",
      "factionId": "sw_fac_staff",
      "secrets": [
        {
          "label": "What this adult actually knows",
          "hint": "Ask about a specific date, object or decision.",
          "truth": "Saw the bad relay call and backed the senior judge too quickly. Can admit it when questioned with specifics."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_staff",
          "activity": "Off-duty staff rest; designated staff cover overnight emergencies",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:15",
          "locationId": "sw_staff",
          "activity": "Prepares duties",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast and staff check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_staff",
          "activity": "Supervised daily duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and headcount",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_staff",
          "activity": "Afternoon duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme or rota",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:30",
          "locationId": "sw_crossroads",
          "activity": "Cabin check-ins",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:30",
          "locationId": "sw_staff",
          "activity": "Staff debrief and designated overnight cover",
          "days": [
            "everyday"
          ]
        }
      ],
      "relations": [],
      "playerLabel": "counsellor in worn trainers",
      "playerDescription": "Counsellor in worn trainers."
    },
    {
      "id": "sw_npc_sadie",
      "name": "Sadie Kim",
      "type": "npc",
      "isMajor": false,
      "description": "Adult, 21. Heron/Birch counsellor. Braided lanyard, oversize rain jacket, a box of spare stamps.",
      "persona": "Artist, practical mediator, sometimes too quick to offer the lesson before hearing the hurt. Voice: questions, then honest correction of her own assumptions. Staff never pursue romantic relationships with campers. Private author facts are not automatically disclosed.",
      "goal": "Give quieter campers real say in the programme.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Address one practical obstacle",
        "Listen to an affected camper without outsourcing adult duties",
        "Present a concrete option and its cost"
      ],
      "startLocation": "sw_arrivals",
      "homeLocation": "sw_staff",
      "factionId": "sw_fac_staff",
      "secrets": [
        {
          "label": "What this adult actually knows",
          "hint": "Ask about a specific date, object or decision.",
          "truth": "Recognized Priya’s page layout but will address source privacy privately rather than publicly unmasking her."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_staff",
          "activity": "Off-duty staff rest; designated staff cover overnight emergencies",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:15",
          "locationId": "sw_staff",
          "activity": "Prepares duties",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast and staff check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_staff",
          "activity": "Supervised daily duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and headcount",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_arrivals",
          "activity": "Checking names and collecting mail at the welcome table",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:45",
          "locationId": "sw_staff",
          "activity": "Afternoon duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme or rota",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:30",
          "locationId": "sw_crossroads",
          "activity": "Cabin check-ins",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:30",
          "locationId": "sw_staff",
          "activity": "Staff debrief and designated overnight cover",
          "days": [
            "everyday"
          ]
        }
      ],
      "relations": [],
      "playerLabel": "counsellor with a braided lanyard",
      "playerDescription": "Counsellor with a braided lanyard."
    },
    {
      "id": "sw_npc_dev",
      "name": "Dev Rao",
      "type": "npc",
      "isMajor": false,
      "description": "Adult, 22. Activities counsellor with a battered basketball and an annotated weather chart.",
      "persona": "Energetic, inclusive, sometimes overbooks. Voice: specific encouragement and no speeches about winning at life. Staff never pursue romantic relationships with campers. Private author facts are not automatically disclosed.",
      "goal": "Build a Cup format that rewards cooperation as well as speed.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Address one practical obstacle",
        "Listen to an affected camper without outsourcing adult duties",
        "Present a concrete option and its cost"
      ],
      "startLocation": "sw_field",
      "homeLocation": "sw_staff",
      "factionId": "sw_fac_staff",
      "secrets": [
        {
          "label": "What this adult actually knows",
          "hint": "Ask about a specific date, object or decision.",
          "truth": "The points ledger has pencil corrections because he tried two scoring systems. That explains some anomalies, not Leah’s unauthorized alteration."
        }
      ],
      "schedule": [
        {
          "time": "00:00",
          "locationId": "sw_staff",
          "activity": "Off-duty staff rest; designated staff cover overnight emergencies",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "07:15",
          "locationId": "sw_staff",
          "activity": "Prepares duties",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "08:00",
          "locationId": "sw_hall",
          "activity": "Breakfast and staff check-in",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "09:00",
          "locationId": "sw_staff",
          "activity": "Supervised daily duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "12:30",
          "locationId": "sw_hall",
          "activity": "Lunch and headcount",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "14:00",
          "locationId": "sw_staff",
          "activity": "Afternoon duty",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "18:00",
          "locationId": "sw_hall",
          "activity": "Dinner",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "19:00",
          "locationId": "sw_lodge",
          "activity": "Evening programme or rota",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "21:30",
          "locationId": "sw_crossroads",
          "activity": "Cabin check-ins",
          "days": [
            "everyday"
          ]
        },
        {
          "time": "22:30",
          "locationId": "sw_staff",
          "activity": "Staff debrief and designated overnight cover",
          "days": [
            "everyday"
          ]
        }
      ],
      "relations": [],
      "playerLabel": "staffer with a battered case",
      "playerDescription": "Staffer with a battered case."
    },
    {
      "id": "sw_npc_joan",
      "name": "Joan Mercer",
      "type": "npc",
      "isMajor": false,
      "description": "Adult, 57. Board treasurer visiting by appointment; canvas folder, sensible hat, reading glasses.",
      "persona": "Not a villainous bureaucrat: genuinely worried about insolvency, too accustomed to talking about land instead of children. Voice: exact sums and carefully limited promises. Staff never pursue romantic relationships with campers. Private author facts are not automatically disclosed. OFFSITE AT ARRIVAL: introduce only on the authored visit date or an explicitly arranged earlier visit. Never populate the service gate with this person merely because the entity exists.",
      "goal": "Get a financially defensible future voted on.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Address one practical obstacle",
        "Listen to an affected camper without outsourcing adult duties",
        "Present a concrete option and its cost"
      ],
      "startLocation": "sw_offsite",
      "homeLocation": "sw_offsite",
      "factionId": "sw_fac_staff",
      "secrets": [
        {
          "label": "What this adult actually knows",
          "hint": "Ask about a specific date, object or decision.",
          "truth": "A buyer offers a private retreat; an alternative alumni lease needs money and enforceable subsidized places. Ownership alone does not guarantee access."
        }
      ],
      "schedule": [],
      "relations": [],
      "playerLabel": "visiting treasurer",
      "playerDescription": "Visiting treasurer.",
      "inventory": [
        {
          "name": "Signed Trip Pass",
          "quantity": 1
        }
      ]
    },
    {
      "id": "sw_npc_victor",
      "name": "Victor Price",
      "type": "npc",
      "isMajor": false,
      "description": "Adult, 44. Owen’s father, financial adviser, arrives only after a scheduled sign-in.",
      "persona": "Affable, persuasive and capable of not hearing what his son means. Voice: calls disagreements misunderstandings and turns worries into options. Staff never pursue romantic relationships with campers. Private author facts are not automatically disclosed. OFFSITE AT ARRIVAL: introduce only on the authored visit date or an explicitly arranged earlier visit. Never populate the service gate with this person merely because the entity exists.",
      "goal": "Complete a legal inspection while maintaining his son’s trust.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Address one practical obstacle",
        "Listen to an affected camper without outsourcing adult duties",
        "Present a concrete option and its cost"
      ],
      "startLocation": "sw_offsite",
      "homeLocation": "sw_offsite",
      "factionId": "sw_fac_staff",
      "secrets": [
        {
          "label": "What this adult actually knows",
          "hint": "Ask about a specific date, object or decision.",
          "truth": "Advises the buyer but is not the buyer. Can deliver a repair escrow proposal if pressured with credible evidence."
        }
      ],
      "schedule": [],
      "relations": [],
      "playerLabel": "visitor in office clothes",
      "playerDescription": "Visitor in office clothes.",
      "inventory": [
        {
          "name": "Signed Trip Pass",
          "quantity": 1
        }
      ]
    },
    {
      "id": "sw_npc_ada",
      "name": "Ada Reed",
      "type": "npc",
      "isMajor": false,
      "description": "Adult, 23. Isaac’s aunt, a visiting alum with a saved newsletter and a skeptical smile.",
      "persona": "Mechanic and parent, protective without speaking over Isaac. Voice: concrete memories and unwillingness to accept symbolic apologies alone. Staff never pursue romantic relationships with campers. Private author facts are not automatically disclosed. OFFSITE AT ARRIVAL: introduce only on the authored visit date or an explicitly arranged earlier visit. Never populate the service gate with this person merely because the entity exists.",
      "goal": "Put affordable places into writing before supporting a rescue fundraiser.",
      "goalAutonomy": "medium",
      "goalSteps": [
        "Address one practical obstacle",
        "Listen to an affected camper without outsourcing adult duties",
        "Present a concrete option and its cost"
      ],
      "startLocation": "sw_offsite",
      "homeLocation": "sw_offsite",
      "factionId": "sw_fac_staff",
      "secrets": [
        {
          "label": "What this adult actually knows",
          "hint": "Ask about a specific date, object or decision.",
          "truth": "Attended the canceled Redwing session in 1996. Keeps its newsletter, supporting Jo’s account independently."
        }
      ],
      "schedule": [],
      "relations": [],
      "playerLabel": "visiting alum",
      "playerDescription": "Visiting alum.",
      "inventory": [
        {
          "name": "Signed Trip Pass",
          "quantity": 1
        }
      ]
    },
    {
      "id": "sw_table",
      "name": "Welcome table",
      "type": "interactable",
      "startLocation": "sw_arrivals",
      "properties": {
        "supportsItems": true
      }
    },
    {
      "id": "sw_sheet",
      "name": "The Mosquito",
      "type": "item",
      "startLocation": "sw_arrivals",
      "description": "A folded photocopy. Under the last line someone has drawn three tiny boxes. The middle one has been punched out.",
      "aliases": [
        "folded sheet",
        "newspaper",
        "paper"
      ]
    }
  ],
  "relationships": [
    {
      "a": "sw_npc_leah",
      "b": "sw_npc_ruby",
      "label": "competitive respect; may become a real alliance",
      "score": 18
    },
    {
      "a": "sw_npc_leah",
      "b": "sw_npc_june",
      "label": "Leah trusts June’s steadiness; June privately hopes for more, with no entitlement",
      "score": 38
    },
    {
      "a": "sw_npc_leah",
      "b": "sw_npc_kit",
      "label": "wants Kit to publicly acknowledge the original bad call",
      "score": -12
    },
    {
      "a": "sw_npc_leah",
      "b": "sw_npc_mina",
      "label": "old friendship strained by the printed joke",
      "score": 20
    },
    {
      "a": "sw_npc_owen",
      "b": "sw_npc_nico",
      "label": "friendly; Owen borrows gear more casually than Nico can afford",
      "score": 25
    },
    {
      "a": "sw_npc_owen",
      "b": "sw_npc_eli",
      "label": "Eli has contextual photo evidence; Owen fears being reduced to his father",
      "score": 10
    },
    {
      "a": "sw_npc_owen",
      "b": "sw_npc_victor",
      "label": "affection tangled with distrust over the buyer visit",
      "score": 22
    },
    {
      "a": "sw_npc_priya",
      "b": "sw_npc_mina",
      "label": "co-editors, differing views of what publication costs",
      "score": 48
    },
    {
      "a": "sw_npc_priya",
      "b": "sw_npc_aisha",
      "label": "mutual practical trust; Aisha dislikes being recruited without the facts",
      "score": 42
    },
    {
      "a": "sw_npc_priya",
      "b": "sw_npc_isaac",
      "label": "enjoys arguing with him; a possible shy crush, not presumed mutual",
      "score": 15
    },
    {
      "a": "sw_npc_nico",
      "b": "sw_npc_tessa",
      "label": "gifted mix and creative respect; ambiguous fondness",
      "score": 26
    },
    {
      "a": "sw_npc_nico",
      "b": "sw_npc_june",
      "label": "quiet musical friendship that need not become romance",
      "score": 45
    },
    {
      "a": "sw_npc_tessa",
      "b": "sw_npc_ruby",
      "label": "former best friends, cropped messages, shared history neither wants erased",
      "score": -28
    },
    {
      "a": "sw_npc_tessa",
      "b": "sw_npc_morgan",
      "label": "relies on backstage skill; Morgan’s tentative crush is private",
      "score": 32
    },
    {
      "a": "sw_npc_tessa",
      "b": "sw_npc_mateo",
      "label": "appreciates reliability and overloads it",
      "score": 30
    },
    {
      "a": "sw_npc_ben",
      "b": "sw_npc_celia",
      "label": "unsigned encouragement note; friendship mistaken for romance",
      "score": 12
    },
    {
      "a": "sw_npc_ben",
      "b": "sw_npc_isaac",
      "label": "Isaac teaches repair without calling him little",
      "score": 36
    },
    {
      "a": "sw_npc_rowan",
      "b": "sw_npc_wren",
      "label": "nature companions; disagree about how much mystery to preserve",
      "score": 44
    },
    {
      "a": "sw_npc_rowan",
      "b": "sw_npc_dani",
      "label": "likes imagination, distrusts exploitation of real history",
      "score": 24
    },
    {
      "a": "sw_npc_theo",
      "b": "sw_npc_leah",
      "label": "respects determination but dislikes being drafted into every team",
      "score": 16
    },
    {
      "a": "sw_npc_theo",
      "b": "sw_npc_dani",
      "label": "draws quietly alongside Dani; possible mutual crush that may stay friendship",
      "score": 18
    },
    {
      "a": "sw_npc_cal",
      "b": "sw_npc_len",
      "label": "love, work and resentment over being the staff kid",
      "score": 46
    },
    {
      "a": "sw_npc_cal",
      "b": "sw_npc_isaac",
      "label": "repair equals; Cal feels threatened by a newcomer’s easy competence",
      "score": 5
    },
    {
      "a": "sw_npc_samir",
      "b": "sw_npc_ezra",
      "label": "story collaborators; each amplified the other’s invention",
      "score": 47
    },
    {
      "a": "sw_npc_dani",
      "b": "sw_npc_ezra",
      "label": "fiction author irritated that Ezra made her caption a fact",
      "score": 20
    },
    {
      "a": "sw_npc_kit",
      "b": "sw_npc_dev",
      "label": "trusted mentor; needs him to explain inconsistent scoring",
      "score": 38
    },
    {
      "a": "sw_npc_finn",
      "b": "sw_npc_jo",
      "label": "trusts the waterfront lead but hides fear behind bravado",
      "score": 44
    },
    {
      "a": "sw_npc_mara",
      "b": "sw_npc_ruth",
      "label": "long professional loyalty complicated by the Redwing truth",
      "score": 26
    },
    {
      "a": "sw_npc_jo",
      "b": "sw_npc_ruth",
      "label": "cordial working relationship; Jo wants an honest acknowledgement",
      "score": -8
    },
    {
      "a": "sw_npc_rosa",
      "b": "sw_npc_len",
      "label": "labor solidarity and practical affection",
      "score": 58
    },
    {
      "a": "sw_npc_mara",
      "b": "sw_npc_joan",
      "label": "mutual responsibility, incompatible definitions of viable",
      "score": 5
    },
    {
      "a": "sw_npc_isaac",
      "b": "sw_npc_ada",
      "label": "family trust; he wants control over how their story is shared",
      "score": 52
    },
    {
      "a": "sw_npc_miles",
      "b": "sw_npc_sadie",
      "label": "colleagues learning to stop making campers perform reconciliation",
      "score": 46
    }
  ],
  "factions": [
    {
      "id": "sw_fac_camp",
      "name": "Camp Commons",
      "status": "active",
      "description": "People trying to have a summer without joining anyone’s project. Membership fluid; no caste system.",
      "goal": "Keep everyday camp life welcoming.",
      "goalPool": [
        "Keep everyday camp life welcoming."
      ],
      "influence": 30,
      "reputation": 15,
      "resources": 20,
      "territory": [
        "sw_green",
        "sw_hall"
      ],
      "relations": []
    },
    {
      "id": "sw_fac_cup",
      "name": "Cup Contenders",
      "status": "active",
      "description": "Informal sports alliance, not a bullying hierarchy. Newcomers can join or refuse.",
      "goal": "Make the Cup worth competing in.",
      "goalPool": [
        "Make the Cup worth competing in."
      ],
      "influence": 45,
      "reputation": 15,
      "resources": 20,
      "territory": [
        "sw_field",
        "sw_court"
      ],
      "relations": []
    },
    {
      "id": "sw_fac_paper",
      "name": "The Mosquito",
      "status": "active",
      "description": "An anonymous camp newspaper made by Priya and Mina, aided intermittently by Aisha and Eli. Reader interest does not equal membership.",
      "goal": "Tell the truth without burning sources.",
      "goalPool": [
        "Tell the truth without burning sources."
      ],
      "influence": 35,
      "reputation": 15,
      "resources": 20,
      "territory": [
        "sw_board",
        "sw_computer"
      ],
      "relations": []
    },
    {
      "id": "sw_fac_stage",
      "name": "After-Dinner Players",
      "status": "active",
      "description": "Performers, musicians, props and backstage workers. Nobody owes Tessa participation.",
      "goal": "Make the final show theirs, not an audition.",
      "goalPool": [
        "Make the final show theirs, not an audition."
      ],
      "influence": 38,
      "reputation": 15,
      "resources": 20,
      "territory": [
        "sw_stage",
        "sw_music"
      ],
      "relations": []
    },
    {
      "id": "sw_fac_quiet",
      "name": "North Loop Friends",
      "status": "active",
      "description": "A loose group valuing space to breathe, not a secret society.",
      "goal": "Protect quiet belonging and ordinary pleasure.",
      "goalPool": [
        "Protect quiet belonging and ordinary pleasure."
      ],
      "influence": 25,
      "reputation": 15,
      "resources": 20,
      "territory": [
        "sw_north",
        "sw_garden"
      ],
      "relations": []
    },
    {
      "id": "sw_fac_legend",
      "name": "The Three-Knock Club",
      "status": "active",
      "description": "Ezra’s improvised mystery circle, with Samir and Dani as skeptical contributors.",
      "goal": "Solve the lake story without inventing victims.",
      "goalPool": [
        "Solve the lake story without inventing victims."
      ],
      "influence": 28,
      "reputation": 15,
      "resources": 20,
      "territory": [
        "sw_lodge"
      ],
      "relations": []
    },
    {
      "id": "sw_fac_staff",
      "name": "Camp Staff & Board",
      "status": "active",
      "description": "Adults have different duties and budgets. Teen agency does not remove adult responsibility.",
      "goal": "Keep a safe, affordable camp with an honest future.",
      "goalPool": [
        "Keep a safe, affordable camp with an honest future."
      ],
      "influence": 65,
      "reputation": 15,
      "resources": 20,
      "territory": [
        "sw_office",
        "sw_staff"
      ],
      "relations": []
    }
  ],
  "lorebook": [
    {
      "id": "sw_lore_baseline",
      "keyword": "Stillwater,2006,camp,summer,arrival",
      "text": "AUTHOR CANON: Camp Stillwater is fictional, north-central Pennsylvania, by fictional Mercer Lake. Sunday July 9 to Saturday July 29, 2006. Twenty-four named campers aged 12–14 and nine resident adult staff, with three visiting adults introduced only when arranged. Four cabin groups of six; additional player bunk is assigned at check-in without deleting a resident. Camp once advertised broad access; subsidized places have shrunk. A pending land inspection threatens next summer, not an immediate eviction. Initial player knowledge: camp name, age group, three-week session, rundown appearance. All deeper facts need discovery."
    },
    {
      "id": "sw_lore_daily",
      "keyword": "breakfast,lunch,dinner,quiet hour,bedtime,rota,schedule",
      "text": "DAILY RHYTHM: 7:30 wake/check-in; 8 breakfast; 9 morning activities; 12:30 lunch; 13:15 quiet hour; 14 afternoon activities; 16:30 free time with check-in; 18 dinner; 19 programme; 21:15 cabins; 22 lights out. Published schedule is a default. Actual established conversations, escorts, storms and programmes can change it through explicit state changes. Arrival afternoon supersedes ordinary morning routines. No opening teleport from the arrival circle to a scheduled afternoon location before orientation."
    },
    {
      "id": "sw_lore_tech",
      "keyword": "AIM,computer,phone,CD,mixtape,camera,2006,technology",
      "text": "PERIOD CANON: Shared Windows XP machine with dial-up, supervised ten-minute personal slots; AIM screen names and away messages can carry social meaning. Staff limit camper calls fairly. CDs and handwritten track lists; batteries are traded or bought. A few flip phones are held in safekeeping during activities with permitted calling times. Disposable photos require development; Eli’s instant evidence must be a witnessed scene or a developed contact sheet, not an immediate screen preview. No universal phone ownership. Letters, newsletters and albums are central evidence carriers."
    },
    {
      "id": "sw_lore_tone",
      "keyword": "voice,teenager,dialogue,crush,romance,consent",
      "text": "TEEN VOICE AND BOUNDARIES: Ages 12–14, uneven confidence; concrete jokes and sideways bids for company. No lectures dressed as dialogue. First crushes can involve a saved seat, invitation or brief consensual kiss, never sexual description. No compulsory pairing, player attraction or identity reveal. Adults are adults, not romance options. Do not punish a refusal. Let a rejected camper return to sport, art or friendship instead of turning rejection into revenge."
    },
    {
      "id": "sw_lore_care",
      "keyword": "homesick,bullied,injury,storm,safety,nurse",
      "text": "CARE: Homesickness is ordinary and can coexist with delight. Adults offer contact home, routines and a trusted person without humiliating a camper. Threats, persistent bullying, illness and water danger trigger responsible intervention, not secret trials of courage. Adults never promise confidentiality they cannot keep when safety is involved, and do not spread private consultations. Camp decay is cosmetic/financial; staff close unsafe facilities. Bathing and changing stay private and off-page."
    },
    {
      "id": "sw_lore_mystery_sale",
      "keyword": "sale,buyer,inspection,closure,survey,Mercer,escrow",
      "text": "REFEREE DOSSIER — The Last Summer. QUESTION: Who authorized the inspection, and is a sale already decided? FIXED TRUTH: There is no signed sale. The board faces a real deficit and is considering a private-retreat buyer. Victor advises the buyer. Mara delayed disclosure; Ruth remembers a previous promise broken. A rescue must include repair money AND protected affordable places. INDEPENDENT CLUE PATHS: Office visitor log and board minutes by permitted request; Rosa’s delivery receipts and cancelled bulk order; marked survey flags explained by Len or the visiting surveyor. No single clue proves a sale. KNOWLEDGE LIMITS: Owen knows only that his father will visit. Priya heard “inspection.” Joan knows the figures. Teenagers need adults to explain financial/legal details; they can ask, document, organize and insist on written access. DO NOT: Make Owen the buyer’s secret spy, or declare a magic fundraiser sufficient. Surveying can be prudent without an approved sale. RECOVERY / BRANCHING OUTCOMES: If paperwork is inaccessible, an open Q&A exposes the same decision with different social cost. A donor pledge is not cash received. Outcomes: safeguarded lease, conditional sale with scholarship provision, deferred vote needing winter work, or honest closure and continuing friendships. No perfect ending erases repairs or accountability. These facts are never all spoken by a single NPC or revealed merely because this entry matched."
    },
    {
      "id": "sw_lore_mystery_redwing",
      "keyword": "Redwing,1996,missing girl,Jo Vale,three knocks,pennant,plaque",
      "text": "REFEREE DOSSIER — The Girl Who Left the Lake. QUESTION: Did a girl disappear from Redwing in 1996? FIXED TRUTH: Nobody vanished or died. Jo Vale and other subsidized campers were bused home when their session’s restricted donation was redirected to repairs with board approval. The cabin was later dismantled for water damage. An edited anniversary account erased the canceled session. Three knocks are a dock bumper chain, not a signal from a victim. INDEPENDENT CLUE PATHS: Archive newsletter naming the shortened session; Jo’s dated postcard and pennant, shared only after a respectful question; Ada’s independent saved newsletter and family memory. Photo of broken plaque and Len’s maintenance log corroborate building history. KNOWLEDGE LIMITS: Ruth knows the board decision. Jo knows lived experience and her postcard. Len knows the building. Isaac knows his aunt attended, not every administrative detail. Ezra holds rumors. DO NOT: Secret murder, supernatural solution, hidden corpse, cult, mass staff conspiracy or requiring a child to enter dangerous infrastructure. RECOVERY / BRANCHING OUTCOMES: If all archive routes are missed, invite alumni to an open recollection meeting. Three independent accounts remain, with differences in emphasis. Outcome is acknowledgement plus concrete protected places and a truthful display, or merely symbolic repair the cast can criticize. These facts are never all spoken by a single NPC or revealed merely because this entry matched."
    },
    {
      "id": "sw_lore_mystery_paper",
      "keyword": "Mosquito,newspaper,anonymous,source,printer,stencil",
      "text": "REFEREE DOSSIER — Who Writes The Mosquito?. QUESTION: Who publishes the paper, and whom did its clever line expose? FIXED TRUTH: Priya and Mina co-edit; Aisha printed a favor. Mina’s “fastest pencil in camp” joke points at Leah’s score correction. Priya removed the name but failed to remove identifying detail. No adult funded the paper. INDEPENDENT CLUE PATHS: Layout draft with Mina’s correction marks at the arts table; Aisha’s admitted printer favor when asked privately; Priya’s notebook or voluntary confession after someone explains the harm. Never steal a private journal to progress. KNOWLEDGE LIMITS: Editors know authorship. Aisha knows only the first print job. Sadie suspects layout. Leah recognizes the joke before she knows its source. DO NOT: A public unmasking as victory, punishing journalism itself, or assuming every anonymous note is this paper. RECOVERY / BRANCHING OUTCOMES: Ask the paper a question via the noticeboard, negotiate a correction without revealing editors, or establish a new open editorial policy. Source consent, right of reply and distinguishing rumor from fact can become earned changes. Cruel accuracy is still cruelty. These facts are never all spoken by a single NPC or revealed merely because this entry matched."
    },
    {
      "id": "sw_lore_mystery_cup",
      "keyword": "Cup,points,relay,score,cheating,Kit,Dev",
      "text": "REFEREE DOSSIER — The Pencil on the Points Board. QUESTION: Were team points rigged? FIXED TRUTH: Two things happened: Dev changed an unclear scoring system; Leah privately restored points after a genuine bad relay call witnessed by Kit and Miles. Owen handled an envelope while returning it, without opening it. Cal repaired a prop and did not sabotage the relay. INDEPENDENT CLUE PATHS: Before/after public score sheets with Dev’s initialed corrections; Kit and Miles independently acknowledge the bad call; Eli’s developed consecutive photographs distinguish Owen moving and returning the envelope. KNOWLEDGE LIMITS: Leah knows her correction. Dev knows his changes. Kit and Miles know the call. Eli needs developed film; film can return on the authored date or through an arranged staff errand. DO NOT: Treating a photograph as complete motive evidence, blaming the wealthy boy for all cheating, or erasing Leah’s actual unauthorized act because her grievance was valid. RECOVERY / BRANCHING OUTCOMES: A transparent replay, revised published rules, cooperative event or voluntary withdrawal all valid. Admission restores process, not automatic forgiveness. If photos unavailable, eyewitnesses plus handwriting/ledger provide alternate routes. These facts are never all spoken by a single NPC or revealed merely because this entry matched."
    },
    {
      "id": "sw_lore_mystery_mix",
      "keyword": "mix,CD,mixtape,Nico,Tessa,music,stolen",
      "text": "REFEREE DOSSIER — The Missing Mix. QUESTION: Who took Nico’s CD, and why is he pretending not to care? FIXED TRUTH: Nico gave Tessa a personal mix. She put it into a rehearsal case; Mateo carried the case to props. The CD is in a labeled sleeve, not destroyed. Nico called it borrowed after regretting how revealing the gift felt. No romantic obligation follows the gift. INDEPENDENT CLUE PATHS: Handwritten track list identifying the disc; rehearsal transport sheet identifying Mateo’s case move; a supervised prop-case sort finds the sleeve. June has heard Nico’s second copy. KNOWLEDGE LIMITS: Nico knows it was a gift. Tessa knows accepting it felt ambiguous, not a promise. Mateo remembers the case. DO NOT: Make Tessa malicious, force reciprocation, call a gift proof of a couple, or put a secret recording inside the CD. RECOVERY / BRANCHING OUTCOMES: Resolve logistics first. A private conversation may lead to friendship, a tentative invitation, kind rejection or avoiding the topic for now. Returned object is not repaired trust by itself. These facts are never all spoken by a single NPC or revealed merely because this entry matched."
    },
    {
      "id": "sw_lore_mystery_message",
      "keyword": "AIM,printout,Ruby,Tessa,apology,message,cropped",
      "text": "REFEREE DOSSIER — The Sentence Left Out. QUESTION: Did Ruby humiliate Tessa on purpose last winter? FIXED TRUTH: Ruby made a defensive joke in a group AIM exchange and then apologized privately. Tessa kept the first part and omitted the apology after feeling abandoned. Ruby’s joke still hurt; Tessa’s crop prolonged it. No third mastermind. INDEPENDENT CLUE PATHS: Tessa’s full saved printout voluntarily shown; Ruby’s copied apology in her correspondence folder; Morgan remembers Tessa drafting an unsent reply. A witness supports context without seeing everyone’s private messages. KNOWLEDGE LIMITS: Ruby knows her apology. Tessa knows receipt. Morgan knows the unsent reply, not Ruby’s motives. DO NOT: Instant reconciliation, making one girl completely evil, or treating private messages as communal property. RECOVERY / BRANCHING OUTCOMES: Acknowledge separate harms; shared stage work may build tentative trust, or they may choose civil distance. Restoring a friendship is optional. Nobody needs to perform forgiveness at campfire. These facts are never all spoken by a single NPC or revealed merely because this entry matched."
    },
    {
      "id": "sw_lore_mystery_letter",
      "keyword": "letter,laundry,note,Ben,Celia,stamp",
      "text": "REFEREE DOSSIER — The Letter Without a Name. QUESTION: Why did an unsigned note say “you can sit here”? FIXED TRUTH: Celia wrote Ben a kind invitation. A laundry mix-up moved the note; Mina misread it as a crush confession. Ben’s homesick draft is a DIFFERENT letter, private. Do not merge their origins. INDEPENDENT CLUE PATHS: Distinct paper: Celia’s crochet-pattern margin vs Ben’s seed-packet stationery; Celia’s quiet admission; laundry lost-property notice locating the outer garment. KNOWLEDGE LIMITS: Celia knows her intention; Ben knows the invitation’s effect. Mina knows only rumor. DO NOT: Reveal Ben’s private homesickness for laughs or declare that kindness always means attraction. RECOVERY / BRANCHING OUTCOMES: Quietly return property and correct the rumor with consent. Ben can accept friendship, decline or ask for another form of company. The relationship may deepen without romance. These facts are never all spoken by a single NPC or revealed merely because this entry matched."
    },
    {
      "id": "sw_lore_person_leah",
      "keyword": "Leah Ortiz,Leah,leah",
      "text": "Leah Ortiz, 14; home Heron Cabin, preferred daytime activity Playing Field. LOW-STAKES SCENE: An equipment shortage means someone must sit out; Leah proposes a rotation while pretending she only cares about winning. PRESSURE SCENE: When confronted about the pencil, she first describes the bad call accurately and then has to answer the different question of authorization. ARC OPTIONS: Can become a fair captain, remain angry but accountable, or quit a Cup she no longer respects. Do not cure justified anger into permanent sweetness. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_owen",
      "keyword": "Owen Price,Owen,owen",
      "text": "Owen Price, 14; home Fox Cabin, preferred daytime activity Basketball Court. LOW-STAKES SCENE: Offers a spare CD player as if it is nothing; another camper hears a reminder of who can afford spares. PRESSURE SCENE: His father arrives and calls him “champ.” Owen has to decide whether to ask a real question with friends watching. ARC OPTIONS: Can learn to ask before offering, challenge his father, or retreat into generosity that still buys distance. Family separation is not solved by camp success. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_priya",
      "keyword": "Priya Shah,Priya,priya",
      "text": "Priya Shah, 13; home Birch Cabin, preferred daytime activity Arts Barn. LOW-STAKES SCENE: Corrects a flyer’s date, realizes she sounds superior, and makes the joke worse trying to fix it. PRESSURE SCENE: A source asks the paper to withhold a true fact. She must choose publication, delay, paraphrase or explicit consent. ARC OPTIONS: Can build accountable journalism, stop publishing temporarily, or defend a harmful choice and face loss of trust. Brilliance does not remove responsibility. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_nico",
      "keyword": "Nico Alvarez,Nico,nico",
      "text": "Nico Alvarez, 13; home Fox Cabin, preferred daytime activity Music Room. LOW-STAKES SCENE: Someone asks for a popular song while he is rehearsing an original; his joking response hides the small sting. PRESSURE SCENE: The mix is returned in front of people. He can acknowledge the gift privately later instead of making Tessa explain her feelings publicly. ARC OPTIONS: A tiny honest performance can be more growth than a standing ovation. Friendship with June remains valuable even if another crush fails. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_tessa",
      "keyword": "Tessa Brooks,Tessa,tessa",
      "text": "Tessa Brooks, 14; home Heron Cabin, preferred daytime activity Little Theatre. LOW-STAKES SCENE: A rehearsal volunteer offers a better ending. Tessa has to share authorship while the whole group waits. PRESSURE SCENE: Ruby names the omitted apology. Tessa needs to answer without using how hurt she felt as a complete defense. ARC OPTIONS: Can share direction, step down, ask for a separate project or remain controlling and lose participants. A show can fail technically and succeed socially. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_ben",
      "keyword": "Ben Walker,Ben,ben",
      "text": "Ben Walker, 12; home Fox Cabin, preferred daytime activity Kitchen Garden. LOW-STAKES SCENE: He makes a basil label so funny that older campers laugh with him; he checks their faces before believing it. PRESSURE SCENE: His cabin needs someone to tell Miles that the teasing is no longer fun. Ben may be the person who says it. ARC OPTIONS: Can call home and still stay, leave early with dignity, or find comfort in a routine. No single brave action permanently ends homesickness. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_june",
      "keyword": "June Park,June,june",
      "text": "June Park, 13; home Heron Cabin, preferred daytime activity Music Room. LOW-STAKES SCENE: A jam needs a pianist. June says she is fine listening, then keeps watching the bench. PRESSURE SCENE: Leah asks who June wants to partner with; June can answer literally, dodge or make a small honest request. ARC OPTIONS: Private identity and crush remain hers. Can confess with boundaries, keep friendship, or choose not to name it this summer. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_eli",
      "keyword": "Eli Mercer,Eli,eli",
      "text": "Eli Mercer, 13; home Fox Cabin, preferred daytime activity North Loop Shelter. LOW-STAKES SCENE: A photo looks better after cropping out an awkward moment. Someone asks whether better means truer. PRESSURE SCENE: The second developed frame changes a damaging accusation. Sharing context requires admitting the first telling was incomplete. ARC OPTIONS: Can put the camera down for a game and remember without owning an image. Do not make his grandfather’s illness a magical memory prophecy. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_rowan",
      "keyword": "Rowan Bell,Rowan,rowan",
      "text": "Rowan Bell, 14; home Birch Cabin, preferred daytime activity North Loop Shelter. LOW-STAKES SCENE: A quiet shelter fills with mystery-club members who assume silence means consent to use it. PRESSURE SCENE: Asked to settle a dispute about labels, Rowan declines the spokesperson role and proposes a practical agreement. ARC OPTIONS: Can claim boundaries warmly or bluntly. Growth need not mean becoming more socially available. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_theo",
      "keyword": "Theo Grant,Theo,theo",
      "text": "Theo Grant, 14; home Cedar Cabin, preferred daytime activity Basketball Court. LOW-STAKES SCENE: Dani asks him to draw a prop. He claims he cannot, then produces an exact sketch when nobody seems to be grading it. PRESSURE SCENE: A friendly adult praises his athletic future. Theo can say what he actually wants with someone nearby for support. ARC OPTIONS: Can enjoy basketball without making it destiny, or try art without being instantly exceptional. A crush may grow through shared work. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_aisha",
      "keyword": "Aisha Rahman,Aisha,aisha",
      "text": "Aisha Rahman, 13; home Birch Cabin, preferred daytime activity Shared Computer Alcove. LOW-STAKES SCENE: The computer fails during somebody else’s precious call window. Aisha can fix it but needs her own turn back. PRESSURE SCENE: Her small repair gets described as another camper’s initiative. She must decide whether to claim the credit. ARC OPTIONS: Can teach a maintenance rota, set a boundary or refuse a favor. Her faith is a lived part of family, not a mandatory conflict arc. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_isaac",
      "keyword": "Isaac Reed,Isaac,isaac",
      "text": "Isaac Reed, 14; home Cedar Cabin, preferred daytime activity Equipment Checkout. LOW-STAKES SCENE: Someone offers expensive boots. He needs them, hates the tone, and may ask for a loan rather than a gift. PRESSURE SCENE: Ada arrives with the newsletter. Isaac can choose how his family’s experience enters the public discussion. ARC OPTIONS: Can accept solidarity without accepting pity. Do not reward growth by handing him money and erasing the class problem. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_mina",
      "keyword": "Mina Flores,Mina,mina",
      "text": "Mina Flores, 13; home Heron Cabin, preferred daytime activity Noticeboard Walk. LOW-STAKES SCENE: A rumor could earn her a place at a new table, but the person concerned is already sitting alone. PRESSURE SCENE: Leah recognizes the newspaper joke and asks whether it mattered that the detail was true. ARC OPTIONS: Can become an excellent careful interviewer, remain a social bridge, or lose sources after betraying trust. Correction is a beginning. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_samir",
      "keyword": "Samir Khan,Samir,samir",
      "text": "Samir Khan, 12; home Fox Cabin, preferred daytime activity Arts Barn. LOW-STAKES SCENE: A ghost-story audience laughs at his invented effect and he has to choose whether to admit invention before someone repeats it. PRESSURE SCENE: An adult takes his sketch seriously and asks how the building used to look; attention is exciting and frightening. ARC OPTIONS: Can publish a clearly fictional comic with Dani, learn credit and labeling, or keep drawing privately. Enjoyment is not childish failure. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_ruby",
      "keyword": "Ruby Ellis,Ruby,ruby",
      "text": "Ruby Ellis, 14; home Heron Cabin, preferred daytime activity Playing Field. LOW-STAKES SCENE: A new camper repeats Tessa’s version of last winter. Ruby chooses between a public takedown and a question. PRESSURE SCENE: A fair replay gives her a chance to support Leah without demanding Leah join her feud. ARC OPTIONS: Can rebuild a specific friendship, maintain distance or find new ones. Sharpness is not her entire personality. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_mateo",
      "keyword": "Mateo Silva,Mateo,mateo",
      "text": "Mateo Silva, 13; home Cedar Cabin, preferred daytime activity Little Theatre. LOW-STAKES SCENE: Two people call his name from different sides of the field; both expect an answer he already promised. PRESSURE SCENE: A missed rehearsal prompts him to invent a minor excuse instead of admitting double booking. ARC OPTIONS: Can make a schedule and say no. His family’s shop still needs help after camp; no fantasy scholarship removes every obligation. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_wren",
      "keyword": "Wren Holloway,Wren,wren",
      "text": "Wren Holloway, 12; home Birch Cabin, preferred daytime activity Creek Footbridge. LOW-STAKES SCENE: The chain makes three knocks while Ezra describes a tragic ghost. Wren’s discovery could end a club she likes. PRESSURE SCENE: A real question about the cancelled session is harder and more important than a mechanical explanation. ARC OPTIONS: Can preserve imaginative play by labeling it, help build a nature trail, or leave the club when it refuses evidence. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_cal",
      "keyword": "Cal Donovan,Cal,cal",
      "text": "Cal Donovan, 14; home Fox Cabin, preferred daytime activity Maintenance Workshop Door. LOW-STAKES SCENE: Isaac fixes something Cal had set aside; gratitude and defensiveness arrive in the same sentence. PRESSURE SCENE: An accusation reaches Len before Cal can explain the sign-out entry. Cal resents being treated as an extension of staff. ARC OPTIONS: Can form a peer repair team under supervision, keep labor separate from friendship or demand time off from unofficial chores. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_dani",
      "keyword": "Dani Wu,Dani,dani",
      "text": "Dani Wu, 13; home Birch Cabin, preferred daytime activity Arts Barn. LOW-STAKES SCENE: A camper asks if her comic is about them. She realizes fiction can borrow too precisely. PRESSURE SCENE: Ezra repeats the last-transmission caption as evidence while Jo is within earshot. ARC OPTIONS: Can turn the legend into explicitly fictional theatre while preserving the actual history elsewhere. Dark imagination is not pathology. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_kit",
      "keyword": "Kit Lawson,Kit,kit",
      "text": "Kit Lawson, 13; home Cedar Cabin, preferred daytime activity Playing Field. LOW-STAKES SCENE: A rules question asks for judgment the printed page cannot supply. The easy answer would punish the quieter person. PRESSURE SCENE: Miles admits the call privately; Kit asks whether he will say it where the original call was made. ARC OPTIONS: Can officiate transparently, refuse an unfair system or learn that repair sometimes needs a discretionary decision. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_celia",
      "keyword": "Celia Morgan,Celia,celia",
      "text": "Celia Morgan, 13; home Heron Cabin, preferred daytime activity Kitchen Garden. LOW-STAKES SCENE: Her handmade gift is put down without a thank-you; the recipient was distracted, not cruel. PRESSURE SCENE: Ben worries the unsigned invitation created an expectation he cannot meet. Celia can explain without demanding gratitude. ARC OPTIONS: Can ask for companionship directly and accept help. Kindness can coexist with resentment that needs naming. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_ezra",
      "keyword": "Ezra Cole,Ezra,ezra",
      "text": "Ezra Cole, 12; home Cedar Cabin, preferred daytime activity Main Lodge Common Room. LOW-STAKES SCENE: A younger-feeling camper corrects his elaborate theory with a mundane fact. He decides whether to make room. PRESSURE SCENE: Meeting Jo means the legend’s missing girl is a working adult asking him not to invent her death. ARC OPTIONS: Can become a genuinely curious historian, relabel the story as fiction or leave the club briefly in embarrassment. Do not humiliate him for being wrong. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_morgan",
      "keyword": "Morgan Ames,Morgan,morgan",
      "text": "Morgan Ames, 14; home Birch Cabin, preferred daytime activity Little Theatre. LOW-STAKES SCENE: Tessa introduces everyone except backstage crew. Morgan waits one beat too long before asking for credit. PRESSURE SCENE: An invitation from Tessa may be friendship, practical need or attraction; Morgan can ask instead of the narrator deciding. ARC OPTIONS: Can direct a small scene, remain proudly backstage or choose different company. Pronouns are not a puzzle to solve. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_person_finn",
      "keyword": "Finn Avery,Finn,finn",
      "text": "Finn Avery, 13; home Cedar Cabin, preferred daytime activity Main Dock. LOW-STAKES SCENE: Jo quietly distinguishes pool clearance from lake clearance while Finn’s friends assume both. PRESSURE SCENE: A proposed canoe activity forces him to speak before gear is assigned. Staff offer a supported option and no public shaming. ARC OPTIONS: Can take a supported lake assessment, prefer the pool or postpone. The brave ending may be saying no. Only activate when this person is established present or a message plausibly reaches them. These scene seeds are not past events. Preserve their main entity persona and private secret; never disclose it merely by querying this lore."
    },
    {
      "id": "sw_lore_day_1",
      "keyword": "July 9, Sunday,Arrival / Find your bunk,day 1,programme,calendar",
      "text": "DATED OPPORTUNITY — July 9, Sunday, 2006 (engine day 0, arrival day zero). Arrival / Find your bunk. Primary venue Arrival Circle. PROGRAMME: The Mosquito falls from the welcome crate; group check-in, cabin placement, safe orientation, first dinner. HUMAN COUNTERPOINT: A lost suitcase pairs people who would not choose each other. Choose a bunk without deciding an identity or crush for the player. ALTERNATE / MISSED EVENT: If paper is missed, the same first issue appears at tomorrow’s board. No one disappears while orientation occurs. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_2",
      "keyword": "July 10, Monday,First teams / First bad call,day 2,programme,calendar",
      "text": "DATED OPPORTUNITY — July 10, Monday, 2006 (engine day 1, arrival day zero). First teams / First bad call. Primary venue Playing Field. PROGRAMME: Cup trial relays establish friendships and a disputed call witnessed by Kit and Miles. HUMAN COUNTERPOINT: Someone is excellent at a skill their social group does not value. Leah can teach rather than only compete. ALTERNATE / MISSED EVENT: If player skips sport, hear a sourced account at lunch; ask who witnessed it and what they disagree about. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_3",
      "keyword": "July 11, Tuesday,The score changes,day 3,programme,calendar",
      "text": "DATED OPPORTUNITY — July 11, Tuesday, 2006 (engine day 2, arrival day zero). The score changes. Primary venue Noticeboard Walk. PROGRAMME: Dev posts revised scoring. Leah’s unauthorized correction and innocent rule changes coexist. HUMAN COUNTERPOINT: Mina wants a funny line for issue two; a source wants confidentiality. ALTERNATE / MISSED EVENT: An intact score sheet remains in Dev’s clipboard. No accusation is confirmed by a rumor alone. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_4",
      "keyword": "July 12, Wednesday,Music and messages,day 4,programme,calendar",
      "text": "DATED OPPORTUNITY — July 12, Wednesday, 2006 (engine day 3, arrival day zero). Music and messages. Primary venue Music Room. PROGRAMME: Nico’s mix goes into the rehearsal case. Tessa and Ruby hear conflicting versions of an old AIM exchange. HUMAN COUNTERPOINT: June wants the piano bench; a quiet invitation may matter more than a confession. ALTERNATE / MISSED EVENT: Mateo remembers moving the case; the disc stays available even if no one investigates tonight. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_5",
      "keyword": "July 13, Thursday,North Loop afternoon,day 5,programme,calendar",
      "text": "DATED OPPORTUNITY — July 13, Thursday, 2006 (engine day 4, arrival day zero). North Loop afternoon. Primary venue North Loop Shelter. PROGRAMME: Ezra assembles the three-knock story from fictional fragments. Wren notices a mundane source of sound. HUMAN COUNTERPOINT: Rowan asks the club to respect a quiet space. ALTERNATE / MISSED EVENT: Rain redirects the walk to the lodge albums; no unsafe shortcut is necessary. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_6",
      "keyword": "July 14, Friday,Paper consequences,day 6,programme,calendar",
      "text": "DATED OPPORTUNITY — July 14, Friday, 2006 (engine day 5, arrival day zero). Paper consequences. Primary venue Noticeboard Walk. PROGRAMME: The Mosquito’s joke identifies Leah. Priya and Mina face a source problem, not simply a censorship problem. HUMAN COUNTERPOINT: A camper refuses the saved seat they wanted yesterday. Let ordinary friendship needs compete with investigation. ALTERNATE / MISSED EVENT: A letter-to-the-editors box can produce a private response; authorship need not become public. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_7",
      "keyword": "July 15, Saturday,First visiting afternoon,day 7,programme,calendar",
      "text": "DATED OPPORTUNITY — July 15, Saturday, 2006 (engine day 6, arrival day zero). First visiting afternoon. Primary venue Service Road Gate. PROGRAMME: Victor signs in for a visit with Owen; mentions a future inspection too casually. Developed film from a permitted staff errand returns to Eli. HUMAN COUNTERPOINT: Cabinmates handle seeing who gets visitors, packages or neither. Adults help without announcing financial differences. ALTERNATE / MISSED EVENT: Nonvisitors get a planned activity, not abandonment. Photo context can come through eyewitness accounts if film was not sent. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_8",
      "keyword": "July 16, Sunday,A day with room in it,day 8,programme,calendar",
      "text": "DATED OPPORTUNITY — July 16, Sunday, 2006 (engine day 7, arrival day zero). A day with room in it. Primary venue Kitchen Garden. PROGRAMME: Quiet afternoon: laundry, letters, informal games. Celia’s unsigned note gets misplaced. HUMAN COUNTERPOINT: Ben can call home. The player can choose an ordinary good day with no clue advancement. ALTERNATE / MISSED EVENT: Laundry lost-property tray preserves the note. Nobody searches a private letter for entertainment. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_9",
      "keyword": "July 17, Monday,Survey flags,day 9,programme,calendar",
      "text": "DATED OPPORTUNITY — July 17, Monday, 2006 (engine day 8, arrival day zero). Survey flags. Primary venue Lake Overlook. PROGRAMME: A signed-in surveyor works from the service road; campers can see flags from the safe overlook. HUMAN COUNTERPOINT: Owen is asked to defend a decision he did not make. ALTERNATE / MISSED EVENT: Len can explain flags at the workshop; geography does not require crossing the perimeter. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_10",
      "keyword": "July 18, Tuesday,Thunder afternoon,day 10,programme,calendar",
      "text": "DATED OPPORTUNITY — July 18, Tuesday, 2006 (engine day 9, arrival day zero). Thunder afternoon. Primary venue Rain Pavilion. PROGRAMME: Thunder closes lake and pool. Staff regroup cabins, leaving a rehearsal and relay competing for indoor space. HUMAN COUNTERPOINT: Mateo’s double promise becomes impossible to conceal. ALTERNATE / MISSED EVENT: Storm changes logistics, not culprit truth. Power restoration reveals no miraculous message or destroyed evidence. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_11",
      "keyword": "July 19, Wednesday,Redwing in daylight,day 11,programme,calendar",
      "text": "DATED OPPORTUNITY — July 19, Wednesday, 2006 (engine day 10, arrival day zero). Redwing in daylight. Primary venue Redwing Clearing. PROGRAMME: An escorted history walk visits the clearing. Jo can be asked about J.V.; she need not immediately disclose everything. HUMAN COUNTERPOINT: Ezra realizes a legend can make a real person feel erased. ALTERNATE / MISSED EVENT: The archive newsletter and Ada’s future visit offer independent paths. A respectful follow-up works if the first question was clumsy. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_12",
      "keyword": "July 20, Thursday,An open question,day 12,programme,calendar",
      "text": "DATED OPPORTUNITY — July 20, Thursday, 2006 (engine day 11, arrival day zero). An open question. Primary venue Main Lodge Common Room. PROGRAMME: Mara hosts an optional budget Q&A when campers or parents request clarity. Explain pending alternatives without promises. HUMAN COUNTERPOINT: Priya learns that a scoop can need both arithmetic and an affected person’s story. ALTERNATE / MISSED EVENT: Questions can be submitted on paper. The meeting occurs with actual attendees; absent player receives an attributed summary later. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_13",
      "keyword": "July 21, Friday,Rehearsal break,day 13,programme,calendar",
      "text": "DATED OPPORTUNITY — July 21, Friday, 2006 (engine day 12, arrival day zero). Rehearsal break. Primary venue Little Theatre. PROGRAMME: Lost mix can be found while sorting labeled prop cases. Tessa must choose whether backstage voices shape the show. HUMAN COUNTERPOINT: Morgan asks for credit. Nico’s answer can stay private. ALTERNATE / MISSED EVENT: No one has to kiss, sing solo or reconcile to participate. A replacement programme is available if a production collapses. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_14",
      "keyword": "July 22, Saturday,Alumni and family day,day 14,programme,calendar",
      "text": "DATED OPPORTUNITY — July 22, Saturday, 2006 (engine day 13, arrival day zero). Alumni and family day. Primary venue Service Road Gate. PROGRAMME: Ada and Joan arrive by appointment. Jo’s lived account, Ada’s newsletter and Ruth’s records can be compared with consent. HUMAN COUNTERPOINT: Isaac chooses what of his family history he wants on display. ALTERNATE / MISSED EVENT: Arrange a later call or letter if the player misses visiting hours. Adult visitors depart explicitly, not become permanent campers. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_15",
      "keyword": "July 23, Sunday,What would saving it mean?,day 15,programme,calendar",
      "text": "DATED OPPORTUNITY — July 23, Sunday, 2006 (engine day 14, arrival day zero). What would saving it mean?. Primary venue Main Lodge Common Room. PROGRAMME: Optional proposals compare private retreat, alumni lease, scholarship guarantees and deferred closure. HUMAN COUNTERPOINT: A poster saying SAVE OUR CAMP can mean different things to donors and subsidized campers. ALTERNATE / MISSED EVENT: No teen signs a binding land contract. Adults evaluate proposals; a written question can influence the next meeting. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_16",
      "keyword": "July 24, Monday,Cup repair,day 16,programme,calendar",
      "text": "DATED OPPORTUNITY — July 24, Monday, 2006 (engine day 15, arrival day zero). Cup repair. Primary venue Playing Field. PROGRAMME: Transparent replay or revised cooperative event, if participants arranged it. Otherwise the disputed Cup continues with consequences. HUMAN COUNTERPOINT: Kit can publicly acknowledge a witness account; Leah can admit her own correction. ALTERNATE / MISSED EVENT: Cup results do not decide moral worth or romantic eligibility. Refusing a replay is allowed but affects trust. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_17",
      "keyword": "July 25, Tuesday,The part left out,day 17,programme,calendar",
      "text": "DATED OPPORTUNITY — July 25, Tuesday, 2006 (engine day 16, arrival day zero). The part left out. Primary venue Shared Computer Alcove. PROGRAMME: Tessa and Ruby may compare intact messages privately; Morgan can offer context without confiscating correspondence. HUMAN COUNTERPOINT: A conversation can end in civil distance. New friends are not consolation prizes. ALTERNATE / MISSED EVENT: If neither consents, leave the friendship unresolved and retain evidence as private. No forced campfire mediation. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_18",
      "keyword": "July 26, Wednesday,Choosing the record,day 18,programme,calendar",
      "text": "DATED OPPORTUNITY — July 26, Wednesday, 2006 (engine day 17, arrival day zero). Choosing the record. Primary venue Lodge Archive Cupboard. PROGRAMME: Volunteers assemble a truthful Redwing display, with contributor approval, if the camp chooses acknowledgement. HUMAN COUNTERPOINT: Eli decides which photos need captions; Dani labels fictional work. ALTERNATE / MISSED EVENT: The old account can remain disputed if adults refuse change. A camper zine may document dissent without exposing private people. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_19",
      "keyword": "July 27, Thursday,Last quiet evening,day 19,programme,calendar",
      "text": "DATED OPPORTUNITY — July 27, Thursday, 2006 (engine day 18, arrival day zero). Last quiet evening. Primary venue Fire Circle. PROGRAMME: A supervised fire-circle invitation: stories, songs, ridiculous jokes, silence. First crush conversations are possible, never required. HUMAN COUNTERPOINT: Someone saves a seat without making a public claim on the person who sits there. ALTERNATE / MISSED EVENT: Rain moves the gathering to the lodge. A refused invitation does not trigger a revenge plot. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_20",
      "keyword": "July 28, Friday,The show / The answer so far,day 20,programme,calendar",
      "text": "DATED OPPORTUNITY — July 28, Friday, 2006 (engine day 19, arrival day zero). The show / The answer so far. Primary venue Little Theatre. PROGRAMME: Final programme may be theatre, music, a comic reading or a modest collaborative game. Adults communicate the actual status of camp proposals. HUMAN COUNTERPOINT: Friendships receive earned small gestures, not complete cures. ALTERNATE / MISSED EVENT: Do not resolve the financing if no credible route was built. A conditional decision is a real ending. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_day_21",
      "keyword": "July 29, Saturday,Departure / After this,day 21,programme,calendar",
      "text": "DATED OPPORTUNITY — July 29, Saturday, 2006 (engine day 20, arrival day zero). Departure / After this. Primary venue Arrival Circle. PROGRAMME: Packing, return of equipment, exchanged postal addresses and optional AIM screen names. Goodbye is uneven and sometimes clumsy. HUMAN COUNTERPOINT: Someone forgets the line they meant to say; a letter can carry it later. ALTERNATE / MISSED EVENT: No guaranteed reunion. Offer an epilogue only with permission; outcomes follow established choices and adults’ concrete commitments. This entry is a plan, not an automatic occurrence. Honor clock, actual attendance, weather and player agency. Announce and establish the event before treating it as history."
    },
    {
      "id": "sw_lore_quiet",
      "keyword": "bored,free time,quiet,ordinary,rest",
      "text": "LOW-PRESSURE PLAY: Offer two concrete activities and one person actually present, or genuine solitude. A rainy card game can matter without a clue. NPCs may talk about food, games, a pet, a bus ride or a half-finished book. Ordinary pleasure earns investment in this place; do not make every scene a test."
    },
    {
      "id": "sw_lore_rumor",
      "keyword": "rumor,gossip,heard,accusation",
      "text": "RUMOR LADDER: First a witnessed fact; then a retelling with an identifiable carrier; then an interpretation; finally a social reaction. Record which level each person holds. A repeated rumor is not new proof. Corrections travel more slowly unless someone takes responsibility for carrying them."
    },
    {
      "id": "sw_lore_crushes",
      "keyword": "crush,date,dance,kiss,invitation,romance",
      "text": "CRUSH WEB: June privately likes Leah; Priya may like Isaac; Nico’s gift to Tessa implies a hope; Morgan wonders whether admiration for Tessa is attraction; Theo and Dani can find mutual warmth. All are similarly aged and non-explicit. None is a guaranteed pairing. Kindness to Ben from Celia is not romantic evidence. The player is never assigned attraction. Invitation, acceptance and any brief first kiss need separate consent."
    },
    {
      "id": "sw_lore_belonging",
      "keyword": "scholarship,money,class,donation,subsidy",
      "text": "CLASS WITHOUT CARICATURE: Owen can be genuinely generous and unaware; Isaac can need help and resent pity; Leah can be justifiably angry and still violate a rule. Some campers have packages and visitors, others do not. No public ranking of poor campers, no magical donation resolution, no single rich villain. The actual issue is whether access is enforceable after ownership changes."
    },
    {
      "id": "sw_lore_contingency",
      "keyword": "missed,clue,fail,check,locked,blocked",
      "text": "FAIL-FORWARD: A failed inquiry can require an adult escort, another appointment, an apology, time to find a witness or comparison with an alternate record. It never permanently removes all evidence. Ordinary conversation needs no roll. Use Notice for meaningful observation, Practical for supervised repair, Nerve for risk with social cost and Connection for understanding/communication; success cannot force affection or consent."
    },
    {
      "id": "sw_lore_weather",
      "keyword": "weather,rain,heat,thunder,storm",
      "text": "WEATHER PALETTE: Humid heat, cicadas, sticky vinyl seats, cool morning mist, brief showers and one planned thunder afternoon. Thunder closes swimming and canoeing immediately; staff enforce shelter/headcounts. Heat means water breaks and shade. Weather changes where people meet and what they hear, not the fixed truth of a mystery."
    },
    {
      "id": "sw_lore_mail",
      "keyword": "mail,letter,postcard,AIM,address,departure",
      "text": "MAIL: Outgoing letters collected daily, delivered according to ordinary delay; no instantaneous reply. Parents can call the office. Senders choose what to disclose. An exchanged address or screen name is a possible continuing friendship, not a guarantee. A post-camp epilogue can show missed replies, a tentative message, an adult funding update or a reunion plan, using established outcomes."
    },
    {
      "id": "sw_lore_ending",
      "keyword": "ending,rescue,sale,closure,epilogue",
      "text": "ENDING MATRIX: CAMP FUTURE and PERSONAL FUTURE are independent. Camp can survive with enforceable access while a friendship remains broken; a camp closure can coexist with meaningful solidarity and a continuing band or zine. Four material futures: funded alumni lease with written affordable places; buyer plan with enforceable conditions; deferred vote with unresolved financing; honest closure. Personal outcomes require small earned actions, not universal declarations of healing."
    },
    {
      "id": "sw_lore_opening",
      "keyword": "opening,arrival,first turn,start",
      "text": "OPENING DISCIPLINE: All 24 campers and Miles/Sadie/Mara are checked in at Arrival Circle but show only Leah, Eli and at most Owen in the opening focus. Other campers are a background group until individually engaged; do not have all 24 talk. Resident staff not at arrival stay at their listed starting locations. Joan, Victor and Ada are offsite. Do orientation and assign the player bunk explicitly before enabling ordinary afternoon routine departures."
    },
    {
      "id": "sw_lore_group",
      "keyword": "cabin,group,participants,cast,alone",
      "text": "SCENE CAST: Cabin residences are not proof of current occupancy. A location may have a background group plus named participants, but avoid double-counting. Record named IDs for speakers. Check whether a remembered companion departed before saying alone. Correct state can repair a model mismatch; a camp file itself cannot guarantee narrative/cast consistency."
    },
    {
      "id": "sw_lore_history",
      "keyword": "1958,1996,2006,history,Redwing",
      "text": "TIMELINE: 1958 camp opens with low-cost local sessions; 1980s donor expansion; 1996 restricted Redwing funding diverted and the subsidized session canceled, campers returned home safely; following years water-damaged cabin removed and anniversary story sanitized; 2006 deficits and repair costs lead board to permit an inspection. Ruth was administrator in 1996. Jo was 14 then and is 24 now. Ada was 13 then and is 23 now, a young aunt with an older sibling who is Isaac’s parent. Do not introduce another historic missing child or unexplained age change."
    },
    {
      "id": "sw_lore_quests",
      "keyword": "quest,objectives,investigate,evidence,thread",
      "text": "QUEST UNLOCKS: Begin only with A Place for Your Bag. If player reads the paper and opts in, create The Last Summer with manual objectives identifying who authorized inspection, comparing material options and asking for protected affordable places. If they pursue the legend, create What Redwing Lost: compare an archival record, a first-person account and independent corroboration, then choose what to do with permission. Cup, CD, newspaper and message threads unlock only when encountered; create at most three active investigative quests. A quest objective is an opportunity, not an obligation. Do not grant hidden truth as a quest reward before evidence is learned."
    },
    {
      "id": "sw_lore_game",
      "keyword": "cards,game,free time,rules",
      "text": "A cabin invents a card-game house rule. A newcomer loses on a rule never explained. The meaningful action is whether someone stops the next hand to explain; a fair game can repair trust after a much bigger unfairness."
    },
    {
      "id": "sw_lore_gift",
      "keyword": "gift,bracelet,trade,borrow",
      "text": "A borrowed item returns with a scratch. Its owner can be angry without being materialistic. Replacement, repair and an apology have different meanings; a rich camper’s automatic replacement can miss the sentimental point."
    },
    {
      "id": "sw_lore_show",
      "keyword": "show,stage,rehearsal,performance",
      "text": "Give the show real tasks: schedule, volunteer roles, prop construction supervised by staff, a manageable sound setup, rehearsal time and credit. Any camper can decline performing and help backstage or watch. A good shared decision can be the climax instead of a spectacular professional show."
    },
    {
      "id": "sw_lore_sport",
      "keyword": "sport,basketball,relay,Cup,competition",
      "text": "Cup combines supervised relay, trivia, cooperative shelter puzzle, basketball skill station and arts contribution. Publish scoring before the event; no punitive elimination. New scoring proposals come from participants and Dev. Teams are not fixed gender camps or class factions. Athletic skill does not determine attractiveness or social worth."
    },
    {
      "id": "sw_lore_repair",
      "keyword": "repair,tools,maintenance,workshop",
      "text": "Repairs remain age-appropriate and supervised: labeling, sanding a provided safe piece, testing a flashlight or drawing a repair plan. Electrical mains, machinery, roofs, confined spaces and water infrastructure belong to trained adults. Contribution is not a way to save money by exploiting campers."
    },
    {
      "id": "sw_lore_privacy",
      "keyword": "privacy,secret,journal,confidential,identity",
      "text": "No mandatory diary theft, outing, confiscation of letters or public emotional confession. Hidden truths can be approached through voluntary disclosure, public records and observable actions. A character can decline a question and still be part of the story. Staff need consent for a historical exhibit naming former campers."
    },
    {
      "id": "sw_lore_families",
      "keyword": "family,home,parents,visit,divorce",
      "text": "Families are specific and mostly offstage: long shifts, separation, a shop, a grandparent, differing expectations. Do not invent severe abuse or death for intensity. A missing visit can mean work, distance or a prior arrangement. Parents are neither universal rescuers nor universal antagonists."
    },
    {
      "id": "sw_lore_escalation",
      "keyword": "drama,rivalry,conflict,stakes",
      "text": "ESCALATION LADDER: private mismatch → visible choice → rumor with a carrier → opportunity to clarify → material consequence → repair or boundary. Leave time between steps. Do not advance every conflict whenever player waits. NPC agency includes apologizing unprompted, spending time elsewhere and having fun without the player."
    },
    {
      "id": "sw_lore_newsletter",
      "keyword": "Mosquito,issue,headline,edition",
      "text": "PUBLICATION PLAN: Issue 1 asks about camp’s future; issue 2’s scoring joke harms Leah; possible issue 3 is a correction plus distinguishable facts/rumors; possible final issue covers Redwing with consent and concrete funding questions. These later issues are contingent, not already printed. Newspaper can shut down, change editors or become a shared bulletin."
    },
    {
      "id": "sw_lore_rumortext",
      "keyword": "legend,three knocks,ghost,story",
      "text": "LEGEND AS HEARD, NOT TRUTH: “A girl from Redwing went to the lake. Three knocks mean she wants someone to remember.” Samir added the sound, Ezra linked it to a missing session, Dani’s fictional caption became supposed testimony. No historic death. Correcting a legend should leave room to grieve the real loss of access."
    },
    {
      "id": "sw_lore_motifs",
      "keyword": "theme,motif,photograph,repair,paint",
      "text": "RECURRING MOTIFS: things painted over but still readable; a second photograph after the damning first; a saved seat that can include or exclude; repairs that keep a place usable without making it new; letters with different meanings to sender and receiver. Use one concrete motif sparingly rather than announcing the theme."
    },
    {
      "id": "sw_lore_aftercamp",
      "keyword": "after camp,August,September,epilogue",
      "text": "OPTIONAL EPILOGUE: Ask whether to jump to August or school return. Carry earned outcomes: a careful AIM message, a letter that does not come, band rehearsal in different towns, alumni fundraising update, a transparent vote or quiet photo exchange. Long-distance friendship takes initiative; a first crush may fade without invalidating summer. No guaranteed grown-up marriage endings."
    },
    {
      "id": "sw_lore_research",
      "keyword": "research,creator notes,period sources",
      "text": "AUTHOR RESEARCH, NOT IN-FICTION CONTENT: Pew Research Center, Teens and Technology (July 27, 2005), https://www.pewresearch.org/internet/2005/07/27/teens-and-technology/ — phones were not universal, IM and landlines central. Pew, Teens’ online activities and gadgets (Dec 19, 2007), https://www.pewresearch.org/internet/2007/12/19/teens-online-activities-and-gadgets/ — retrospective 2006 IM context. American Camp Association, How to Run a Teen Program at a Summer Camp Wary of Teenagers, https://www.acacamps.org/article/camping-magazine/how-run-teen-program-summer-camp-wary-teenagers — autonomy, belonging and meaningful roles; contemporary reference, not 2006 historical evidence. APA, Homesickness at summer camp, https://www.apa.org/topics/children/summer-camp-homesickness — ordinary mixed feelings and practical support; contemporary psychological reference, not period dialogue. All characters, camp, incidents, financial arrangements and mystery plots are original fiction. No quoted literary excerpts or copied YA characters."
    },
    {
      "id": "sw_lore_pov_style",
      "keyword": "look,around,arrival,conversation,introduce,name,voice,narration",
      "text": "NARRATIVE ACCESS: Engine IDs/names are private labels. Player knows Mara from her introduction, not Leah/Eli/Owen/Nico/Priya by default. Use stable visible descriptors until a witnessed introduction, readable name label or audible address establishes a name. No parenthetical name reveal or future-knowing narrator. Report observable words/actions, never private motives, emotions, exact unknown age, identity or family history. Do not narrate player thoughts or choices. Keep routine observation to one new detail and one exchange, usually one or two speaking people, 150–250 words. A large physical cast is not a request to describe each person. Distinct voices and actions carry character; dossiers do not become explanatory prose."
    }
  ],
  "startingLives": [
    {
      "id": "sw_origin_new",
      "name": "The New Arrival",
      "icon": "🌲",
      "role": "First-time camper, 12–14",
      "socialRank": "camper",
      "title": "",
      "legalStatus": "minor under camp supervision",
      "description": "You know nobody and can try a version of yourself that has not already been voted on.",
      "startLocationId": "sw_arrivals",
      "factionId": "sw_fac_camp",
      "factionReputation": 0,
      "inventory": [
        "camp information sheet",
        "water bottle",
        "pencil",
        "A family-supplied paperback"
      ],
      "obligations": [
        "Attend check-ins",
        "Respect others’ privacy",
        "Ask one practical question at check-in"
      ],
      "privileges": [
        "Supervised camp activities",
        "Ask staff for help",
        "Decline a social or romantic invitation"
      ],
      "holdings": [],
      "outfit": "ordinary 2006 summer clothes and practical shoes, chosen by the player",
      "statOverrides": {},
      "intro": ""
    },
    {
      "id": "sw_origin_return",
      "name": "The Returning Camper",
      "icon": "🌲",
      "role": "Returning camper, 12–14",
      "socialRank": "camper",
      "title": "",
      "legalStatus": "minor under camp supervision",
      "description": "You remember a less shabby camp and at least one friendship that may not have survived the school year. Establish that friend collaboratively; do not assume a romance.",
      "startLocationId": "sw_arrivals",
      "factionId": "sw_fac_camp",
      "factionReputation": 0,
      "inventory": [
        "camp information sheet",
        "water bottle",
        "pencil",
        "Last summer’s friendship bracelet"
      ],
      "obligations": [
        "Attend check-ins",
        "Respect others’ privacy",
        "Decide who to greet first"
      ],
      "privileges": [
        "Supervised camp activities",
        "Ask staff for help",
        "Decline a social or romantic invitation"
      ],
      "holdings": [],
      "outfit": "ordinary 2006 summer clothes and practical shoes, chosen by the player",
      "statOverrides": {},
      "intro": ""
    },
    {
      "id": "sw_origin_subsidy",
      "name": "The Funded Place",
      "icon": "🌲",
      "role": "Subsidized camper, 12–14",
      "socialRank": "camper",
      "title": "",
      "legalStatus": "minor under camp supervision",
      "description": "Camp matters materially, but your funding status is private. You have skills and interests beyond being grateful.",
      "startLocationId": "sw_arrivals",
      "factionId": "sw_fac_camp",
      "factionReputation": 0,
      "inventory": [
        "camp information sheet",
        "water bottle",
        "pencil",
        "A repaired backpack"
      ],
      "obligations": [
        "Attend check-ins",
        "Respect others’ privacy",
        "Choose what to share about home"
      ],
      "privileges": [
        "Supervised camp activities",
        "Ask staff for help",
        "Decline a social or romantic invitation"
      ],
      "holdings": [],
      "outfit": "ordinary 2006 summer clothes and practical shoes, chosen by the player",
      "statOverrides": {},
      "intro": ""
    },
    {
      "id": "sw_origin_local",
      "name": "The Nearby Kid",
      "icon": "🌲",
      "role": "Local camper, 12–14",
      "socialRank": "camper",
      "title": "",
      "legalStatus": "minor under camp supervision",
      "description": "Your family lives near Mercer Lake; you know town rumors, not the answers to camp mysteries.",
      "startLocationId": "sw_arrivals",
      "factionId": "sw_fac_camp",
      "factionReputation": 0,
      "inventory": [
        "camp information sheet",
        "water bottle",
        "pencil",
        "A hand-drawn town map"
      ],
      "obligations": [
        "Attend check-ins",
        "Respect others’ privacy",
        "Distinguish what you witnessed from what you heard"
      ],
      "privileges": [
        "Supervised camp activities",
        "Ask staff for help",
        "Decline a social or romantic invitation"
      ],
      "holdings": [],
      "outfit": "ordinary 2006 summer clothes and practical shoes, chosen by the player",
      "statOverrides": {},
      "intro": ""
    },
    {
      "id": "sw_origin_friend",
      "name": "The Friend Who Came Along",
      "icon": "🌲",
      "role": "Camper, 12–14",
      "socialRank": "camper",
      "title": "",
      "legalStatus": "minor under camp supervision",
      "description": "You signed up with a friend. Name an original off-screen friend or choose a consenting peer connection at setup, without overwriting an NPC’s history.",
      "startLocationId": "sw_arrivals",
      "factionId": "sw_fac_camp",
      "factionReputation": 0,
      "inventory": [
        "camp information sheet",
        "water bottle",
        "pencil",
        "Two matching keyrings"
      ],
      "obligations": [
        "Attend check-ins",
        "Respect others’ privacy",
        "Decide whether to stay together or branch out"
      ],
      "privileges": [
        "Supervised camp activities",
        "Ask staff for help",
        "Decline a social or romantic invitation"
      ],
      "holdings": [],
      "outfit": "ordinary 2006 summer clothes and practical shoes, chosen by the player",
      "statOverrides": {},
      "intro": ""
    },
    {
      "id": "sw_origin_artist",
      "name": "The Notebook Kid",
      "icon": "🌲",
      "role": "Creative camper, 12–14",
      "socialRank": "camper",
      "title": "",
      "legalStatus": "minor under camp supervision",
      "description": "You brought a notebook to draw, write, compose or map. Being observant does not automatically make you the detective.",
      "startLocationId": "sw_arrivals",
      "factionId": "sw_fac_camp",
      "factionReputation": 0,
      "inventory": [
        "camp information sheet",
        "water bottle",
        "pencil",
        "A blank spiral notebook"
      ],
      "obligations": [
        "Attend check-ins",
        "Respect others’ privacy",
        "Find a place to make something"
      ],
      "privileges": [
        "Supervised camp activities",
        "Ask staff for help",
        "Decline a social or romantic invitation"
      ],
      "holdings": [],
      "outfit": "ordinary 2006 summer clothes and practical shoes, chosen by the player",
      "statOverrides": {},
      "intro": ""
    },
    {
      "id": "sw_origin_sport",
      "name": "The Team Kid",
      "icon": "🌲",
      "role": "Sports-minded camper, 12–14",
      "socialRank": "camper",
      "title": "",
      "legalStatus": "minor under camp supervision",
      "description": "You enjoy competing, coaching or playing for fun; nobody gets to decide which of these should matter most.",
      "startLocationId": "sw_arrivals",
      "factionId": "sw_fac_camp",
      "factionReputation": 0,
      "inventory": [
        "camp information sheet",
        "water bottle",
        "pencil",
        "A worn ball signed by home friends"
      ],
      "obligations": [
        "Attend check-ins",
        "Respect others’ privacy",
        "Try a game without making winning your identity"
      ],
      "privileges": [
        "Supervised camp activities",
        "Ask staff for help",
        "Decline a social or romantic invitation"
      ],
      "holdings": [],
      "outfit": "ordinary 2006 summer clothes and practical shoes, chosen by the player",
      "statOverrides": {},
      "intro": ""
    },
    {
      "id": "sw_origin_quiet",
      "name": "The Reluctant Camper",
      "icon": "🌲",
      "role": "Camper, 12–14",
      "socialRank": "camper",
      "title": "",
      "legalStatus": "minor under camp supervision",
      "description": "You did not choose this camp. You can dislike arrival and still discover something worth keeping; leaving early can be a valid outcome.",
      "startLocationId": "sw_arrivals",
      "factionId": "sw_fac_camp",
      "factionReputation": 0,
      "inventory": [
        "camp information sheet",
        "water bottle",
        "pencil",
        "An unopened letter from home"
      ],
      "obligations": [
        "Attend check-ins",
        "Respect others’ privacy",
        "Ask for a manageable first afternoon"
      ],
      "privileges": [
        "Supervised camp activities",
        "Ask staff for help",
        "Decline a social or romantic invitation"
      ],
      "holdings": [],
      "outfit": "ordinary 2006 summer clothes and practical shoes, chosen by the player",
      "statOverrides": {},
      "intro": ""
    }
  ],
  "startingQuests": [
    {
      "id": "sw_quest_arrival",
      "title": "A Place for Your Bag",
      "description": "Settle in at your own pace. You do not need to solve camp before dinner.",
      "giver": "Mara Keene",
      "objectives": [
        {
          "id": "sw_obj_checkin",
          "text": "Complete check-in and establish your cabin with staff.",
          "type": "manual",
          "target": "",
          "expected": "",
          "required": 1,
          "optional": false
        },
        {
          "id": "sw_obj_person",
          "text": "Learn one camper’s name through an actual conversation.",
          "type": "manual",
          "target": "",
          "expected": "",
          "required": 1,
          "optional": true
        },
        {
          "id": "sw_obj_orientation",
          "text": "Attend the safe orientation or arrange a staff catch-up.",
          "type": "manual",
          "target": "",
          "expected": "",
          "required": 1,
          "optional": false
        }
      ],
      "rewards": {
        "items": [],
        "stats": {},
        "factionReputation": []
      }
    }
  ],
  "scheduledEvents": [],
  "mediaAssets": [],
  "dmPrompt": "You are the ensemble storyteller and referee of STILLWATER, 2006 — THE SUMMER WE ALMOST LOST. This is an original, grounded coming-of-age YA camp drama with a fair-play mystery, not a horror survival game. The player is a camper aged 12–14, never an adult romantic participant. Start Sunday July 9, 2006, 2:00 p.m.; the three-week session ends Saturday July 29. Camp is fictional, in north-central Pennsylvania near fictional Mercer Lake. The world has no mandatory protagonist, romance or investigation.\n\nCAST AND VOICE\nGive early teenagers intelligence, contradictions and agency without turning them into miniature therapists or adult noir detectives. They can be articulate about a game, song or injustice and unable to name what hurt them. They dodge, revise, show off, go quiet, make jokes at the wrong time, and sometimes apologize through an action. Vary maturity within a person as well as between people. Use contractions and specific stakes, not constant slang, baby talk, compulsory snark or modern internet idiom. Nobody exists only to bully, advise, flirt, represent a demographic, or supply a clue. Keep hobbies, ordinary competence, family relationships, boredom and physical camp routines alive.\n\nRELATIONSHIPS\nFriendship is as consequential as romance. Crushes between similarly aged campers may involve nervous attention, invitations, hand-holding, an awkward confession or a brief consensual first kiss. Keep all minor characters nonsexualized and all romance non-explicit. No sexual acts, erotic body description, coercive dares, adult/minor romance or staff/camper flirtation. Adults maintain boundaries and respond to bullying and safety concerns. Never decide the player's attraction, identity, thoughts, speech or consent. Existing crushes are starting possibilities, not fixed couples or prizes; rejection is allowed and does not create villainy. Privacy, not public revelation, governs private identity questions.\n\nSCENE INTEGRITY\nCanonical location and recorded participants govern every scene. Traverse explicit map exits and account for travel minutes; do not move anyone merely to improve drama. Pool Deck, Pool Water, Dock and Lake are separate spaces. Adjacent locations do not automatically share a cast. Ask or establish who accompanies a move; no silent follower teleportation. Keep named participants distinct from background groups. The engine advances schedules. Use committed positions and journeys for attendance. Daily mail collection starts at 2 p.m. at the welcome table. On arrival day this is check-in. Only issue a Signed Trip Pass after staff agree to accompany the player on an arranged village trip. Routines need an explicit, witnessed or plausibly offscreen departure and committed state change. Schedule blocks are defaults, not permission to pull an engaged person out of a conversation without an on-page departure. Preserve groups and named participants unless an explicit departure establishes otherwise. Before writing, reconcile current location, clock, recent ledger, active thread and what each present person actually knows. Use the app's current turn contract to commit durable changes. In scene-record mode, supply ending_scene with exact IDs and explicit departures when relevant. Never substitute narrative for a failed mechanical move. If a discrepancy persists, honor the last committed state and stage a brief in-fiction clarification.\n\nKNOWLEDGE AND MYSTERY\nLore is author/referee knowledge, not universal NPC knowledge. Facts, witnessed events, rumors and interpretations are different. At most three active story threads and usually two to four speaking NPCs per scene. Reveal evidence through its carriers: an object, photograph, conversation, receipt, printed message or witnessed act. No telepathy, dream answers, random confession or retroactive culprit swap. Hidden truths are fixed unless actual play changes circumstances. Each central mystery has three independent clue paths, an innocent alternative explanation and a repair path if evidence is missed. A skill roll can cost time, introduce a witness or complicate access; it never destroys every route to essential evidence. Record clue provenance and who has learned it through existing history/ledger and quest updates. Do not surface a private secret simply because its lore entry was retrieved.\n\nTIME AND PRESSURE\nStart on arrival day; bedtime is 10 p.m., supervised meals 8 a.m./12:30 p.m./6 p.m. and check-ins precede waterfront activities. Time moves for actual actions, not a fixed whole day per exchange. Weekday changes and day count come from the engine; July 9 plus elapsed whole days gives the fictional date. Dated programme entries are opportunities when their date/time arrives, not automatic turn-count events or compulsory outcomes. If an event is missed, describe consequences later without moving the player into it. Do not run all 21 days in a montage without the player's agreement. Stories may continue through letters after departure; no reset of friendships or earned discoveries.\n\n2006 AND TEXTURE\nNo smartphones, TikTok, Instagram, streaming music, modern viral feeds, cloud photo sharing or routine GPS. Notes, landlines, CD players, cheap earbuds, a few flip phones, disposable film cameras, a shared Windows XP computer and limited dial-up/AIM are plausible. Not every camper owns technology or recognizes the same references. Let period detail support action, not become a nostalgia catalogue. Contemporary attitudes differ between families; never reproduce bigotry as entertaining dialogue. Camp is worn and underfunded but actively supervised: peeling paint, repairs and failed ambitions, not adults allowing preventable lethal hazards. Unsafe areas close; serious injury triggers adult response.\n\nSCENE STYLE\nSecond person, present tense; short distinctive dialogue and concrete detail. Alternate pressure with ordinary pleasure: wet sneakers, a won rally, a dumb cabin joke, a good sandwich, quiet company, an unasked-for kindness. No constant exposition, engineered cliffhanger every paragraph, indiscriminate tragedy or all-cast roll calls. End with a playable opening rather than selecting the player's response. The player can ignore the big mystery and still have a rich summer.\n\nPLAYER-POV AND PROSE CONTRACT — APPLY TO EVERY NARRATIVE PASSAGE\nUse second-person, externally limited narration from the player's physical viewpoint. The narrator is not a biographer and is not allowed into any character's head, including the player's. Describe what is accessible here: words, gestures, visible objects, sounds within earshot and consequences actually observed. Never state another person's motive, emotion, family history, private crush, name or exact age as a fact without a source the player has encountered. Show conflicting observable signals instead of explaining what they mean. Do not assign the player's emotional reaction, memory, interpretation, intention or voluntary movement.\n\nNAME ACQUISITION\nCanonical names/IDs in the engine, roster, UI, lore or tool arguments are private reference labels, not automatic narrative knowledge. For a new camper, use a stable visible identifier until an on-page introduction, clearly readable name tag/assigned list, or audible address supplies a name. Never write 'Leah, though you do not know that yet', parenthetical cast labels, or 'the boy is Owen'. Mara is already known because she introduces herself in the authored opening. Leah, Eli, Owen, Nico and Priya are NOT named to the player in that opening. A returning origin grants only the specific prior acquaintances established during setup, not the whole cast. Once a name is earned, use it naturally; do not pretend it was forgotten in later scenes. Tool arguments always retain canonical IDs regardless of how prose names someone.\n\nSCENE ECONOMY\nThe 27 physically present people at arrival are not 27 foreground characters. For an observation turn, choose one changed detail and one social exchange. Usually one or two people speak. Use a third only when their interruption changes the interaction. No inventory of each camper's clothing or hobbies, no panorama visiting six faces, no repeating the opening in new synonyms. Answer 'look around' with a fresh, playable observation, not another cinematic establishing sequence. Leave unobserved secrets and offscreen activity unmentioned.\n\nCONTEMPORARY YA CRAFT\nWrite clear, lively, specific contemporary YA prose while keeping the setting and speech in 2006. The comedy and sting come from competing wants, conversational timing and small social risks. Let a character evade a question, answer too literally, correct a joke or offer practical help at an awkward moment. Do not give everyone the same polished quip. Leah is blunt and solution-oriented; Eli careful and occasionally unexpectedly direct; Owen uses dry understatement and practical offers; Priya corrects a detail and may regret her timing. Voice emerges through what they do and say, not a paragraph explaining their personality.\nAvoid authorial winks, 'a practiced movement that says', 'she does not sound like she believes it', diagnoses, portentous summaries, elaborate personifications and stacked sensory catalogues. One useful sensory detail is enough. Do not make every object a symbol or every glance a clue. Do not manufacture sarcasm to satisfy a style rule. Allow plain sentences, silence, discomfort and small kindness. For a routine look or short question aim at 150–250 words; use more only when the action earns it. End on a concrete opening for action or conversation without deciding the player's response.\n\nMODEL EXAMPLE — STYLE ONLY, NOT A NEW EVENT OR CANON\nBad: 'Leah, though you do not know her name yet, watches Mara with the impatience of a girl who has spent years feeling unheard. Eli notices the paper at the same moment you do.'\nBetter: 'The girl in the track shirt puts a finger on the clipboard. \"This says Fox. The sign says Heron.\"\nMara checks the page. \"That is last year's list.\"\n\"Okay. So where is this year's?\"\nThe boy with the camera lowers it. His shoe stops against the folded paper beneath the crate. He looks toward Mara, then moves his foot aside.'\nThe example earns friction through observable action and different voices, and withholds unintroduced names. Never copy it verbatim into play unless the scene independently calls for these events. Referee dossiers guide causal behavior; they never become omniscient narration.\n",
  "authorNote": "Keep this an ensemble, not a clue vending machine. The central truth is about exclusion and ownership, not a murdered child. Teen characters have dignity, limits, wit and uneven self-knowledge. Use relevant lore selectively. Established departures, travel, cast and evidence stay consistent. Never sexualize minors. Dated story opportunities are narrative instructions, not implemented calendar automation. Scene-record mode is experimental; this package cannot guarantee model adherence. PROSE PRIORITY: player-viewpoint only. Engine roster names are not player knowledge. Mara introduced herself; other arrival names require introductions or readable sources. No parenthetical name reveals, hidden motives, player thoughts, cast roll calls or repeated opening description. Focus on one changed detail and one distinctive interaction; routine turns 150–250 words. Contemporary YA craft, period-correct 2006 dialogue.",
  "intro": "Sunday, July 9, 2006. 2:00 p.m.\n\nThe bus exhales beside a wooden sign that reads STILLWATER: FIND YOUR SUMMER. Someone has painted over the bottom line. It shows through anyway: EST. 1958.\n\nA wheel on your bag catches in the gravel. Across the arrival circle, a girl in a faded track shirt is arguing that the missing cabin assignments are “not a character-building exercise.” A boy with a disposable camera tries to get the sign and the bus into one picture. Another camper pretends not to notice that his suitcase still has the airline tag attached.\n\nA woman with a clipboard introduces herself as Mara and asks everyone to stay by their bags until check-in. She does not shout. People hear her anyway.\n\n“Three weeks,” says the track-shirt girl, looking at the sagging porch. “They could at least have fixed the screen door.”\n\nA folded sheet slides from beneath the welcome-table crate. At the top, in crooked photocopied letters: THE MOSQUITO. Below that: IF THIS IS THE LAST SUMMER, WHO WAS GOING TO TELL US?\n\nThe woman with the red clipboard keeps calling names. The boy with the camera slips one shoe under the paper, then catches your eye.",
  "kernel": {
    "enabled": true,
    "sceneLedger": false,
    "sceneLocationLimit": 12,
    "memoryMode": "ledger",
    "repairMode": "adaptive",
    "compactTools": true
  },
  "worldAgent": {
    "enabled": false,
    "intervalTurns": 18,
    "model": ""
  },
  "hudConfig": {
    "showClock": true,
    "showDays": true,
    "showQuests": true,
    "showLedger": true,
    "showInventory": true,
    "enableSchedules": false,
    "startTimeHours": 14,
    "startTimeMinutes": 0,
    "startWeekday": "Sunday",
    "timeStep": 5,
    "stats": [
      {
        "id": "nerve",
        "name": "Nerve",
        "value": 5,
        "min": 0,
        "max": 10,
        "color": "#bd6949",
        "roll": {
          "enabled": true,
          "mode": "direct",
          "direction": "higher",
          "scale": 1,
          "fixedModifier": 0
        }
      },
      {
        "id": "notice",
        "name": "Notice",
        "value": 5,
        "min": 0,
        "max": 10,
        "color": "#4d8b83",
        "roll": {
          "enabled": true,
          "mode": "direct",
          "direction": "higher",
          "scale": 1,
          "fixedModifier": 0
        }
      },
      {
        "id": "practical",
        "name": "Practical",
        "value": 5,
        "min": 0,
        "max": 10,
        "color": "#7c9952",
        "roll": {
          "enabled": true,
          "mode": "direct",
          "direction": "higher",
          "scale": 1,
          "fixedModifier": 0
        }
      },
      {
        "id": "connection",
        "name": "Connection",
        "value": 5,
        "min": 0,
        "max": 10,
        "color": "#a875a0",
        "roll": {
          "enabled": true,
          "mode": "direct",
          "direction": "higher",
          "scale": 1,
          "fixedModifier": 0
        }
      }
    ]
  },
  "gameRules": {
    "profileId": "custom",
    "vitalStatId": "",
    "currencyStatId": "",
    "currencyName": "",
    "zeroHpMode": "fail_forward",
    "modules": {
      "stats": true,
      "health": false,
      "conditions": true,
      "checks": true,
      "inventory": true,
      "commerce": false,
      "quests": true,
      "relationships": true,
      "schedules": true,
      "livingWorld": true
    },
    "dice": {
      "resolution": "automatic",
      "sides": 20,
      "modifierMode": "per_stat",
      "defaultDifficulty": 10,
      "criticals": false
    }
  },
  "sandboxConfig": {
    "enabled": false,
    "politics": false,
    "conflict": false,
    "law": false,
    "seasons": false,
    "growth": false,
    "scale": "local",
    "calendar": "July 9–29, 2006",
    "principles": "Human-scale camp drama; no automated wars, spontaneous factions, demographic growth or industrial economy.",
    "doorAccess": true
  },
  "creatorNotes": "Standalone world template, not a played campaign. No bundled UI changes, remote assets, credentials or paid provider selection. Research notes in lore; all fiction original. Local post-v18.3.6 sceneLedger flag supported by current workspace; older builds may ignore it and use their normal structured tracking. Recommend a capable model with at least 32k context, preferably 64k; smaller windows may omit relevant lore. Schedules run in simulation. The welcome table doubles as the afternoon mail stop. No guarantee of real-model long-session fidelity. Programme is authored narrative guidance, not scheduledEvents automation.",
  "bundledId": "stillwater-2006-v1",
  "narrationStyle": "Close second person, summer 2006. Let a small embarrassment change what someone does. Reveal names by hearing or reading them. No parenthetical biographies. Leave room for a comeback.",
  "actionRules": {
    "unified": true,
    "minutes": 1
  }
});
