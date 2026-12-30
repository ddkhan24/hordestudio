"""Hand-authored English templates. No player data enters training."""
import random
import re
import unicodedata
from gameplay import expand

MODES = ('world', 'chat', 'human', 'help', 'editor')
ROLES = ['outside', 'place', 'item', 'person', 'surface', 'time', 'link']
# A target may be a multiword span. Direct commands and reported actions
# deliberately share nouns, names and verbs across the positive/negative sets.
TEMPLATES = {
'world': {
'travel': 'go to the {place}|walk to {place}|I move into the {place}|I follow the signs to {place}|I stroll over to the {place}|I run to the {place}|head into {place}|go {dir}|I turn {dir}|I take the stairs {dir}|I cross into the {place}|I enter {place}|I head {dir}|I slip through to the {place}|we walk into the {place}|I climb the steps to the {place}|I step through the doorway into {place}|I sneak into the {place}|I duck into the {place}|*heads for the {place}*|I leave for the {place}|I make for the {place}|I head back to {place}|I take the stairs up to {place}|I go {dir} with {person}|I carry the {item} to {place}|{dir}|I take {person} with me to {place}|I walk over to the {place} with {person}',
'look':'look|look around|I look around me|I survey the room|I scan my surroundings|I glance around|what do I see?|I watch the {place} from here|I look towards the {place}|I stay here and look at {place}|I look out over {place}|I examine the area|what can I see from here|I just observe|I look around the {place}|I take in the scene',
'inspect':'inspect {item}|examine the {item}|I study the {item}|read the {item}|I inspect the {item}|look at my {item}|I check the {item}|I look closely at the {item}|I turn over the {item} to inspect it|I examine the {item} without touching it',
'wait':'wait|I wait {time}|wait for {time}|I let {time} pass|wait {time}|we wait for {time}|I give it {time}|I kill {time}|I pass the time for {time}|I sit here for {time}',
'take':'take {item}|I take the {item}|I grab the {item}|pick up the {item}|I pick the {item} up|I snatch up the {item}|I scoop the {item} up|I lift the {item}|I pick up the {item} from the {surface}|I reach for the {item} and pick it up|I pocket the {item}|*picks up {item}*|get {item}|I collect the {item}|I take the {item} off the {surface}',
'place':'put {item} on {surface}|place the {item} on the {surface}|I set my {item} down on the {surface}|I put the {item} into the {surface}|I rest the {item} on the {surface}|I slide the {item} onto the {surface}|I tuck the {item} in the {surface}|I lay my {item} on the {surface}|I leave the {item} on the {surface}|I drop the {item}|drop {item} on {surface}|I set the {item} on the {surface}|I put my {item} on the {surface}|I place the {item} inside the {surface}|I gently lower my {item} onto the {surface}',
'open':'open {door}|I open the {door}|I push the {door} open|I pull open the {door}|I swing the {door} open|I try to open the {door}|I reach for the {door} and open it',
'close':'close the {door}|I close the {door}|I shut the {door}|I swing the {door} shut|I pull the {door} closed|I ease the {door} shut|I slam the {door}',
'lock':'lock {door}|I lock the {door}|I turn the key to lock the {door}|I try to lock the {door}|I bolt the {door}|I use the key to lock the {door}|I turn the key to keep people out of the {door}|I lock the {door} with my key',
'unlock':'unlock {door}|unlock and open the {door}|I unlock the {door} with my key|I use my key on the {door}|I unlock the {door}|I slip the key into the {door} and unlock it|I try to unlock the {door}|I unbolt the {door}',
'ask':'I ask {person} who has the {item}|{person}, who took the {item}?|I turn to {person} and ask about the {item}|I ask {person} what happened|I ask {person} about the {item}|ask {person} about {item}|{person}, did you see the {item}?|I say to {person}, "What happened here?"|I ask the {role} why they wanted the {item}|I ask {person} whether they owe anyone a favor|{person}, where did you go?|I ask {person} what they saw|I tell {person} about the {item}|I ask {person} where {person2} went|I ask {person} if they know {person2}|I ask {person} to fetch the {item}|I ask {person} who helped them',
'invite':'{person}, join me|I invite {person} to follow me|I ask {person} to come with me|I wave for {person} to follow|I signal {person} to join us|I encourage {person} to come along|{person}, will you come too?|I beckon {person} to come too|I ask {person} to join us|{person}, want to come along?',
'offer':'I offer the {item} to {person}|I give {person} my {item}|hand {item} to {person}|I pass the {item} to {person}|I hold the {item} out to {person}|I offer {person} the {item}|I hand my {item} to {person}|I extend the {item} to {person}|I give the {item} to {person}',
'recall':'where did I put the {item}?|where was the {item} last seen?|where is my {item}?|where did I leave my {item}?|where is the {item}|who has the {item}?|who moved my {item}?',
},
'chat': {
'remember':'remember that I like {pref}|please remember my favorite is {pref}|I want you to remember my {topic}|save my {topic}|please note my {topic}|remember I prefer {pref}|add {pref} to my preferences|for next time remember I like {pref}|store my preference for {pref}|remember this for me, I love {pref}|save the fact that I enjoy {pref}|please make a note of my {topic}|remember I am from {place}',
'correct':'update my {topic} to {pref}|I changed my mind, I like {pref} now|correct my {topic}|I meant {pref}, update your records|I used to prefer {old}, now I like {pref}|replace my {topic} with {pref}|change the {topic} you have for me|my {topic} changed, now I like {pref}|correction, {pref} is my favorite now|actually I drink {pref} now instead of {old}',
'forget':'delete my {topic}|forget about my {topic}|please forget my {topic}|erase what I said about {pref}|forget what I told you about {pref}|remove my {topic} from memory|clear the memory of my {topic}|stop remembering my {topic}|take my {topic} out of your notes',
'recall':'do you recall my {topic}?|what do you remember about me?|what did I tell you about {pref}?|what is my favorite {topic}?|remind me what {topic} I like|do you remember my {topic}?|which {topic} did I tell you about?|what did I say about my {topic}?|tell me what you know about me|look up my {topic} in this session'
},
'human': {
'photo':'please send me a {photo} of {subject}|can you share a new {photo}?|show me a {photo} of {subject}|please snap a {photo} for me|let me see a {photo} of {subject}|could I see a new {photo}?|I would love a {photo} of {subject} from you|take a {photo} of {subject} and send it|send a {photo}|send me a fresh {photo}|can I get a {photo} of {subject}?|can you take a {photo} for me?',
'call':'can we have a call {time}?|phone me {time}|please schedule a call {time}|can you call me {time}|are you free for a phone call {time}?|how about we talk on the phone {time}?|call me {time}|can we speak by phone {time}?|let us set up a call {time}|let’s have a call {time}',
'cancel':'cancel the call|please cancel our call {time}|call off our call|cancel our scheduled chat|we need to cancel our phone call|I have to cancel the call {time}|I cannot make our call, cancel it|cancel the phone appointment|please call off the scheduled call',
'quiet':'no more messages until {time}|do not text me until {time}|please stop messaging me|let me be until {time}|give me a break from texts until {time}|I need space, please do not message me|leave me alone until {time}|please don’t text me {time}|stop sending messages for a while|pause messages until {time}|no texts {time} please',
},
'help': {
'settings':'open settings|take me to my settings|show me the settings page|bring up settings for me|open my provider settings|go to settings now|please open the settings panel|navigate to the settings screen',
'manual':'open the manual|show me the handbook|go to the user guide|bring up the illustrated guide|open the user guide|take me to the documentation|please display the handbook|can you open the manual?|go to the manual',
'movement':'how do I use the map?|how do I go {dir} in Worlds?|how do I move my player to the {place}?|how do I travel in a World?|how does movement work?|how can I get to the {place} in Worlds?|why can’t I go through doors?|how do I move between rooms?|what controls are used for movement?|how do I walk up stairs?|how do I enter the {place} on the map?',
'provider':'the {service} API won’t connect|my {service} model timed out|I have a connection error with {service}|my provider is unreachable|I get an API error on {service}|the {service} provider keeps timing out|I cannot connect to {service}|my provider connection keeps failing|connection refused by {service}|{service} says invalid API key|my provider keeps giving me a timeout',
},
'editor': {
'location':'add a {place} to my world|make a new room called {place}|create an outdoor area near {place}|design a {place} for the map|build a new location named {place}|expand my map with a {place}|make a location for {person}|add a house in {place}',
'route':'connect the {place} to the {other}|add an exit to {place}|make a door leading to {place}|add a staircase linking {place} and {other}|link the {place} with {other}|create a passage from {place} to {other}|make the {door} lead to the {place}|add a locked gate between {place} and {other}',
'character':'write a character named {person}|create a {role} called {person}|add an NPC to {place}|make a {role} for the town|design a character who lives in {place}|create a person named {person}|build a character profile for {person}|generate a {role} with a secret',
'object':'add a {item} to my world|create a {item} in {place}|make a new inventory item called {item}|design a new {item}|build an object for {person}|add a portable {item}|give the player a {item}|add a {item} on the {surface}'
}}
TEMPLATES['world']['travel'] += ('|I head through to {place} as the sun sets|I hurry to the {place} while {person} waits'
    '|I slip into {place} while nobody is looking|I follow {person} into {place}|I change course and go {dir} instead'
    '|I was going to leave but head to {place} instead|I take the stairs leading {dir}|I go back to the {place} for a rest'
    '|I make my way {dir}|I head for the {place} with {person} in tow|I walk through to the {place} in silence'
    '|I step out onto the {place}|I walk past {person} to the {place}|I head {dir} to check the weather')
