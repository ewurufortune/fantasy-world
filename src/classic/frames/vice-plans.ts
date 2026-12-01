import type {Beat} from './timing';
import type {LocationId} from '../../location-assets';
import type {Extra} from './Stage';
import type {Cast} from './plans';

// What plays after a Vice City action or opportunity. Nobody posts their jobs: a job is what a security camera
// caught; a deal, a tip or a debt is a thread on a burner phone; a bust or a big score is the local news; the
// nightlife (the club, the yacht, the parties) is the one part people do post. The small things stay plain: the
// result card on its own.
// Nobody is alone in a scene either. Each one is cast like a shot from a film: who is in it with you and what they do
// on each of your beats (cast: the person who brought you the job, the friend you're with, or the bouncer, the pilot,
// the man who takes the punch), the people around you (crowd: black silhouettes like the ones at the place entrances,
// and Vice City's people in colour, 'npc:<id>:hip|hips'), and the room it happens in when it isn't the place's main one.
// Crowd positions are across the picture (-1 its left edge, 1 its right) and metres from the camera (6 to 9 is behind you).
// Story actions: 1 idle, 2 nod, 6 point at someone, 7 point at something, 8 dismissive wave, 10 laugh, 11 angry,
// 12 sad, 14 wave hello, 16 applause, 17 facepalm, 19 flirty, 21 pleading, 22 whisper, 23 look around, 24 phone, 25 holding, 26 showing, 29 walk, 49 jab, 50 overhand,
// 51-52 taking a hit, 53 aim revolver, 54 shoot revolver (src/character.mjs).
type ViceSpec={kind:'cctv'|'texts'|'igStory'|'igPost'|'tiktok'|'news'|'tv'|'paparazzi'|'magazine'|'sketch';beats?:Beat[];
 title?:string;sub?:string;caption?:string;tag?:string;lines?:string[];comments?:string[];from?:string;variant?:string;heat?:number;photo?:boolean;
 backdrop?:LocationId;crowd?:Extra[];cast?:Cast};
type Scene={backdrop?:LocationId;crowd?:Extra[];cast?:Cast};

const cam=(title:string,sub:string,log:string,beats:Beat[],scene:Scene={}):ViceSpec=>({kind:'cctv',title,sub,lines:[log],beats,photo:false,...scene});
/** Someone in the scene with you: who, and their move on each of your beats. */
const cast=(who:string,actions:number[],more:Partial<Cast>={}):Cast=>({who,actions,...more});
/** A Vice City NPC in colour in the background. */
const npc=(id:string,across:number,d:number,flip?:boolean,pose:'hip'|'hips'='hip'):Extra=>[`npc:${id}:${pose}`,across,d,flip];
/** A black silhouette in the background: stand-0..4, clap-0/1, film-0/1 (filming on a phone), cheer-0/1. */
const sil=(who:string,across:number,d:number,flip?:boolean):Extra=>[who,across,d,flip];
// Crowds that come up again.
const DANCEFLOOR=[sil('cheer-0',-.86,6.4),sil('cheer-1',.86,6.8,true),sil('clap-0',-.5,8.2),sil('film-0',.52,8.5,true),sil('stand-2',.08,9)];
const PARTY=[sil('cheer-1',-.84,7),sil('clap-1',.84,7.4,true),sil('stand-3',-.46,8.8)];
const LINE=[sil('stand-1',-.86,7.4),sil('stand-3',-.62,8.8),sil('stand-0',.86,8.2,true)];
const PRESS=[sil('film-0',-.82,6.2),sil('film-1',.82,6.5,true),sil('stand-3',-.46,8.4),sil('stand-1',.5,8.8,true)];
const burner=(from:string,lines:string[]):ViceSpec=>({kind:'texts',from,lines});
const dance=(a:number,b:number):Beat[]=>[{action:a,seconds:2.8},{action:b,seconds:2.8}];
const NIGHT=['where is this??','the fit 🔥','clip it','invite me next time','ok living','the lights tho'];

