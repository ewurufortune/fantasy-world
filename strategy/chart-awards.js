// Computed once per issue from the previous published issue, never on screen open.
export function awardChart(rows,previous,history,album=false){
 const old=new Map(previous.map(r=>[r.id,r]));
 const awards=new Map(rows.map(r=>[r.id,[]]));
 const debut=rows.find(r=>!history[r.id]);if(debut)awards.get(debut.id).push('debut');
 const metrics=album?[['units','units-gainer'],['percent','pacesetter']]:[['streams','streaming-gainer'],['sales','sales-gainer']];
 for(const [metric,badge] of metrics){
  let winner=null,best=0;
  for(const r of rows){const p=old.get(r.id);if(!p)continue;
   const before=metric==='percent'?p.units:p[metric],after=metric==='percent'?r.units:r[metric];
   if(!Number.isFinite(before)||!Number.isFinite(after)||(metric==='percent'&&before<=0))continue;
   const gain=metric==='percent'?(after-before)/before:after-before;
   if(gain>best){best=gain;winner=r;}
  }
  if(winner)awards.get(winner.id).push(badge);
 }
 return rows.map(r=>({...r,awards:awards.get(r.id)}));
}