TEMPLATES['world']['look'] += ('|I peer at the {place} from my spot|without moving I look at the {place} nearby'
    '|I stay put and watch the {place}|I glance over at {place} from here|I look across at the {place}|I look up at the {place}')
TEMPLATES['world']['take'] += '|I retrieve my {item} from the {surface}|I sweep the {item} into my bag|I take the {item} off the {surface}'
TEMPLATES['world']['place'] += ('|with a thud I place the {item} on the {surface}|I lay my {item} on the {surface}'
    '|I set the {item} onto the {surface} gently|I rest my {item} on the {surface}|I leave the {item} on the {surface} for {person}')
TEMPLATES['world']['ask'] += ('|{person}, who has my {item} now?|I face {person}. "Who is carrying the {item}?"'
    '|"Did you see my {item}?" I ask {person}|{person}, do you know who grabbed the {item}?'
    '|I turn to {person} and ask who has my {item}|I ask {person} for news about the {item}|{person}, tell me about the {item}'
    '|I turn from {person2} and ask {person} a question|I approach {person} and ask them what happened')
TEMPLATES['world']['invite'] += '|I ask {person} if they want to join me|I call to {person}, "Come with me!"|would you like to come along, {person}?'
TEMPLATES['world']['offer'] += '|"Here you go," I say, handing the {item} to {person}|I pass {person} the {item} from my pocket'
TEMPLATES['chat']['recall'] += '|can you remind me of my {topic}?|which {topic} have you saved for me?|remind me what I said about {pref}'
TEMPLATES['chat']['remember'] += '|for later, please note that I prefer {pref}|keep in mind that I prefer {pref}|save my preference for {pref}'
TEMPLATES['human']['quiet'] += '|give me a break from texts until {time}|pause your calls and texts until {time}|please leave me alone until {time}'
TEMPLATES['help']['provider'] += '|I get an error when connecting to {service}|my provider cannot connect to {service}|{service} says no model found|getting a timeout on {service}'