export const VICE_MOVE_FRAMES:Record<string,ViceSpec|null>={
 'vc.home.count-cash':{kind:'igStory',beats:[{action:25,seconds:2},{action:26}],caption:'long week 💸',tag:'home',comments:['what do you DO','stack it up','send some my way','the rubber bands 😭'],backdrop:'home-kitchen',cast:cast('Ace Bougie',[25,10]),crowd:[npc('nino-brownlee',-.84,6.6,false,'hips')]},
 'vc.home.neighbourhood-party':{kind:'igStory',beats:dance(31,35),caption:'whole block came out tonight',tag:'the old neighbourhood',comments:['best party all year','the grill was going','thank you for this','who was on the speaker??'],backdrop:'gl-calleocho',cast:cast('Uncle Luc',[33,34]),crowd:[sil('cheer-0',-.86,6.6),sil('cheer-1',.86,7,true),sil('clap-0',-.42,8.4),sil('stand-2',.46,8.8,true)]},
 'vc.home.dinner-with':{kind:'igPost',beats:[{action:47}],caption:'dinner with {with}. family first',comments:['the table!!','you two 🥂','save me a plate','grown and booked'],backdrop:'home-kitchen',cast:cast('with',[47],{alt:'Duke Dennis'})},
 'vc.home.work-phone':burner('Burner',['them: you still owe me for last month','me: friday','them: friday friday or friday next week','me: friday friday']),
 'vc.home.dress-up':{kind:'igPost',beats:[{action:48}],caption:'no socks. never socks',comments:['the suit 😮‍💨','pastel king','where is that from','dressed like money'],cast:cast('Manny Riviera',[16])},
 'vc.home.sleep-it-off':null,
 'vc.club.neon-entrance':{kind:'igStory',beats:[{action:29,seconds:1.6},{action:43}],caption:'pulled up 🌴',tag:'{venue}',comments:NIGHT,backdrop:'club-door',crowd:[...PRESS,npc('steve-rubel',.7,6.2,true,'hips')]},
 'vc.club.velvet-rope':{kind:'igStory',beats:[{action:22,seconds:1.6},{action:14}],caption:'they know me here',tag:'{venue}',comments:NIGHT,backdrop:'club-door',cast:cast('Steve Rubel',[2,14]),crowd:LINE},
 'vc.club.bribe-bouncer':cam('CAM 01 · FRONT DOOR','{venue}','Subject hands the door staff an envelope at 01:12 and walks straight in.',[{action:22,seconds:1.6},{action:26}],{backdrop:'club-door',cast:cast('Marsellus Wallis',[22,25]),crowd:LINE}),
 'vc.club.vip-booth':{kind:'igStory',beats:[{action:47}],caption:'bottles for the whole crew 🍾',tag:'{venue} · VIP',comments:NIGHT,cast:cast('Nino Brownlee',[47]),crowd:[...PARTY,npc('ramona-vega',-.2,8.6,false,'hips')]},
 'vc.club.own-the-floor':{kind:'tiktok',beats:dance(33,31),caption:'shirt soaked, no regrets',tag:'original sound · {venue}',comments:['THE MOVES','who is this','miami nights','ate'],cast:cast('Vincent Vegas',[35,31]),crowd:DANCEFLOOR},
 'vc.club.dance-with':{kind:'tiktok',beats:dance(32,34),caption:'{name} and {with} under the pink lights',tag:'original sound · {venue}',comments:['the chemistry','wait are they together??','the lighting!!','obsessed'],cast:cast('with',[32,34],{alt:'Coco Lux'}),crowd:DANCEFLOOR},
 'vc.club.back-office':cam('CAM 06 · OFFICE HALL','{venue} · staff only','Subject enters the back office at 02:40. Leaves forty minutes later alone.',[{action:23,seconds:2},{action:41}],{cast:cast('James “Phantom” St. Pierre',[7,6]),crowd:[npc('jules-winfield',-.82,6.6,false,'hips'),sil('stand-4',.86,7.6,true)]}),
 'vc.club.supply-vip':cam('CAM 04 · VIP CORRIDOR','{venue} · upstairs','Subject delivers a bag to the VIP room. The bag does not come back out.',[{action:23,seconds:1.8},{action:26}],{cast:cast('Ramona Vega',[23,25]),crowd:[sil('cheer-0',-.86,8.4),sil('clap-1',.84,8.8,true)]}),
 'vc.events.white-party':{kind:'igPost',beats:[{action:48}],caption:'all white everything',comments:['the linen 🤍','ok vice city','best dressed there','where was my invite'],backdrop:'events-afterparty',crowd:[npc('elvira-hanley',-.74,6.8,false,'hips'),sil('stand-2',.82,7.2,true),sil('clap-0',-.4,8.6),sil('film-1',.46,8.9,true)]},
 'vc.events.charity-gala':null,
 'vc.yacht.bay-cruise':{kind:'igStory',beats:[{action:43}],caption:'golden hour on the bay',tag:'Biscayne Bay',comments:NIGHT,cast:cast('Willie Halcón',[47]),crowd:[sil('stand-1',-.86,7.6),sil('cheer-1',.86,8.2,true)]},
 'vc.yacht.handshake-at-sea':cam('HARBOUR CAM 2 · LONG LENS','Past the buoys','Two boats meet past the buoys at 03:05. One handshake. No cargo seen.',[{action:6,seconds:1.6},{action:2}],{backdrop:'yacht-deck',cast:cast('Alejandro Sosaya',[14,2]),crowd:[npc('yuri-orloff',-.84,6.8,false,'hips'),npc('frank-lucius',.86,7.2,true,'hips')]}),
 'vc.yacht.deck-party':{kind:'igStory',beats:dance(35,31),caption:'deck is open 🛥️',tag:'the yacht',comments:NIGHT,cast:cast('Gloria Esteban',[32,34]),crowd:[...PARTY,sil('cheer-0',.46,8.6,true)]},
 'vc.yacht.late-swim':null,
 'vc.police.bail-out':burner('Unknown number',['them: they let me out. who paid??','me: don\'t worry about it','them: i owe you one','me: you owe me two']),
 'vc.police.cop-coffee':null,
 'vc.police.no-comment':{kind:'tv',beats:[{action:29,seconds:1.6},{action:8}],variant:'news',title:'CHANNEL 6',sub:'leaving the station without a word',lines:['no comment','not a single word','the lawyer did the talking'],heat:1.4,cast:cast('Saul Goodmon',[1,8],{talking:true}),crowd:PRESS},
 'vc.court.sharp-suit':{kind:'paparazzi',beats:[{action:48}],title:'{name} Dresses Up For The Judge',sub:'Arriving at the county courthouse',backdrop:'courthouse-steps',cast:cast('Dave Kleinman',[38]),crowd:PRESS},
 'vc.court.steps':null,
 'vc.court.gallery':{kind:'sketch',beats:[{action:41}],title:'IN THE GALLERY',lines:['watching who takes the stand']},
};

