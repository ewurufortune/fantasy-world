// The look of each place's screen: colours, and what its sections are called.
// Core places (Poppywood's eleven) each have their own; a city's own landmarks borrow the look that fits them best.
export type PlaceTheme={
 dark:boolean;
 hero:[string,string,...string[]];// the header's gradient, top to bottom
 bg:string;// the screen behind the cards
 card:string;cardEdge:string;// action tiles
 ink:string;soft:string;// text on the screen, secondary text
 accent:string;accentInk:string;// the place's colour, and text drawn on it
 tagline:string;// one line under the name
 actionsTitle:string;// what the "things to do" grid is called here
 peopleTitle:string;// what the people here are called
};

const T=(t:PlaceTheme)=>t;
export const THEMES:Record<string,PlaceTheme>={
 club:T({dark:true,hero:['#2a0838','#5c0f6e','#13041c'],bg:'#13041c',card:'#22102e',cardEdge:'#6c2a85',ink:'#fbe9ff',soft:'#c79bd6',accent:'#ff3fd8',accentInk:'#1a0322',tagline:'Velvet ropes, bass you feel in your chest.',actionsTitle:'On the floor tonight',peopleTitle:'In the VIP'}),
 studio:T({dark:true,hero:['#061a33','#0e3d6e','#08111f'],bg:'#08111f',card:'#0f2238',cardEdge:'#2a5c8f',ink:'#e6f2ff',soft:'#8fb3d9',accent:'#38b6ff',accentInk:'#03192b',tagline:'Red light on. Make something that lasts.',actionsTitle:'In the booth',peopleTitle:'In the session'}),
 arena:T({dark:true,hero:['#1d0b45','#4d1fa8','#0d0622'],bg:'#0d0622',card:'#1b1238',cardEdge:'#5a3cb0',ink:'#efe8ff',soft:'#a897d8',accent:'#ffd23f',accentInk:'#2a1a00',tagline:'Twenty thousand seats. One spotlight.',actionsTitle:'Take the stage',peopleTitle:'Backstage'}),
 label:T({dark:false,hero:['#ff8fc0','#e2558f','#a4245e'],bg:'#fff3f8',card:'#ffffff',cardEdge:'#f4c1d6',ink:'#4a1530',soft:'#9a5a78',accent:'#e2558f',accentInk:'#ffffff',tagline:'The lobby where careers get signed.',actionsTitle:'Around the label',peopleTitle:'In the lobby'}),
 events:T({dark:true,hero:['#3a0a0e','#8c1520','#1c0507'],bg:'#1c0507',card:'#2c0d10',cardEdge:'#a8862f',ink:'#fff4dc',soft:'#d9b98a',accent:'#f2c14e',accentInk:'#2b1800',tagline:'Flashbulbs, gowns and the red carpet.',actionsTitle:'Tonight’s program',peopleTitle:'On the carpet'}),
 backlot:T({dark:false,hero:['#ffb35c','#e0722f','#8a3a0c'],bg:'#fff6ec',card:'#ffffff',cardEdge:'#f2c9a1',ink:'#40210b',soft:'#9a6a45',accent:'#e0722f',accentInk:'#ffffff',tagline:'Quiet on set. Rolling… and action.',actionsTitle:'Call sheet',peopleTitle:'On set'}),
 yacht:T({dark:false,hero:['#7fe3ef','#1aa6b7','#0a5a6e'],bg:'#effbfc',card:'#ffffff',cardEdge:'#b4e3ea',ink:'#0b3640',soft:'#4c8794',accent:'#1aa6b7',accentInk:'#ffffff',tagline:'Champagne on the deck, the coast going gold.',actionsTitle:'On deck',peopleTitle:'On board'}),
 jet:T({dark:true,hero:['#0d1b3d','#2c4a85','#0a1226'],bg:'#0a1226',card:'#141f3a',cardEdge:'#3e5a96',ink:'#e8eeff',soft:'#9aa9cf',accent:'#ffb648',accentInk:'#241400',tagline:'Wheels up whenever you say so.',actionsTitle:'In the cabin',peopleTitle:'Flying with you'}),
 police:T({dark:true,hero:['#0b1a3f','#1f3c8a','#3a0b14'],bg:'#0a1124',card:'#131d38',cardEdge:'#34509a',ink:'#e8eeff',soft:'#97a7d1',accent:'#ff4d5e',accentInk:'#ffffff',tagline:'Flashing lights and a front desk sergeant.',actionsTitle:'At the precinct',peopleTitle:'In the station'}),
 court:T({dark:false,hero:['#c9a27a','#8a6a4a','#4a3420'],bg:'#f8f2ea',card:'#fffdf9',cardEdge:'#e2d1bb',ink:'#3a2a1a',soft:'#8a7058',accent:'#8a6a4a',accentInk:'#ffffff',tagline:'All rise. The cameras are waiting outside.',actionsTitle:'On the docket',peopleTitle:'In the gallery'}),
 wellness:T({dark:false,hero:['#cfe7d6','#5f9e7f','#2f5a44'],bg:'#f3f8f3',card:'#ffffff',cardEdge:'#cfe2d4',ink:'#1f3a2c',soft:'#5f7f6c',accent:'#5f9e7f',accentInk:'#ffffff',tagline:'Up the canyon road, under the linden. Nobody takes photos here.',actionsTitle:'Today at the Linden',peopleTitle:'Staff on today'}),
 lantern:T({dark:true,hero:['#3a1a0c','#8a3d16','#1a0c06'],bg:'#1a0f0a',card:'#2a1a12',cardEdge:'#8a4a24',ink:'#fff1e0',soft:'#d9a87e',accent:'#ff9a3c',accentInk:'#2a1200',tagline:'Eighty mismatched chairs and a paper lantern over the mic.',actionsTitle:'On the sign-up sheet',peopleTitle:'In the chairs tonight'}),
 home:T({dark:false,hero:['#9fe0b5','#3fa36b','#1e5e3b'],bg:'#f1faf4',card:'#ffffff',cardEdge:'#bfe3cc',ink:'#173b27',soft:'#5d8a70',accent:'#3fa36b',accentInk:'#ffffff',tagline:'Shoes off. Your space, your rules.',actionsTitle:'At home',peopleTitle:'Over at yours'}),
};

