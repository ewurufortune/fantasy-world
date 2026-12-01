// Classic mode: the IMDb app, laid out the way imdb.com and its phone app lay out a film database.
// Everything comes from the game: the films showing this month (classic-data/movies.js), your tour documentaries,
// and Popstar 2's roster actors, who make up every cast. Casts, directors, votes and box office for the catalog
// films are rolled from each title's id, so they never change between visits; your documentaries credit you as
// Self and show their real production cost and earnings.
import {IMDB_MOVIES} from './classic-data/movies.js';
import {imdbMovies} from './classic-lifestyle.js';
import {audience} from './classic-market.js';
import {weekLabel,weekDate} from './classic-dates.js';
import {STAR} from './classic-data/star.js';

const hash=key=>{let h=2166136261;const t=String(key);for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
const roll=(key,salt='')=>(hash(`${key}|${salt}`)%100000)/100000;
const pickOf=(key,list,salt)=>list[Math.floor(roll(key,salt)*list.length)%list.length];
const between=(key,salt,lo,hi)=>Math.round(lo+roll(key,salt)*(hi-lo));
const count=v=>Array.isArray(v)?v.length:Number(v)||0;
const FIRST=['Alex','Jordan','Casey','Morgan','Taylor','Sam','Riley','Avery','Quinn','Rowan','Jamie','Elliot'];
const LAST=['Smith','Johnson','Williams','Brown','Jones','Garcia','Moreno','Okafor','Laurent','Kim','Novak','Reyes'];
const CHARACTERS=['Mara','Theo','Dex','June','Cass','Rafe','Lena','Ivo','Sasha','Noor','Kit','Vera','Milo','Jade','Felix','Ines'];
const CERTS={Documentary:['PG','PG-13','TV-14'],Action:['PG-13','R'],Comedy:['PG-13','R'],Drama:['PG-13','R'],Romance:['PG-13'],Thriller:['R','PG-13']};

const actors=s=>s.npcs.filter(n=>n.role==='Actor').sort((a,b)=>a.id-b.id);
const playerName=s=>s.player?.name||'You';
const playerPronoun=s=>s.player?.pronoun||'they';
/** "Actress", "Actor" or "Actor" for they; IMDb's first credit line. */
const actorWord=pronoun=>pronoun==='she'?'Actress':'Actor';
const weeksSince=(s,iso)=>Math.floor((new Date(s.date)-new Date(iso))/6048e5);

// The catalog's films: a director, three roster stars and a box office rolled from the title's id.
function catalogTitle(s,m,cast){
 const doc=m.genre==='Documentary',budget=doc?between(m.id,'b',2,18)*1e6:between(m.id,'b',25,190)*1e6;
 const gross=Math.round(budget*(.8+(m.rating-6)*.9+roll(m.id,'g')*2.2)),opening=Math.round(gross*(.18+roll(m.id,'o')*.17));
 return {
  id:m.id,title:m.title,releaseYear:m.releaseYear,genre:m.genre,type:'Movie',description:m.description,rating:m.rating,
  votes:Math.round((doc?8e3:6e4)*Math.pow(m.rating/6,4)*(.5+roll(m.id,'v')*1.5)),status:'Released',mine:!!m.isPlayerDocumentary,
  certificate:pickOf(m.id,CERTS[m.genre]||['PG-13'],'c'),runtime:doc?between(m.id,'rt',84,112):between(m.id,'rt',94,152),
  director:m.isPlayerDocumentary?playerName(s):`${pickOf(m.id,FIRST,'df')} ${pickOf(m.id,LAST,'dl')}`,
  cast,boxOffice:m.isPlayerDocumentary?{budget:m.productionCost||0,opening:0,gross:m.earned||0}:{budget,opening,gross},
  releasedWeek:m.releasedWeek??null,
 };
}
function rolledCast(s,m){
 const pool=actors(s);if(!pool.length)return [];
 const out=[],used=new Set();
 for(let i=0;out.length<Math.min(3,pool.length)&&i<12;i++){const a=pool[hash(`${m.id}|cast${i}`)%pool.length];if(used.has(a.id))continue;used.add(a.id);out.push({id:a.id,name:a.name,celebId:a.celebId||null,character:pickOf(m.id,CHARACTERS,`ch${i}`),role:out.length?'Supporting':'Lead'});}
 return out;
}

// What each screen-role offer is, tier by tier (D to S), read off the offer's own words in classic-data/star.js. A
// project the offer doesn't name is listed the way IMDb lists one: "Untitled A24 Film".
const ROLE_CREDITS={
 'acting-role':[
  {title:"Big Al's Auto",type:'TV Commercial',genre:'Commercial',studio:'Channel 7',part:'Commercial'},
  {title:"Grey's Anatomy",type:'TV Series',genre:'Drama',part:'Guest role'},
  {title:'Untitled A24 Film',type:'Movie',genre:'Film',studio:'A24',part:'Role'},
  {title:'Untitled Christopher Nolan Film',type:'Movie',genre:'Film',director:'Christopher Nolan',part:'Role'},
  {title:'Untitled Marvel Film',type:'Movie',genre:'Film',studio:'Marvel Studios',part:'Lead'},
 ],
 'voice-role':[
  {title:'Channel 7 Cereal Ad',type:'TV Commercial',genre:'Animation',studio:'Channel 7',part:'Cereal mascot (voice)'},
  {title:'Untitled Cartoon Network Series',type:'TV Series',genre:'Animation',studio:'Cartoon Network',part:'Voice'},
  {title:'Untitled Pixar Film',type:'Movie',genre:'Animation',studio:'Pixar',part:'Side character (voice)'},
  {title:'Untitled DreamWorks Film',type:'Movie',genre:'Animation',studio:'DreamWorks Animation',part:'Lead (voice)'},
  {title:'Untitled Disney Animated Musical',type:'Movie',genre:'Animation',studio:'Disney',part:'Lead (voice)'},
 ],
};
const offerText=(id,tier)=>{const o=STAR.opportunities.find(x=>x.id===id);return o?o.tiers[Math.min(tier,o.tiers.length-1)]?.name:null;};
const roleCredit=(id,tier)=>{const list=ROLE_CREDITS[id];return list?list[Math.min(Math.max(0,tier|0),list.length-1)]:null;};

/** Your screen roles as IMDb titles, newest first. Roles logged since s.star.credits began carry their week and fee;
 * roles an older save only counted in s.star.done are listed after them, without a date. */
export function roleTitles(s){
 const st=s.star||{},log=(st.credits||[]).map((c,i)=>({...c,n:i}));
 const logged={};for(const c of log){const k=`${c.id}:${c.tier}`;logged[k]=(logged[k]||0)+1;}
 const older=[];
 for(const [k,n] of Object.entries(st.done||{})){
  const [id,tier]=k.split(':');if(!ROLE_CREDITS[id]&&id!=='biopic-cameo')continue;
  for(let i=logged[k]||0;i<n;i++)older.push({id,tier:Number(tier),week:null,cash:null,n:`old-${k}-${i}`});
 }
 const me=playerName(s);
 const title=c=>{
  const dated=c.week!=null,shotLabel=dated?weekLabel(s,c.week,{year:true}):null,year=dated?weekDate(s,c.week)?.getUTCFullYear()??null:null,shot=dated?`Shot ${shotLabel}.`:'Shot before your IMDb page kept dates.';
  if(c.id==='biopic-cameo'){
   const actor=c.who&&s.npcs.find(n=>n.celebId===c.who.id),plays=c.who?.name;
   return {id:`role:${c.n}`,title:`Untitled ${me} Biopic`,releaseYear:year,genre:'Biography',type:'Movie',role:true,status:'Filmed',rating:null,votes:0,
    description:`The film about your life${plays?`, with ${plays} playing you`:''}. You shot a cameo as yourself. ${shot}`,
    studio:c.studio||null,director:null,part:'Self (cameo)',fee:c.cash,week:c.week,shotLabel,
    cast:[{you:true,name:me,character:'Self (cameo)',role:'Cameo'},...(actor?[{id:actor.id,name:actor.name,celebId:actor.celebId||null,character:me,role:'Lead'}]:[])],
    boxOffice:{budget:0,opening:0,gross:0}};
  }
  const r=roleCredit(c.id,c.tier);
  return {id:`role:${c.n}`,title:r.title,releaseYear:year,genre:r.genre,type:r.type,role:true,status:'Filmed',rating:null,votes:0,
   description:`${c.title||offerText(c.id,c.tier)||r.title}. ${shot}`,studio:r.studio||null,director:r.director||null,part:r.part,fee:c.cash,week:c.week,shotLabel,
   cast:[{you:true,name:me,character:r.part,role:r.part==='Lead'||/^Lead/.test(r.part)?'Lead':'Supporting'}],boxOffice:{budget:0,opening:0,gross:0}};
 };
 return [...log.sort((a,b)=>b.week-a.week||b.n-a.n),...older].map(title);
}

/** Every title the app knows: your documentaries (newest first), your screen roles, then the whole catalog. */
export function imdbTitles(s){
 const docs=(s.lifestyle?.documentaries||[]).filter(d=>new Date(d.releaseDate)<=new Date(s.date)).map(d=>catalogTitle(s,{id:d.id,title:d.title,releaseYear:new Date(d.releaseDate).getUTCFullYear(),genre:'Documentary',rating:d.rating,description:d.description,isPlayerDocumentary:true,productionCost:d.productionCost,earned:d.impact?.money||0,releasedWeek:weeksSince(s,d.releaseDate)},[{you:true,name:playerName(s),character:'Self',role:'Lead'}])).reverse();
 return [...docs,...roleTitles(s),...IMDB_MOVIES.map(m=>catalogTitle(s,m,rolledCast(s,m)))];
}
export const imdbTitle=(s,id)=>imdbTitles(s).find(t=>t.id===id)||null;

/** The home page: what's showing now, this week's Top 10 by popularity, fan favourites and your own credits. */
export function imdbHome(s){
 const all=imdbTitles(s),showingIds=new Set(imdbMovies(s).map(m=>m.id)),week=s.week||0;
 const showing=all.filter(t=>showingIds.has(t.id)||(t.mine&&(t.releasedWeek??99)<=8));
 // Popularity: what's in theaters leads, your new release rides your audience, the rest drift week to week.
 const pop=t=>(showing.includes(t)?2:0)+(t.mine&&(t.releasedWeek??99)<=8?Math.min(3,1+audience(s)/5e6):0)+roll(t.id,`w${week}`)+(t.rating||0)/10;
 const ranked=all.filter(t=>t.rating).map(t=>({t,p:pop(t)})).sort((a,b)=>b.p-a.p).map(x=>x.t);
 const top10=ranked.slice(0,10);
 const fanFavorites=all.filter(t=>!t.mine&&t.rating>=8).sort((a,b)=>roll(a.id,`f${Math.floor(week/4)}`)-roll(b.id,`f${Math.floor(week/4)}`)).slice(0,10);
 const featured=(showing.length?[...showing.filter(t=>t.mine),...showing.filter(t=>!t.mine)]:top10).slice(0,6);
 return {featured,showing,top10,fanFavorites,popularity:new Map(ranked.map((t,i)=>[t.id,i+1])),mine:all.filter(t=>t.mine)};
}
export const popularityRank=(s,id)=>imdbHome(s).popularity.get(id)||null;

// STARmeter: everyone famous, ranked by audience. Below the roster, ranks run out into the millions, like IMDb's.
export function starmeter(s,personId){
 const crowd=s.npcs.filter(n=>n.role==='Actor'||n.role==='Artiste').map(n=>n.fans||0).sort((a,b)=>b-a);
 const of=fans=>{const ahead=crowd.filter(f=>f>fans).length;return fans>=(crowd[crowd.length-1]||0)?ahead+1:ahead+1+Math.round(4e9/Math.max(1,fans+2000));};
 if(personId==='me')return of(audience(s));
 const n=s.npcs.find(x=>x.id===personId);return n?of(n.fans||0):null;
}

/** A name page: you ('me') or a roster actor, with their credits, known-for titles and average rating. */
export function imdbPerson(s,personId){
 const all=imdbTitles(s),me=personId==='me';
 const n=me?null:s.npcs.find(x=>x.id===Number(personId)||x.id===personId);
 if(!me&&!n)return null;
 const credits=all.flatMap(t=>t.cast.filter(c=>me?c.you:c.id===n.id).map(c=>({title:t,character:c.character,role:c.role})));
 const rated=credits.filter(c=>c.title.rating);
 const knownFor=[...rated].sort((a,b)=>(b.title.rating*Math.log10(b.title.votes+10))-(a.title.rating*Math.log10(a.title.votes+10))).slice(0,4);
 const pronoun=me?playerPronoun(s):n.pronoun;
 return {
  id:me?'me':n.id,you:me,name:me?playerName(s):n.name,celebId:me?null:n.celebId||null,
  professions:me?['Singer','Songwriter',...(credits.some(c=>c.title.role&&c.role!=='Cameo')?[actorWord(pronoun)]:[]),...(credits.some(c=>c.title.mine||c.role==='Cameo')?['Self']:[])]:[actorWord(pronoun)],
  country:me?s.player?.country:n.country,age:me?s.player?.age:n.age,awards:count(me?s.player?.awards:n.awards),nominations:count(me?s.player?.nominations:n.nominations),
  starmeter:starmeter(s,me?'me':n.id),fans:me?audience(s):n.fans||0,
  credits,knownFor,average:rated.length?Math.round(rated.reduce((t,c)=>t+c.title.rating,0)/rated.length*10)/10:null,
 };
}

/** Search titles and people by name. */
export function imdbSearch(s,query){
 const q=String(query||'').trim().toLowerCase();if(!q)return {titles:[],people:[]};
 const titles=imdbTitles(s).filter(t=>t.title.toLowerCase().includes(q)||t.genre.toLowerCase().includes(q)).slice(0,20);
 const people=[...(playerName(s).toLowerCase().includes(q)?[{id:'me',name:playerName(s),you:true}]:[]),...actors(s).filter(a=>a.name.toLowerCase().includes(q)).map(a=>({id:a.id,name:a.name,celebId:a.celebId||null}))].slice(0,12);
 return {titles,people};
}

/** "1.2M", "45K", "980". */
export const votesText=n=>n>=1e6?`${(n/1e6).toFixed(1).replace(/\.0$/,'')}M`:n>=1e3?`${Math.round(n/1e3)}K`:String(Math.round(n||0));
/** "$1.2B", "$345M", "$12K". */
export const moneyShort=n=>n>=1e9?`$${(n/1e9).toFixed(1).replace(/\.0$/,'')}B`:n>=1e6?`$${Math.round(n/1e6)}M`:n>=1e3?`$${Math.round(n/1e3)}K`:`$${Math.round(n||0)}`;
