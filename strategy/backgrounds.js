import {memberOf} from './membership.js';
// Strategy Mode itself is Premium, so every start is open to anyone who can play it.
export const PLAYER_BACKGROUNDS=[
 {id:'scratch',name:'Starting from scratch',group:null,description:'Just you and your team. Build your connections from the ground up.'},
 {id:'custom',name:'Choose your own circles',group:null,custom:true,description:'Start with as many circles on your side as you want.'},
 {id:'influencer',name:'Influencer turning musician',group:'spotify',description:'Turn your online following into a music career.'},
 {id:'alumni',name:'Former Disney / Nickelodeon star',group:'alumni',description:'Step out of television and find your own sound.'},
 {id:'pop',name:'Pop scene newcomer',group:'students',description:'Start with connections in the pop circle.'},
 {id:'rap',name:'Local rap breakthrough',group:'regionalRap',description:'Build on the artists who backed your early tracks.'},
 {id:'indie',name:'Indie scene regular',group:'indie',description:'Bring your independent scene with you.'},
 {id:'theatre',name:'Theatre performer',group:'factory',description:'Take your stage experience into recording.'},
 {id:'country',name:'Country circuit newcomer',group:'country',description:'Start with support from the country crowd.'}
];
const clone=v=>JSON.parse(JSON.stringify(v));
function align(e,side){e.side=side;e.movement={ideology:side==='movement'?80:38,legitimacy:side==='movement'?78:38,financial:side==='movement'?58:18};e.regime={ideology:side==='movement'?15:35,legitimacy:side==='movement'?15:45,financial:side==='movement'?15:45};e.fear=24;e.enthusiasm=70;}
export function setPlayerIdentity(s,name){const p=s.characters.find(c=>c.id==='ivan');if(p)p.name=name||'The Player';const team=s.groups.find(g=>g.id==='playerTeam');if(team){team.name=`Team ${p.name}`;team.short=team.name;}}
export function backgroundGroups(s){const b=PLAYER_BACKGROUNDS.find(b=>b.id===s.background);return b?.custom?s.backgroundGroups||[]:b?.group?[b.group]:[];}
export function applyPlayerBackground(s,id,name,options={}){
 if(!s.annual||s.day!==0||s.background)throw Error('Backgrounds are chosen only when starting a new campaign.');
 const b=PLAYER_BACKGROUNDS.find(b=>b.id===id);if(!b)throw Error('Choose a background.');
 const ids=b.custom?[...new Set(options.groups||[])]:b.group?[b.group]:[];
 if(b.custom&&(!ids.length||ids.some(id=>!s.groups.some(g=>g.id===id&&!g.audience))))throw Error('Choose at least one circle.');
 const partners=ids.map(id=>s.groups.find(g=>g.id===id)),partner=partners[0],player=s.characters.find(c=>c.id==='ivan');
 for(const g of s.groups.filter(g=>g.side==='movement'&&!g.audience)){align(g,'neutral');for(const c of s.characters.filter(c=>memberOf(c,g.id)&&c.id!=='ivan'&&c.side==='movement'))align(c,'neutral');}
 // Remove roster-authored allies everywhere, including audience representatives.
 for(const c of s.characters){if(c.id==='ivan'||ids.some(id=>memberOf(c,id)))continue;if(c.side==='movement')c.side='neutral';for(const key of ['ideology','legitimacy','financial'])c.movement[key]=Math.min(59,c.movement[key]);}
 for(const partner of partners){align(partner,'movement');partner.people=12;partner.income=6;
 const members=s.characters.filter(c=>memberOf(c,partner.id)&&c.id!=='ivan');
 let seed=(s.seed>>>0)||1;for(const letter of b.custom?partner.id:id)seed=(Math.imul(seed,31)+letter.charCodeAt(0))>>>0;
 const roll=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const shuffled=[...members];for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(roll()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
 const count=1+Math.floor(roll()*Math.max(1,members.length-1)),supporters=new Set(shuffled.slice(0,count).map(c=>c.id));
 members.forEach(c=>align(c,supporters.has(c.id)?'movement':'neutral'));if(members[0])partner.leader=members[0].id;}
 const team={...clone(partner||s.groups.find(g=>g.id==='students')),id:'playerTeam',name:'',short:'',powerBase:'Your team',category:'Business',leader:'ivan',people:24,income:6,base:0,icon:'★',description:'Your artist and personal crew. This is your starting team; grow its skills and protect its support.'};
 align(team,'movement');s.groups.unshift(team);player.group=team.id;player.groups=[team.id];player.location=team.id;player.role='Artist & team leader';player.bio='Your artist, leading their own team.';align(player,'movement');
 for(const [i,[name,role,skill,portraitKey]]of [['Casey','Manager','Organization','crew_casey'],['Felicity','Publicist','Public Speaking','crew_felicity'],['Remy','Production assistant','Technology','crew_remy']].entries()){
  const c={...clone(player),id:`playerCrew${i}`,name,role,group:team.id,groups:[team.id],location:team.id,portraitKey,bio:`${role} on your personal team.`,skills:[skill],qualities:[],profile:25,influence:40,status:'available',until:0};s.characters.push(c);
 }
 s.background=id;if(b.custom)s.backgroundGroups=ids;s.alliances.movement.leader='ivan';setPlayerIdentity(s,name);
}

export function refreshPlayerCrew(s){
 for(const [id,name,portraitKey] of [['playerCrew0','Casey','crew_casey'],['playerCrew1','Felicity','crew_felicity'],['playerCrew2','Remy','crew_remy']]){
  const c=s.characters.find(c=>c.id===id);if(c){c.name=name;c.portraitKey=portraitKey;}
 }
}
