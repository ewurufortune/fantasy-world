// Pitch scenes: the calls that come in at Next Week, played as someone at the place asking you in person.
// Calls are grouped by the scene they play in, so a run of pitches in the same room keeps its background and only
// the person talking changes. Their words are Essential Popstar 2.5's (PoppyPhone.CallLines) wherever 2.5 has them.
import * as Star from './classic-star.js';
import * as Word from './classic-word.js';

// The close-up scene each place plays in (src/classic/star-scenes.ts, deal kit). Kept here so the order can be tested.
export const PITCH_ROOM={label:'office',arena:'backstage',studio:'recording',club:'club',events:'redcarpet',backlot:'musicvideo',yacht:'rooftop',jet:'hotel',police:'street',court:'street',home:'livingroom'};
const ROOM_ORDER=['office','recording','backstage','club','redcarpet','musicvideo','rooftop','hotel','street','livingroom'];
export const pitchRoom=place=>PITCH_ROOM[Star.baseOf(place)]||'street';

/** The calls in the order they play: grouped by room (the order they first came in decides which room goes first),
 * keeping their own order inside each room. */
export function pitchOrder(calls){
 const first=new Map();
 calls.forEach((c,i)=>{const r=pitchRoom(c.place);if(!first.has(r))first.set(r,i);});
 return calls.map((c,i)=>({c,i,r:pitchRoom(c.place)})).sort((a,b)=>first.get(a.r)-first.get(b.r)||ROOM_ORDER.indexOf(a.r)-ROOM_ORDER.indexOf(b.r)||a.i-b.i).map(x=>x.c);
}

// How someone from the industry introduces themselves face to face. 2.5's phone line is "Hi, this is {role}.";
// in person a few roles need rewording so they read as one person ("the fashion house" can't say "I'm the fashion house").
const SAID_ROLE={
 'their tour manager':"the headliner's tour manager",
 'their manager':"the artist's manager",
 'the fashion house':'with the fashion house',
 "the designer's team":"with the designer's team",
 "the brand's PR team":"with the brand's PR team",
};
/** Who's pitching: a celebrity, or someone from the industry by their job. */
export function pitchCaller(offer){
 const who=Star.callerOf(offer);
 if(who.star)return who;
 // "I'm Marcus, the headliner's tour manager." / "I'm Amara, with the fashion house." The nameplate is callerOf's.
 const said=`${who.first}, ${SAID_ROLE[who.role]||who.role}`;
 return {...who,said};
}
/** What they say, as paragraphs: 2.5's call lines with a face-to-face hello. */
// Face to face, by job: a few ways in, so a run of pitches doesn't all open the same way.
const FACE_ROLE=[r=>`Hi! I'm ${r}.`,r=>`Got a second? I'm ${r}.`,r=>`Hey there! I'm ${r}.`,r=>`Sorry to interrupt. I'm ${r}.`,r=>`Good, I caught you. I'm ${r}.`];
const FACE_PARTNER=['Hi! I could be your next business partner.','Got a minute? I could be your next business partner.','Hey there! I could be your next business partner.'];
/** What they say, as paragraphs. `prev` is the pitch just before, so the same person back to back says "Me again!". */
export function pitchLines(s,offer,prev=null){
 const lines=Star.callLines(s,offer,prev),who=pitchCaller(offer);
 // A phone call keeps its phone hello; a skipped intro stays skipped (the nameplate shows who it is).
 if(Star.sameCaller(offer,prev)||offer.medium==='call'||Star.introSkipped(offer,prev))return lines;
 const hello=who.star?Star.helloFor(offer,who):who.role==='a business partner'?Star.pickFrom(offer,FACE_PARTNER):Star.pickFrom(offer,FACE_ROLE)(who.said);
 return [hello,...lines.slice(1)];
}
/** The pitch in two beats: why they came to you, then the deal and when (the deal box shows on the second). */
export function pitchBeats(s,offer,prev=null){
 const lines=pitchLines(s,offer,prev),at=lines.findIndex(l=>Object.values(Word.DEAL_LEAD).includes(l)),cut=at>0?at:lines.length-1;
 return [lines.slice(0,cut).join(' '),lines.slice(cut).join(' ')];
}

