// Keep the original values intact so switching play styles is lossless.
export const SIMPLE_TACTICS = new Set(['meet','fraternize','recruit','community','fundraise','press','concert','boycott','noncooperation','protest','harass','train','rest','hide','leave','travel']);
export const simpleMode = s => s?.playMode === 'simple';
export function setPlayMode(s, mode) {
 s.playMode = mode === 'complex' ? 'complex' : 'simple';
 for (const e of [...s.groups,...s.characters]) e.supportMode = s.playMode;
 return s;
}
export function supportBalance(e) {
 const mean = side => ['legitimacy','ideology','financial'].reduce((n,k)=>n+(Number(e[side]?.[k])||0),0)/3;
 return Math.max(0,Math.min(100,50+(mean('movement')-mean('regime'))/2));
}
export function simpleAllegiance(e, support) {
 if(e.enthusiasm<=e.fear)return e.side;
 if(support>=60)return 'movement';
 if(support<=40)return 'regime';
 return 'neutral';
}
const descriptions={
 meet:'Talk privately to bring someone closer to your side.',fraternize:'Spend time with a group to win their support.',recruit:'Ask someone to join your circle.',community:'Do a favor to win support and help people feel more confident.',press:'Speak up publicly to win support.',concert:'Spread awareness and bring more people to your side.',boycott:'Put pressure on a group to weaken the establishment’s hold.',noncooperation:'Cut ties to weaken the establishment’s hold.',protest:'Take a stand against the establishment.',harass:'Confront a celebrity and challenge their influence.'
};
export function tacticsForMode(s,tactics){return simpleMode(s)?tactics.filter(t=>SIMPLE_TACTICS.has(t.id)).map(t=>descriptions[t.id]?{...t,desc:descriptions[t.id],effect:descriptions[t.id]}:t):tactics;}