TEMPLATES['human'].update(TEMPLATES['chat'])
TEMPLATES['chat']['photo'] = TEMPLATES['human']['photo']
WORDS = {
    'place':'garden|shop|office|library|train station|old mill|school|street|kitchen|bar|greenhouse|bedroom|pool|pier|hall|stable|ballroom|basement|garden gate|woods|loft|hallway|studio|market|bakery|river bank|lobby|landing|tower|room|yard|chapel|village square',
    'dir':'upstairs|outside|downstairs|north|south|east|west|inside|up|down',
    'item':'key|book|letter|photo|lantern|glass|coffee mug|old map|satchel|note|coin|lamp|package|blue cap|phone|token|cup|mug|badge|umbrella|folder|pass|tool box|ticket|letter opener|watch|paper|parcel|brass bell|wallet|journal',
    'surface':'counter|bed|table|desk|nightstand|tray|cabinet|shelf|workbench|case|crate|box|kitchen table|sideboard|chair|bench',
    'door':'door|garage door|studio door|gate|iron door|hatch|window|cabinet|chest|desk drawer|front door|safe|locker',
    'person':'Lena|Ben|Tom|Ahmed|Alex|Iris|Marcus|Jo|Sasha|Eva|George|Jin|Tony|Sofia|Jade|Lucy|Adam|Dimitri|Lee|Jen|Mika|the guard|the clerk|the cook|Mr. Brown',
    'role':'bartender|messenger|postman|nurse|mechanic|runner|keeper|teacher|shopkeeper|station master|watchman',
    'time':'tomorrow|on Friday|next week|at noon|at four|tonight|after lunch|at nine|in an hour|later today|in the morning|this evening',
    'pref':'jasmine tea|mangoes|strawberry ice cream|brown sugar|rainy days|milk|cinnamon|sports|music|green tea|dogs|coffee|lemon tea|hot soup|oat milk|running|painting|chai|dark roast',
    'topic':'music preference|birthday|coffee order|tea preference|work schedule|favorite color|food preferences|tea order|home address|phone number|job|nickname|preferences|travel plans|hometown|taste in books',
    'photo':'snapshot|picture|selfie|pic|photo|photograph',
    'subject':'your room|your dog|the street|your day|the sky|yourself|your view|where you are|the beach|the office',
    'service':'OpenRouter|Horde|DeepSeek|Google|NanoGPT|LM Studio|Ollama|Gemma|my text provider'
}
ROLES_BY_KEY = {'dir':'place','other':'place','door':'item','role':'person','person2':'outside'}
NEGATIVES = {
'world': 'I think about going {dir}|I might go to the {place}|we could go to {place} sometime|I wish I were at the {place}|I want to know if I can enter {place}|I was at {place} earlier|I look at {person} going {dir}|I stay behind while {person} heads to the {place}|I watch {person} head {dir}|I tell {person} to go {dir}|I tell {person} to open the {door}|I ask them who has it|{person} invites me to come along|{person} offers the {item} to me|{person} asks me about the {item}|{person} asks who took it|{person} wants to go to the {place}|{person} runs to the {place}|I watch as {person} enters the {place}|I am not going {dir}|I almost enter the {place} but decide to stay|I leave the {door} as it is|I cannot move|would they know if I went to {place}?|I remember when I went to the {place}|I plan to visit the {place} tomorrow|I turn away from the {door}|I already put it on the {surface}|I was about to take the {item} when I stopped|I wonder who has it|I would rather stay here|I was told to go to {place}|I keep my hands off the {item}|I shake my head and stay here|I nod|hello there|my {item} is pretty|I ask her where it is|I refuse to open the {door}|the {item} is on the {surface}|I hear steps from {place}|I lean on the {door}|I whisper to myself|I’m thinking of inviting {person}|she asked me to unlock the {door}|I watch them go {dir}|what if I took it?|I do not want the {item}|I change my mind and stay right here|I once went {dir}|Can you go to the {place}?|I tell him to pick it up|I ask whether we should go|I am already in the {place}|I was going to the {place} but I stay|I take it|I put it there|I think about the {place}',
'chat':'tell me a story|I like {pref}|I had {pref} for breakfast|my friend likes {pref}|forget it|what is your {topic}?|how are you?|please keep this private|I do not want this saved|that is my character’s {topic}|can you read another session?|get my {topic} from a different chat|I think I forgot my {topic}|my sister wants you to remember her {topic}|can you tell me more about {pref}?|do you have a favorite color?|remember how we used to talk?|imagine I liked {pref}|I remember that you like {pref}',
'human':'I am sending you my {photo}|I will send you a {photo} of {subject}|my friend wants a {photo}|she wants you to send her a {photo}|thanks for the {photo}|that {photo} was beautiful|I just took a {photo}|look at my {photo}|I wish I could take a {photo}|you sent a {photo} yesterday|I can call you {time}|I thought about calling you|maybe I should cancel the call|are we still on for the call?|I won’t text you {time}|do you like my {photo}?|what are you doing?|I have a call {time}|tell me about your day|how is your week going?|I cancelled my call with {person}|I am going to bed|I like {pref}|I do not need a {photo}|I forgot about the call|do you remember our first call?|I may have to cancel the call|I need a new phone',
'help':'what is in the manual?|is there a manual?|I can see the settings now|explain the settings|where is the manual?|my connection works now|my {service} issue is fixed|I took the stairs|I go to the {place}|how do I install a model?|tell me about a character|what is TinyBrain?|how do I create a virtual human?|what does this option do?|I am reading the user guide|are you running a model?|how do I set up a world?|my {service} provider works fine|what do the settings mean?|I opened the settings earlier|where can I find the settings?|what does the manual say about {topic}?|do you remember me?',
'editor':'describe the character|tell me about this {place}|show my world|what is the {item} used for?|a story set in the {place}|who is {person}?|what does the {role} do?|how do doors work?|check my world|edit my existing world|I have a {item} in {place}|what is the name of that {place}?'
}
NEGATIVES['world'] += ('|{person} takes the {item} from the {surface}|the {role} opens the {door} in front of me'
    '|{person} hurries into the {place}|{person} picks up my {item}|I see {person} put the {item} on the {surface}'
    '|I see the {role} hurry {dir}|I watch the {role} walk through to the {place}|{person} turns the key'
    '|{person} goes {dir} without me|I hear the {door} close|the {role} asks {person} who has the {item}'
    '|I watch as {person} bolts the {door}|the {role} invites {person} to join us|I saw {person} leave for the {place}'
    '|the {role} grabs the {item} from me|{person} puts the {item} on the {surface}|I leave the {door} open'
    '|leave the {door} unlocked|is my {place} that way?|will I have to go {dir}?|should I take the {item}?'
    '|I start to move to the {place} but freeze|I went to {place} yesterday|last week I took the {item}'
    '|I fail to open the {door}|is it safe to enter the {place}?|can I get to the {place} from here?'
    '|I want to go {dir} someday|I almost took the {item}|I stay where I am|I resist the urge to go {dir}'
    '|I tell {person} to hand the {item} to {person2}|I glance at the {item} but leave it on the {surface}'
    '|I ask myself if I should take the {item}|I turn to {person} and say "go to the {place}"|"{person}, walk {dir}"'
    '|I nod at {person} and say nothing|is the {door} open?|I remember how to get to {place}')
