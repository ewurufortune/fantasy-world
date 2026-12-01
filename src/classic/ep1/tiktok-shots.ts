import type {Spot} from '../frames/Stage';
import type {TileShot} from '../places/tile-shots';

// The pictures on TikTok videos: illustrated templates in the same painted rooms and poses as the place action tiles,
// drawn with whoever posted the video (your look, or the artist's own look for other artists' videos).
// Each template is a TileShot (see places/tile-shots.ts for the fields) plus the text TikTok creators put on top.
//
// cat     what kind of TikTok it is (dance, lip-sync, GRWM…), so a caption, a campaign or a song picks the right kind.
// tier    0 anyone (a bedroom, a street, a cafe), 1 once you're known (a studio, a club), 2 stars (a jet, a yacht,
//         an arena). Your videos use the rooms your following has reached; other artists use their fame.
// overlay the sticker on the video: 'text' a white TikTok text box, 'pov' bold outlined words, 'duet' a split
//         screen with another creator, 'challenge' the hashtag challenge banner, 'effect' a branded AR filter,
//         'ad' the Sponsored label, 'snippet' the unreleased-song card, 'live' the LIVE badge.
//         {song} is the sound's name, {name} the poster's.
export type TikTokCat='dance'|'lipsync'|'studio'|'bts'|'grwm'|'vlog'|'fans'|'live'|'flex'|'food'|'skit'|'duet'|'tutorial'|'storytime'|'challenge'|'snippet'|'glam'|'ad';
export type Overlay={kind:'text'|'pov'|'duet'|'challenge'|'effect'|'ad'|'snippet'|'live';text?:string;top?:boolean};
export type TikTokShot={id:string;cat:TikTokCat;tier:0|1|2;shot:TileShot;overlay?:Overlay};

export const CAT_NAMES:Record<TikTokCat,string>={dance:'Dance trend',lipsync:'Lip-sync',studio:'Studio session',bts:'Behind the scenes',grwm:'GRWM',vlog:'Day in my life',
 fans:'Fan encounter',live:'Concert clip',flex:'Flex',food:'Food',skit:'Comedy skit',duet:'Duet',tutorial:'Tutorial',storytime:'Storytime',challenge:'Hashtag challenge',
 snippet:'Unreleased snippet',glam:'Red carpet',ad:'Sponsored'};

const at=(x:number,d=4.52,flip?:boolean):Spot=>({x,feet:Math.round(500+2304/d),scale:+(4.52/d).toFixed(3),...(flip?{flip}:{})});
const sing=(musicMode=1)=>({action:1,musicMode,talking:true});
const talk=(action=1)=>({action,talking:true});
const S=(id:string,cat:TikTokCat,tier:0|1|2,shot:TileShot,overlay?:Overlay):TikTokShot=>({id,cat,tier,shot,overlay});

