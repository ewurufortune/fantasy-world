import type {LocationId} from '../../location-assets';
import {sceneFor} from '../star-scenes';
import {DANCES,type Beat} from './timing';
import {here,place as placeInfo} from '../../../strategy/classic-star.js';
import {varyFrame,recentFrames,rememberFrame} from '../../../strategy/classic-frame-variety.js';
import type {Backdrop,Extra} from './Stage';
import {eventTitle,midSentence} from '../places/show';
import {VICE_MOVE_FRAMES,VICE_OFFER_FRAMES} from './vice-plans';
import {streamSpec} from './stream-plans';
import {offcamSpec} from './offcam-plans';

// Which frame an action plays in, what the character does inside it and what the frame says.
// Everything a player reads in a frame is written the way the internet, a TV channel or a tabloid would write it:
// no game words. Show and venue names come from Essential Popstar 2.5's own action text.
export type FrameKind='tiktok'|'igStory'|'igPost'|'x'
 |'youtube'|'live'|'fancam'|'studio'|'tv'|'podcast'|'filmset'|'commercial'|'carpet'
 |'magazine'|'paparazzi'|'news'|'texts'|'mugshot'|'sketch'|'billboard'|'cctv';
export type FramePlan={
 kind:FrameKind;
 beats:Beat[];
 /** The room behind you, the concert stage, or null for a frame that paints its own backdrop. */
 backdrop:Backdrop;
 /** The post's caption, or the text of an X post. */
 caption:string;
 /** A location sticker (stories) or a song line (TikTok). */
 tag?:string;
 comments:string[];
 /** Photo frames freeze on the last pose; video frames keep moving. */
 photo:boolean;
 /** How big the post lands: drives the counters. 1 is a normal post. */
 heat:number;
 /** The newer frames' words: a video title, a show, a masthead, a headline, a brand. */
 title:string;
 /** A second line: a name strip, an issue date, a tagline. */
 sub:string;
 /** Cover lines, a ticker, text messages ('me:' for yours), a fan's screams. */
 lines:string[];
 /** Who it's from: a host, a director, a photo agency, whoever is texting. */
 from:string;
 variant?:string;
 /** Sit in the room's guest seat (talk show couch, podcast desk). */
 seated?:boolean;
 blur?:number;
 /** People in the background (Stage's Extra): silhouettes, or Vice City NPCs in colour. */
 crowd?:Extra[];
 /** Someone beside you doing their own thing (partner.ts): 'contact' (who brought you the offer), 'met' (who you're
  * introduced to), 'with' (who you're with) or a Vice City NPC's name, with their move on each of your beats; `alt` stands in when there's nobody. */
 cast?:Cast;
 /** Who posted it when it isn't you: a clipper, a local page, a clip account (stream-plans.ts). */
 poster?:Poster;
 /** Open the post's comments under it once it lands (TikTok, Instagram post). */
 sheet?:boolean;
 /** Who wrote the comments in that sheet. */
 commenters?:string[];
 /** How many saw it, when the frame knows (a live stream's own viewers). */
 views?:number;
 /** A clipper's or a page's post: whose stream it was cut from. Your own live: which platform it's on. */
 source?:Source;
};
export type Poster={name:string;handle:string};
/** Where a shared clip was cut from: your stream on Twitch or YouTube, and how far into it (stream-plans.ts). */
export type Source={platform:'twitch'|'youtube';at:string};
export type Cast={who:string;actions:number[];talking?:boolean;alt?:string};
type Spec=Partial<Omit<FramePlan,'kind'>>&{kind:FrameKind};

const dance=(a:number,b:number,c?:number):Beat[]=>[{action:a,seconds:2.8},{action:b,seconds:2.8},...(c!=null?[{action:c,seconds:2.4}]:[])];
// 38 one hand on hip, 41 thinking, 42 arms out, 43 look at me, 45 stage bow, 46 selfie hold, 47 toast,
// 48 fashion poses (four poses, one flash each).
const party:Beat[]=[{action:47},{action:32,seconds:2.8},{action:10}];
const selfie:Beat[]=[{action:46,seconds:1.6},{action:19}];
const poses:Beat[]=[{action:48}];
const vlog:Beat[]=[{action:46,seconds:1.4},{action:14},{action:7}];
const walkIn:Beat={action:29,seconds:1.3};
const sing=(musicMode:number,seconds=4):Beat=>({action:1,musicMode,talking:true,seconds});
const talk=(seconds=3):Beat=>({action:1,talking:true,seconds});

const TIKTOK_COMMENTS=['the way i replayed this 40 times','{name} never misses','not me learning this at 3am','who else is here before this blows up','THE ENERGY 😭','this is living on my fyp now','i need the full version please','obsessed is an understatement'];
const STORY_COMMENTS=['invite me next time 😩','omg where is this','the vibes are immaculate','ok but who is that in the back','i need to be there','screaming'];
const POST_COMMENTS=['ate and left no crumbs','this is the one','{name} you look unreal','saving this forever','iconic behaviour','the lighting, the face, everything'];
const X_COMMENTS=['she said what she said','wait WHAT','the receipts are coming','this is going to be a long night on here','not the label getting dragged 😭','someone check on their PR team'];
const FANCAM_COMMENTS=['the live vocals are better than the record','i was in section B screaming','we were not ready','this is the one people will be talking about'];
const TV_COMMENTS=['{name} on my tv at last 😭','why are they so funny','the way the host was charmed','clip this please','i need this whole segment on repeat'];
const STUDIO_TALKBACK=['that\'s the one. don\'t touch it','one more for safety? nah, that\'s it','i got chills in here','print it. we\'re done'];
const SET_COMMENTS=['moving on! that\'s a print','everyone on set went quiet','check the gate… we\'re good','that\'s the take'];
const PAP_QUOTES=['“They looked so happy,” says an onlooker','A source says it\'s “the real thing”','“The whole street stopped,” says a fan'];

