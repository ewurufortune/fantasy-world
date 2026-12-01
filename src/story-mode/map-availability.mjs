import {STORY_QUESTS,questUnlocked} from './engine.mjs';
export function mapQuests(game,replays=false){return STORY_QUESTS.filter(q=>{const p=game.progress[q.id];const done=p?.status==='completed'||p?.completions>0;if(p?.status==='active'&&!done)return true;return questUnlocked(game,q)&&(replays?done:!done);});}

export function allStoriesComplete(game){return STORY_QUESTS.length>0&&STORY_QUESTS.every(q=>game.progress[q.id]?.status==='completed'||game.progress[q.id]?.completions>0);}