export const TIKTOK_SHOTS:TikTokShot[]=[
 // ---- dance trends: the hook step, wherever you are
 S('dance-bedroom','dance',0,{room:'@home',pose:{action:33},spot:at(960,4.7),frame:'full'},{kind:'pov',text:'the {song} dance but make it my bedroom'}),
 S('dance-street','dance',0,{room:'street',pose:{action:35},spot:at(1100,4.8,true),frame:'full',people:[['film-0',820,6.8]]},{kind:'text',text:'did the {song} dance in public 😳'}),
 S('dance-rooftop','dance',1,{room:'rooftop',pose:{action:31},spot:at(900,4.9),frame:'full'}),
 S('dance-club','dance',1,{room:'velour-floor',pose:{action:34},spot:at(820),frame:'knees',people:[['cheer-0',560,6.8],['cheer-1',1150,7.2,true]]}),
 S('dance-yacht','dance',2,{room:'yacht-sundeck',pose:{action:32},spot:at(1000,5),frame:'full'},{kind:'pov',text:'golden hour + {song}'}),

 // ---- lip-sync: close up, mouthing the words
 S('lipsync-bedroom','lipsync',0,{room:'bedroom',pose:talk(19),spot:at(1100),frame:'chest'},{kind:'pov',text:'pov: {song} comes on'}),
 S('lipsync-car','lipsync',1,{room:'tourbus',pose:talk(1),seated:true,frame:'waist'},{kind:'text',text:'this part of {song} >>>'}),
 S('lipsync-jet','lipsync',2,{room:'jet-cabin',pose:talk(19),seated:true,frame:'waist'}),

 // ---- in the studio
 S('studio-booth','studio',1,{room:'recording',pose:sing(2),spot:{x:600,feet:772,scale:.53},hide:['Booth microphone'],front:['Booth partition — transparent square opening'],frame:'waist'},{kind:'text',text:'recording {song} at 3am'}),
 S('studio-guitar','studio',1,{room:'studio-live',pose:sing(7),spot:at(1000,4.6),frame:'knees'}),
 S('studio-home','studio',0,{room:'home-studio',pose:sing(8),spot:at(900,4.7),frame:'knees'},{kind:'text',text:'made this in my room'}),

 // ---- behind the scenes
 S('bts-video-set','bts',1,{room:'musicvideo',pose:{action:39},spot:at(960),frame:'knees',people:[['film-1',640,6.4]]},{kind:'text',text:'bts of the {song} video 🎬'}),
 S('bts-rehearsal','bts',1,{room:'rehearsal',pose:{action:32},spot:at(1100),frame:'full'},{kind:'text',text:'rehearsal day 4'}),
 S('bts-trailer','bts',1,{room:'backlot-trailer',pose:{action:46},spot:at(1150,4.6,true),frame:'full'}),
 S('bts-wings','bts',2,{room:'arena-wing',pose:{action:9},spot:at(700,4.8),frame:'knees'},{kind:'text',text:'5 minutes before i go on'}),

 // ---- get ready with me
 S('grwm-closet','grwm',0,{room:'home-closet',pose:{action:48},spot:at(960,5),frame:'knees'},{kind:'text',text:'grwm for the {song} release party'}),
 S('grwm-dressing','grwm',2,{room:'arena-dressing',pose:{action:46},spot:at(1000,5),frame:'full'},{kind:'text',text:'grwm: show night ✨'}),
 S('grwm-hotel','grwm',1,{room:'hotel',pose:{action:38},spot:at(900,4.8),frame:'knees'},{kind:'text',text:'grwm in a hotel room'}),

 // ---- day in my life
 S('vlog-cafe','vlog',0,{room:'cafe',pose:{action:46},spot:at(1250,5.2,true),frame:'waist'},{kind:'text',text:'day in my life as a singer ☕'}),
 S('vlog-market','vlog',0,{room:'landmark-market',pose:{action:24},spot:at(960,5),frame:'knees'},{kind:'text',text:'come to the market with me'}),
 S('vlog-park','vlog',0,{room:'landmark-park',pose:{action:14},spot:at(960,5),frame:'full'}),

 // ---- fans and the street
 S('fans-street','fans',1,{room:'street',pose:{action:46},spot:at(960,4.8),frame:'knees',people:[['film-0',700,6.4],['cheer-0',1250,6.8,true]]},{kind:'text',text:'a fan recognised me today 🥹'}),
 S('fans-stagedoor','fans',1,{room:'landmark-stagedoor',pose:{action:25},spot:at(960,5),frame:'full',people:[['film-1',680,6.6],['stand-2',1240,7,true]]},{kind:'text',text:'signing at the stage door'}),
 S('fans-clubdoor','fans',2,{room:'club-door',pose:{action:14},spot:at(1250,5.4),frame:'full',people:[['film-0',1000,6.9],['film-1',1490,6.9,true]]}),

 // ---- concert clips: filmed from the crowd
 S('live-crowd','live',1,{room:'concert',pose:sing(1),frame:'crowd'},{kind:'live'}),
 S('live-karaoke','live',0,{room:'landmark-karaoke',pose:sing(1),spot:at(960,4.8),frame:'knees'},{kind:'text',text:'karaoke night and i sang my own song'}),
 S('live-arena','live',2,{room:'concert',pose:{action:44,talking:true},frame:'knees'},{kind:'pov',text:'pov: you were there when {name} sang {song}'}),
 S('live-musicshow','live',1,{room:'landmark-musicshow',pose:sing(1),spot:at(960,4.8),frame:'full'}),

 // ---- flex
 S('flex-jet','flex',2,{room:'jet-stairs',pose:{action:43},spot:at(960,5),frame:'full'},{kind:'text',text:'tour mode ✈️'}),
 S('flex-pool','flex',2,{room:'home-pool',pose:{action:47},spot:at(960,5),frame:'full'}),
 S('flex-yacht','flex',2,{room:'yacht-bow',pose:{action:42},spot:at(960,5),frame:'full'},{kind:'text',text:'{song} paid for this btw'}),
 S('flex-vip','flex',1,{room:'velour-vip',pose:{action:47},spot:at(780),frame:'knees',people:[['cheer-1',530,7]]}),

 // ---- food
 S('food-kitchen','food',0,{room:'home-kitchen',pose:{action:26},spot:at(960,4.8),frame:'waist'},{kind:'text',text:'cooking while {song} plays 🍳'}),
 S('food-craft','food',1,{room:'backlot-craft',pose:{action:25},spot:at(1000,5.4),frame:'knees'},{kind:'text',text:'rating set snacks'}),
 S('food-gala','food',2,{room:'events-table',pose:{action:47},spot:at(1250,5,true),frame:'waist'},{kind:'text',text:'the dinner before the awards 🥂'}),

 // ---- comedy skits
 S('skit-facepalm','skit',0,{room:'livingroom',pose:{action:17},spot:at(960,4.8),frame:'knees'},{kind:'pov',text:'pov: your mum hears {song} for the first time'}),
 S('skit-label','skit',1,{room:'office',pose:{action:5},spot:at(1060),hide:['Visitor chair 1','Visitor chair 2'],frame:'knees'},{kind:'pov',text:'me explaining {song} to the label'}),
 S('skit-laugh','skit',0,{room:'cafe',pose:{action:10},seated:true,frame:'full'},{kind:'text',text:'i can\'t do this with a straight face 😭'}),

 // ---- duets: another creator on the left, the poster on the right
 S('duet-dance','duet',0,{room:'@home',pose:{action:33},spot:at(960,4.7),frame:'knees'},{kind:'duet'}),
 S('duet-react','duet',0,{room:'bedroom',pose:{action:16},spot:at(1100),frame:'chest'},{kind:'duet',text:'reacting to your {song} covers'}),

 // ---- tutorials
 S('tutorial-hook','tutorial',0,{room:'rehearsal',pose:{action:36},spot:at(960),frame:'full'},{kind:'text',text:'{song} dance tutorial: step 1'}),
 S('tutorial-vocal','tutorial',1,{room:'home-studio',pose:{action:41},spot:at(900,4.7),frame:'waist'},{kind:'text',text:'how i hit the high note in {song}'}),

 // ---- storytime: sitting down, talking to camera
 S('story-podcast','storytime',1,{room:'podcast',pose:talk(),seated:true,frame:'waist'},{kind:'text',text:'storytime: how i wrote {song}'}),
 S('story-bed','storytime',0,{room:'bedroom',pose:talk(22),spot:at(1000),frame:'chest'},{kind:'text',text:'storytime 🍵'}),
 S('story-couch','storytime',2,{room:'talkshow',pose:talk(4),seated:true,frame:'waist'}),

 // ---- hashtag challenges: the campaign banner, people joining in behind
 S('challenge-backlot','challenge',1,{room:'backlot-photo',pose:{action:33},spot:at(800,5),frame:'full',people:[['cheer-0',1250,7],['cheer-1',520,7.4]]},{kind:'challenge'}),
 S('challenge-street','challenge',0,{room:'street',pose:{action:31},spot:at(960,4.8),frame:'full',people:[['clap-0',700,6.8],['cheer-1',1250,7.2,true]]},{kind:'challenge'}),
 S('challenge-timessquare','challenge',2,{room:'landmark-timessquare',pose:{action:34},spot:at(960,5),frame:'full',people:[['cheer-0',650,7],['film-1',1300,7.2,true]]},{kind:'challenge'}),

 // ---- unreleased snippets
 S('snippet-studio','snippet',1,{room:'studio-lounge',pose:{action:24},spot:at(1180,4.8,true),frame:'waist'},{kind:'snippet'}),
 S('snippet-home','snippet',0,{room:'home-studio',pose:{action:41},spot:at(900,4.7),frame:'chest'},{kind:'snippet'}),

 // ---- red carpet and glam (stars)
 S('glam-carpet','glam',2,{room:'redcarpet',pose:{action:43},frame:'full'},{kind:'text',text:'tonight\'s look'}),
 S('glam-press','glam',2,{room:'events-press',pose:{action:48},spot:at(960,5.4),frame:'full'}),
 S('glam-afterparty','glam',2,{room:'events-afterparty',pose:{action:47},spot:at(560,5),frame:'knees',people:[['cheer-0',820,6.8]]}),

 // ---- paid campaigns: polished, with the Sponsored label (and a filter for Branded Effects)
 S('ad-soundstage','ad',1,{room:'backlot-soundstage',pose:{action:48},spot:at(1100,5.2,true),frame:'full',people:[['clap-0',820,6.8],['stand-2',600,7.2]]},{kind:'ad'}),
 S('ad-photo','ad',1,{room:'backlot-photo',pose:{action:39},spot:at(1330,5.6),frame:'full'},{kind:'ad'}),
 S('effect-bedroom','ad',0,{room:'bedroom',pose:{action:46},spot:at(1000),frame:'chest'},{kind:'effect'}),
 S('effect-street','ad',1,{room:'street',pose:{action:19},spot:at(960,4.8),frame:'waist'},{kind:'effect'}),
];
export const TIKTOK_SHOT=new Map(TIKTOK_SHOTS.map(s=>[s.id,s]));