NEGATIVES['chat'] += ('|look up my {topic} across sessions|tell me what you saved about {pref} in my other chat'
    '|find my {topic} from another session|please do not store my {topic}|keep my {topic} private|I will send you a {photo}'
    '|I just sent a {photo}|I am sending you my {photo}|I took a {photo} for you|I don’t need a {photo}|my sister likes {pref}'
    '|I might show you a {photo} later|I can send you a {photo}|can I send you a {photo}?|do not remember that I like {pref}')
NEGATIVES['human'] += ('|I will take a {photo} and share it with you|I’ll send you my {photo}|are you free {time}?'
    '|can I call you {time}?|I have a new {photo} for you|I do not want you to call|I like your {photo}|'+NEGATIVES['chat'])
NEGATIVES['help'] += '|the {service} connection is fine now|the settings look good|I fixed the {service} connection|I closed the manual|my provider works again'

# Made-up multiword names to teach role boundaries independently of a particular pack.
WORDS['place'] += '|toll office|post house|dove lane|city square|forge crossing|paper mill|ticket hall|bell tower|outer wall|crew quarters|front garden|rear courtyard|horse yard|guest room|captain cabin|stone bridge|west market|central lobby|east field|copper district|signal box|boathouse|river lodge|tram stop|old town|tool shed|boat landing|starling pier|lower concourse|drawing room|sleeping quarters|sitting room'
WORDS['item'] += '|messenger bag|steel pin|log book|copper token|numbered slip|blue voucher|silver key|front gate key|address book|market pass|court writ|factory badge|sealed folder|freight tag|leather pouch|stoneware mug'
WORDS['garment'] = 'coat|hat|vest|sweater|pullover|shoes|scarf|shirt|jacket|socks|boots|hoodie|red shirt|white cotton shirt|sweatshirt|watch|headband|blue coat|overcoat|flannel|sport jacket|dress|trousers|uniform|raincoat|cap|leather gloves|helmet|belt|tunic|gloves|mask|sandals|apron|armor|jeans|tie|woolen jumper|cloak|jumpsuit|necklace|backpack'
ROLES_BY_KEY['garment']='item'
TEMPLATES['world'].update({
    'wear': 'I put on my {garment}|I put my {garment} on|I pull my {garment} on|I pull on the {garment}|wear my {garment}|I wear my {garment}|I slip into my {garment}|put on {garment}|I slip on my {garment}|I don the {garment}|I equip the {garment}|equip {garment}|I throw on a {garment}|I put my {garment} back on|I get into my {garment}|I change into my {garment}|I put on the {garment} again|I slide my {garment} on',
    'remove': 'I take off my {garment}|I take my {garment} off|I pull off my {garment}|I pull my {garment} off|remove my {garment}|I remove my {garment}|I peel off my {garment}|I slip off the {garment}|I slide out of my {garment}|I shrug off the {garment}|I take the {garment} off|I take off the {garment}|unequip {garment}|take off {garment}|I shed my {garment}|I slip out of my {garment}|I tug off my {garment}|I unfasten and remove my {garment}|I peel my {garment} off|I shrug out of my {garment}|I kick off my {garment}'
})
TEMPLATES['world']['travel'] += ('|go to {place}|I make my way to the {place}|I head out to the {place}|I step into the {place}'
    '|I stroll into {place}|I wander out to {place}|I walk out into the {place}|I head over to the {place}'
    '|I walk out to the {place}|I step outside into the {place}|I move to {place}|I walk over to {place}'
    '|I slip out to {place}|I head back inside to the {place}|I head to {place}|I return to the {place}|enter {place}'
    '|I go out to the {place}|I leave the room for the {place}|I step into {place}|I go into the {place}|I head to the {place} for some air'
    '|I cross over to the {place}|I walk back to my {place}|I walk into the {place}|I wind up at the {place}|I go {dir} to the {place}')