// A city's own landmark takes the closest core look, recoloured with its own colour.
const LANDMARK_LOOK:Record<string,string>={
 musicshow:'studio',radio:'studio',karaoke:'club',anime:'backlot',academy:'label',
 westend:'events',broadway:'events',opera:'events',apollo:'arena',shrine:'club',baile:'club',
 pier:'yacht',beach:'yacht',copacabana:'yacht',piedmont:'home',ponce:'label',eiffel:'events',
};
export function themeFor(p:any):PlaceTheme{
 if(THEMES[p?.id])return THEMES[p.id];
 const base=THEMES[LANDMARK_LOOK[p?.id]]||THEMES.label,c=p?.color;
 // Streamer Life: a city's own place is somewhere you stream from, whatever core look it borrows.
 return {...base,actionsTitle:'Go live here',peopleTitle:'Around you',tagline:'',...(c?{accent:c,cardEdge:base.dark?c+'99':c+'55',hero:base.dark?[shade(c,-.55),shade(c,-.15),base.bg]:[shade(c,.35),c,shade(c,-.45)]}:{})};
}
/** Lightens (+) or darkens (−) a #rrggbb colour. */
export function shade(hex:string,k:number){
 const n=parseInt(hex.slice(1,7),16);if(Number.isNaN(n))return hex;
 const f=(v:number)=>Math.round(k<0?v*(1+k):v+(255-v)*k);
 return '#'+[n>>16&255,n>>8&255,n&255].map(f).map(v=>v.toString(16).padStart(2,'0')).join('');
}

export const STAT_NAME:Record<string,string>={fame:'Fame',celebrity:'Celebrity',starQuality:'Star quality'};
export const STAT_COLOR:Record<string,string>={fame:'#ff8a3d',celebrity:'#ff4fa3',starQuality:'#a46bff'};