// ---- choosing a template for a video ----
const ORGANIC:TikTokCat[]=['dance','lipsync','studio','bts','grwm','vlog','fans','live','flex','food','skit','tutorial','storytime','glam'];
/** What a campaign (by id or title) asks the picture to show. */
export function campaignKind(campaign?:string):'organic'|'collab'|'trending'|'challenge'|'effect'|'ad'|'feature'{
 const c=String(campaign||'').toLowerCase();
 if(c.startsWith('celebrity_')||c.startsWith('feature with'))return 'feature';
 if(c.includes('hashtag'))return 'challenge';
 if(c.includes('effect'))return 'effect';
 if(c.includes('spark')||c.includes('in-feed')||c.includes('in_feed'))return 'ad';
 if(c.includes('ugc')||c.includes('influencer'))return 'collab';
 if(c.includes('trending'))return 'trending';
 return 'organic';
}
/** The tier of rooms a following or fanbase has reached. */
export const tierFor=(n:number):0|1|2=>n>=1e6?2:n>=1e5?1:0;
/** Every template that fits a video: its campaign, whether the song is out yet, and the poster's tier. */
export function templatesFor(o:{campaign?:string;unreleased?:boolean;tier:number;npc?:boolean;fan?:boolean;cats?:TikTokCat[]}):TikTokShot[]{
 const kind=o.npc?'organic':campaignKind(o.campaign);
 // A kind of post you picked (a live, a haul, a storytime) shows its own kinds of picture on an organic post.
 if(kind==='organic'&&o.cats?.length){const own=TIKTOK_SHOTS.filter(s=>o.cats!.includes(s.cat)),reach=own.filter(s=>s.tier<=o.tier);if(own.length)return reach.length?reach:own;}
 const fit=(s:TikTokShot)=>{
  if(o.fan)return ['dance','lipsync','tutorial','skit','duet','challenge'].includes(s.cat)&&s.tier===0;
  if(kind==='effect')return s.overlay?.kind==='effect';
  if(kind==='ad')return s.overlay?.kind==='ad';
  if(kind==='feature')return s.cat==='duet';
  if(kind==='challenge')return s.cat==='challenge';
  if(o.unreleased)return s.cat==='snippet'||s.cat==='studio';
  if(kind==='collab')return ['duet','dance','tutorial','challenge'].includes(s.cat);
  if(kind==='trending')return ['dance','lipsync','challenge'].includes(s.cat);
  // Other artists don't post the player's skit about their label, or a "made this in my room" video once they're stars.
  return ORGANIC.includes(s.cat)&&(!o.npc||s.cat!=='skit'||s.tier>0);
 };
 const all=TIKTOK_SHOTS.filter(fit),reach=all.filter(s=>s.tier<=o.tier);
 // Stars mostly post from the rooms only stars have.
 const top=o.npc&&o.tier===2?reach.filter(s=>s.tier>=1):reach;
 return top.length?top:reach.length?reach:all.length?all:TIKTOK_SHOTS;
}
const hash=(key:string)=>{let h=2166136261;for(let i=0;i<key.length;i++){h^=key.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
/** The template for a video, the same one each time for its key. */
export function pickTemplate(key:string,o:Parameters<typeof templatesFor>[0]):TikTokShot{const list=templatesFor(o);return list[hash(key)%list.length];}