export const VICE_OFFER_FRAMES:Record<string,ViceSpec|null>={
 // Jobs: the camera in the corner.
 'vc-package-run':cam('CAM 03 · CORNER STORE','Overtown','Subject collects a package at 02:14 and leaves on foot. Package not opened.',[{action:25,seconds:1.8},{action:29,seconds:1.6}],{cast:cast('contact',[26,8],{alt:'Avon Barkley'}),crowd:[sil('stand-0',.86,7.6,true),sil('stand-3',-.86,8.6)]}),
 'vc-benny-job':cam('CAM 02 · BODY SHOP LOT','The body shop','Subject picks up a sealed package from the lot. Makes no calls.',[{action:23,seconds:1.8},{action:25}],{cast:cast('contact',[26,1],{alt:'Memphis Raynes'}),crowd:[npc('dom-toretti',-.84,7,false,'hips'),sil('stand-2',.86,8.2,true)]}),
 'vc-hot-car':cam('CAM 02 · BODY SHOP REAR','The body shop','A car with no plates rolls in round the back at 01:50.',[{action:23,seconds:2},{action:26}],{backdrop:'vc-garage',cast:cast('Memphis Raynes',[24,2]),crowd:[sil('stand-4',-.86,7.6)]}),
 'vc-street-race':cam('CAUSEWAY TRAFFIC CAM 7','The causeway, eastbound','Two cars clocked over 140 on the causeway at 00:02.',[{action:30,seconds:2.2},{action:43}],{cast:cast('Dom Toretti',[39,8]),crowd:[sil('cheer-0',-.86,6.6),sil('cheer-1',.86,7,true),sil('film-0',-.5,8.4),sil('film-1',.5,8.6,true)]}),
 'vc-warehouse-tip':cam('CAM 05 · LOADING BAY','The warehouse district','Subject arrives at the loading bay. Bay door opens and closes once.',[{action:23,seconds:2},{action:7}],{cast:cast('contact',[7,2],{alt:'Frank Sobota'}),crowd:[sil('stand-1',.86,7.8,true),sil('stand-3',-.86,8.4)]}),
 'vc-boat-run':cam('HARBOUR CAM 4 · END OF PIER','The marina','A boat docks with its lights off at 03:31. Unloads in six minutes.',[{action:23,seconds:1.8},{action:25}],{cast:cast('contact',[25,26],{alt:'Willie Halcón'}),crowd:[sil('stand-0',-.86,7.4),sil('stand-2',.86,8,true)]}),
 'vc-load':cam('HARBOUR CAM 4 · END OF PIER','The marina','Crates move from the boat to a van. The van has no plates.',[{action:25,seconds:1.8},{action:29}],{cast:cast('contact',[25,25],{alt:'Willie Halcón'}),crowd:[sil('stand-4',-.86,7.2),npc('frank-sobota',.84,7.8,true,'hips')]}),
 'vc-shipment':cam('AIRSTRIP CAM 1','The old airstrip','A small plane lands with no flight plan at 04:12. Subject meets it alone.',[{action:23,seconds:2},{action:25}],{cast:cast('Barry Seale',[14,26]),crowd:[npc('george-junger',-.84,7,false,'hips')]}),
 'vc-cleanup':cam('CAM 01 · MOTEL WALKWAY','The motel, room 12','Subject goes into room 12 with gloves and a bag. Comes out with two bags.',[{action:23,seconds:2},{action:25}],{cast:cast('Winston Woolf',[6,25])}),
 'vc-card-game':cam('CAM 02 · BACK ROOM','The body shop','A card game runs until 05:00. Subject leaves with more than they brought.',[{action:41,seconds:2},{action:10}],{cast:cast('Hatchet Harold',[17,5]),crowd:[npc('tommy-devino',-.84,6.8,false,'hips'),sil('stand-3',.86,8,true)]}),
 'vc-gear':cam('CAM 05 · WAREHOUSE FLOOR','The warehouse district','Subject tests a revolver from a crate. Pays in cash.',[{action:53},{action:26}],{cast:cast('Yuri Orloff',[26,2]),crowd:[sil('stand-0',-.86,8)]}),
 'vc-problem':cam('CAM 09 · 14TH FLOOR HALL','The hotel','Subject knocks at 1406. The man inside listens, then leaves town.',[{action:53},{action:11}],{cast:cast('Jordan Bellport',[21,12])}),
 'vc-rival-crew':cam('CAM 03 · CORNER STORE','Overtown','Words on the corner at 01:30. Then shots. Everyone scatters.',[{action:11,seconds:1.6},{action:54}],{cast:cast('contact',[11,30],{alt:'Marlo Stanford'}),crowd:[npc('omar-lyttle',-.8,6.6,false,'hips'),sil('stand-2',.86,7.2,true),sil('stand-4',.56,8.6,true)]}),
 'vc-protection':cam('CAM 01 · BAYSHORE DRIVE','Bayshore Drive','Two men come looking for trouble at the shop. Subject sends them home.',[{action:49},{action:50},{action:40}],{backdrop:'landmark-beach',cast:cast('Bullet Tooth Toni',[11,51,52]),crowd:[sil('film-0',-.86,7),sil('stand-1',.86,7.6,true),npc('brian-flanigan',-.52,8.4,false,'hips')]}),
 'vc-motel-room':cam('CAM 01 · MOTEL WALKWAY','The motel','Subject checks in under another name. Pays cash for the week.',[{action:23,seconds:2},{action:24}],{cast:cast('contact',[26,2],{alt:'Brian Flanigan'})}),
 'vc-con':cam('CAM 01 · BAYSHORE DRIVE','Bayshore Drive','A tourist hands over an envelope and thanks the subject for it.',[{action:22,seconds:1.8},{action:10}],{backdrop:'landmark-beach',cast:cast('Henry Hull',[25,14]),crowd:[sil('stand-0',-.86,7.4),sil('stand-3',.86,8,true),sil('film-1',-.5,8.8)]}),
 // Fight night: the local broadcast.
 'vc-fight-night':{kind:'tv',beats:[{action:49},{action:50},{action:44}],title:'FIGHT NIGHT',sub:'live from the arena',lines:['THE LEFT HOOK','HE\'S DOWN','WHAT A NIGHT'],heat:1.5,cast:cast('Iron Mike Tyler',[51,52,12]),crowd:[sil('cheer-0',-.86,6.4),sil('cheer-1',.86,6.6,true),sil('clap-0',-.5,8),sil('clap-1',.5,8.2,true),sil('film-0',0,9)]},
 // Deals, tips and favours: a burner phone.
 'vc-debt':burner('Burner',['me: he paid','them: all of it?','me: all of it. and he says sorry','them: good']),
 'vc-tip-off':burner('Unknown number',['them: not on here','them: the diner. 20 min','me: on my way']),
 'vc-fence':burner('Burner',['me: found it a home','them: how much','me: more than you thought','them: 😮‍💨']),
 'vc-door-deal':burner('The club',['them: crowd was crazy last night','them: your cut\'s at the bar','me: pleasure doing business']),
 'vc-money-wash':burner('The bank',['them: it\'s clean','me: all of it?','them: every dollar. it was never dirty','me: 👌']),
 'vc-bribe':burner('Unknown number',['me: envelope\'s in the coffee cup','them: never met you','me: never met you either']),
 'vc-lawyer':burner('Your lawyer',['them: don\'t say a word to anyone','them: not your mother, not your crew','me: understood','them: good. send the retainer']),
 'vc-associates':burner('Unknown number',['them: friends of friends speak well of you','them: we\'ll be in touch','me: looking forward to it']),
 'vc-favor':burner('The mansion',['them: I won\'t forget this','me: I know','them: neither will anyone else']),
 'vc-front':burner('Burner',['me: the paperwork\'s in','them: on paper it\'s a laundromat','me: on paper']),
 'vc-loan':burner('Unknown number',['them: it\'s in your account','them: you know when it\'s due','me: I know']),
 'vc-papers':burner('Burner',['them: new name, new passport','them: don\'t smile in the photo','me: I never smile']),
 'vc-photos':burner('Unknown number',['them: you\'ll want to see these','them: 📎 4 photos','me: who else has them','them: nobody. yet']),
 'vc-bail':burner('The bondsman',['them: they\'re out','me: what do I owe','them: we\'ll talk']),
 'vc-cut':burner('Burner',['them: everybody wins','me: especially us','them: especially us']),
 // The nightlife: the one part people post.
 'vc-hang-out':{kind:'igStory',beats:[{action:10},{action:47}],caption:'out with {with}',tag:'{venue}',comments:NIGHT,cast:cast('contact',[10,47],{alt:'Duke Dennis'}),crowd:[sil('cheer-1',-.86,7.6),sil('stand-2',.86,8.2,true)]},
 'vc-rooftop-invite':{kind:'igStory',beats:dance(31,34),caption:'rooftop. no ceiling',tag:'the rooftop',comments:NIGHT,backdrop:'rooftop',cast:cast('contact',[34,32],{alt:'Elvira Hanley'}),crowd:PARTY},
 'vc-after-party':{kind:'igStory',beats:dance(35,33),caption:'club closed at one. we didn\'t',tag:'Coconut Grove',comments:NIGHT,cast:cast('contact',[33,35],{alt:'Elvira Hanley'}),crowd:[...PARTY,npc('vanilla-rice',.5,8.4,true,'hips')]},
 'vc-vip-table':{kind:'igStory',beats:[{action:47}],caption:'table for the crew 🍾',tag:'{venue} · VIP',comments:NIGHT,cast:cast('contact',[47],{alt:'Nino Brownlee'}),crowd:[sil('cheer-0',-.86,7.2),sil('clap-1',.86,7.8,true),npc('uncle-luc',.56,8.6,true,'hips')]},
 'vc-date':{kind:'igPost',beats:[{action:19}],caption:'pink lights, good company',comments:['who is THAT','soft launch??','the two of you 😍','ok I see you'],backdrop:'club-bar',cast:cast('contact',[19],{alt:'Gigi Park'}),crowd:[sil('stand-1',-.86,8.6),sil('stand-4',.86,8.8,true)]},
 'vc-intro':{kind:'igStory',beats:[{action:14},{action:10}],caption:'met some new people tonight',tag:'Bird Bowl',comments:NIGHT,cast:cast('met',[14,10],{alt:'Valkyrae'}),crowd:[sil('stand-0',-.86,7.2),sil('stand-2',.82,7.6,true)]},
 'vc-hotel-suite':{kind:'igStory',beats:[{action:42}],caption:'room with a view',tag:'the hotel · top floor',comments:NIGHT,crowd:[npc('monsieur-gustav',.84,8.6,true,'hips'),sil('stand-1',-.86,8.8)]},
 'vc-condo':{kind:'igPost',beats:[{action:26}],caption:'keys 🔑 prices only go up in this city',comments:['congrats!!','the view???','neighbours?','grown'],backdrop:'livingroom',cast:cast('contact',[16],{alt:'Stringer Belle'})},
 'vc-car-collector':{kind:'igPost',beats:[{action:26}],caption:'new toy',comments:['WHAT','the colour!!','take me for a ride','cash or credit 👀'],cast:cast('contact',[14],{alt:'Frank Lopes'}),crowd:[sil('film-0',-.86,7.6),sil('stand-2',.86,8.2,true)]},
 'vc-magazine-cover':{kind:'magazine',beats:[{action:48}],title:'OCEAN',sub:'The new face of the city',lines:['who is {name}?','the city\'s favourite mystery','where the money comes from (we asked)','pastel season']},
};

// Fantasy World: none of Vice City's frames (club stories, security cams, burner texts) belong in the Realms, and a
// few of their ids (vc.club.dance-with, vc.court.steps) are reused by the Realms' own deeds. Clear them so those deeds
// play plainly.
for(const k of Object.keys(VICE_MOVE_FRAMES))delete VICE_MOVE_FRAMES[k];
for(const k of Object.keys(VICE_OFFER_FRAMES))delete VICE_OFFER_FRAMES[k];
