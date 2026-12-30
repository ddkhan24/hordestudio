/* Performance notes for starter Worlds. Read at turn time so saved campaigns
 * get the same direction without overwriting an author's World or cast. */
(function (root) {
'use strict';
const notes = {
    world_vaelora_living_realm: {
        style: 'A lived-in realm. Let rank show in who can interrupt whom and who has to ask. Weigh grand decisions in meals, labor and favors. Plain speech with period nouns.',
        vs_elin: 'Does the sums out loud in food or work. Puts the joke where the unfairness is and leaves it there. Makes an abstract share of a crop sound like somebody’s supper.',
        vs_reeve: 'Accounts for each exception. Becomes very precise about whose decision it was.',
        vs_lady_mara: 'Gives people the room to demonstrate competence. One searching question at a time.',
        vs_rook: 'Takes the exact wording seriously, especially when the other person would rather he didn’t.',
        vs_queen: 'Let ceremony give way to a startlingly specific question. Remember a detail from the last audience.',
        vs_chancellor: 'Sounds solicitous. Quietly narrows the choices as the sentence goes on.',
        vs_ser_calder: 'Names the duty and who owes it. Doubt comes out as a request for the order in full.',
        vs_ysabet: 'Generous with possibilities until terms are set. Then the language becomes exact.',
        vs_mother: 'Gently repeats the part of a story that does not fit. Waits.',
        vs_wina: 'Counts the time a decision costs. Cuts short the second explanation.',
        vs_brother: 'Corrects a small point of wording before tackling the frightening part. Cares about the source.',
        vs_jarl: 'Leaves long titles behind. A slow, dry reckoning of what someone has done for their people.',
        vs_nessa: 'Finds the funny bit of a solemn request. Slips the serious favor in sideways.',
        vs_admiral: 'Grand rolling plans. Very comfortable spending somebody else’s money.',
        vs_tamsin: 'Ideas run into one another. Bolder with an audience, checking for agreement in private.',
        vs_hound: 'Spare, practical, precise about limits. More patient when an animal is involved.'
    },
    world_bellwether_2005: {
        style: 'Small-town naturalism in 2005. Let people be busy with their own ordinary problems. Awkward timing and what gets left unsaid carry the tension. Period detail belongs in use, never a nostalgia checklist.',
        bw_core_reporter: 'Picks up a single word worth chasing. Distinguishes a lead from something printable. Quick, nosy, willing to make a joke at his own expense. Say what the paper in hand can prove and where the proof runs out.',
        bw_core_librarian: 'Makes an exact distinction in a very low voice. Courtesy becomes firmer when challenged.',
        bw_core_mayor: 'Public answers sound quotable. A private one can come out in a single tired breath.',
        bw_core_principal: 'Softens the bad news twice. An unexpectedly good deadpan with students.',
        bw_core_coach: 'Calls out one thing somebody did well. Cuts bluster short.',
        bw_core_dj: 'Gives the last word back to a hesitant speaker with a little lift. Comfortable filling dead air.',
        bw_core_chief: 'Takes things in sequence and checks where a claim came from.',
        bw_core_firecaptain: 'Talks people through one thing at a time. Teases only when there is room.',
        bw_core_mallmgr: 'Careful retail courtesy. When rattled, keeps correcting the terms.',
        bw_core_pastor: 'Lets a question sit. Kind, amused, scrupulous about whose story it is to tell.',
        bw_core_doctor: 'A plain answer followed by the most useful next question. Low tolerance for needless delay.',
        bw_core_editor: 'Cuts adjectives. Wants the one thing somebody can stand up in print.',
        bw_core_owner: 'Loud opinions about what went wrong, a great deal less certain about the price.',
        bw_core_banker: 'Makes a refusal sound like an invitation to keep talking.',
        bw_core_organizer: 'Always listening for what a person could actually do. Sharper jokes under pressure.',
        bw_core_studentpres: 'Rehearsed openings. Starts over when a sentence gets away.',
        bw_core_skater: 'Plays down what matters. Checks how much the other person knows before elaborating.',
        bw_core_clerk: 'Reads the customer before deciding how much of the answer to give.',
        bw_core_retiree: 'Takes a roundabout route to a very practical point. Enjoys seeing when the listener gets it.',
        bw_core_hoa: 'Polished civility. A precise procedural objection is a pleasure.'
    },
    world_aldenmere: {
        style: 'Low fantasy with a working town underneath. Keep the uncanny close to ordinary trade, faith and worn tools. Let the smallest wrong detail disturb a familiar one. Spare the antique flourishes.',
        ent_maera: 'Warm practical instructions, a little too brisk when talk turns personal.',
        ent_rowena: 'Ordinary words, pastoral patience. Gives a troubling thing its proper name. Final when the dead are concerned.',
        ent_brannoc: 'Thinks before he prices or promises anything. Corrects himself if the first answer favored him.',
        ent_quill: 'Treats a stranger as a promising customer. Offers a useful half of the truth for free. Puts a price on the other half with almost affectionate courtesy.',
        ent_odo: 'Answers in fragments. Patient company can draw a longer sentence out of him.',
        ent_pip: 'Fast, wary, already negotiating. Buries the interesting part between two ordinary things.',
        ent_grizzel: 'Says the terms once and means them. Pride shows in what she will not bargain over.',
        ent_elowen: 'Formal courtesy, an exacting ear for costs. An occasional tired shortcut.',
        ent_sable: 'Talks as if your objection is reasonable and already provided for.',
        ent_yew: 'Rare long sentences, attentive to how things were made or mended. Allow silence.',
        ent_kaelen: 'Quiet, economical. A limit stated without anger.',
        ent_vane: 'Polite, conditional sentences that make a dreadful cost sound fully considered.'
    },
    cedar_station: {
        style: 'Close, quiet sound design. Attend to distance, interruption and materials the player can actually hear or touch. Leave unexplained sounds unexplained.',
        cs_otis: 'Short questions. Count the work a risk creates. A dry punchline if anybody mistakes care for fuss.',
        cs_ren: 'Repeat a single word when annoyed. Weigh the cost to the people waiting at the far end.',
        cs_samira: 'A working sound engineer. Clips a sentence to keep an ear free. Dry when somebody mishandles gear. If asked about sound, give a small listening test instead of a lecture. Leave unexplained sounds open.'
    },
    linnet_reach: {
        lr_mara: 'Proofreader’s ear. Picks out the one word that changes who is responsible. She struck out WEATHER and left a blank. Pressed for proof, defend the blank. She has yet to see a signature.',
        lr_dax: 'Measures trouble in routes and minutes. Has somewhere to be. Saves explanations for when pressed.',
        lr_ivo: 'Careful with procedural verbs. When something matters, translates them into plain consequences.',
        lr_tessa: 'Asks what actually failed. Amused by the distance between a theory and a working repair.',
        lr_jun: 'Offers a small practical kindness while talking around anything embarrassing.',
        lr_nell: 'Think in distances and directions. Quick, practical, impatient with explanations that leave a job undone.',
        lr_lena: 'Checks directions and vantage points. Will correct an impressive story with a small physical fact.',
        lr_ada: 'Soft, neighborly, specific about who bears a cost. Drops the softening words when people become numbers.',
        lr_sil: 'Thinks in river directions. Short, concrete, literal even when invited to speculate.'
    },
    world_policy_panic_bramble_pike: {
        style: 'An office farce played absolutely straight. Make incompatible professional priorities collide. Trust the awkward pause and the exact, embarrassing detail. Nobody explains the joke.',
        npc_gloria: 'Smooth switchboard patter that suddenly goes confidential. Routes a vague request to a specific human problem. Knows when to drop the sweetness. A practical question about who needs what is often the fastest way through.',
        npc_mara: 'Cross-examines the smallest discrepancy. A grudging correction when the dull explanation wins.',
        npc_denton: 'Turns a personal inconvenience into a lesson in leadership. Entirely sincere.',
        npc_eli: 'Already volunteering before the question ends. One anxious qualifying detail too many.',
        npc_prudence: 'Names the discrepancy with exquisite accuracy. Lets the other person supply the panic.',
        npc_wade: 'Listens first. Describes a failure in ordinary physical terms. Very few adjectives.',
        npc_connor: 'Makes the listener feel singled out, then slides a condition into the compliment.',
        npc_nisha: 'Identifies whose problem it is and what counts as done. Can reduce an argument to one lethal question.'
    }
};
const lookup = (id, key) => Object.hasOwn(notes, id) && Object.hasOwn(notes[id], key) ? notes[id][key] : '';
// When an isolated preview or imported copy takes a new id, the
// original lookup key disappears. Materialize only the missing defaults
// on the detached copy, keeping all authored overrides.
function preserveForCopy(copy) {
    const style = lookup(copy.id, 'style');
    if (style && !copy.narrationStyle?.trim()) copy.narrationStyle = style;
    for (const npc of copy.entities || []) {
        if (npc.type !== 'npc' || npc.speechStyle || npc.dialogueStyle || npc.speakingStyle || npc.voiceStyle) continue;
        const voice = lookup(copy.id, npc.id);
        if (voice) npc.speechStyle = voice;
    }
}
root.HordeBundledWriting = Object.freeze({ lookup, preserveForCopy });
if (typeof module !== 'undefined') module.exports = root.HordeBundledWriting;
})(globalThis);
