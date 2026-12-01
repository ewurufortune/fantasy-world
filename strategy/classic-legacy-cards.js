// Classic mode: what the catalogue, Hall of Fame, exhibit and investment cards say (classic-legacy.js decides what
// happens). Pure text, in the same shape as classic-drama-cards: who's talking, their lines (['me',text] is you) and the
// deal box. classic-drama-cards hands over its helpers as `k`.
import {LEGACY_ROOMS} from './classic-legacy.js';

// The people who make these calls. Your business manager is new; the rest only appear here.
const BUSINESS={name:'Ines Calloway',tag:'Business manager',grade:'D'};
const CHAIR={name:'Ruth Okonjo-Hale',tag:'Chair, Poppywood Music Hall of Fame',grade:'C'};
const CURATOR={name:'Theo Marchetti',tag:'Curator, the Grand Hall',grade:'D'};
const plural=(n,word,many=`${word}s`)=>`${n} ${n===1?word:many}`;
const upper=t=>t?t[0].toUpperCase()+t.slice(1):t;
const short=n=>n>=1e9?`$${+(n/1e9).toFixed(1)}B`:n>=1e6?`$${+(n/1e6).toFixed(n>=1e7?0:1)}M`:n>=1e3?`$${Math.round(n/1e3)}K`:`$${n}`;
const title=t=>String(t).replace(/(^|\s)([a-z])/g,(m,a,b)=>a+b.toUpperCase());

