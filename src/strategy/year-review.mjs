// End-of-year recap built from the saved weekly reports, shows, awards, rivalries and the event log.
const yearOf=day=>Math.floor(Math.max(0,day-1)/365)+1;
export function crossesYearEnd(report){return !!report&&yearOf(report.day)>yearOf(report.day-7);}
export function yearReview(s,report){
 if(!s.annual||!crossesYearEnd(report))return null;
 const year=yearOf(report.day-7),inYear=day=>yearOf(day)===year;
 const weeks=(s.weeklySummaries||[]).filter(w=>inYear(w.day)),player=s.characters.find(c=>c.id==='ivan')?.name||'You';
 const streams=weeks.reduce((n,w)=>n+(w.music?.streams||0),0),earned=weeks.reduce((n,w)=>n+(w.income||0)+(w.music?.payout||0),0);
 const songs=(s.musicCatalog||[]).filter(r=>r.kind==='track'&&r.releasedDay!=null);
 const peaks=songs.map(r=>({record:r,peak:s.music?.chartHistory?.[r.id]?.peak||null,streams:s.music?.stats?.[r.id]?.total?.streams||0})).sort((a,b)=>(a.peak??999)-(b.peak??999)||b.streams-a.streams);
 const shows=(s.performances||[]).flatMap(t=>t.results||[]).filter(r=>inYear(r.day)).sort((a,b)=>b.attendance-a.attendance);
 const awards=(s.annualResults||[]).filter(r=>r.year===year&&r.awarded).map(r=>r.title);
 const rivals=Object.values(s.rivalry?.entries||{}).filter(r=>r.year===year&&r.resolved);
 const beat=rivals.filter(r=>(s.annualResults||[]).some(a=>a.id===r.goal&&a.year===year&&a.awarded)).map(r=>s.characters.find(c=>c.id===r.rival)?.name).filter(Boolean);
 const scandals=(s.burner?.posts||[]).filter(p=>p.exposed&&inYear(p.day)).length;
 const turned=(s.log||[]).filter(e=>inYear(e.day)&&e.type==='alliance'&&/^movement → regime/.test(e.detail||'')).length;
 return {year,player,streams,earned:Math.round(earned),releases:songs.filter(r=>inYear(r.releasedDay)).length,topSong:peaks[0]?{name:peaks[0].record.name,record:peaks[0].record,peak:peaks[0].peak,streams:peaks[0].streams}:null,bestShow:shows[0]?{name:shows[0].name,attendance:shows[0].attendance,capacity:shows[0].capacity}:null,awards,beat,scandals,turned};
}
