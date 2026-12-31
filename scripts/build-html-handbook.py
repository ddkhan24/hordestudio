#!/usr/bin/env python3
"""Compile the reviewed manuscript and real screenshots into offline runtime assets."""
import importlib.util, json, re, shutil
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parent.parent
source=root/'docs/user-manual/v18.3.5'
spec=importlib.util.spec_from_file_location('manuscript',source/'content.py')
module=importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
asset=root/'assets/manual'; asset.mkdir(parents=True,exist_ok=True)
pages=[]
for item in module.PAGES:
    page=dict(item); page['id']=re.sub(r'[^a-z0-9]+','-',page['title'].lower()).strip('-')
    if page['shot']:
        name=page['shot']; target=asset/(name+'.webp')
        with Image.open(source/'screens'/(name+'.png')) as im:
            im.thumbnail((1600,1200)); im.convert('RGB').save(target,'WEBP',quality=86)
        page['image']='assets/manual/'+target.name
    pages.append(page)
pages[0]['body']='Use the chapter list, full-text search and alphabetical index to find any topic. Each topic has a permanent link. Click screenshots to enlarge them. Print opens a complete, readable manual. The real application screenshots use an isolated demonstration library; Maya Chen and Harbour Museum Mystery are authored teaching examples.\n'+pages[0]['body'].split('\n',1)[1]
pip=next(p for p in pages if 'pip' in p['title'].lower())
pip['body']='''Open Pip in the sidebar for help with Horde Studio. Pip searches the complete illustrated manual and supplementary product notes locally. Start with a concrete question, such as “How do I start Maya’s life?” or paste the relevant error. Follow-up questions use your recent conversation to find related topics. Source links open the matching manual chapters.
Open Assistant settings to choose Built-in handbook for offline help, or select Pip’s own provider and exact model ID. This choice is independent of your character, World and global model. Configure that provider’s credentials in Settings > Connections first. Refresh models to browse the catalog, or type an exact model ID; catalog membership is not required.
Example: configure your OpenRouter key in Connections, choose OpenRouter in Pip, enter the exact DeepSeek ID listed by OpenRouter, and press Save assistant settings. Pip will send your question, recent Pip conversation and relevant manual excerpts to that service. Cloud answers consume provider credits. No library, timeline, saved conversations or provider secrets are included in Pip’s knowledge prompt.
Pip is a support assistant, not an editor of your saves. It can explain a setup and point to the guide, but it cannot see your screen or verify your connection without information you provide. Clear removes the current conversation and cancels a pending answer. If the provider fails, Pip shows the error and falls back to the local handbook. Model answers can be imperfect; use the linked source when checking a specific control.'''
pip['body'] += '\nThe selected LLM generates every conversational answer. The knowledge base contains the complete manual and authored control explanations, split into retrievable passages. Full-text retrieval works immediately. Pip’s active provider/model context is authoritative: the assistant is not TinyBrain. Test assistant sends a real question to your saved model and displays its response.\nFor semantic retrieval, open Embedding settings and configure an embedding model in Settings > Memory. Return to Pip and press Build semantic index. This sends product documentation only to that embedding service and stores the resulting vectors in this browser. Select Semantic + full-text retrieval and save. Each semantic question embeds your query, combines vector similarity with full-text relevance, and gives matching passages to the chat LLM. Index construction and query embeddings can incur provider charges. Rebuild after changing the embedding model or when the app indicates that documentation changed.\nThe index is separate from character and World memories. Pip never indexes your library, personas, timelines or saved conversations. A model failure is explicitly labelled; offline references are not represented as a successful LLM answer. If semantic retrieval is unavailable, the selected chat LLM still receives full-text knowledge with a visible notice.'
# Keep the original topic's appearance and accessibility guidance.
pip['body'] += '\n' + '\n'.join(module.PAGES[next(i for i,p in enumerate(module.PAGES) if p['title']==pip['title'])]['body'].split('\n')[2:]).replace('zoom your PDF reader', 'enlarge the screenshot')
pip['shot']='pip-assistant-settings'
pip['image']='assets/manual/pip-assistant-settings.webp'
with Image.open(source/'screens/pip-assistant-settings.png') as im:
    im.thumbnail((1600,1200)); im.convert('RGB').save(asset/'pip-assistant-settings.webp','WEBP',quality=86)