TEMPLATES['world']['open'] += '|open door to {place}|I open the door to the {place}|open the door to {place}'
TEMPLATES['world']['close'] += '|close door to {place}|I close the door to the {place}|shut door to {place}'
NEGATIVES['world'] += ('|I remain in my {garment}|{person} takes off their {garment}|I look at my {garment}|my {garment} is wet'
    '|I never took my {garment} off|I tell {person} to take off their {garment}|I was wearing my {garment}'
    '|I consider changing my {garment}|I think about removing my {garment}|I keep my {garment} on'
    '|I have a new {garment}|I decide against removing my {garment}|I notice {person} removing a {garment}|I watch {person} put on a {garment}'
    '|I nearly put on my {garment}|I take my hand off the {door}|I pack my {garment} away|I start to take off my {garment} but stop'
    '|I hope we get to {place}|I can see the {place}|I look through the window at {place}|I tell {person} I want to go to {place}'
    '|I don’t go to {place} after all|I leave the {item} alone|I pass the {door} without opening it|I don’t touch the {item}'
    '|I talk about going to {place}|I tell {person} I took my {garment} off|I do not want to enter {place}'
    '|I should go {dir} soon|I keep walking past the {place}|I can hear voices in the {place}')
NEGATIVES['help'] += '|tell me about the settings without opening anything|what can I change in settings?|explain my {service} settings'

