export const STORY_THREADS=[
 {id:'fame',name:'Fame',intro:'Your first chances, and the people who can take them away.'},
 {id:'celebrity',name:'Celebrity',intro:'Who wants to be close to you—and what happens when others notice.'},
 {id:'craft',name:'Star Quality',intro:'Finding your own voice when being yourself feels risky.'},
 {id:'romance',name:'Romance',intro:'Choose someone to meet. Getting close can bring trouble closer too.'},
];
export const chapterThread=q=>q.thread||'fame';
export const chapterComplete=(s,id)=>s.progress[id]?.status==='completed'||s.progress[id]?.completions>0;
export const missingChapters=(s,q)=>(q.requires||[]).filter(id=>!chapterComplete(s,id));