// ---- Place actions, by move id ----
const MOVES:Record<string,Spec>={
 // The studio
 'studio.one-take':{kind:'studio',beats:[sing(2,5)],title:'{song} · lead vocal',sub:'take 1 of 1',comments:STUDIO_TALKBACK},
 'studio.write':{kind:'studio',beats:[sing(8,4),{action:41}],title:'untitled piano idea',sub:'voice memo → session',comments:['wait, play that bit again','that chorus came from nowhere','write that down before it goes','that\'s a single']},
 'studio.freestyle':{kind:'studio',beats:[sing(2,5.5)],title:'booth freestyle',sub:'no lyrics, no notes, one go',comments:['did you write that just now??','somebody get this on the album','i\'m saving that take forever','ok that\'s ridiculous']},
 'studio.session-video':{kind:'youtube',beats:[sing(7,5.5)],title:'{name} – {song} (Live Studio Session)',comments:['the acoustic version is better and i said what i said','one take??','the voice is unreal live','this deserves way more views']},
 'studio.meltdown':{kind:'tiktok',beats:[{action:11},{action:17},{action:8}],caption:'day 3 of the album and the snare is still wrong',tag:'original sound · {name}',comments:['the way the engineer just froze','this is how you know the album is going to be good','artists are built different','protect this person at all costs']},
 'studio.famous-friend':{kind:'igStory',beats:[{action:10},{action:6}],caption:'in the studio with {with} 🎙️',tag:'Starlight Studios',comments:['A COLLAB??','stop it right now','the two of you!!','release date when']},
 'studio.listening-party':{kind:'igStory',beats:[{action:31,seconds:3.2},{action:16,seconds:1.4}],caption:'first listen with the people who matter',tag:'Starlight Studios',comments:STORY_COMMENTS},
 // Concert Arena
 'arena.surprise-guest':{kind:'fancam',beats:[sing(1,4),{action:14}],caption:'{with} walking out was NOT on my bingo card',lines:['WAIT','IS THAT {with}??','NO WAY'],comments:['the scream when {with} came out','surprise of the year','i blacked out','i need a video from every angle']},
 'arena.new-song':{kind:'fancam',beats:[sing(1,5.5)],caption:'unreleased song live. i need it on streaming NOW',lines:['NEW SONG??','RECORDING THIS','DROP IT'],comments:['what is it called','i\'ve been humming it for 3 days','the lyrics!!','release it please i\'m begging']},
 'arena.big-note':{kind:'fancam',beats:[sing(1,3),{action:42}],caption:'THAT NOTE. hold my phone',lines:['HERE IT COMES','STILL HOLDING','HOW 😭'],comments:['my ears are blessed','that note lasted a week','the whole arena went silent','vocal coach is crying somewhere']},
 'arena.routine':{kind:'fancam',beats:dance(33,35,31),caption:'the choreo in person is something else',lines:['THE CHOREO','IN SYNC','NOT A STEP MISSED'],comments:FANCAM_COMMENTS},
 'arena.acoustic':{kind:'fancam',beats:[sing(7,5.5)],caption:'just them and a guitar and 20,000 phone lights',lines:['PHONES UP','EVERYONE\'S SINGING','I\'M CRYING'],comments:['the phone lights 🥹','acoustic {name} is my religion','you could hear a pin drop','this one hurt']},
 'arena.partner-onstage':{kind:'fancam',beats:[sing(1,4),{action:10}],caption:'{name} brought {with} up and the chemistry was insane',lines:['{with}!!!','THE CHEMISTRY','THEY\'RE SO CUTE'],comments:['the way they looked at each other','couple goals','i screamed so loud','soft launch on stage??']},
 'arena.fan-onstage':{kind:'tiktok',beats:[{action:14},{action:16,seconds:1.8},{action:45}],caption:'pulled her up for the bridge and she knew every word 🥹',tag:'live · {name}',comments:['i would have passed out on the spot','the way she hugged her','this is why we go to shows','core memory unlocked for that fan']},
 'arena.stage-outfit':{kind:'paparazzi',beats:poses,variant:'bestdressed',title:'{name} Stops The Show',sub:'The stage look everyone is trying to copy',backdrop:'backstage'},
 // Inside the week's event at the arena (classic-event.js)
 'arena.live-debut':{kind:'fancam',beats:[sing(1,5.5)],caption:'first time EVER performing {song} live and i was in the room',lines:['FIRST TIME LIVE','{song}!!','I\'M IN HISTORY'],comments:['the live version is better than the record','tell me someone got the full thing','they looked so happy up there','the crowd knew every word already']},
 'arena.hit':{kind:'fancam',beats:[sing(1,4),{action:44}],caption:'20,000 people singing {song} back at {name}',lines:['THE INTRO','EVERYONE\'S SINGING','THEY STOPPED SINGING TO LISTEN 😭'],comments:FANCAM_COMMENTS},
 'arena.opener':{kind:'fancam',beats:[{action:14,seconds:1.6},sing(1,4.5)],caption:'came for the headliner, left a {name} fan',lines:['WHO IS THIS','OK THEY\'RE GOOD','NEW FAVOURITE'],comments:['the opener ate','i went in not knowing them and now i\'m obsessed','three songs was not enough','already streaming them']},
 'arena.encore-guest':{kind:'tiktok',beats:[{action:34},{action:43,seconds:1.8},{action:45}],caption:'nobody knew {name} was coming out for the encore',tag:'live · surprise guest',comments:['THE SCREAM WHEN THEY WALKED OUT','did anyone know??','the hug at the end 😭','best encore of the tour']},
 'arena.b-stage':{kind:'fancam',beats:[sing(8,5.5)],caption:'they walked through the crowd to a piano in the middle of the floor',lines:['THEY\'RE RIGHT HERE','THE PIANO','DEAD SILENT ARENA'],comments:['you could hear a pin drop','the b-stage moment is everything','i was ten feet away','crying in the pit']},
 'arena.dj-booth':{kind:'igStory',beats:[{action:1,musicMode:4,seconds:3},{action:34,seconds:1.6}],caption:'took over the decks between sets 🎧',tag:'arena changeover',comments:['the transition into their own song 😭','not them saving the changeover','dj set when','the crowd went crazy']},
 'arena.anthem':{kind:'tv',beats:[{action:1,talking:true,seconds:4.5},{action:45}],title:'LIVE · THE ANTHEM',sub:'{name} sings before the opening whistle',lines:['THAT NOTE','THE CROWD IS ON ITS FEET','FLYOVER INCOMING'],comments:['that last note gave me chills','best anthem in years','the players were looking up at the jumbotron','no backing track. respect']},
 'arena.halftime':{kind:'tv',beats:dance(31,32),title:'HALFTIME',sub:'{name} takes the court',lines:['THE COURT LIT UP','NOBODY LEFT FOR SNACKS','THE BENCH IS DANCING'],comments:['halftime was better than the game','the players watching from the tunnel 😭','they turned a basketball court into a concert','give them the Super Bowl']},
 'arena.timeout-dance':{kind:'tiktok',beats:[{action:35,seconds:2.6},{action:33,seconds:2.4}],caption:'{name} on the jumbotron during a timeout is my whole personality now',tag:'original sound · {name}',comments:['the arena lost it','the mascot trying to keep up','this is going to be a trend by friday','courtside was SCREAMING']},
 'arena.ring-walk':{kind:'tv',beats:[{action:29,seconds:2},sing(1,4)],title:'THE WALKOUT',sub:'{name} sings the challenger to the ring',lines:['THE LIGHTS GO DOWN','HERE THEY COME','THE PLACE IS SHAKING'],comments:['best walkout of the night','the fighter was singing along','goosebumps','that pyro with that song']},
 'arena.singalong':{kind:'fancam',beats:[sing(1,3),{action:16}],caption:'my kid made me film this. they knew every word',lines:['THE KIDS!!','EVERYONE\'S SINGING','SO CUTE 😭'],comments:['my daughter has not stopped singing it','the parents were louder than the kids','wholesome content only','core memory unlocked for 15,000 kids']},
 'arena.character-dance':{kind:'tiktok',beats:dance(32,33),caption:'{name} out-danced the costumed characters and the kids went feral',tag:'original sound · {name}',comments:['the character trying to keep up','the kids LOST it','i would watch a whole show of this','instant fan']},
 // Universal Records
 'label.pitch':{kind:'texts',from:'A&R · Peach Records',lines:['them: hey! great meeting today','them: played your demo for the whole team','them: they want to hear more. can you come back thursday?','me: i\'ll be there 🙏']},
 'label.campaign':{kind:'texts',from:'Marketing · Peach',lines:['them: deck\'s done 🔥','them: teaser monday, single friday, video the week after','me: love every bit of it','them: this is going to be big']},
 'label.vinyl':{kind:'igPost',beats:[{action:26}],caption:'signed every single one. thank you for coming out 💿',comments:['i got one!!!','framing mine','the line went round the block','best day ever']},
 'label.media-training':{kind:'tv',beats:[talk(3),{action:2},{action:21}],variant:'rehearsal',title:'Media training',sub:'practice interview · take 2',lines:['answer the question you wish they asked','smile, breathe, pause','never say “no comment”'],comments:['the PR team is impressed','they\'re a natural','ready for the big shows']},
 'label.boss':{kind:'tiktok',beats:[sing(0,4.5),{action:10}],caption:'walked into the label boss\'s office and just started singing',tag:'original sound · {name}',comments:['the AUDACITY 😭','his face at the end','sign them right now','this is how legends start']},
 'label.writing-camp':{kind:'studio',beats:[sing(8,3.5),{action:41},{action:10}],title:'writing camp · room 3',sub:'day 2 · six writers, one song',comments:['ok you\'re on the whole album now','that topline is the one','everyone stopped and listened','hit']},
 'label.contract-drama':{kind:'x',beats:[{action:24}],caption:'i\'ve stayed quiet long enough. my contract has been holding my music hostage and i\'m done pretending it hasn\'t.',comments:X_COMMENTS,heat:1.6},
 'label.superstar':{kind:'paparazzi',beats:[walkIn,{action:14},{action:10}],title:'{name} And {with}: Label Mates Or More?',sub:'Spotted leaving Peach Records together',lines:PAP_QUOTES},
 // The club
 'club.bottle-parade':{kind:'igStory',beats:party,caption:'VIP 🍾',tag:'Velour',comments:['the sparklers!!','someone\'s card is crying','invite me next time 😩','the vibes are immaculate']},
 'club.dance-celeb':{kind:'tiktok',beats:dance(31,33,35),caption:'tonight at Velour with {with} 🪩',tag:'{song} · {name}',comments:['the chemistry??','we need a collab','{with} was NOT ready','best duo on the floor']},
 'club.dj-single':{kind:'tiktok',beats:[{action:34,seconds:2.8},{action:32,seconds:2.8},{action:16,seconds:1.5}],caption:'the DJ dropped my song and the whole room sang it back',tag:'{song} · {name}',comments:['the whole club singing it 😭','from the bedroom to Velour','this song is everywhere now','i was there!!']},
 'club.surprise-set':{kind:'tiktok',beats:[{action:1,musicMode:1,talking:true,seconds:3.6},{action:34,musicMode:1,seconds:2.6}],caption:'grabbed the mic at Velour. nobody saw it coming',tag:'live at Velour · {name}',comments:['a SURPRISE SET?','the crowd went feral','who let them cook like this','i\'m never leaving the house without checking where {name} is']},
 'club.release-party':{kind:'igStory',beats:party,caption:'the new one is out. we\'re celebrating',tag:'Velour',comments:['congrats!!!','on repeat already','the party of the year','screaming']},
 'club.dance-off':{kind:'tiktok',beats:dance(35,33,36),caption:'they said dance-off. i said ok',tag:'{song} · {name}',comments:['that last move 😭','the other guy just walked away','undefeated','i\'m learning this']},
 'club.dj-set':{kind:'tiktok',beats:[{action:1,musicMode:4,seconds:3.6},{action:34,seconds:2.6}],caption:'took over the booth at Velour for an hour',tag:'live set · {name}',comments:['the transitions!!','sing AND dj? leave some talent for us','this set was insane','i need a recording']},
 'club.outfit':{kind:'paparazzi',beats:[walkIn,...poses],variant:'bestdressed',title:'{name} Owns The Night',sub:'Arriving at Velour in the look of the weekend'},
 // The red carpet venue (the Grand Hall, The Met, the Grand Palais…): {venue} is the city's own, {event} this week's show there
 'events.carpet':{kind:'carpet',beats:[walkIn,{action:43},...poses],title:'{event}'},
 'events.carpet-interview':{kind:'tv',beats:[talk(3),{action:10},{action:2}],title:'Live from the carpet',sub:'on tonight, the new music and that look',lines:['arrivals continue on the carpet','the ceremony starts at eight','who wore it best? vote now'],comments:TV_COMMENTS},
 'events.auction':{kind:'news',beats:[{action:25},{action:16,seconds:1.4}],title:'{name} Wins The Night With A Record Charity Bid',sub:'Every cent goes to the Poppywood Children\'s Hospital',lines:['Gala raises a record total','{name} paddle goes up and stays up','The room on its feet']},
 'events.photo-celeb':{kind:'paparazzi',beats:[walkIn,{action:14},{action:10}],title:'{name} And {with} Light Up The Carpet',sub:'The photo everyone is posting tonight',lines:PAP_QUOTES},
 'events.speech':{kind:'tv',beats:[talk(3.5),{action:13},{action:14}],variant:'awards',title:'Live from {venue}',sub:'accepting tonight · {event}',lines:['a night to remember','the speech everyone will quote tomorrow','stay with us for the big award'],comments:['i\'m in tears','the speech of the night','thanking their mum 😭','an icon was born tonight']},
 'events.premiere-video':{kind:'youtube',beats:[{action:16,seconds:2},{action:10},{action:16,seconds:1.4}],variant:'premiere',title:'{name} – {song} (Official Video)',comments:['the visuals!!!','premiere chat was insane','watched it on the big screen, worth it','this video is a movie']},
 'events.tribute':{kind:'fancam',beats:[sing(1,5.5)],caption:'that tribute had the whole hall in tears',lines:['THE TRIBUTE','SO BEAUTIFUL','EVERYONE\'S CRYING'],comments:['the legends in the front row were crying','perfect tribute','that key change','goosebumps']},
 'events.step-repeat':{kind:'carpet',beats:poses,title:'the step-and-repeat at {event}'},
 'events.moving-speech':{kind:'tv',beats:[talk(3.5),{action:13}],variant:'awards',title:'Live from {venue}',sub:'the speech that moved {event}',lines:['standing ovation in the hall','not a dry eye in the house'],comments:['i was not ready for that','standing ovation deserved','that speech!!','they\'re a whole poet']},
 'events.couture':{kind:'paparazzi',beats:poses,variant:'bestdressed',title:'Couture Moment',sub:'{name} turns {event} into a runway'},
 'events.fyc':{kind:'tv',beats:[talk(3),{action:14}],variant:'awards',title:'Awards Season Live',sub:'for your consideration',lines:['the race is wide open this year','a breakout film turn'],comments:['give them the award already','the campaign is working on me','they deserve it','acting legend in the making']},
 // The Backlot
 'backlot.screen-test':{kind:'filmset',beats:[{action:11},{action:12,seconds:2.4},{action:13},{action:21}],title:'Untitled Drama',from:'R. Okafor',comments:['moving on, that\'s a print','the casting director just nodded','where did that come from?','we found our lead']},
 'backlot.photoshoot':{kind:'magazine',beats:poses,title:'GLOSS',lines:['the new face of now','what fame feels like','the playlist that runs this city','style that breaks the rules']},
 'backlot.stunt':{kind:'filmset',beats:[{action:30,seconds:2},{action:42}],title:'Night Run',sub:'stunt unit',from:'stunt coordinator',comments:['no double needed','the stunt team clapped','do it again? no, that\'s perfect','fearless']},
 'backlot.cameo':{kind:'filmset',beats:[walkIn,{action:6},{action:10}],title:'Big Weekend 2',from:'J. Marsh',comments:['that cameo just stole the movie','improv? keep it','the crew lost it','that\'s going in the trailer']},
 'backlot.jingle':{kind:'commercial',beats:[{action:25},sing(1,3)],title:'FIZZ',sub:'taste the encore',comments:[]},
 'backlot.flirt-costar':{kind:'paparazzi',beats:[{action:19},{action:22},{action:18}],title:'Set Romance?',sub:'{name} and their co-star look very close between takes',lines:['“They were laughing all day,” says a crew member']},
 'backlot.vlog':{kind:'igStory',beats:vlog,caption:'a day on set: 5am call time, 14 coffees',tag:'The Backlot',comments:['the trailer tour pls','you make 5am look good','behind the scenes content is my favourite','more of this']},
 'backlot.storm-off':{kind:'paparazzi',beats:[{action:11},{action:8},{action:29,seconds:1.2}],title:'{name} Walks Off Set',sub:'Furious exit stuns the crew at The Backlot',lines:['“Nobody knew what to do,” says an extra']},
 'backlot.acting-class':{kind:'filmset',beats:[{action:12,seconds:2.4},{action:13},{action:10}],title:'Scene study',sub:'acting class',from:'coach M. Duarte',comments:['that was honest. again','the class went silent','you\'ve got something','that\'s the real thing']},
 'backlot.self-tape':{kind:'filmset',beats:[{action:21},{action:13}],variant:'selftape',title:'Self-tape · Untitled Drama',from:'casting',comments:['sending it now. fingers crossed']},
 'backlot.chemistry-read':{kind:'filmset',beats:[{action:10},{action:19},{action:22}],title:'Summer Hours',sub:'chemistry read',from:'A. Lin',comments:['the chemistry is off the charts','cast them both','the room felt it','we have our couple']},
 'backlot.crying-scene':{kind:'filmset',beats:[{action:12,seconds:2.4},{action:13}],title:'The Long Goodbye',from:'R. Okafor',comments:['real tears. wow','the whole crew was crying','that\'s the one','print it']},
 'backlot.ad-lib':{kind:'filmset',beats:[{action:10},{action:6}],title:'Big Weekend 2',from:'J. Marsh',comments:['that line wasn\'t in the script. keep it','the crew is quoting it already','we\'re putting that in the trailer','iconic']},
 'backlot.director-fight':{kind:'paparazzi',beats:[{action:11},{action:8}],title:'Trouble On Set',sub:'{name} and the director in a shouting match',lines:['“You could hear it across the lot,” says a source']},
 'backlot.podcast':{kind:'podcast',beats:[talk(3),{action:10},{action:2}],seated:true,backdrop:'podcast',title:'The Static Hour',sub:'{name} tells the whole story',from:'Dani Reyes',comments:['the story about the first show 😭','best episode this year','i listened twice','clip the bit at 41:20']},
 'backlot.radio-hour':{kind:'podcast',beats:[talk(3),{action:10}],seated:true,backdrop:'podcast',variant:'radio',title:'WPOP 88.1',sub:'The {name} Hour',comments:['the song picks!!','new favourite show','calling in next week','radio is so back']},
 'backlot.talk-show':{kind:'tv',beats:[talk(3),{action:10}],seated:true,backdrop:'talkshow',title:'Late Tonight',sub:'tonight\'s guest',lines:['coming up: a performance you won\'t want to miss','plus the story behind the new single'],comments:TV_COMMENTS},
 'backlot.guest-host':{kind:'tv',beats:[talk(3),{action:16,seconds:1.6}],seated:true,backdrop:'talkshow',title:'Late Tonight',sub:'guest host',lines:['your host for the night','the monologue everyone\'s talking about'],comments:['they should host every night','the monologue!!','natural','give them their own show']},
 'backlot.sit-down':{kind:'tv',beats:[talk(3),{action:13}],seated:true,backdrop:'talkshow',title:'The Sit-Down',sub:'in their own words',lines:['an honest hour','the interview everyone will be talking about'],comments:['i wasn\'t ready for that','so honest','we love you','this changed how i see them']},
 // Serenade
 'yacht.sunset':{kind:'igPost',beats:selfie,caption:'out here',comments:POST_COMMENTS},
 'yacht.hot-tub':{kind:'igStory',beats:party,caption:'hot tub, no notes',tag:'Serenade',comments:['how do i get invited','the view!!','living my dream life through you','STOP']},
 'yacht.partner':{kind:'paparazzi',beats:[{action:19},{action:22}],title:'Love On The Water',sub:'{name} and {with} soak up the sun aboard Serenade',lines:PAP_QUOTES},
 'yacht.toast':{kind:'igStory',beats:[{action:47},{action:10},{action:16,seconds:1.4}],caption:'a toast to the new single 🥂',tag:'Serenade',comments:['cheers to you!!','the new single is so good','classy','ok yacht life']},
 'yacht.pitch':{kind:'texts',from:'Label boss',lines:['them: that was some pitch','them: i\'ve played the album three times since','them: let\'s talk numbers monday','me: see you monday ⛵️']},
 'yacht.acoustic':{kind:'fancam',beats:[sing(7,5.5)],caption:'acoustic set on a yacht. this is my life now?',lines:['ON A YACHT','THE SUNSET','THE VOICE'],comments:['the salon acoustics','golden hour + that voice','jealous of every guest','the acoustic version please']},
 'yacht.swimwear':{kind:'magazine',beats:poses,variant:'swim',title:'SURF',lines:['the summer issue','sun, sea and the song of the season','the swim edit']},
 'yacht.dance':{kind:'tiktok',beats:dance(32,34),caption:'golden hour on the water',tag:'{song} · {name}',comments:['this is the life','the sunset is jealous','take me with you','main character energy']},
 // Poppywood PD
 'police.mugshot':{kind:'mugshot',beats:[{action:25},{action:19}],title:'POPPYWOOD PD',lines:['this mugshot is going to be on a T-shirt by tomorrow'],heat:1.8},
 'police.bail':{kind:'paparazzi',beats:[walkIn,{action:8}],title:'{name} Bails Out {with}',sub:'The pair leave Poppywood PD together',lines:['“No comment,” {name} tells photographers']},
 'police.autographs':{kind:'igPost',beats:[{action:26},{action:10}],caption:'signed a few for the night shift at Poppywood PD 🚓',comments:['the officers were fans??','this is so wholesome','why were you there tho','precinct of stans']},
 'police.psa':{kind:'commercial',beats:[talk(3),{action:7}],title:'BUCKLE UP',sub:'a message from Poppywood PD',comments:[]},
 'police.detective':{kind:'igStory',beats:[{action:23},{action:2}],caption:'research for a role. that\'s all i\'m saying',tag:'Poppywood PD',comments:['a cop role??','the method acting begins','you\'re going to be so good','plot twist']},
 'police.cell-song':{kind:'tiktok',beats:[sing(7,5.5)],caption:'wrote this in a cell. long story',tag:'original sound · {name}',comments:['wait why were you in a cell','this is actually beautiful','free {name} (they\'re fine)','the acoustics in there tho']},
 // County Courthouse
 'court.steps':{kind:'tv',beats:[talk(3),{action:2}],variant:'news',title:'PNN',sub:'statement outside County Courthouse',lines:['{name} speaks outside the courthouse','the case continues tomorrow'],comments:['said it with their chest','the PR team wrote a good one','classy statement','we stand with them']},
 'court.outfit':{kind:'paparazzi',beats:[walkIn,...poses],variant:'bestdressed',title:'Dressed For The Verdict',sub:'{name} turns the courthouse steps into a catwalk'},
 'court.witness':{kind:'sketch',beats:[talk(3),{action:21}],title:'L. Moreau',sub:'{name} speaks up for {with} on the stand'},
 'court.sue':{kind:'sketch',beats:[{action:6},{action:11}],title:'L. Moreau',sub:'{name} v. the label that leaked the song'},
 'court.copyright':{kind:'sketch',beats:[{action:6},{action:42}],title:'L. Moreau',sub:'The jury finds for {name}'},
 'court.gallery':{kind:'sketch',beats:[{action:41},{action:2}],title:'L. Moreau',sub:'In the gallery: {name}, studying the room for a role'},
 'court.closing':{kind:'sketch',beats:[{action:21},{action:6}],title:'L. Moreau',sub:'{name} delivers a closing the jury won\'t forget'},
 // Your home
 'home.tour':{kind:'igStory',beats:vlog,caption:'welcome in 🏠',tag:'home',comments:['the decor!!','i\'d never leave','where is that couch from','dream home']},
 'home.party':{kind:'igStory',beats:party,caption:'small get-together. very small. 80 people',tag:'home',comments:['wait is that who i think it is','the guest list!!','invite me next time 😩','screaming']},
 'home.personal':{kind:'igPost',beats:[{action:12,seconds:2.4},{action:10}],caption:'a real one. thank you for being here through all of it',comments:['we love you','this made me cry','proud of you','here for all of it']},
 'home.live':{kind:'live',beats:[talk(2.5),{action:14},sing(7,4)],caption:'new song, who wants to hear it',comments:['PLAY IT','omg the new song','i\'m recording this','THE BRIDGE']},
 'home.demo':{kind:'studio',beats:[sing(2,4),{action:2}],title:'bedroom demo v3',sub:'recorded at home',comments:['that\'s good enough to release as is','the room sound is cute','send it to the label','we\'re there']},
 'home.practice':{kind:'tiktok',beats:dance(32,33,31),caption:'practising the routine in the living room. neighbours, sorry',tag:'{song} · {name}',comments:['the dedication','the neighbours are getting a free show','tutorial please','we stan a hard worker']},
 'home.looks':{kind:'igStory',beats:poses,caption:'which one for tonight? 1, 2, 3 or 4',tag:'fit check',comments:['3!!!','all of them','the second one ate','do 4 and thank me later']},
 'home.studio-session':{kind:'studio',beats:[sing(2,4.5)],title:'{song} · home studio',sub:'late session',comments:STUDIO_TALKBACK},
 'home.pool-party':{kind:'igStory',beats:party,caption:'pool open 🌴',tag:'the Hills',comments:['the view from up there','this is a music video','the vibes are immaculate','jealous is an understatement']},
 'home.bonfire':{kind:'igStory',beats:party,caption:'beach, fire, the best people',tag:'the beach',comments:['the sound of the waves 🥹','so cosy','who brought the guitar','core memory']},
 'home.sunrise-set':{kind:'fancam',beats:[sing(7,5.5)],caption:'they played as the sun came up. unreal',lines:['THE SUNRISE','ON THE SAND','I\'LL NEVER FORGET THIS'],comments:['best morning of my life','the light!!','i didn\'t sleep and it was worth it','core memory']},
 'home.festival':{kind:'fancam',backdrop:'concert',beats:[sing(1,5),{action:45}],caption:'they threw a whole festival on their island',lines:['THEIR OWN FESTIVAL','THE STAGE','LEGEND'],comments:FANCAM_COMMENTS},
 'home.retreat':{kind:'studio',beats:[sing(7,4),{action:10}],title:'island sessions with {with}',sub:'songwriting retreat',comments:['that\'s the duet','the island energy is in this one','write ten more','we have an album']},
 // The airport and your jet
 'jet.selfie':{kind:'igPost',beats:selfie,caption:'office for the day ☁️',comments:POST_COMMENTS},
 'jet.partner':{kind:'paparazzi',beats:[{action:19},{action:22}],title:'Paris, Just For Dinner',sub:'{name} and {with} spotted at a candlelit table',lines:PAP_QUOTES,backdrop:'street'},
 'jet.crew':{kind:'igStory',beats:[{action:10},{action:34,seconds:2.6}],caption:'wheels up, festival bound ✈️',tag:'Skylark',comments:['the crew!!','see you at the festival','jet life','take me']},
 'jet.tour':{kind:'texts',from:'Manager',lines:['them: dates are locked 🌍','them: 42 shows. 5 continents','them: tickets go on sale friday','me: WE\'RE GOING EVERYWHERE','them: get some sleep on the flight']},
 'jet.livestream':{kind:'live',beats:[talk(2.5),{action:26},{action:16,seconds:1.2}],caption:'big news from 40,000 feet',comments:['WHAT IS IT','a tour??','i\'m shaking','THE ANNOUNCEMENT']},
 'jet.write':{kind:'igStory',beats:[sing(7,4)],caption:'writing at 40,000 feet',tag:'somewhere over the ocean',comments:['new music??','the clouds as inspo','play the whole thing','i need this song']},
 'jet.rehearse':{kind:'igStory',beats:[sing(1,4)],caption:'setlist check in the air',tag:'40,000 feet up ✈️',comments:['the tour is going to be insane','live vocals in a plane??','i\'ve got my tickets','ready ready ready']},
};