TEMPLATES['world'].update(sequence='', clarify='')
LABELS = ['none'] + sorted(set(k for mode in TEMPLATES.values() for k in mode))
PREFIX = ['','','','please ','now ','then ','okay, ','actually, ','just ','well, ','fine, ','quickly, ','quietly, ']
SUFFIX = ['','','.','!',' now',' please',' for me',' right now',' if you can',' carefully',' without saying a word',' again',' this time']
def tokens(text):
    plain = unicodedata.normalize('NFD',text.lower().translate(str.maketrans('’‘“”','\'\'""')))
    return re.findall(r"[a-z0-9]+|[^\s]", ''.join(x for x in plain if unicodedata.category(x)!='Mn'))
def samples(seed=13):
    rng=random.Random(seed)
    pick=rng.choice
    data={}
    def add(domain,label,lit):
        parts=[]; roles=[]; seen={}
        for bit in re.split(r'(\{\w+\})',lit):
            field=bit[1:-1] if bit.startswith('{') else ''
            role=ROLES_BY_KEY.get(field,field)
            if field:
                key={'person2':'person','other':'place','old':'pref'}.get(field,field)
                choices=WORDS[key].split('|')
                if key=='time' and domain=='world': choices=['a minute','one minute','ten minutes','5 minutes','15 minutes','half an hour','an hour','two minutes','30 minutes']
                bit=seen.setdefault(field,pick(choices))
            words=tokens(bit)
            parts.extend(words)
            value=ROLES.index(role) if label!='none' and role in ROLES else 0
            roles.extend([value]*len(words))
        key=domain,' '.join(parts)
        data[key]=(domain,key[1],label,roles)
    for d,group in TEMPLATES.items():
        for action,patterns in group.items():
            if not patterns: continue
            for i in range(1400 if d=="world" else 480):
                phrase=pick(patterns.split('|'))
                add(d, action, (pick(PREFIX) if i%3 else '')+phrase+(pick(SUFFIX) if i%2 else ''))
                if i%4==0:
                    add(d,'none',pick(['Do not {x}','"{x}", she said','I am not asking you to {x}','what if I {x}?','I don’t {x}','I almost {x}, then stop','{person} said "{x}"','I considered it, but decided against it: {x}','I was about to {x} but didn’t','hypothetically, {x}','I remember saying "{x}"','In my script it says "{x}"','I plan to {x} tomorrow','I tell {person}, "{x}"','I might {x} later','if I {x}, what happens?','never {x}','{x}? No, forget it.']).replace('{x}',re.sub('^I ','',phrase)))
        for i in range(5000 if d=='world' else 1100):
            phrase=pick(NEGATIVES[d].split('|'))
            add(d,'none',(pick(PREFIX) if i%2 else '')+phrase+(pick(['','.', ' today',' now', ' again']) if i%3 else ''))
    def tagged(label, text):
        parts=[]; roles=[]
        for bit in re.split(r'(\[\w+=[^\]]+\])',text):
            tag,lit=bit[1:-1].split('=',1) if bit.startswith('[') else ('outside',bit)
            if label in ('none','clarify'): tag='outside'
            w=tokens(lit)
            parts.extend(w)
            roles.extend([ROLES.index(tag)]*len(w))
        key='world',' '.join(parts)
        if len(parts)<=33: data[key]=('world',key[1],label,roles)
    expand(tagged,WORDS)
    return list(data.values())