// ---- after you show up: what happened, as narration (not the opportunity's title read out) ----
const lowerFirst=t=>t?t[0].toLowerCase()+t.slice(1):t;
const DID={
 'opening-slot':o=>`You ${lowerFirst(o.title)}. The crowd came early just to see you.`,
 'collab-offer':()=>'You step into the booth and lay down your part. It sounds huge.',
 'label-offer':()=>'You sit down across the table and hear the label out.',
 'festival-slot':()=>'You take the festival stage, and the field sings back every word.',
 'tv-appearance':()=>'The red light comes on, and you nail it live.',
 'radio-interview':()=>'You slip on the headphones and talk music on air.',
 'magazine-cover':()=>'You shoot the cover. The photographer keeps saying “one more”.',
 'brand-endorsement':()=>'You shoot the campaign. The brand loves every frame.',
 'acting-role':()=>'You read for the part and give it everything you have.',
 'award-invite':()=>'You walk into the awards in your best look.',
 'celebrity-event':()=>'You make your entrance, and every head in the room turns.',
 'distribution-deal':()=>'You sign the papers. Your music is going to be everywhere.',
 'concert-booking':()=>'You headline the night to a packed house.',
 'paid-appearance':()=>'You show up, light up the room and collect your fee.',
 'business-launch':()=>'You launch it, and the first orders start rolling in.',
 'party-invite':()=>'You walk into the party like you own the place.',
 'fashion-event':()=>'You take your seat as the first look comes down the runway.',
 'front-row':()=>'You sit front row as the collection comes down the runway.',
 'red-carpet-invite':()=>'You walk the carpet, and the flashes don\'t stop.',
 'cover-story':()=>'You sit for the interview, then shoot the cover.',
 'reality-offer':()=>'The cameras follow you all week, and you give them a show.',
 'documentary-offer':()=>'You let the cameras in and tell your story.',
 'interview-special':()=>'You sit down under the lights and open up.',
 'date-call':o=>`You go out with ${o.who||'them'}, and the night flies by.`,
 'private-gathering':()=>'You sit down to dinner with the most interesting people in town.',
 'fashion-ambassador':()=>'You shoot your first campaign as the new face of the house.',
 'luxury-partnership':()=>'You shoot the campaign out on the water, dripping in the good stuff.',
 'guest-appearance':()=>'You take your seat on the show and charm the whole studio.',
 'host-ceremony':()=>'You host the show and keep the room laughing all night.',
 'panel':()=>'You take the stage, and the room hangs on every word.',
 'paid-exclusive':()=>'You make your appearance, work the room and collect your fee.',
 'sports-invite':()=>'You watch the game from the best seats in the house.',
 'lifestyle-brand':()=>'You launch your line, and the first drop sells fast.',
 'brand-trip':()=>'You pack a bag and head off on the brand trip, everything paid for.',
 'intro-call':o=>`${o.who||'Your friend'} introduces you to ${o.who2||'someone new'}, and you two hit it off.`,
 'wedding':o=>`You and ${o.who||'your partner'} say your vows in front of everyone you love.`,
 'clique-club':()=>'The whole crew takes over the club for the night.',
 'clique-studio':()=>'The whole crew piles into the studio and the ideas don\'t stop.',
 'clique-yacht':()=>'The whole crew heads out on the water for the day.',
 'date-dinner':o=>`You and ${o.who||'your partner'} have the best table on the boat, and eyes only for each other.`,
 'date-dance':o=>`You and ${o.who||'your partner'} dance until the lights come up.`,
 'date-premiere':o=>`You walk in on ${o.who||'your partner'}'s arm, and the cameras love it.`,
 'hang-out':o=>`You and ${o.who||'your friend'} take over the club for the night.`,
 'playlist-add':()=>'Your song goes up on the playlist, and new listeners pour in.',
 'remix-offer':()=>'You hear the remix for the first time. It goes hard.',
 'residency':()=>'You play the first night of your residency to a packed room.',
 'songwriting-deal':()=>'You sign the publishing deal. Your songs have a home.',
 'producer-session':()=>'You spend the day in the studio, trading ideas with the producer.',
 'vocal-coach':()=>'You work through your first lesson. Your voice already feels stronger.',
 'choreographer':()=>'You run the routine step by step until it\'s perfect.',
 'stylist-offer':()=>'You try on look after look until one is perfect.',
 'designer-dress':()=>'You step into the custom look. It fits like a dream.',
 'voice-role':()=>'You step up to the mic and find the character\'s voice.',
};
/** The line that opens the scene after you show up for an opportunity. */
export function shownUpLine(result){
 const f=DID[result.id]||Star.opportunity(result.id)?.did;
 return f?f({title:result.title||'',who:result.who?.name,who2:result.who2?.name}):'You show up and make it count.';
}
export const SHOWN_UP_IDS=Object.keys(DID);