// Names for each tier of a career move, as Essential Popstar 2.5 words them.
const at=(tier:number,list:string[])=>list[Math.min(tier,list.length-1)];
const TALK_SHOWS=['Wake Up Poppywood','The Kelly Clarkson Show','Jimmy Kimmel Live!','The Tonight Show','Saturday Night Live'];
const PODCASTS=['Static zine podcast','The Zach Sang Show','Call Her Daddy','Hot Ones','The Joe Rogan Experience'];
const RADIO=['WPOP 88.1','KEXP 90.3','BBC Radio 1 98.8','Z100','Radio Songs chart'];
const AWARD_SHOWS=['Poppywood Music Awards','iHeartRadio Music Awards','American Music Awards','MTV VMAs','The Grammys'];
const CONCERTS=['The Bitter End','the Troubadour','Radio City Music Hall','Madison Square Garden','Wembley Stadium'];
const FESTIVALS=['SXSW','Lollapalooza','Governors Ball','Glastonbury','Coachella'];
const GALAS=['the Poppywood Children\'s Hospital gala','Billboard Women in Music','the CFDA Fashion Awards','the Cannes Film Festival','the Met Gala'];
const PREMIERES=['the Poppywood Film Festival','a Sundance premiere','a Netflix premiere','a world premiere','the Venice Film Festival'];
const CEREMONIES=['Poppywood Music Awards','People\'s Choice Awards','Golden Globes','The Grammys','The Oscars'];
const SCREEN=['Big Al\'s Auto','Grey\'s Anatomy','Euphoria','Stranger Things','the new superhero film'];
const BRANDS=['GREY LABEL','H&M','NIKE','PEPSI','LOUIS VUITTON'];
const MAGS=['STATIC','PEOPLE','VANITY FAIR'];
const LABELS=['DistroKid','Fader Label','Atlantic Records','Interscope Records','Universal Music Group'];
const SPORTS=['Panthers','Bulls','Lakers','Wimbledon','Super Bowl'];

