// Simplified game gates, using projects the player can actually create.
// Genre, music-video production and third-party writing credits are not modeled yet.
export function milestoneProjects(o){
 const title=o.title,level={breakthrough:0,established:1,acclaimed:2,icon:3,legacy:4}[o.tier]??1;
 const record=(kind,extra={})=>({type:'record',kind,count:1,...extra});
 const annual={thisYear:true,rating:8};
 if(o.id.startsWith('award-')||o.id==='coalition'){
  if(/Album/.test(title))return [record('album',annual)];
  if(/Song of the Year|Record of the Year|Best .*Song|Best .*Performance|Best .*Recording/.test(title))return [record('track',{...annual,...(/Solo Performance/.test(title)?{solo:true}:{}),...(/Duo\/Group Performance/.test(title)?{featured:true}:{})})];
  if(/Best Music Video|Video of the Year/.test(title))return [record('track',{...annual,streams:250000})];
  if(/Polaris Music Prize/.test(title))return [record('album',annual)];
  if(/Entertainer of the Year/.test(title))return [record('track',{count:3,rating:7.5}),{type:'tour',stops:3,rating:7.5,occupancy:.7}];
  if(/New Artist/.test(title))return [record('track',{...annual,count:2,streams:100000})];
  if(/Artist of the Year|Group of the Year|Songwriter of the Year|Producer of the Year/.test(title))return [record('track',{...annual,count:3,...(/Group of the Year/.test(title)?{featured:true}:{})})];
  // Music career honors require a body of work, in addition to their existing wins.
  if(o.tier==='legacy'&&!/Fashion|CFDA|National|Trustees|Ahmet Ertegun|Leadership/.test(title))return [record('album',{count:3,rating:8})];
  if(/The Ivors/.test(title))return [record('track',{count:3,rating:8})];
  return [];
 }
 if(/Song.*Commission/.test(title))return [record('track',{count:2,rating:8,streams:250000})];
 if(/Walk of Fame Star in Recording/.test(title))return [record('album',{count:3,rating:8})];
 if(/Freshman|30 Under 30 Music|Up Next|RADAR|Artist on the Rise|DSCVR/.test(title))return [record('track',{count:2,rating:7,streams:25000})];
 // Induction is a career honor, not a stage booking despite “Ceremony” in its name.
 if(/Induction Ceremony/.test(title))return [record('album',{count:3,rating:8})];
 if(/Headline|Residency|Legend Slot/.test(title))return [record('track',{count:level>=2?5:3,rating:7}),{type:'tour',stops:level>=2?5:3,rating:level>=2?8:7.5,occupancy:level>=2?.8:.7,capacity:/Stadium/.test(title)?10000:level>=2?2000:500}];
 if(/Performance|Perform |Concert|Kick Off Show|Ceremony|Halftime|Musical Guest|Live Lounge|Unplugged|Television Episode|Tribute|Grand Ole Opry/.test(title))return [record('track',{count:level===0?1:2}),{type:'show',count:level>=2?3:1,rating:[6.5,7,7.5,8,8][level],capacity:[100,500,2000,10000,10000][level],occupancy:level>=2?.75:.5}];
 // Covers, fashion invitations and civic honors retain their non-project routes.
 return [];
}
