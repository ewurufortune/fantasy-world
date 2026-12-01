import test from 'node:test';import assert from 'node:assert/strict';
import {addCampaignSocial} from '../src/strategy/campaign-social.mjs';import {socialCopy,socialReplies} from '../src/strategy/social-copy.mjs';
const setup=()=>({annual:true,scenario:'lovelace',day:10,seed:9,characters:[{id:'ivan',name:'Nova',profile:20},{id:'a',name:'Alex',group:'g',side:'movement'}],groups:[{id:'g',name:'Friends'}],musicCatalog:[{id:'song',name:'Midnight',kind:'track',releasedDay:8,reviewScore:8}]});
const feed=cards=>cards.find(c=>c.social?.feed)?.social;
const pools=()=>Object.values(socialCopy).flatMap(v=>Array.isArray(v)?v:Object.values(v).flat());
test('posts use actual promotion artist and record; snapshots survive serialization',()=>{const s=setup();const e={id:44,type:'music',promotion:{success:true,recordId:'song',groupId:'g'}};s.socialFeed={seen:[],pending:[],lastDay:-10,copy:{}};const first=addCampaignSocial(s,[],[e]);s.day+=4;const cards=feed(first)?first:addCampaignSocial(s,[],[]);const post=feed(cards).posts.find(p=>p.kind==='promotion');assert.equal(post.author.id,'a');assert.match(post.text,/Midnight/);assert.match(post.text,/Nova/);assert.deepEqual(JSON.parse(JSON.stringify(cards)),cards);assert.deepEqual(addCampaignSocial(s,[],[e]),[]);});
test('several reactions appear together as one Twitter feed',()=>{const s=setup();const event=id=>({id,action:{target:'a',tactic:'fraternize'},success:true});const cards=addCampaignSocial(s,[],[event(1),event(2)]);const f=feed(cards);assert.equal(f.platform,'twitter');assert.ok(f.posts.length>=3);assert.ok(f.posts.some(p=>p.kind==='reviewGood'&&p.score===8));assert.equal(s.socialFeed.pending.length,0);});
test('failed favor never becomes a thank-you or target endorsement',()=>{const s=setup();s.musicCatalog=[];addCampaignSocial(s,[],[{id:1,action:{target:'a',tactic:'community'},success:false}]);s.day+=4;const post=feed(addCampaignSocial(s,[],[])).posts[0];assert.equal(post.kind,'declined');assert.equal(post.author.id,'ivan');assert.match(post.text,/Alex/);});
test('pacing waits for enough reactions and never alters money or relationships',()=>{const s=setup();s.musicCatalog=[];s.funds=100;const chars=JSON.stringify(s.characters);const event=id=>({id,action:{target:'a',tactic:'community'},success:true});assert.equal(addCampaignSocial(s,[],[event(1)]).length,0);s.day+=2;assert.equal(addCampaignSocial(s,[],[]).length,0);s.day+=2;assert.equal(feed(addCampaignSocial(s,[],[])).posts.length,1);assert.equal(addCampaignSocial(s,[],[event(2),event(3),event(4)]).length,0);s.day+=3;assert.equal(feed(addCampaignSocial(s,[],[])).posts.length,3);assert.equal(s.funds,100);assert.equal(JSON.stringify(s.characters),chars);});
test('every post and reply resolves all placeholders and names who was involved',()=>{
 const s=setup();s.musicCatalog=[];const events=[['fraternize',false],['community',false],['fundraise',true],['fundraise',false],['press',true],['press',false],['petition',true],['petition',false],['protest',true],['protest',false],['community',true],['fraternize',true]].map(([tactic,success],id)=>({id,day:10,action:{target:'a',tactic},success}));
 const posts=[];for(let i=0;i<events.length;i+=4){const f=feed(addCampaignSocial(s,[],events.slice(i,i+4)));if(f)posts.push(...f.posts);s.day+=3;}while(s.socialFeed.pending.length){const f=feed(addCampaignSocial(s,[],[]));if(f)posts.push(...f.posts);s.day+=3;}
 assert.ok(posts.length>=8);
 for(const p of posts){assert.doesNotMatch(p.text,/\{\w+\}/);assert.doesNotMatch(p.reply?.text||'',/\{\w+\}/);assert.doesNotMatch(JSON.stringify(p.media||''),/\{\w+\}/);if(p.kind==='meme')continue;if(p.kind!=='hangout'&&p.kind!=='thanks')assert.match(p.text,/Alex/,p.text);else assert.match(p.text,/Nova/,p.text);}
 assert.ok(posts.some(p=>/premiere|birthday|livestream|opening/.test(p.text)));
});
test('copy avoids vague placeholders, guessed pronouns and generic replies',()=>{
 for(const line of [...pools(),...Object.values(socialReplies).flat()]){assert.doesNotMatch(line,/\b(he|she|his|her)\b/i,line);assert.doesNotMatch(line,/making a name for myself|wanting to make a name/,line);}
 assert.ok(Object.keys(socialCopy).every(kind=>kind==='favor'||socialReplies[kind]),'every kind has specific replies');
});
test('prevents immediate same-kind repetition',()=>{const s=setup();s.musicCatalog=[];const lines=[];for(let id=0;id<8;id++){addCampaignSocial(s,[],[{id,action:{target:'a',tactic:'fraternize'},success:true}]);s.day+=4;lines.push(feed(addCampaignSocial(s,[],[])).posts[0].text);}for(let i=1;i<lines.length;i++)assert.notEqual(lines[i],lines[i-1]);});
test('collaboration engagement scales with the actual collaborator profile and survives saves',()=>{
 const make=profile=>{const s=setup();s.musicCatalog=[];s.characters[1].profile=profile;s.socialFeed={seen:[],lastDay:-10,copy:{},pending:[{key:'collab:test',kind:'collabYes',author:s.characters[1],song:'Midnight',day:10}]};s.day=14;return feed(addCampaignSocial(s,[],[])).posts.find(p=>p.kind==='collabYes');};
 const low=make(25),high=make(95);assert.ok(low.views>=20000&&low.views<50000);assert.ok(high.views>500000);
 for(const key of ['views','likes','reposts','replies'])assert.ok(high[key]>low[key]);
 assert.deepEqual(JSON.parse(JSON.stringify(high)),high);
});
