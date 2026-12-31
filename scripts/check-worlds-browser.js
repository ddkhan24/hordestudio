/** Mock-provider Worlds browser release checks; no paid API calls. */
'use strict';
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const suites = [
    'tinybrain_browser_audit',
    'tinybrain_sequence_browser_audit',
    'world_route_clock_browser_audit',
    'world_errands_browser_audit',
    'world_room_map_browser_audit',
    'world_room_scale_browser_audit',
    'world_transport_browser_audit',
    'world_mechanics_browser_audit',
    'appearance_browser_audit',
    'world_npc_activity_persistence_browser_audit',
    'world_npc_debugger_browser_audit',
    'world_npc_free_goal_browser_audit',
    'world_npc_goal_tick_browser_audit',
    'world_npc_multi_goal_browser_audit',
    'world_npc_reactions_browser_audit',
    '../worlds/tests/bugfix-002-browser.test',
    '../worlds/tests/npc-debug-browser.test',
    '../worlds/tests/npc-health-browser.test',
    '../worlds/tests/npc-needs-browser.test',
    '../worlds/tests/npc-personality-browser.test',
    'cedar_station_browser_audit',
    'world_rpg_browser_audit',
    'world_social_browser_audit',
    'worlds2_npc_knowledge_browser_audit',
    'world_mobile_play_browser_audit',
    'world_insights_browser_audit',
    'world_draft_actions_browser_audit',
    'studio_onboarding_browser_audit',
    'linnet_reach_browser_audit',
    'bundled_world_content_browser_audit',
    'world_conversation_recovery_browser_audit',
    'world_linked_turn_browser_audit',
    'world_scene_ledger_browser_audit',
    'worlds_release_edge_browser_audit',
    'world_scene_draft_browser_audit',
    'world_hosted_replay_audit',
    'world_check_outcome_contract_browser_audit',
    'worlds2_life_seed_fallback_browser_audit',
    'worlds2_resolve_first_browser_audit',
    'worlds2_provider_response_browser_audit',
    'worlds2_narrated_check_browser_audit',
    'worlds2_receipt_boundary_browser_audit',
    'worlds2_atomic_turn_persistence_browser_audit',
    'worlds2_dawn_wait_receipt_browser_audit',
    'worlds2_turn_telemetry_browser_audit'
];
let passed = 0;
for (const suite of suites) {
    const run = spawnSync(process.execPath, [path.join(root, 'scratch', `${suite}.js`)], {
        cwd: root, env: process.env, encoding: 'utf8', timeout: 120000
    });
    if (run.status === 0) {
        passed++;
        process.stdout.write(`PASS ${suite}\n`);
    } else {
        process.stderr.write(`FAIL ${suite}\n${run.stdout || ''}${run.stderr || ''}\n`);
    }
}
const local = spawnSync(process.execPath, [path.join(root,'scratch/world_scene_draft_browser_audit.js'),'--local'], {
    cwd:root,env:process.env,encoding:'utf8',timeout:120000
});
if(local.status===0){passed++;process.stdout.write('PASS world_scene_draft_local_provider\n');}
else process.stderr.write(`FAIL world_scene_draft_local_provider\n${local.stdout||''}${local.stderr||''}\n`);
process.stdout.write(`${passed}/${suites.length+1} Worlds browser suites passed.\n`);
if (passed !== suites.length+1) process.exitCode = 1;