// ---- Career moves (the Your star tab), by id and the tier you're doing them at ----
function careerSpec(id:string,tier:number,title:string):Spec|null{
 const withWho=title.match(/ with (.+)$/)?.[1]||'';
 switch(id){
  case 'fame.collab':return {kind:'igPost',beats:[{action:10},{action:6}],caption:withWho?`me and ${withWho}. the song is out now 🎶`:'new song with a friend, out now 🎶',comments:['the collab of the year','i screamed','on repeat','we need a video'],backdrop:'recording',heat:1+tier*.25};
  case 'fame.video':
   if(tier===0)return {kind:'tiktok',beats:dance(31,33),caption:'shot the video on my phone. no budget, all heart',tag:'{song} · {name}',comments:TIKTOK_COMMENTS};
   if(tier===1)return {kind:'youtube',beats:[sing(2,5)],title:'{name} – {song} | A COLORS SHOW',backdrop:'recording',comments:['the colour palette and the voice 😭','one of the best on this channel','the way they closed their eyes','instant favourite']};
   return {kind:'youtube',beats:dance(31,34,33),variant:'premiere',title:'{name} – {song} (Official Music Video)',backdrop:'musicvideo',comments:['the visuals!!!','this video is a movie','the choreography','i\'ve watched it 30 times today'],heat:1+tier*.5};
  case 'fame.concert':return {kind:'fancam',beats:tier>=2?[sing(1,5),{action:45}]:[sing(tier?1:7,5)],caption:`{name} at ${at(tier,CONCERTS)}. i\'m still shaking`,lines:tier>=3?['SOLD OUT','THE WHOLE ARENA','THE BOW 😭']:['I\'M SHAKING','THE VOCALS','FRONT ROW'],comments:FANCAM_COMMENTS,heat:1+tier*.3};
  case 'fame.tour':return {kind:'igStory',beats:[{action:10},sing(1,3)],caption:tier?'tour diary: bus, soundcheck, crowd, repeat':'gig night 🎸',tag:at(tier,['Poppywood','college towns','North America','Europe','world tour']),backdrop:'tourbus',comments:['come to my city!!','the tour bus content','i\'m going to the 14th','the setlist leaked and i\'m excited']};
  case 'fame.festival':return {kind:'fancam',beats:[sing(1,4),{action:34,seconds:2.4}],caption:`{name} at ${at(tier,FESTIVALS)}. the crowd went all the way back`,lines:['THE CROWD','HANDS UP','FESTIVAL SEASON'],comments:FANCAM_COMMENTS,heat:1+tier*.3};
  case 'fame.talk-show':{
   const show=at(tier,TALK_SHOWS);
   return tier<2?{kind:'tv',beats:[talk(3),{action:10}],seated:true,backdrop:'talkshow',title:show,sub:'tonight\'s guest',lines:['next: the new single, live','plus the story behind it'],comments:TV_COMMENTS}
    :{kind:'tv',beats:[sing(1,4.5),{action:45}],backdrop:'talkshow',title:show,sub:'performing “{song}”',lines:['a live performance','stay with us after the break'],comments:['that performance on live tv!!','the vocals live','the band was so good too','career-defining night'],heat:1+tier*.3};
  }
  case 'fame.podcast':return {kind:'podcast',beats:[talk(3),{action:10},{action:2}],seated:true,backdrop:'podcast',title:at(tier,PODCASTS),sub:'{name} on fame, family and the new album',comments:['best episode this year','i listened twice','the story about the first show 😭','clip the bit at 41:20'],heat:1+tier*.3};
  case 'fame.social':
   if(tier===0)return {kind:'tiktok',beats:[{action:24,seconds:1.4},{action:31,seconds:3.2}],caption:'a little something from the new one 👀',tag:'{song} · {name}',comments:['DROP IT NOW','the teaser is teasing','i\'ve heard this 80 times already','release date???']};
   if(tier===1)return {kind:'igPost',beats:poses,caption:'the new single is out now 🎧 link in bio',comments:POST_COMMENTS};
   if(tier===2)return {kind:'tiktok',beats:dance(33,35,31),caption:'do the dance. tag me. i\'m watching all of them',tag:'{song} · {name}',comments:['learning this right now','the hook step!!','my whole school is doing this','i failed but i tried 😭'],heat:1.8};
   return {kind:'billboard',beats:poses,variant:tier>3?'square':undefined,title:'{song}',sub:'out now',lines:['it\'s HUGE','i saw it on my way to work'],heat:tier>3?3:2.2};
  case 'fame.screen':
   if(tier===0)return {kind:'commercial',beats:[{action:14},talk(2.5),{action:7}],title:'BIG AL\'S AUTO',sub:'you\'ll drive away smiling',comments:[]};
   return {kind:'filmset',beats:[{action:11},{action:12,seconds:2.2},{action:13}],title:at(tier,SCREEN),from:'the director',comments:SET_COMMENTS,heat:1+tier*.3};
  case 'fame.label':return {kind:'texts',from:tier?`${at(tier,LABELS)}`:'Manager',lines:tier?['them: it\'s official 🖊️','them: welcome to the family','them: the contracts are signed. the press release goes out at 9','me: i can\'t believe this is real']:['them: your song is live on every platform','them: first stream came from Brazil 😂','me: WAIT','them: go tell everyone']};
  case 'fame.radio':return {kind:'podcast',beats:[talk(3),{action:10}],seated:true,backdrop:'podcast',variant:'radio',title:at(tier,RADIO),sub:tier>3?'Number one: “{song}” by {name}':'Now playing: “{song}”',comments:['heard it in the car and screamed','the DJ played it twice','radio debut!!','it\'s everywhere'],heat:1+tier*.3};
  case 'fame.award-show':return {kind:'tv',beats:[sing(1,4.5),{action:45}],variant:'awards',backdrop:'awards',title:at(tier,AWARD_SHOWS),sub:'performing “{song}”',lines:['live from the awards','the performance of the night'],comments:['performance of the night','the staging!!','that last note','give them the award too'],heat:1+tier*.3};
  case 'fame.brand':
   if(tier<3)return {kind:'commercial',beats:[{action:25},{action:19}],title:at(tier,BRANDS),sub:tier===2?'just keep going':'wear it your way',comments:[]};
   return {kind:'magazine',beats:poses,variant:'ad',title:'',sub:at(tier,BRANDS),lines:['the new campaign'],heat:1+tier*.3};
  case 'fame.judge':return {kind:'tv',beats:[{action:16,seconds:1.6},{action:4},{action:2}],seated:true,backdrop:'talkshow',variant:'judge',title:at(tier,['Poppywood High Talent Show','Rhythm + Flow','America\'s Got Talent','The Voice','American Idol']),sub:'on the panel',lines:['the auditions continue','who goes through tonight?'],comments:['the best judge on the panel','that critique was kind and honest','they pressed the button!!','give them the show']};
  case 'celebrity.party':return {kind:'igStory',beats:party,caption:'what a night',tag:title.replace(/^Go to /,''),comments:STORY_COMMENTS,backdrop:'rooftop'};
  case 'celebrity.gala':return {kind:'carpet',beats:[walkIn,{action:43},...poses],title:at(tier,GALAS),backdrop:'redcarpet',heat:1+tier*.3};
  case 'celebrity.premiere':return {kind:'carpet',beats:[walkIn,{action:14},...poses],title:at(tier,PREMIERES),backdrop:'redcarpet',heat:1+tier*.3};
  case 'celebrity.ceremony':return {kind:'tv',beats:[{action:16,seconds:1.8},{action:10}],variant:'awards',backdrop:'awards',title:at(tier,CEREMONIES),sub:'in the audience tonight',lines:['the nominees are…','the biggest stars in one room'],comments:['the camera cutting to {name} 😭','their reaction!!','the outfit tonight','iconic audience moment']};
  case 'celebrity.outfit':return {kind:'paparazzi',beats:[walkIn,...poses],variant:'bestdressed',title:at(tier,['Homemade And Iconic','The Naked Dress','Archive Royalty','Couture Moment','The Look Of The Night']),sub:'{name} is the best-dressed star of the night',backdrop:tier?'redcarpet':'club',heat:1+tier*.4};
  case 'celebrity.circle':return {kind:'paparazzi',beats:[walkIn,{action:10},{action:22}],title:withWho?`${'{name}'} And ${withWho}: New Best Friends?`:'Seen With The Right Crowd',sub:title,lines:PAP_QUOTES,backdrop:tier>2?'street':'club'};
  case 'celebrity.birthday':return {kind:'igStory',beats:party,caption:'another year 🎂',tag:'birthday',comments:['HAPPY BIRTHDAY!!!','the cake!!','best party of the year','many more 🥳'],backdrop:'club'};
  case 'celebrity.interview':
   if(tier<3)return {kind:'magazine',beats:[{action:38},{action:19}],title:at(tier,MAGS),lines:['“I\'m finally ready to talk”','the rise, the rumours, the record','inside the year that changed everything','plus: the songs that saved me'],heat:1+tier*.3};
   return {kind:'tv',beats:[talk(3),{action:13}],seated:true,backdrop:'talkshow',title:at(tier,['','','','Diane Sawyer','Oprah']),sub:'in their own words',lines:['an exclusive interview','the whole story, at last'],comments:['i wasn\'t ready for that','so honest','we love you','this changed how i see them'],heat:2};
  case 'celebrity.reality':return {kind:'tv',beats:[talk(2.5),{action:17},{action:10}],variant:'confessional',backdrop:'livingroom',blur:3,title:at(tier,['Blind Date Poppywood','Love Island','Selling Sunset','The Real Housewives','{name}: Unfiltered']),sub:tier>3?'the star':'cast member',comments:['the confessional!!','they\'re the best one on the show','the side eye 😭','renewed for season 2 pls']};
  case 'celebrity.documentary':
   if(tier===0)return {kind:'youtube',beats:vlog,title:'a week in my life (episode 1)',comments:['more vlogs please','the studio part!!','you\'re so real','subscribed for this series']};
   return {kind:'youtube',beats:[{action:12,seconds:2.2},{action:10},sing(1,2.5)],variant:'trailer',title:'{name}: In Their Own Words | Official Trailer',sub:at(tier,['','VICE','PRIME VIDEO','NETFLIX','IN CINEMAS']),comments:['i\'m going to cry the whole time','the footage from the early days 😭','release date please','this is going to be huge'],heat:1+tier*.3};
  case 'celebrity.share':
   if(tier===0)return {kind:'igPost',beats:poses,caption:'recent ✨',comments:POST_COMMENTS};
   if(tier===1)return {kind:'live',beats:[{action:14},{action:10},talk(2.5)],caption:'come hang, i\'m live',comments:['HI {name}!!!','say hi to me pls','i\'m crying you read my comment','stay on longer']};
   if(tier===2)return {kind:'youtube',beats:vlog,title:'a day in my life (it\'s chaotic)',comments:['the morning routine!!','you\'re so real','more vlogs','this is my comfort video now']};
   if(tier===3)return {kind:'igStory',beats:[{action:46,seconds:1.6},{action:19}],caption:'get ready with me for tonight',tag:'Vogue',comments:['the glow up','what is that lip colour','this took 3 hours and it shows','stunning']};
   return {kind:'igPost',beats:poses,caption:'🤍',comments:['the most liked photo ever??','history','i was here','ICONIC'],heat:3};
  case 'celebrity.sports':return {kind:'tv',beats:[{action:16,seconds:1.6},{action:34,seconds:2.4}],variant:'bigscreen',backdrop:null,title:at(tier,SPORTS),sub:'in the house tonight!',comments:['the jumbotron found {name} 😭','the whole stadium cheered','they danced on the big screen!!','best timeout ever']};
  case 'celebrity.announcement':
   if(tier===0)return {kind:'igStory',beats:[{action:22}],caption:'something\'s coming 🤫',tag:'soon',comments:['WHAT IS IT','i can\'t take this','an album??','the tease!!']};
   if(tier===1)return {kind:'tiktok',beats:[{action:26},{action:34,seconds:2.6}],caption:'surprise. new album. out friday',tag:'{name}',comments:['FRIDAY?!','i\'m not ready','clear the charts','i need a day off work']};
   if(tier===2)return {kind:'igPost',beats:[{action:12,seconds:2.4}],caption:'i\'m taking some time for me. i\'ll be back, i promise',comments:['take all the time you need','we\'ll be here','proud of you for this','rest well 🤍']};
   if(tier===3)return {kind:'x',beats:[{action:24}],caption:'it\'s midnight. the album is out. go.',comments:['NO WARNING?!','track 4 though','i\'m not sleeping tonight','album of the year already'],heat:2};
   return {kind:'tv',beats:[talk(3.5),{action:13},{action:14}],variant:'news',backdrop:'talkshow',seated:true,title:'PNN',sub:'announcing their retirement, live',lines:['an era comes to an end','tributes pour in from around the world','what a career'],comments:['NO','i\'m not okay','what a career','thank you for everything'],heat:2.5};
  case 'celebrity.donation':
   if(tier<3)return {kind:'igPost',beats:[{action:25,seconds:1.4},{action:10}],caption:'giving back to the place that raised me 🤍',comments:['this is why we love you','so generous','faith in humanity restored','proud fan']};
   return {kind:'news',beats:[{action:25},{action:14}],title:tier>3?'{name} Launches A $100M Foundation':`{name} Pledges ${tier===3?'$10M':'$1M'} To Children\'s Charity`,sub:'“This is the most important thing I\'ll ever do”',lines:['Donation among the largest ever by a musician','Fans start matching drives worldwide','Charity says the gift will change thousands of lives'],heat:2};
  case 'celebrity.carpet-moment':return {kind:'carpet',beats:[walkIn,{action:10},{action:14},{action:43}],title:at(tier,PREMIERES.map((p,i)=>i===4?'the Met Gala steps':i===3?'the Oscars':p)),backdrop:'redcarpet',heat:1+tier*.4};
  case 'starQuality.presence':return {kind:'igStory',beats:[{action:43},{action:33,seconds:3}],caption:'working on it',tag:'rehearsal',comments:['the work ethic','you already own the room','teach me','stage presence 100'],backdrop:'rehearsal'};
  case 'starQuality.style':
   if(tier<3)return {kind:'igPost',beats:poses,caption:'new look, who dis',comments:['the FIT','where is this from','style icon behaviour','serve']};
   if(tier===3)return {kind:'magazine',beats:poses,title:'i-D',lines:['the new rules of cool','style without a manual','the faces of the season','plus: the stylist edit']};
   return {kind:'carpet',beats:[walkIn,...poses],variant:'runway',title:'Paris Fashion Week',from:'Runway Wire',backdrop:'redcarpet',heat:2.5};
 }
 return null;
}

