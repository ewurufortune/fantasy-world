// Fantasy World is all medieval: no scene may play in one of the Popstar or Going Live rooms this app was reskinned
// from (red carpets with sponsor boards, studios, offices, nightclubs, police stations, superyachts, kitchens with
// fridges). Every old room id still named anywhere in the code (scene plans, tile shots, drama cards, story quests)
// is sent here to the medieval room that fits what happens in it: a red-carpet arrival is a procession up to the Red
// Keep, an awards stage is the royal stand at the Tourney Grounds, a nightclub is The Chameleon, a cell is the black
// cells. src/realm-rooms.ts applies it to the art tables and the scene views; scripts/realm-rooms.test.mjs checks that
// every room in src/location-assets.ts lands on a medieval one.

/** The Realms' own rooms (scripts/blender-fantasy-world/rooms.py and realm_rooms.py). */
export const MEDIEVAL_SHARED=['sl-club','sl-arsht','gl-setup','sl-court','sl-police','sl-yacht'];
export const isMedieval=id=>typeof id==='string'&&(id.startsWith('fw-')||MEDIEVAL_SHARED.includes(id));

const TO={
 // The Tourney Grounds: the lists, the royal stand, a knight's pavilion, the procession in.
 'sl-arsht':['arena-crowd','gl-ring','gl-pitch','sl-loandepot','sl-speedway','sl-birdbowl'],
 'fw-royalbox':['awards','gl-awards','talkshow','landmark-musicshow'],
 'fw-pavilion':['backstage','arena-wing','arena-dressing','arena-soundcheck','backlot-trailer','home-closet'],
 'fw-procession':['redcarpet','events-arrival','backlot-photo','landmark-timessquare','landmark-eiffel','landmark-stagedoor','jet-stairs'],
 // The Chameleon, Dandelion's cabaret in Novigrad, and the music room upstairs.
 'sl-club':['club','velour-floor','velour-vip','club-bar','casino-floor','casino-cardroom','landmark-karaoke','landmark-apollo','landmark-lantern','landmark-opera','backlot-soundstage','musicvideo'],
 'fw-musicroom':['recording','studio-live','studio-lounge','home-studio','gl-studio','rehearsal','landmark-radio'],
 // The Red Keep: the feast hall, its steps, the small council, the black cells, a guest chamber.
 'fw-feasthall':['events-table','events-afterparty','sl-versailles'],
 'fw-keepsteps':['courthouse-steps','court-hallway','events-press','label-press','rooftop'],
 'sl-court':['courtroom','court-witness'],
 'sl-police':['police','police-desk','police-briefing'],
 'fw-dungeon':['police-cell','police-interview','vc-warehouse'],
 'fw-bedchamber':['hotel','vc-motel','landmark-wellness-suite','landmark-therapy'],
 // A maester's study at the Citadel: offices, boardrooms, the label, a two-person talk.
 'fw-study':['office','label-lobby','label-boardroom','podcast','sl-frost'],
 // The Fishmonger's Square: streets, cafés, stalls, corners and conventions.
 'fw-market':['street','cafe','landmark-market','landmark-kiosk','landmark-baile','landmark-convention','club-door','vc-corner','vc-calleocho','vc-wynwood',
  'gl-calleocho','gl-wynwood','gl-sandwich','gl-convention','gl-bodyshop','sl-bayfront','sl-designdistrict','sl-metromover','sl-worldcenter'],
 'fw-stables':['tourbus','vc-garage','vc-bodyshop'],
 'fw-kitchen':['home-kitchen','backlot-craft','jet-galley'],
 // Your room at The Prancing Pony is home.
 'gl-setup':['livingroom','livingroom-v2','livingroom-vice','bedroom','sl-grovehouse'],
 'fw-godswood':['home-pool','landmark-park','landmark-wellness-courtyard','landmark-shrine','sl-jungleisland','sl-venetianpool','sl-vizcaya'],
 // Your ship at the Grey Havens: anything on the water or travelling.
 'sl-yacht':['yacht-deck','yacht-salon','yacht-bow','yacht-hottub','yacht-sundeck','jet-cabin','jet-lounge','landmark-pier','landmark-beach','home-beach','sl-crandon','sl-edgewater','sl-mia'],
 'fw-kaermorhen':['sl-gym'],
 'fw-hogwarts':['landmark-academy','sl-umiami'],
};
export const REALM_ROOM=Object.fromEntries(Object.entries(TO).flatMap(([to,from])=>from.map(id=>[id,to])));
/** Any other city's rooms (London, Lagos, Tokyo ...) are streets and squares: the market. */
const FALLBACK='fw-market';

/** The medieval room an old room id plays in (a medieval id is kept). */
export function realmRoomId(id){
 if(!id||isMedieval(id))return id;
 return REALM_ROOM[id]||FALLBACK;
}
/** A frame's backdrop: the concert stage (a pop arena with phones in the air) is The Chameleon's stage. */
export function realmBackdropId(backdrop){
 if(backdrop==null)return backdrop;
 return backdrop==='concert'?'sl-club':realmRoomId(backdrop);
}
