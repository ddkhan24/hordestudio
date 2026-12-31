'use strict';
const assert = require('node:assert/strict');
const time = require('../world-time');

for (const [start, day, date, weekday] of [
    ['2023-12-31',2,'2024-01-01','Monday'],
    ['1900-02-28',2,'1900-03-01','Thursday'],
    ['2000-02-28',2,'2000-02-29','Tuesday'],
    ['2024-02-28',3,'2024-03-01','Friday'],
    ['2024-03-09',3,'2024-03-11','Monday'],
    ['2024-11-02',3,'2024-11-04','Monday'],
    ['2100-02-28',2,'2100-03-01','Monday']
]) assert.deepEqual(time.calendar(start,day),{date,weekday});
for (const invalid of [null,'','2023-02-29','0000-01-01','2020-04-31','2024-1-1','Jan 1'])
    assert.equal(time.calendar(invalid),null);
assert.equal(time.calendar('9999-12-31',2),null);
assert.equal(time.calendar('2024-03-01',0),null);

const w={hudConfig:{startTimeHours:23,startTimeMinutes:58,timeStep:5}};
let s={turnCount:1};
let expected=1438;
const read=()=>time.getWorldTimeData(w,s).currentTotalMinutes;
for (let i=1;i<=10000;i++) {
    assert.equal(read(),expected);
    w.hudConfig.timeStep=i%11;
    s.turnCount++;
    expected+=w.hudConfig.timeStep;
    if (i%3===0) {time.advanceMinutes(w,s,17);expected+=17;}
    if (i%13===0) {s.bonusTimeMinutes+=7;expected+=7;}
    if (i%17===0) {time.setAbsoluteMinutes(w,s,expected-3);expected-=3;}
    if (i%7===0) s=JSON.parse(JSON.stringify(s));
    assert.equal(read(),expected);
    assert.equal(time.getWorldTimeData(w,s).days,1+Math.floor(expected/1440));
}
const npc={journey:{departureMinute:1440,arrivalMinute:1450,segmentStartMinute:1442},
    needState:{lastMinute:1446}, socialLife:{plan:{created:1440,due:1460},next:1449,visit:{resume:1447,until:1451}},
    rpgLife:{minute:1446,rest:{until:1455}}};
s.entityStates={npc};
s.lastSocialMinute=1446;
time.rebaseSimulation(s,1446,0);
assert.equal(s.lastSocialMinute,0);
assert.equal(s.lastNpcSimulationMinute,0);
assert.equal(npc.needState.lastMinute,0);
assert.equal(npc.journey.arrivalMinute,4);
assert.equal(npc.journey.segmentStartMinute,-4);
assert.equal(npc.rpgLife.rest.until,9);
assert.equal(npc.socialLife.plan.due,14);
assert.equal(npc.socialLife.next,3);
assert.equal(npc.socialLife.visit.resume,1);
time.rebaseSimulation(s,0,905);
assert.equal(npc.journey.arrivalMinute,909);
assert.equal(npc.needState.lastMinute,905);
assert.equal(time.nextOccurrence(90,60,90),150);
assert.equal(time.nextOccurrence(90,60,280),330);
assert.equal(time.nextOccurrence(90,0,280),null);
console.log('PASS civil dates, 10,000 turns, corrections, in-flight timers and repeated events');