// ---- Opportunities you show up for, by opportunity ----
function offerSpec(id:string,title:string,place:string):Spec|null{
 const where=title.replace(/^[^:]*:\s*/,'');
 switch(id){
  case 'opening-slot':case 'festival-slot':case 'concert-booking':case 'residency':
   return {kind:'fancam',beats:[sing(1,5),{action:45}],caption:`{name} live. ${where}`,lines:['THEY\'RE ON','THE VOCALS','THE BOW 😭'],comments:FANCAM_COMMENTS,backdrop:place==='club'?'club':'concert'};
  case 'collab-offer':case 'producer-session':case 'vocal-coach':case 'voice-role':
   return {kind:'studio',beats:[sing(2,4.5),{action:2}],title:id==='voice-role'?'animated feature · voice session':id==='vocal-coach'?'vocal session · warm-ups':'{song} · new session',sub:where,comments:STUDIO_TALKBACK};
  case 'remix-offer':return {kind:'tiktok',beats:dance(35,31),caption:'the remix just hit the club for the first time',tag:'{song} (remix) · {name}',comments:['the remix is better??','the drop!!','club anthem','add it to every playlist'],backdrop:'club'};
  case 'choreographer':return {kind:'tiktok',beats:dance(33,36,31),caption:'new choreo just dropped. learn it',tag:'{song} · {name}',comments:['the hook step','tutorial pls','the choreographer is a genius','learning this tonight']};
  case 'label-offer':case 'distribution-deal':case 'songwriting-deal':case 'playlist-add':
   return {kind:'texts',from:'Manager',lines:id==='playlist-add'?['them: check the playlist 👀','them: you\'re on it. near the top','me: NO WAY','them: told you this song was special']:['them: they loved you','them: the paperwork is done. you\'re officially signed 🖊️','me: is this real','them: very real. celebrate tonight']};
  case 'business-launch':case 'lifestyle-brand':return {kind:'igPost',beats:[{action:26},{action:19}],caption:'it\'s here. my own line, out now 🛍️',comments:['adding to cart','the packaging!!','sold out in 4 minutes??','i need everything']};
  case 'tv-appearance':case 'guest-appearance':case 'interview-special':case 'panel':
   return {kind:'tv',beats:[talk(3),{action:10},{action:2}],seated:true,backdrop:'talkshow',title:id==='panel'?'Industry Panel':'Tonight',sub:'special guest',lines:['coming up after the break','the interview everyone\'s talking about'],comments:TV_COMMENTS};
  case 'award-invite':case 'host-ceremony':
   return {kind:'tv',beats:[talk(3),{action:10},{action:14}],variant:'awards',backdrop:'awards',title:'Live from {venue}',sub:id==='host-ceremony'?'your host tonight':'presenting tonight',lines:['the biggest night of the year','the envelope, please'],comments:['best host in years','the jokes landed','the outfit change!!','give them the job every year']};
  case 'radio-interview':return {kind:'podcast',beats:[talk(3),{action:10}],seated:true,backdrop:'podcast',variant:'radio',title:'WPOP 88.1',sub:'{name}, live in the studio',comments:['heard it in the car','the DJ is a fan','they played the new one!','call-in segment was so cute']};
  case 'magazine-cover':case 'cover-story':return {kind:'magazine',beats:poses,title:'ICON',lines:['“This is just the beginning”','the cover story','how a voice took over the world','the new generation']};
  case 'brand-endorsement':case 'fashion-ambassador':return {kind:'commercial',beats:[{action:25},{action:19}],title:id==='fashion-ambassador'?'MAISON VERA':'GLOW',sub:id==='fashion-ambassador'?'the new face of the house':'shine like you mean it',comments:[]};
  case 'luxury-partnership':return {kind:'magazine',beats:poses,variant:'ad',title:'',sub:'AURELIA',lines:['the new campaign']};
  case 'stylist-offer':return {kind:'igPost',beats:poses,caption:'fit check with the new stylist 🪡',comments:['the stylist understood the assignment','new era','the tailoring!!','serve']};
  case 'acting-role':return {kind:'filmset',beats:[{action:11},{action:12,seconds:2.2},{action:13}],title:where||'Untitled Feature',from:'the director',comments:SET_COMMENTS};
  case 'celebrity-event':case 'red-carpet-invite':return {kind:'carpet',beats:[walkIn,{action:43},...poses],title:where||'{venue}',backdrop:'redcarpet'};
  case 'fashion-event':case 'front-row':case 'designer-dress':return {kind:'paparazzi',beats:[walkIn,...poses],variant:'bestdressed',title:id==='front-row'?'Front Row, Centre':'Fashion\'s New Favourite',sub:'{name} steals the show at fashion week',backdrop:'redcarpet'};
  case 'reality-offer':return {kind:'tv',beats:[talk(2.5),{action:17},{action:10}],variant:'confessional',backdrop:'livingroom',blur:3,title:'',sub:'cast member',comments:['the confessional!!','best one on the show','the side eye 😭','renewed pls']};
  case 'documentary-offer':return {kind:'youtube',beats:[{action:12,seconds:2.2},{action:10},sing(1,2.5)],variant:'trailer',title:'{name}: In Their Own Words | Official Trailer',sub:'STREAMING SOON',comments:['i\'m going to cry the whole time','release date please','the footage!!','this is going to be huge']};
  case 'sports-invite':return {kind:'tv',beats:[{action:16,seconds:1.6},{action:34,seconds:2.4}],variant:'bigscreen',backdrop:null,title:'Panthers',sub:'in the house tonight!',comments:['the jumbotron found {name} 😭','the whole stadium cheered','best timeout ever']};
  case 'date-call':return {kind:'paparazzi',beats:[walkIn,{action:19},{action:22}],title:'{name} And {with}: It\'s Official?',sub:'Spotted on a date night at Velour',lines:PAP_QUOTES,backdrop:'club'};
  // What posting brings (classic-socials): runway and campaign work, paid posts, podcasts, sounds and creator work.
  case 'modelling-gig':return {kind:'carpet',beats:[walkIn,...poses],variant:'runway',title:where||'The Show',from:'Runway Wire',backdrop:'redcarpet',heat:2};
  case 'campaign-shoot':return {kind:'magazine',beats:poses,variant:'ad',title:'',sub:'MAISON VERA',lines:['the new campaign']};
  case 'sponsored-post':return {kind:'igPost',beats:poses,caption:'obsessed with this one #ad',comments:['ok i\'m buying it','the way you made an ad look good','link??','sold out already 😭']};
  case 'podcast-guest':return {kind:'podcast',beats:[talk(3),{action:10},{action:2}],seated:true,backdrop:'podcast',title:where||'The Static Hour',sub:'{name} tells the whole story',comments:['the story about the first show 😭','best episode this year','i listened twice','clip the bit at 41:20']};
  case 'brand-challenge':return {kind:'tiktok',beats:dance(33,36,31),caption:'new challenge. your turn 👇',tag:'#challenge · {name}',comments:['doing this tonight','the hook step!!','my whole class is doing it','brand deal looks good on you']};
  case 'creator-collab':return {kind:'tiktok',beats:dance(35,31),caption:'we had way too much fun filming this',tag:'{song} · {name}',comments:['the collab of the year','you two need a series','the bloopers pls','iconic duo']};
  case 'brand-haul':return {kind:'tiktok',beats:[{action:26},{action:19}],caption:'unboxing the PR box. honest thoughts 📦',tag:'original sound · {name}',comments:['the packaging!!','adding to cart','honest review queen','that last piece though']};
  case 'sync-deal':return {kind:'texts',from:'Manager',lines:['them: the music supervisor called back','them: they want {song}. it\'s licensed','me: WAIT where is it going','them: you\'ll hear it everywhere. trust me']};
  case 'paid-appearance':case 'paid-exclusive':case 'party-invite':case 'hang-out':case 'private-gathering':case 'brand-trip':case 'intro-call':
   return {kind:'igStory',beats:party,caption:id==='brand-trip'?'work trip, apparently ✈️':'what a night',tag:where||'tonight',comments:STORY_COMMENTS};
 }
 return null;
}