/** The card for a legacy storyline notice, or null when the scene isn't one of these. */
export function legacyCard(s,n,me,k){
 const f=n.facts||{},{tell,them,deal,join,got,lost,M,by}=k;
 const rep=f.rep||{name:'Simone Hart',tag:'Head of catalogue',grade:'D'};
 const room=LEGACY_ROOMS[n.scene]||'office';
 const out=c=>c&&{...c,room};
 switch(n.scene){
  // ---- your catalogue ----
  case 'catalogue-ask':return out(tell(rep,[
   `Thanks for sending us your catalogue. We've spent the week going through all ${plural(f.songs,'song')}${f.albums?` and ${plural(f.albums,'album')}`:''}.`,
   `${(f.tracked||0)>=52?`Over the last year, those releases earned you about ${M(f.yearly)}.`:`At the rate they're earning now, those releases bring you about ${M(f.yearly)} a year.`}${f.top?` "${f.top}" is still doing most of the work.`:''}`,
   ['me','So what are they worth to you?'],
   `${M(f.price)}, paid in one go. That's about ${f.multiple} years of what they earn you now.${f.yours?` ${f.buyer} would rather own your songs than keep paying you for them.`:''}`,
   `Here's the catch. Once you sign, every play of those songs pays ${f.buyer}, not you, for good. Anything you release after today is still yours.${f.labelOwned?` We left out the ${plural(f.labelOwned,'release')} ${f.label||'your old label'} owns the masters to. Those were never yours to sell.`:''}`],
   deal('🎼 Catalogue offer',`${f.buyer} offers ${M(f.price)}`,`Sell, push for more, or keep it${by}`),
   {sell:"Good. I'll have the papers ready at the label. You'll need to sign them in person.",push:"Twenty percent more? I'll take it upstairs, but don't count on a yes.",keep:"That's your right. Just know the offer won't be on the table forever."}));
  case 'catalogue-raised':return out(tell(rep,[`Upstairs agreed to ${M(f.price)}. I'm honestly a little surprised.`,`The signing is at ${f.at}, ${f.when}. Please come, because I went out on a limb for this.`],
   deal('📈 They said yes',`${f.buyer} raises its offer to ${M(f.price)}`,'The signing is booked')));
  case 'catalogue-walked':return out(tell(rep,[`Upstairs said no. They think ${M(f.price)} was already generous, so they're buying somebody else's catalogue instead.`,['me',"So that's it?"],'For now. Ask again in six months, and we\'ll take another look.'],
   deal('🚪 They walked','No sale','You keep your songs')));
  case 'catalogue-lapsed':return out(tell(k.staff('manager'),[`${f.buyer} waited a week for your answer about the catalogue, then took the offer back.`,"If you still want to sell, we'll have to start again, and it'll be a few months before they look at it."],
   deal('🎼 Offer withdrawn',`${f.buyer} moved on`,'You keep your songs')));
  case 'catalogue-sold':return out(tell(k.staff('lawyer'),[`It's signed. ${M(f.price)} is in your account.`,
   `From today, ${f.buyer} owns ${f.count===1?'one of your releases':`${f.count} of your releases`}.${f.top?` The next time "${f.top}" plays on the radio, the money goes to them.`:''}`,
   ['me','It feels strange. I wrote those songs.'],
   "You still wrote them, and your name stays on every one. You just don't own what they earn anymore. You're very rich instead."],
   deal('✍️ Catalogue sold',title(`${me} sells catalogue to ${f.buyer} for ${short(f.price)}`),`+${M(f.price)} · those releases stop paying you`)));
  case 'catalogue-noshow':return out(tell(rep,[`We sat in the boardroom at ${f.at} for an hour with a pen and a contract.`,`${f.buyer} has pulled the offer, and nobody here is in a hurry to make another one.`],
   deal('🎼 Deal off','You missed the signing',join('No sale, and no new offer for a year',lost()))));

  // ---- the Hall of Fame ----
  case 'hof-ask':{
   const since=[f.plaques?plural(f.plaques,'plaque'):'',f.awards?plural(f.awards,'award'):''].filter(Boolean).join(' and ');
   const hit=f.hit&&f.peak?` "${f.hit}" went all the way to number ${f.peak}.`:'';
   return out(tell(CHAIR,[
    `Hello, ${me}. My name is Ruth Okonjo-Hale, and I chair the Poppywood Music Hall of Fame.`,
    'Every year, two hundred songwriters, critics and artists vote on who goes in. This year, your name came out on top.',
    ['me','Me? I thought the Hall of Fame was for people who had retired.'],
    `You need ten years in music, and you've just passed it.${f.first?` You put out "${f.first}" in ${f.firstYear}.`:''}${since?` Since then you've earned ${since}.`:''}${hit}`,
    `The induction is at ${f.hall} in Poppywood. Before you speak, someone stands up and tells the room why you belong there, and you get to choose who.${f.friend?` A lot of artists ask a friend. I hear you and ${f.friend.name} are close.`:''}`],
    deal('🏛️ Hall of Fame',`${me}, Class of ${f.year}`,`Choose who inducts you${by}`),
    {friend:"A friend at the microphone. That's always the best speech of the night.",legend:f.legend?`I'll call ${f.legend.name}'s people tonight. I don't think they'll say no.`:"Leave it with me. I'll find someone who deserves to stand up there.",decline:"I'll tell the committee. I'm not sure anyone has ever said no before."}));
  }
  case 'hof-done':{
   const who=f.inductor?.id?them(f.inductor,'inducting you'):{name:f.inductor?.name&&f.inductor.name!=='the committee chair'?f.inductor.name:CHAIR.name,tag:f.inductor?.id?'inducting you':CHAIR.tag,grade:'C'};
   const wall=f.plaques?`Tonight there are ${plural(f.plaques,'plaque')} with that name on them`:'Tonight that name is on the wall of this hall';
   return out(tell(who,[
    f.first?`${f.years>=10?'Ten':upper(String(f.years))} years ago, ${me} put out a song called "${f.first}", and hardly anybody heard it.`:`${me} started with nothing but a voice and a lot of nerve.`,
    `${wall}${f.hit&&f.peak?`, and "${f.hit}" got all the way to number ${f.peak}`:''}. Some people get lucky once. ${me} kept doing it, year after year.`,
    `So it is my honour to welcome ${me} into the Poppywood Music Hall of Fame.`,
    ['me',"I don't know how to follow that. Thank you, all of you. I'm going to try to deserve it."]],
    deal('🏛️ Inducted',title(`${me} enters the Hall of Fame`),join(got(),f.streams&&f.hit?`"${f.hit}" is streaming again`:''))));
  }
  case 'hof-missed':return out(tell(CHAIR,[`The whole room waited, and ${f.inductor?.name&&f.inductor.name!=='the committee chair'?f.inductor.name:'our chair'} stood on that stage with a speech in hand.`,"In the end we played a video on the big screen and moved on to the next inductee. The committee won't vote on your name again for a long time."],
   deal('🏛️ Empty chair',title(`${me} no-shows own Hall of Fame induction`),lost())));

  // ---- the exhibit ----
  case 'exhibit-ask':return out(tell(CURATOR,[
   `Hi, ${me}. I'm Theo Marchetti, and I put together the exhibitions at ${f.hall} in Poppywood.`,
   `For the next six months, we'd like to give our east wing to you: a whole exhibit about your career,${f.first?` from "${f.first}" to now`:' from the start to now'}. We'd call it ${f.title}.`,
   ['me','What would people actually look at?'],
   `That's where I need you. Every exhibit has one thing people see first when they walk in. It could be the notebook you wrote your lyrics in, ${f.outfitDesc}, or your very first demo playing on headphones. Which one is the heart of your story?`],
   deal('🖼️ Exhibit',f.title,`Choose the centrepiece${by}`),
   {notebook:'The handwriting and the crossed-out lines. People love seeing where a song started.',outfit:'People will queue to stand next to it. Good choice.',demo:"Headphones on, eyes closed. It'll be the quietest room in the building.",no:'I understand. Some people would rather keep the past to themselves.'}));
  case 'exhibit-open':{
   const piece={notebook:f.first?`Most of them stopped at your notebook and read the crossed-out lines of "${f.first}" like it was a letter.`:'Most of them stopped at your notebook and read every crossed-out line like it was a letter.',
    outfit:`There was a queue all day to take a photo next to ${f.outfitDesc}.`,
    demo:'The demo room was silent all day. People came out of it wiping their eyes.'}[f.piece]||'People stayed for hours.';
   const reply=f.piece==='outfit'?[['me','I still can\'t believe people queued to stand next to an outfit.'],"It isn't the outfit. It's the night it stands for, and everyone in that queue remembers where they were."]
    :[['me',"I didn't think anyone would care that much about the early stuff."],"People don't come for the hits. They can hear those anywhere. They come to see how you got there."];
   return out(tell(CURATOR,[`${f.visitors} people came through on the first weekend.`,piece,...reply],
    deal('🖼️ Exhibit open',title(`${f.title} opens at the Grand Hall`),got())));
  }
  case 'exhibit-missed':return out(tell(CURATOR,[`Four hundred guests came to the opening of ${f.title}, and the person it was about never arrived.`,"We've cancelled the run. We can't keep a show open about someone who won't come to it."],
   deal('🖼️ No-show',title(`${me} skips own exhibit opening`),lost())));

  // ---- investments ----
  case 'stake-offer':return out(tell(BUSINESS,[`Good news about ${f.name}. ${f.win}`,`${upper(f.buyer)} is offering ${M(f.offer)} for your stake. You paid ${M(f.paid)} for it, ${plural(f.weeks,'week')} ago.`,['me','Should I take it?'],
   `If you sell, the money is yours today. If you hold on, ${f.name} could be worth a lot more in six months, or a lot less. I can't promise either.`],
   deal('📈 Your stake',`${upper(f.buyer)} offers ${M(f.offer)} for your ${f.name} stake`,`Sell or hold${by}`),
   {sell:"Done. I'll have the money in your account tonight.",hold:"Then we wait. I'll call you the moment there's news."}));
  case 'stake-auto':return out(tell(BUSINESS,[`You never got back to me about ${f.name}, and ${f.buyer} wanted an answer, so I sold your stake for ${M(f.offer)}.`,"It's in your account. That's what you pay me for."],
   deal('💰 Sold for you',`Your ${f.name} stake: ${M(f.offer)}`,`+${M(f.offer)} · you paid ${M(f.paid)}`)));
  case 'stake-flat':return out(tell(BUSINESS,[`${f.name} never really took off, so the founders are buying back every investor's stake.`,`You get ${M(f.payout)} back. You paid ${M(f.paid)}.`,['me','So I basically broke even?'],
   f.payout>=f.paid?"A little better than even. It's not exciting, but you didn't lose a cent.":"A little under even. It's not exciting, but it could have been much worse."],
   deal('🤝 Bought back',`${f.name} returns your money`,`+${M(f.payout)} · you paid ${M(f.paid)}`)));
  case 'stake-sour':return out(tell(BUSINESS,[f.sour,`What was left of your stake sold for ${M(f.payout)}. You paid ${M(f.paid)}.`,['me','That hurts.'],'It does. Not every company makes it, and this one only half made it.'],
   deal('📉 Sold at a loss',`Your ${f.name} stake: ${M(f.payout)}`,`+${M(f.payout)} · you paid ${M(f.paid)}`)));
  case 'stake-bust':return out(tell(BUSINESS,[f.bust,`Your ${M(f.paid)} is gone. I'm sorry.`,['me','All of it?'],"All of it. That's the risk with young companies. The next one could pay for this one."],
   deal('💥 Gone bust',title(`${f.name} collapses`),`Your ${M(f.paid)} stake is worth nothing`)));
  case 'stake-ipo':return out(tell(BUSINESS,[`You held on to ${f.name}, and it paid off. The company is worth far more than when ${f.buyer} made its offer.`,`Your stake just sold for ${M(f.payout)}.`,['me',`How much more than ${f.buyer} offered?`],
   `${M(Math.max(0,f.payout-f.offer))} more. The next time you ask me whether to hold, remind me of this.`],
   deal('🚀 Held and won',`Your ${f.name} stake sells for ${M(f.payout)}`,`+${M(f.payout)} · you paid ${M(f.paid)}`)));
  case 'stake-settled':return out(tell(BUSINESS,[`You held on to ${f.name}, and it didn't grow the way we hoped. It's worth about what ${f.buyer} offered, maybe a little less.`,`I sold your stake for ${M(f.payout)}. You still made money on it.`],
   deal('⏳ Held',`Your ${f.name} stake sells for ${M(f.payout)}`,`+${M(f.payout)} · you paid ${M(f.paid)}`)));
  case 'stake-crash':return out(tell(BUSINESS,[`I have bad news about ${f.name}. After ${f.buyer} walked away, ${f.name} started losing money every month.`,`Your stake sold for ${M(f.payout)}. ${upper(f.buyer)} had offered ${M(f.offer)}.`,['me','I should have sold.'],"Maybe. Nobody knew. That's why it's called a risk."],
   deal('📉 Held and lost',`Your ${f.name} stake sells for ${M(f.payout)}`,`+${M(f.payout)} · the offer was ${M(f.offer)}`)));
 }
 return null;
}