pip['terms']+=['Pip provider','Pip model','DeepSeek','Assistant settings']
pages.append(dict(id='nanogpt-model-troubleshooting',ch='Maintenance and troubleshooting',title='NanoGPT model discovery and exact IDs',body='''NanoGPT’s authenticated catalog follows the account’s model visibility and subscription settings. If you only see one family, inspect NanoGPT Settings > Models and the “Also show paid models” preference, then refresh Horde’s catalog. Showing paid models can make additional models available for selection and does not make their use free.
Horde requests the detailed text catalog so capabilities and pricing are available. Search by family, provider or exact ID. A model missing from the catalog is not automatically invalid: type its exact ID, save, and test one small request. Use the NanoGPT model ID, which may differ from the OpenRouter ID for the same model.
A provider response such as “model not found” means the service rejected that ID or route. Verify it in NanoGPT’s own model browser and confirm account access. A successful catalog request does not validate a key or prove generation access. For authentication errors, reconnect the NanoGPT key in Settings > Connections. Never paste your key into Pip.''',terms=['NanoGPT','No models found','Model not found','Model visibility','Custom model ID'],shot=None,table=None,example=None,diagram=None))
# Compile the current play instructions from the same tested steps used in
# the source guide. Keep existing topic IDs so bookmarks stay valid.
def world_section(filename, heading, end=None):
    markdown=(root/'docs/user'/filename).read_text()
    body=markdown.split(heading+'\n',1)[1]
    if end:
        body=body.split(end,1)[0]
    body=re.sub(r'^#+ .*?$|^!\[.*?$|^\|.*?$', '', body, flags=re.M)
    body=re.sub(r'\[([^\]]+)\]\([^)]+\)',r'\1',body)
    return body.replace('**','').replace('`','').strip()

gameplay='09-world-gameplay.md'
topics={p['id']:p for p in pages}
topics['video-clips-and-voice']['body'] = world_section('12-images-video.md', '## Video clips and voice', '**Example**')
def replace_line(topic, prefix, line):
    current=topics[topic]
    current['body']='\n'.join(line if row.startswith(prefix) else row for row in current['body'].splitlines())

replace_line('understand-a-world-template-and-campaign','The included worlds',
    'Explore Vaelora, Bellwether, The Shattered Crown of Aldenmere or Policy Panic. For a shorter introduction, try Cedar Station for room controls or Linnet Reach for a district mystery.')
replace_line('basics-narrator-rules-and-opening','Save the World before entering.',
    'Use Playtest draft to try your unsaved opening on a temporary timeline. Exit returns to the editor and discards test progress. Save the World and use Enter World to begin a lasting campaign.')
replace_line('map-ledger-memory-and-state-inspection','Map shows',
    'The play map reveals visited places and nearby exits. The journal and People tab reflect introductions and observations from this timeline. Director and Debug can reveal secrets.')
topics['people-knowledge-and-npc-schedules']['body'] += '\n' + world_section(
    '07-world-editor.md','## People, knowledge and NPC schedules','World Studio > People')
where=pages.index(topics['play-movement-actions-and-the-status-panel'])+1

def play_topic(topic_id, title, terms, body, shot=None, example=None):
    page=dict(id=topic_id,ch='Worlds',title=title,terms=terms,body=body,shot=shot,
              diagram=None,table=None,example=example)
    if shot:
        shutil.copyfile(root/'docs/user/screens'/(shot+'.png'),asset/(shot+'.png'))
        page['image']='assets/manual/'+shot+'.png'
    return page

