import {t} from '../localization/index.mjs';
// Authored story inserts: these are fictional posts, never live social feeds.
export function resolveStorySocial(s,p,social){
 if(!social)return null;
 const person=key=>s.roster.find(c=>c.id===(key==='mentor'?s.mentorId:p.cast[key]||key));
 const words=text=>t(String(text||'')).replace(/\{(\w+)\}/g,(_,key)=>person(key)?.name||key);
 return {...social,context:words(social.context),posts:social.posts.map(post=>({...post,
  author:post.author?person(post.author):null,name:post.author?person(post.author)?.name:words(post.name),
  handle:post.handle||('@'+(post.author?person(post.author)?.name:post.name||'').toLowerCase().replace(/[^a-z0-9]/g,'')),
  text:words(post.text),photo:post.photo?{...post.photo,people:post.photo.people.map(person).filter(Boolean)}:null,
  comments:(post.comments||[]).map(c=>({...c,text:words(c.text)})),
 }))};
}
