'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..');

function definitions() {
    const context = vm.createContext({ console });
    const read = name => fs.readFileSync(path.join(root, name), 'utf8');
    const scripts = [...read('index.html').matchAll(/<script\s+src="([^"?]+)/g)]
        .map(match => match[1]).filter(name =>
            name === 'policy-panic-world.js' || /^worlds\/bundled\//.test(name));
    for (const script of scripts) vm.runInContext(read(script), context, { filename: script });
    context.createThronefallSandboxWorld = context.HordeVaeloraWorld.createThronefallSandboxWorld;
    context.createBellwether2005World = context.HordeBellwetherWorld.createBellwether2005World;
    const app = read('app.js');
    const start = app.indexOf('const STARTER_WORLDS = [');
    const end = app.indexOf('\n];', start) + 3;
    const templates = vm.runInContext(app.slice(start, end)
        + '\n[...STARTER_WORLDS, ...(globalThis.HORDE_INCLUDED_WORLDS || [])]', context);
    return JSON.parse(JSON.stringify(templates));
}

module.exports = { definitions };