topics['labs-and-tinybrain-local-cognition']['body']=world_section('17-settings.md','## Labs and TinyBrain local cognition','## Pip, customization')
pages[where:where]=[
    play_topic('room-builder','Build a place',
        ['Room builder','House','Spaceship','Floor','Stairs','Village','Commercial district','Vendors','Forest','Trail','Rural school','Summer camp','Cave','Map terrain','Illustrations','Pool','Lake','Sea','Swimming area'],
        world_section('07-world-editor.md','## Build a place','## Locations, regions and connected exits')),
    play_topic('vehicle-travel','Ride a vehicle',
        ['Vehicles','Bus','Taxi','Drive','Car','Train','Boat','Ferry','Stay aboard','Get out','Fares','Travel','Passengers','Shop'],
        world_section(gameplay,'## Ride a vehicle','## Map, ledger, memory and state inspection')),
    play_topic('tinybrain-3','TinyBrain 3 and World actions',
        ['TinyBrain 3','Wear','Remove','Review','Assist','Player actions','World movement','Outfit','Local interpreter','Compound actions','Ambiguous movement','Linked steps','Automatic actions','Rollback'],
        world_section('tinybrain-3.md','# TinyBrain 3 and World actions')),
    play_topic('cedar-station-room-actions','Cedar Station and room actions',
        ['Cedar Station','Room actions','Studio Key','Blue Mug','Look around','Wait','Swim here','Swimming','Get out','Swimming beach','Resolve exact commands locally','Playtest draft'],
        world_section(gameplay,'## Take a turn','| Moving through the Lobby'),
        'world-cedar-mobile',
        'go to Lobby\nopen Cabinet\ntake Studio Key\ntake Blue Mug\nput Blue Mug on Worktable\nwalk up the stairs\nlock the door'),
    play_topic('linnet-reach','Linnet Reach and the night dispatch',
        ['Linnet Reach','Flood Ledger','Witness Slip','Registry Key','Dispatch Press','High water','Protected review','Public hearing'],
        world_section('world-linnet-reach.md','[← World gameplay and simulation](09-world-gameplay.md)'),
        'world-linnet-reach'),
    play_topic('world-social-life','NPC relationships, favors and competing goals',
        ['NPC relationships','Social plans and memories','Favors','Last Ferry Token','Competing goals','NPC disputes','Witnesses'],
        world_section('world-social-life.md','[← World gameplay and simulation](09-world-gameplay.md)'),
        None,
        'wait 1 minute\ntake the Last Ferry Token\nwait 1 minute'),
    play_topic('world-practice-bouts','Practice bouts and initiative',
        ['Sparring','Practice bouts','Action points','Initiative','Guard','Withdraw','Linnet Reach'],
        world_section(gameplay,'### Practice bouts','![The authored Aldenmere'),
        None,
        'wait five minutes\nspar with a ferryman checking a wet rope\nGuard\nEnd turn')
]
memory_topic=topics['memory-hud-meters-and-group-rooms']
memory_topic['body']=world_section('15-memory.md','## Memory, HUD meters and group rooms','![Character memory controls')
memory_topic['terms']+=['Fresh memory','Copy memory','Share memory','Pin for recall','Find related','Last reply',
                        'Trust','Closeness','Tension','Mystery','Suspicion','Survival','Stamina','Why it changed']
# Keep existing bookmarks and add a guided topic next to each full workflow.
for anchor, topic_id, title, source_file, shot, terms in [
    ('installation-and-first-launch', 'start-here', 'Start here', '01-installation.md', 'start-here',
        ['Welcome', 'Start here', 'Skip to library', 'Set up a model', 'Settings search']),
    ('first-conversation-the-shortest-setup', 'human-quick-setup', 'Create a human with Quick setup',
        '10-virtual-humans-studio.md', 'human-quick-setup', ['New human', 'Identity', 'Voice', 'Opening', 'Mina', 'Try an example', 'Skip to opening']),
    ('first-playable-scene-build-a-small-world', 'world-guided-setup', 'Guided setup in World Studio',
        '06-worlds.md', 'world-guided-setup', ['The Last Signal', 'Side B', 'The Borrowed Gate', 'Write my own', 'Playtest', 'Cast', 'Try this story'])
]:
    topic = play_topic(topic_id, title, terms, world_section(source_file, '## ' + title, '!['), shot)
    topic['ch'] = topics[anchor]['ch']
    pages.insert(pages.index(topics[anchor]) + int(topic_id == 'start-here'), topic)
for page in pages:
    page['body']=page['body'].replace('v18.3.5', 'v18.3.6')
used={Path(p['image']).name for p in pages if p.get('image')}
for stale in asset.glob('*.webp'):
    if stale.name not in used: stale.unlink()
(root/'horde-handbook.js').write_text('// Generated by scripts/build-html-handbook.py; no runtime Python dependency.\nwindow.HordeHandbook = Object.freeze('+json.dumps(dict(version='18.3.6',pages=pages),ensure_ascii=False)+');\n')
print(f'Built {len(pages)} topics and {len(used)} screenshots.')
