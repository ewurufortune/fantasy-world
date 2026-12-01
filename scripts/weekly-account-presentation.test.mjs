import test from 'node:test';import assert from 'node:assert/strict';
import {weeklyAccountPresentation} from '../src/strategy/weekly-account-presentation.mjs';
test('weekly scene preserves saved income reasons and formats all money as dollars',()=>{
 const report={funds:104,change:-14,income:20,pending:0,music:{payout:2.5,streams:100,sales:3},incomeSources:[{groupName:'Out of Office',amount:20,detail:'They got you paid to host a yacht party.'}]};
 const before=JSON.stringify(report),p=weeklyAccountPresentation(report);
 assert.match(p.line,/\$104K/);assert.match(p.details,/−\$14K/);assert.match(p.details,/\+\$20K/);assert.match(p.details,/\$2.5K/);assert.ok(p.details.includes(report.incomeSources[0].detail));assert.equal(p.scrollDetails,true);assert.equal(JSON.stringify(report),before);
 assert.deepEqual(p,weeklyAccountPresentation(report));
});
test('older reports without receipts do not invent activities',()=>{
 assert.match(weeklyAccountPresentation({funds:14,change:0,income:3}).details,/not recorded/);
 assert.match(weeklyAccountPresentation({funds:14,change:0,income:0}).details,/No income/);
});
