// The look of each place's screen: colours, and what its sections are called.
// The shared places each have their own; the Realms' own places take the parchment or torch-lit look in their colour.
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
// Fantasy World: every place is parchment and leather with gold trim (the Realms' look, vice/theme.ts), lit by day or
// by torch. PARCHMENT is a hall or a green in daylight; TORCH is a castle, cave or cabaret at night.
const PARCHMENT={dark:false,bg:'#EFE5CF',card:'#FBF5E6',cardEdge:'#CDBB95',ink:'#24180F',soft:'#6B5A45',accentInk:'#FFFFFF'};
const TORCH={dark:true,bg:'#1A120C',card:'#2A1D14',cardEdge:'#6B4A2A',ink:'#F6E7C1',soft:'#C9A87E',accentInk:'#2A1606'};
const look=(base:typeof PARCHMENT|typeof TORCH,accent:string,hero:[string,string,string],tagline:string,actionsTitle:string,peopleTitle:string)=>
 T({...base,accent,hero,tagline,actionsTitle,peopleTitle});
export const THEMES:Record<string,PlaceTheme>={
 // The shared places every save has.
 club:look(TORCH,'#E0A442',['#3a1a0c','#7a3d16','#1A120C'],'Dandelion’s cabaret in Novigrad: Priscilla on stage, wine and song till dawn.','Deeds tonight','At the tables'),
 events:look(PARCHMENT,'#A8261C',['#c9a27a','#8c1520','#3a0a0e'],'Pavilions, pennants and the lists outside the Mud Gate.','In the lists','In the stands'),
 yacht:look(PARCHMENT,'#2D6F8A',['#9fd0da','#2D6F8A','#0f3442'],'Círdan’s harbour at the Grey Havens, the sea going gold at dusk.','On deck','On board'),
 police:look(TORCH,'#D9A93A',['#3a2a0c','#7a5a16','#1A120C'],'Torches, gold cloaks and a watch sergeant at the gate.','At the barracks','In the barracks'),
 court:look(PARCHMENT,'#8a6a4a',['#c9a27a','#8a6a4a','#4a3420'],'All rise for the Hand. The whole court is listening.','Before the council','In the gallery'),
 home:look(PARCHMENT,'#3F7A3A',['#b8d49a','#3F7A3A','#1e3d1b'],'A low room over the yard at The Prancing Pony. Boots off, sword on the hook.','In your room','Visiting you'),
 // Template places no Fantasy World map shows, kept in the same look so nothing streamer-coloured can leak through.
 studio:look(TORCH,'#E0A442',['#3a1a0c','#7a3d16','#1A120C'],'Candles lit. Write something the bards will keep.','At the desk','With you'),
 arena:look(PARCHMENT,'#A8261C',['#c9a27a','#8c1520','#3a0a0e'],'Banners on every pole. One champion.','Take the field','In the pavilions'),
 label:look(PARCHMENT,'#2D4F94',['#c9b48a','#2D4F94','#1E3770'],'','Deeds here','Around you'),
 backlot:look(PARCHMENT,'#9A6A12',['#e0c98a','#9A6A12','#4a3208'],'','Deeds here','Around you'),
 jet:look(TORCH,'#E0A442',['#1a2238','#2c3a5e','#1A120C'],'','Deeds here','Around you'),
 wellness:look(PARCHMENT,'#3F7A3A',['#cfe7d6','#5f9e7f','#2f5a44'],'','Deeds here','Around you'),
 lantern:look(TORCH,'#E0A442',['#3a1a0c','#8a3d16','#1a0c06'],'','Deeds here','Around you'),
};

// The Realms' own places (Bree, Winterfell, Rivendell…) take the parchment look in their own colour; the dark ones
// (Mount Doom, Castle Black, Kaer Morhen, the Lantern Waste) are torch-lit.
const TORCHLIT=new Set(['mountdoom','castleblack','kaermorhen','lanternwaste']);
export function themeFor(p:any):PlaceTheme{
 if(THEMES[p?.id])return THEMES[p.id];
 const dark=TORCHLIT.has(p?.id),c=p?.color||'#9A6A12';
 const accent=dark?shade(c,.25):shade(c,-.3);
 return {...(dark?TORCH:PARCHMENT),accent,accentInk:dark?'#1A120C':'#FFFFFF',tagline:'',actionsTitle:'Deeds here',peopleTitle:'Around you',
  hero:dark?[shade(c,-.55),shade(c,-.15),TORCH.bg]:[shade(c,.35),c,shade(c,-.45)]};
}
/** Lightens (+) or darkens (−) a #rrggbb colour. */
export function shade(hex:string,k:number){
 const n=parseInt(hex.slice(1,7),16);if(Number.isNaN(n))return hex;
 const f=(v:number)=>Math.round(k<0?v*(1+k):v+(255-v)*k);
 return '#'+[n>>16&255,n>>8&255,n&255].map(f).map(v=>v.toString(16).padStart(2,'0')).join('');
}

export const STAT_NAME:Record<string,string>={fame:'Renown',celebrity:'Patronage',starQuality:'Gracefulness'};
export const STAT_COLOR:Record<string,string>={fame:'#B5651D',celebrity:'#A8261C',starQuality:'#2D4F94'};
