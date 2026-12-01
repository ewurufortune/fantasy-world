// Classic mode: the data behind the two review reveals that play full screen after Next Week, the week an album's
// Pitchfork review runs and the week its Metascore lands (dates from classic-review-dates.js). Read-only, so a reveal
// can be built any number of times; null when there is nothing to show.
import * as MC from './classic-metacritic.js';
import * as PF from './classic-pitchfork.js';
import {reviewOut,dueReviewReveals} from './classic-review-dates.js';

export {dueReviewReveals};
const albumOf=(s,id)=>s.packages.released.find(p=>p.id===id&&p.type==='Album');
const artistOf=s=>s.player?.name||'You';
const shortDate=iso=>iso?new Date(iso).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}):'';

/** The Metascore reveal: the coloured square, the verdict, how the panel split and three critic quotes (best, middle, worst). */
export function metacriticReveal(s,id){
 const p=albumOf(s,id);if(!p||!(p.criticScore>0)||!reviewOut(s,p,'metacritic'))return null;
 const panel=MC.reviewPanel(p,24),pickAt=k=>panel[Math.round(k*(panel.length-1))];
 const quotes=panel.length>=3?[pickAt(0),pickAt(.5),pickAt(1)]:panel;
 const others=s.packages.released.filter(x=>x.type==='Album'&&x.id!==p.id&&!x.deluxeOf&&x.criticScore>0&&reviewOut(s,x,'metacritic'));
 const best=others.length?Math.max(...others.map(x=>x.criticScore)):null,v=MC.verdict(p.criticScore);
 return {kind:'metacritic',album:{id:p.id,name:p.name,artist:artistOf(s),date:shortDate(p.releaseDate)},
  score:p.criticScore,verdict:v.label,tone:v.tone,criticCount:p.criticCount||0,split:MC.reviewSplit(p),
  quotes:[...new Map(quotes.filter(Boolean).map(q=>[q.outlet,q])).values()],
  audience:p.audienceScore||0,userScore:MC.userScoreText(p.audienceScore),userTone:MC.userTone(p.audienceScore),userRatings:p.userRatings||0,
  mustHear:p.criticScore>=81&&(p.criticCount||0)>=15,first:!others.length,careerBest:best!=null&&p.criticScore>best,previousBest:best};
}

/** The Pitchfork reveal: the 0.0 to 10.0 score in its ring, the dek and pull quote, and Best New Music (or Best New
 * Reissue for a deluxe edition) when it is earned. */
export function pitchforkReveal(s,id){
 const p=albumOf(s,id);if(!p||!reviewOut(s,p,'pitchfork'))return null;
 const r=PF.reviewOf(s,id);if(!r)return null;
 const others=s.packages.released.filter(x=>x.type==='Album'&&x.id!==p.id&&reviewOut(s,x,'pitchfork')).map(x=>PF.score(x));
 return {kind:'pitchfork',album:{id:p.id,name:p.name,artist:r.artist,date:shortDate(p.releaseDate)},
  score:r.score,bnm:r.bnm,bnr:r.bnr,reissue:r.reissue,dek:r.dek,pull:r.body[1],author:r.author,genre:r.genre,label:r.label,
  careerBest:others.length>0&&r.score>Math.max(...others)};
}
