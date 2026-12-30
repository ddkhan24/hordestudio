"""Additional synthetic gameplay. Boundary tags identify ordered requests.
A mixed, interrupted or conditional utterance is never a positive plan.
"""
import random
import re

# Each clause is also trained in isolation with the subject omitted or repeated.
MOVES = (
    'walk to the {place}|head straight to {place}|head back into the {place}|head to {place}|'
    'step into the {place}|wander over to {place}|wander into the {place}|go to {place}|'
    'step outside into the {place}|pass through to the {place}|walk out onto the {place}|'
    'dash over to {place}|dash into {place}|leave for the {place}|climb the stairs {vertical}|'
    'sneak into the {place}|stride into the {place}|hurry into the {place}|drift into {place}|'
    'go inside the {place}|head out into the {place}|go {dir}|walk {dir}|make my way {dir}|'
    'head {dir}|step {dir}|go back {dir}|take the stairs {vertical}|head {vertical} to {place}|'
    'run {dir}|go {dir} to the {place}|take the steps {vertical}|head down to the {place}|'
    'cross into the {place}|enter the {place}|slip into the {place}|go through to {place}|'
    'make my way over to the {place}|make my way to {place}|return to the {place}|'
    'duck into {place}|stroll into the {place}|rush to the {place}|follow the path to {place}|'
    'go back to the {place}|go {stairs}|step out into the {place}|walk into the {place}|'
    'head over to {place}|move to {place}|cut through to the {place}|move {dir}|'
    'take the stairs {vertical} to the {place}|head {dir} into {place}|walk {dir} to {place}'
)
ACTIONS = {
    'travel': MOVES,
    'look': 'look around|scan my surroundings|look about|check my surroundings|survey the room|look around me|take a look around',
    'take': 'take the {item}|grab the {item}|pick up the {item}|pick the {item} up|pocket the {item}|collect the {item}|retrieve my {item}|scoop up the {item}|lift the {item}|grab my {item}|pick up my {item}',
    'inspect':'study the {item}|examine the {item}|check the {item}|look at the {item}|inspect the {item}|read the {item}|look closely at the {item}',
    'place':'place the {item} on the {surface}|put the {item} in the {surface}|lay my {item} on the {surface}|set the {item} down on the {surface}|put the {item} on the {surface}|put the {item} into the {surface}|set the {item} on the {surface}',
    'remove':'take off my {garment}|take my {garment} off|pull off my {garment}|pull my {garment} off|slip off my {garment}|remove my {garment}|peel off my {garment}|shrug off my {garment}|slide my {garment} off',
    'wear':'put on my {garment}|pull on my {garment}|put my {garment} back on|put my {garment} on|slip on my {garment}|wear my {garment}|pull my {garment} on',
    'open':'open the {door}|open the door to {place}|pull the {door} open|push the {door} open',
    'close':'close the {door}|shut the {door}|close the door to the {place}',
    'wait':'wait for {time}|wait {time}|wait here for {time}',
}
# Move requests that require clarification even if one name has a strong score.
UNCLEAR = (
    'go to the {place} or the {other}|walk to either the {place} or {other}|'
    'go {dir} or {vertical}|go {dir} or maybe to {place}|head {dir} or go to {place}|'
    'open one of the {door}s|choose one of the {door}s|go to the other {place}|pick a {door}|'
    'go somewhere near {place}|take one of the exits|head over there|go that way|go back|'
    'go to the other room|go through the other door|head to one of the {place} doors|'
    'go to the {place}, no, the {other}|head for {place}, actually I mean {other}|'
    'go to {place} instead of {other}|head toward the {place}|approach the {place}|'
    'walk towards the {place}|go as far as the {place}|go near the {place}|'
    'head in the direction of {place}|take the stairs|head up or down the stairs|'
    'walk to the {place} entrance|move between {place} and {other}|'
    'take the {item} or the {garment}|grab it|put it on the {surface}|put it down|'
    'pick one up|take both {item} and {garment}|pick up the other {item}|'
    'go {dir} then maybe go to {other}|head for the first door|take the next exit|'
    'try to go to the {place} if possible|go to the {place} unless it is locked'
)
INERT = (
    'brush dirt off my {garment}|wipe the mud off my {garment}|take the label off my {garment}|'
    'tug at the sleeve of my {garment}|adjust my {garment}|keep my {garment} on|'
    'walk past the {place}|go right past the {place}|walk by the {place} without entering|'
    'stop short of the {place}|stop just outside the {place}|leave the {item} untouched|'
    'glance {dir} from the {place}|point {dir}|watch the {place} from here|'
    'lean against the {door}|smile at {person}|turn to face the {place}|'
    'hold the {item} out to {person}|wave to {person} in the {place}|'
    'hear {person} walking to the {place}|ask {person} to go to the {place}|'
    'picture myself in the {place}|think of going {dir}|walk in place|listen at the {door}|'
    'step away from the {place}|look up at the {place}|go nowhere near the {place}|'
    'watch the stairs leading {dir}|leave the {item} on the {surface} alone|'
    'take the {item} in my memory|move away from {place}|walk around the {place} in my imagination|'
    'hold the {item} above the {surface}|start to take off my {garment} but change my mind|'
    'head into the {place} in a dream|go {dir} in my head|go {dir} in the picture|'
    'put my {garment} on in the photo|open my mouth to speak about {place}|'
    'take a photo of the {place}|take the time to read the {item}|'
    'try to remember the way to {place}|stare at the {item} and say nothing'
)
PLACE = ('carriage house|mail room|forest clearing|east wing|red lion inn|lock house|'
         'north hall|upper gallery|map archive|boat shed|south hall|west stairwell|'
         'ticket booth|signal tower|repair shop|front lawn|hillside|boat ramp|back porch|'
         'stone landing|back garden|narrow lane|old water mill|field hospital|courthouse|'
         'south loading dock|council chamber|lower decks|north wing|relay station|canal bridge')