// ---- Things you do with a star in the room ----
function socialSpec(kind:string):Spec|null{
 if(kind==='photo')return {kind:'paparazzi',beats:[{action:14},{action:10},...poses],title:'{name} And {with}: Picture Perfect',sub:'The two stars pose up a storm',lines:PAP_QUOTES};
 if(kind==='date')return {kind:'paparazzi',beats:[{action:19},{action:22},{action:18}],title:'{name} And {with}: It\'s Official?',sub:'Spotted on a date and looking very cosy',lines:PAP_QUOTES,heat:1.6};
 if(kind==='breakup')return {kind:'x',beats:[{action:12,seconds:2.4}],caption:'{with} and i have decided to go our separate ways. please be kind.',comments:['NOOOO','i need to lie down','not my favourite couple 😭','we were not ready for this'],heat:2};
 return null;
}

const homeRoom=(home:string):LocationId=>home==='starter'?'bedroom':'livingroom';
const PHOTO=new Set<FrameKind>(['igPost','x','carpet','magazine','paparazzi','news','mugshot','sketch','billboard']);
/** Frames that paint their own backdrop behind you. */
const PAINTED=new Set<FrameKind>(['magazine','mugshot','sketch','billboard','texts']);
const DEFAULT_COMMENTS:Partial<Record<FrameKind,string[]>>={tiktok:TIKTOK_COMMENTS,igStory:STORY_COMMENTS,x:X_COMMENTS,igPost:POST_COMMENTS,fancam:FANCAM_COMMENTS,tv:TV_COMMENTS,studio:STUDIO_TALKBACK,filmset:SET_COMMENTS,youtube:TIKTOK_COMMENTS,live:TIKTOK_COMMENTS,podcast:TV_COMMENTS};

