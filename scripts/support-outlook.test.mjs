import test from 'node:test';
import assert from 'node:assert/strict';
import {supportOutlook,SUPPORT_EXPLANATIONS,SUPPORT_LABELS} from '../src/strategy/support-outlook.mjs';
import {t} from '../src/localization/index.mjs';
const group=(ours,theirs,fear=20,enthusiasm=60,side='neutral')=>({movement:{legitimacy:ours[0],ideology:ours[1],financial:ours[2]},regime:{legitimacy:theirs[0],ideology:theirs[1],financial:theirs[2]},fear,enthusiasm,side});
const cases=[
 [group([65,30,20],[30,40,85]),'business ties'],
 [group([65,30,20],[85,40,20]),'trust the establishment'],
 [group([65,30,20],[30,85,20]),'interests align'],
 [group([65,30,20],[85,85,20]),'Several ties'],
 [group([70,20,20],[50,20,20],60,60),'fear'],
 [group([70,20,20],[50,20,20]),'strong enough'],
 [group([59,20,20],[50,20,20]),'at least 60'],
 [group([70,20,20],[70,20,20],20,60,'movement'),'loyalty is at risk'],
 [group([70,20,20],[50,20,20],20,60,'movement'),'Keep their support'],
];
test('outlook follows strongest support, ties, thresholds and fear without mutating state',()=>{for(const [g,phrase] of cases){const before=JSON.stringify(g);assert.ok(supportOutlook(g).includes(phrase));assert.equal(JSON.stringify(g),before);}assert.match(supportOutlook({},true),/do not join/);});
test('new support explanations and outcomes are translated in both languages',()=>{for(const locale of ['pt-BR','fr'])for(const text of [...Object.values(SUPPORT_LABELS),...Object.values(SUPPORT_EXPLANATIONS),...cases.map(([g])=>supportOutlook(g)),supportOutlook({},true)])assert.notEqual(t(text,locale),text,locale+': '+text);});
