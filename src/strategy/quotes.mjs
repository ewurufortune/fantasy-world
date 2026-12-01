// Things the player said in public. Later weeks quote them back in the tabloid and the feed.
const firstSentence=text=>{const s=String(text).trim(),m=s.match(/^.*?[.!?](?=\s|$)/);const out=(m?m[0]:s).trim();return out.length>110?out.slice(0,107).trimEnd()+'…':out;};
export function quotable(card){
 if(card?.category==='Industry rivalry')return {kind:'rival',about:card.speakerName||null};
 if(card?.location==='podcast')return {kind:'podcast',about:card.speakerName||null};
 return null;
}
export function recordQuote(s,{id,text,kind,about=null,place=null}){
 if(!text||!kind)return null;
 s.quotes??=[];if(s.quotes.some(q=>q.id===id))return null;
 const quote={id:String(id),day:s.day,text:firstSentence(text),kind,about,place,posted:false};
 s.quotes=[...s.quotes,quote].slice(-40);return quote;
}
export function quoteSetting(q,player){
 if(q.kind==='podcast')return `on a podcast${q.about?` with ${q.about}`:''}`;
 if(q.kind==='rival')return q.about?`straight to ${q.about}'s face`:'backstage';
 if(q.kind==='award')return q.place?`while accepting ${q.place}`:'on stage';
 if(q.kind==='show')return q.place?`backstage before the show at ${q.place}`:'backstage';
 return 'in public';
}