/** The frame for something you just did, or null when it still plays as a room scene. */
// Opportunities that play the same frame count as one kind of thing, so two in a row get told apart.
const OFFER_FAMILY:Record<string,string>={};
for(const [family,ids] of Object.entries({
 show:['opening-slot','festival-slot','concert-booking','residency'],
 session:['collab-offer','producer-session','vocal-coach','voice-role'],
 signing:['label-offer','distribution-deal','songwriting-deal','playlist-add'],
 launch:['business-launch','lifestyle-brand'],
 tv:['tv-appearance','guest-appearance','interview-special','panel'],
 ceremony:['award-invite','host-ceremony'],
 cover:['magazine-cover','cover-story'],
 ad:['brand-endorsement','fashion-ambassador'],
 carpet:['celebrity-event','red-carpet-invite'],
 fashion:['fashion-event','front-row','designer-dress'],
 runway:['modelling-gig','campaign-shoot'],
 creator:['brand-challenge','creator-collab','brand-haul'],
 date:['date-call'],
 party:['paid-appearance','paid-exclusive','party-invite','hang-out','private-gathering','brand-trip','intro-call'],
}))for(const id of ids)OFFER_FAMILY[id]=family;
const SWAP_FAMILY:Record<string,string>={'move:arena.hit':'show','move:arena.opener':'show','offer:party':'party','action:celebrity.party':'party','offer:show':'show','action:fame.concert':'show','action:fame.festival':'show'};
function familyOf(result:any):string{
 if(result?.kind==='offer')return `offer:${OFFER_FAMILY[result.id]||result.id}`;
 if(result?.kind==='social')return result.social==='date'?'offer:date':`social:${result.social}`;
 return `${result?.kind}:${result?.id}`;
}
// One plan per result: re-renders and going back to it show the same frame, and only a new action moves the history on.
const PLANNED=new WeakMap<object,FramePlan|null>();
export function framePlan(result:any,place:string|null,home:string,game?:any):FramePlan|null{
 if(result&&typeof result==='object'&&PLANNED.has(result))return PLANNED.get(result)!;
 const plan=buildPlan(result,place,home,game);
 if(result&&typeof result==='object')PLANNED.set(result,plan);
 return plan;
}
function buildPlan(result:any,place:string|null,home:string,game?:any):FramePlan|null{
 let spec:Spec|null=null;
 // Vice City's actions and opportunities have their own frames (vice-plans.ts); a null there plays no frame at all.
 const vice=result?.kind==='move'?VICE_MOVE_FRAMES:result?.kind==='offer'?VICE_OFFER_FRAMES:null;
 if(vice&&result.id in vice){spec=vice[result.id] as Spec|null;if(!spec)return null;}
 // Streamer Life's actions went out live: a clip, a local page's post, your stream's chat, or plainly (stream-plans.ts).
 else if(result?.kind==='move')spec=MOVES[result.id]||(streamSpec(result,game) as Spec|null)||(offcamSpec(result) as Spec|null)||null;
 else if(result?.kind==='action')spec=careerSpec(result.id,result.tier??0,result.title||'');
 else if(result?.kind==='offer')spec=offerSpec(result.id,result.title||'',result.place||place||'');
 else if(result?.kind==='social'&&!result.rejected)spec=socialSpec(result.social);
 if(!spec)return null;
 const at=place||result?.place||null;
 // Same result, different dressing: words, sometimes the frame, and a nod when the place, person or kind repeats.
 const family=familyOf(result);
 // Off-camera frames (offcam-plans.ts) are your own people's words: no fan comments mixed in.
 if(!(spec as any).steady){
  const varied=varyFrame(spec,{family,swap:SWAP_FAMILY[family],place:at,placeName:at?placeInfo(at)?.name||null:null,with:result?.with||null},recentFrames());
  rememberFrame(varied.record);
  spec=varied.spec as Spec;
 }
 const scene=at?sceneFor(at,result.kit,home):null,room=scene?scene.location:homeRoom(home);
 const backdrop:Backdrop=spec.backdrop!==undefined?spec.backdrop:PAINTED.has(spec.kind)?null:spec.kind==='fancam'&&!['yacht','home'].includes(at||'')?'concert':room;
 // Where the place's own scene sits you down (the label office's visitor chair), the frame does too: standing in
 // that room puts you among the chairs.
 const seated=spec.seated??(!!scene?.seated&&backdrop===room);
 // Text threads have nobody on camera: the beat only sets how long the messages take to arrive.
 const beats=spec.kind==='texts'?[{action:0,seconds:1.1*(spec.lines?.length||3)+.5}]:spec.beats||[{action:1}];
 return {...spec,caption:spec.caption??'',title:spec.title??'',sub:spec.sub??'',lines:spec.lines??[],from:spec.from??'',beats,backdrop,
  comments:spec.comments||DEFAULT_COMMENTS[spec.kind]||POST_COMMENTS,
  photo:spec.photo??PHOTO.has(spec.kind),heat:spec.heat??1,seated,blur:spec.blur??(spec.kind==='paparazzi'?2:undefined)};
}
/** Fills a frame's words in: your name, who you're with and your latest song, the city's own club, studio and airport,
 * and where it happened: {venue} is the place's name in this city (The Met), {event} this week's show there (the
 * Cosmopolitan Influencer Awards), or the venue in a week with no show. */
export function fill(text:string|null|undefined,v:{name:string;with?:string|null;song?:string|null;venue?:string|null;event?:string|null}){
 if(typeof text!=='string')return '';
 const venue=v.venue||'the venue',event=eventTitle(v.event)||midSentence(venue);
 return here(text).replace(/\{name\}/g,v.name).replace(/\{with\}/g,v.with||'a friend').replace(/\{song\}/g,v.song||'the new single')
  .replace(/\{venue\}/g,venue).replace(/\{event\}/g,event);
}
export {DANCES};
/** What a place action looks like on camera, for its picture on the place screen: its moves, room and seat. */
// A Vice City action's picture is its frame's scene: the same room and the same people around you.
export function moveLook(id:string):{kind:FrameKind;beats:Beat[];backdrop?:Backdrop;seated?:boolean;crowd?:Extra[]}|null{
 const sp=(VICE_MOVE_FRAMES[id] as Spec|null|undefined)||MOVES[id];
 return sp?{kind:sp.kind,beats:sp.beats||[],backdrop:sp.backdrop,seated:sp.seated,crowd:sp.crowd}:null;
}