ITEM = 'chipped blue cup|red stone|portable radio|tool bag|spare key|clay mug|chain|lens|brooch|painted mask|badge reel|silver pass|radio log|amber bottle|repair kit|weather report'
JOIN = [' and ', ' then ', ', then ', ' and then ', '; ', '. Then ', ', and ', ' and ', ' then ']

def expand(add, words, seed=437):
    rng = random.Random(seed)
    choose = rng.choice
    def phrase(actions):
        return choose(actions.split('|'))
    surface='|'.join(adj+' '+noun for adj in (
        'small','blue','iron','brass','empty','high','long','wooden','glass','low','old','tall','side','writing','large','round','broken'
    ) for noun in ('table','counter','box','chest','shelf','stool','desk','locker','cabinet','tray','drawer','case','rack','crate'))
    vocab = dict(words, surface=words['surface']+'|worktable|windowsill|bench|mantel|nightstand|locker|drawer|'+surface, place=words['place']+'|'+PLACE, item=words['item']+'|'+ITEM,
                 garment=words['garment']+'|cardigan|hiking boots|shirt jacket|green hoodie|grey blazer|boots|denim jacket|old coat|sneakers',
                 vertical='up|down', stairs='upstairs|downstairs', time='a minute|one minute|ten minutes|5 minutes|15 minutes|an hour|two minutes|30 minutes')
    def line(text):
        labels={'vertical':'place','stairs':'place','dir':'place','garment':'item','door':'item','other':'place'}
        def fill(m):
            k=m[1]
            value=phrase(vocab['place' if k=='other' else k])
            return '['+labels.get(k,k)+'='+value+']'
        return re.sub(r'\{(\w+)\}',fill,text)
    def goal():
        kind=choose(['travel']*6+list(ACTIONS))
        return kind, line(phrase(ACTIONS[kind]))
    def submit(label, text):
        add(label, text+choose(['','','.','.', '!', '']))
    for _ in range(12600):
        label,verb=goal()
        submit(label,choose(['I ','I ','','I quickly ','I quietly ','please ',''])+verb)
    for _ in range(4200):
        submit('clarify',choose(['I ','I ',''])+line(phrase(UNCLEAR)))
        submit('none','I '+line(phrase(INERT)))
    for _ in range(13200):
        kind,verb=goal()
        steps=[verb]
        for n in range(2 if rng.random()<.32 else 1):
            if n==0 and kind=='take' and rng.random()<.6:
                clause=line(choose(['put it on the {surface}','inspect it','place it into the {surface}','set it down on the {surface}']))
            elif n==0 and kind=='remove' and rng.random()<.25:
                clause='put it back on'
            else:
                clause=goal()[1]
            steps.append(choose(['','','I '])+clause)
        body=choose(['I ','I ',''])+steps[0]
        for clause in steps[1:]:
            body+=' [link='+choose(JOIN).strip()+'] '+clause
        submit('sequence',body)
        if rng.random()<.66:
            negative=choose(['I might {x}','I wish I could {x}','I never {x}','Did I {x}?','I don’t {x}',
                'I tell Lena to {x}','“{x}” she says','I would {x} if I could','If I {x}, what happens?',
                'I nearly {x}','I plan to {x}','I was about to {x}','I decided not to {x}',
                'I {x}, but stop myself','I {x} then change my mind','I {x} in my dream',
                'I {x} only if it is safe','I {x} but think better of it','I {x} if I hear something',
                'I imagine I {x}','I pretend to {x}','{x} is what the sign says'])
            submit('none',negative.format(x=body))
    for _ in range(3800):
        submit('place',choose(['I ','I ',''])+line(phrase(ACTIONS['place'])))
    for _ in range(2400):
        obj=line('{item}')
        sentence=choose(['I pick up the ','I take the ','I grab the '])+obj+' [link='+choose(JOIN).strip()+'] '
        continuation=choose(['put it on the ','set it on the ','put it in the ','place it on the ','set it down on the '])
        submit('sequence',sentence+continuation+line('{surface}'))
    for _ in range(3400):
        verb=goal()[1]
        bad=choose([line(phrase(INERT)),line(phrase(UNCLEAR)),choose(['wait for him','wave hello','tell her to stay','change my mind','think about it','stay where I am','stop halfway','talk to the clerk','shout for help','check if it is safe','hesitate','walk away'])])
        submit('clarify','I '+choose([verb+' then '+bad,bad+' and '+verb]))
