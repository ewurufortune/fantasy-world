// IMDb poster templates: pre-made arrangements whose figure slots take whoever is in the film. A template only says
// where people stand, how big, which pose, which way they face and how they're lit; the cast fills it at render time
// (roster actors from the baked pose bank, you from your own character). Templates are drawn, not images, so the
// bank costs no memory until a poster shows, and then only the cut-outs it uses.
//
// Units: a poster is 100 wide and 148 tall. A slot's (x, y) is where the figure's feet meet, centre-bottom; h is
// the figure's height. Figures taller than the poster get cropped, which is how close-ups are framed.

/** Poses in the bank: the Rive story action and when (ms after it starts) the pose is fully struck. */
export const POSES={
 hips:{action:39,hold:420},   // hands on hips
 hip:{action:38,hold:420},    // one hand on hip
 flirty:{action:19,hold:700}, // flirty pose
 think:{action:41,hold:600},  // thinking, hand to chin
};
/** Width ÷ height of a pose cut-out (scripts/build-cast-poses.mjs crops 480 × 940 of the rig). */
export const FIGURE_ASPECT=480/940;
export const POSTER_W=100,POSTER_H=148;

// who: which cast member (0 is the lead). tone: 'full', 'shade' (in shadow) or 'silhouette'.
const S=(who,x,y,h,pose,{flip=false,tone='full'}={})=>({who,x,y,h,pose,flip,tone});

export const TEMPLATES={
 // One lead, hands on hips, in front of a glow: the default star vehicle.
 hero:{cast:1,deco:'glow',title:'bottom',tagline:true,slots:[S(0,50,150,128,'hips')]},
 // Two leads turned toward each other.
 duo:{cast:2,deco:'glow',title:'bottom',tagline:true,slots:[S(0,33,150,116,'hip'),S(1,67,150,116,'flirty',{flip:true})]},
 // The lead out front, two co-stars behind in shadow: the blockbuster.
 trio:{cast:3,deco:'burst',title:'bottom',credits:true,slots:[S(1,22,138,98,'hip',{tone:'shade'}),S(2,78,138,98,'think',{flip:true,tone:'shade'}),S(0,50,152,124,'hips')]},
 // Everyone in a row under a big title: comedies and ensembles.
 lineup:{cast:3,deco:'floor',title:'top',credits:true,slots:[S(1,22,146,90,'flirty'),S(2,78,146,90,'hip',{flip:true}),S(0,50,148,98,'hips')]},
 // Two halves of a diagonal, one person on each side, facing off.
 versus:{cast:2,deco:'split',title:'middle',slots:[S(0,27,150,104,'hips'),S(1,73,150,104,'hips',{flip:true})]},
 // A small figure caught in a cone of light, the title big above.
 spotlight:{cast:1,deco:'cone',title:'top',slots:[S(0,50,140,84,'think')]},
 // A tall silhouette against blinds.
 noir:{cast:1,deco:'blinds',title:'left',slots:[S(0,64,176,170,'hip',{tone:'silhouette'})]},
 // A close-up, cropped at the chest, for festival dramas.
 portrait:{cast:1,deco:'laurels',title:'bottom',slots:[S(0,50,250,232,'think',{tone:'shade'})]},
 // The same person three times in three poses: your tour documentaries.
 tour:{cast:1,deco:'stage',title:'bottom',tagline:true,slots:[S(0,22,128,86,'think',{tone:'shade'}),S(0,78,128,86,'flirty',{flip:true,tone:'shade'}),S(0,50,148,118,'hips')]},
};

// Which templates suit each genre, best first. Every list ends with templates that need only one person.
const BY_GENRE={
 Action:['trio','versus','hero'],Thriller:['noir','versus','spotlight'],Horror:['noir','spotlight'],Romance:['duo','hero','portrait'],
 Comedy:['lineup','duo','hero'],Drama:['portrait','duo','hero'],'Sci-Fi':['trio','spotlight','versus'],Adventure:['lineup','trio','hero'],
 Fantasy:['trio','spotlight','hero'],Crime:['noir','versus','lineup','spotlight'],Documentary:['tour','spotlight','portrait','hero'],
};
const FALLBACK=['hero','duo','trio','lineup','spotlight'];

const hash=key=>{let h=2166136261;const t=String(key);for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};

/**
 * The template for a title, given how many of its cast can be drawn. The same title always gets the same template
 * (until its drawable cast changes), and your own documentaries always get one that features you.
 * @param {{id:string,genre?:string,mine?:boolean}} title
 * @param {number} people how many cast members have art
 */
export function templateFor(title,people){
 if(people<1)return null;
 const list=(title.mine?['tour','spotlight','hero','portrait']:BY_GENRE[title.genre]||FALLBACK).filter(n=>TEMPLATES[n].cast<=people);
 const pool=list.length?list:['hero'];
 // Favour the genre's first pick, but let about a third of titles use the others so a row doesn't repeat.
 const r=hash(`poster|${title.id}`)%100;
 return pool[r<62||pool.length===1?0:1+(r%(pool.length-1))];
}

/** Every figure a poster needs: {who, pose} pairs, so callers can load just those. */
export const figuresOf=name=>(TEMPLATES[name]?.slots||[]).map(s=>({who:s.who,pose:s.pose}));
