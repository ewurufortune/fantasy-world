// Classic mode: what you post on Instagram and TikTok, and the opportunities and deals posting brings.
// Each post type is an action like the ones at places on the map: it costs energy, gives XP in its stat, rests for a
// week, and can bring an opportunity, which lands in that app's DMs straight away (classic-socials.js).
//
// Instagram is the lifestyle and fashion influencer: brands pay for how you look. TikTok is the creator: the app and
// attention pay (views, gifts, sounds, sales), and your songs become sounds. Fashion is on both, weighted to Instagram.
//
// Opportunities here use the same shape as 2.5's (classic-data/star.js): five tiers, D to S, with cash in 2.5's
// numbers (classic-economy scales them by tier). Series deals (`series`) pay by the week instead of once.

const GRADES=['D','C','B','A','S'];
const XP=[40,90,180,320,500];
/** A social opportunity. `names` and `cash` run D to S. */
function opp(id,app,place,stat,{blurb,caller,kit,minutes=120,names,cash=[0,0,0,0,0],leadsTo=[],did,series=null}){
 return {id,app,place,stat,blurb,call:'',career:'',kit,caller,showMinutes:minutes,contacts:[],contactLine:'',leadsTo,did,...(series?{series}:{}),
  tiers:names.map((name,i)=>({name,grade:GRADES[i],xp:[{stat,amount:XP[i]}],cash:cash[i],cost:0}))};
}

// ---------- one-off opportunities ----------
export const SOCIAL_OPPS=[
 // Instagram
 opp('modelling-gig','instagram','backlot','starQuality',{blurb:'A booker saw your grid and wants you in front of the camera.',caller:"the model agency's booker",kit:'pose',
  names:["Model a Main Street boutique's new lookbook","Model Fashion Nova's new drop","Walk the Savage x Fenty show","Walk for Versace at fashion week","Open the season's biggest runway show"],
  cash:[400,6000,50000,300000,1500000],leadsTo:[{id:'campaign-shoot',chance:.15},{id:'fashion-ambassador',chance:.08}],did:()=>'The photographer stops directing after the third shot. You already know your angles.'}),
 opp('campaign-shoot','instagram','backlot','starQuality',{blurb:"A brand wants you to front its new season.",caller:"the brand's creative director",kit:'pose',minutes:180,
  names:["Front a local label's spring campaign","Front an H&M campaign","Front a Calvin Klein campaign","A Prada campaign shot by a famous photographer","A Saint Laurent campaign on billboards worldwide"],
  cash:[500,8000,60000,350000,1800000],leadsTo:[{id:'fashion-ambassador',chance:.12},{id:'magazine-cover',chance:.08}],did:()=>'Wind machine, one light, and a set that looks like a painting. The first frame is the one.'}),
 opp('sponsored-post','instagram','home','celebrity',{blurb:'A brand will pay for one post on your grid.',caller:"the brand's influencer manager",kit:'post',minutes:30,
  names:['A paid post for a local smoothie bar','A paid post for Gymshark','A paid post for Dyson','A paid post for Fenty Beauty','A paid post for Apple'],
  cash:[200,3000,25000,150000,800000],leadsTo:[{id:'sponsored-package',chance:.15},{id:'ambassador-contract',chance:.05}],did:()=>'Three drafts, one caption, a #ad at the end. The comments are already asking where to buy it.'}),
 opp('podcast-guest','instagram','backlot','fame',{blurb:'A podcast wants you as its guest this week.',caller:"the podcast's producer",kit:'podcast',
  names:["Guest on a Poppywood comedy podcast","Guest on Call Her Daddy","Eat the hot wings on Hot Ones","A long sit-down on The Breakfast Club","Three hours on The Joe Rogan Experience"],
  cash:[100,1500,10000,60000,300000],leadsTo:[{id:'podcast-deal',chance:.2}],did:()=>'You forget the microphones are there. The best story of the episode is one you never told anyone.'}),
 // TikTok
 opp('brand-challenge','tiktok','home','fame',{blurb:'A brand will pay you to start its hashtag challenge.',caller:"the brand's social team",kit:'dance',minutes:60,
  names:['Start a challenge for a local burger spot','Start a Chipotle challenge','Start an e.l.f. Cosmetics challenge','Start a Pepsi challenge','Start a worldwide Nike challenge'],
  cash:[300,5000,40000,250000,1200000],leadsTo:[{id:'creator-collab',chance:.12}],did:()=>'Eight counts, one hook step, a hashtag. By the evening strangers are doing it in their kitchens.'}),
 opp('sync-deal','tiktok','label','fame',{blurb:'Someone heard your sound and wants to license the song.',caller:'the music supervisor',kit:'deal',minutes:60,
  names:["License a song to a local car dealer's ad","Your song in a Samsung ad","Your song in a Netflix series","Your song in a Marvel trailer","Your song in a Super Bowl ad"],
  cash:[500,8000,60000,300000,1500000],leadsTo:[{id:'playlist-add',chance:.15}],did:()=>'They play the cut back for you: your chorus lands exactly on the slow-motion shot.'}),
 opp('creator-collab','tiktok','backlot','celebrity',{blurb:'A big creator wants to film with you.',caller:"the creator's manager",kit:'dance',minutes:90,
  names:['Film a video with a local creator','Film a duet with a creator with 5M followers','Spend a week in a creator house','Film with the most-followed dancer on the app','Film with the most-followed creator in the world'],
  cash:[100,1000,8000,50000,250000],leadsTo:[{id:'brand-challenge',chance:.1},{id:'party-invite',chance:.08}],did:()=>'Twelve takes because you both keep laughing. The thirteenth is the one that goes up.'}),
 opp('brand-haul','tiktok','home','starQuality',{blurb:'A brand is sending you a box to open on camera.',caller:"the brand's PR team",kit:'post',minutes:45,
  names:['A PR box from a local boutique','A Shein haul','A Sephora haul','A Revolve haul','A Louis Vuitton unboxing'],
  cash:[150,2000,15000,90000,500000],leadsTo:[{id:'tiktok-shop',chance:.15},{id:'stylist-offer',chance:.06}],did:()=>'Tissue paper everywhere. You try everything on, and the try-on is the part everyone rewatches.'}),
];

// ---------- series deals: you say yes once, they pay every week you hold up your end ----------
// owe: what a week asks of you. 'episode' is a podcast episode (energy), 'igPost' any Instagram post, 'ttPost' any
// TikTok, 'haul' a TikTok haul. weekly runs D to S in 2.5's numbers and is scaled like an offer's cash.
export const SERIES_OPPS=[
 opp('podcast-deal','instagram','home','fame',{blurb:'A network wants you to host your own podcast.',caller:"the network's head of audio",kit:'podcast',
  names:["Your own show on a friend's podcast network","A podcast deal with Spotify","A SiriusXM podcast exclusive","A video podcast filmed for Netflix","A nine-figure exclusive podcast deal"],
  series:{owe:'episode',energy:15,weeks:[8,10,10,12,12],weekly:[300,4000,30000,150000,600000],sponsor:true,missedPay:0},
  did:()=>'Two microphones, a neon sign with the show name, and a guest list that already fills a season.'}),
 opp('ambassador-contract','instagram','home','celebrity',{blurb:'A house wants you under contract as its face.',caller:"the brand's head of partnerships",kit:'deal',
  names:['Grey Label boutique signs you for a season','Fashion Nova signs you as an ambassador','Coach signs you as an ambassador','Gucci signs you as a global ambassador','Louis Vuitton signs you as a house ambassador'],
  series:{owe:'igPost',weeks:[12,12,16,20,26],weekly:[200,3000,25000,120000,500000],exclusive:true,missedPay:.5},
  did:()=>'A contract, a rail of next season, and a seat at the next show with your name on it.'}),
 opp('sponsored-package','instagram','home','celebrity',{blurb:'A brand wants a run of paid posts.',caller:"the brand's influencer manager",kit:'deal',
  names:['Three paid posts for a local gym','Three paid posts for Gymshark','Three paid posts for Dyson','Three paid posts for Fenty Beauty','Three paid posts for Apple'],
  series:{owe:'igPost',weeks:[3,3,3,3,3],weekly:[250,3500,28000,160000,850000],missedPay:0},
  did:()=>'Three weeks, three posts, one brief. Easy money if you keep to it.'}),
 opp('creator-fund','tiktok','home','fame',{blurb:'TikTok wants to pay you for your views.',caller:"TikTok's creator partnerships team",kit:'deal',
  names:['Join the Creator Fund','Creator Rewards at a better rate','A seat in the Creator Rewards bonus pool','A TikTok-funded creator deal',"TikTok's top creator contract"],
  series:{owe:'ttPost',weeks:[26,26,26,26,26],weekly:[150,2000,15000,80000,300000],views:true,missedPay:0},
  did:()=>"From now on, every week you post, the app pays you for the views."}),
 opp('tiktok-shop','tiktok','home','celebrity',{blurb:'A brand wants you selling its products on TikTok Shop.',caller:"the brand's TikTok Shop manager",kit:'deal',
  names:['TikTok Shop affiliate for a local brand','TikTok Shop affiliate for Shein','TikTok Shop affiliate for Sephora','Your own TikTok Shop storefront',"TikTok Shop's biggest launch of the year"],
  series:{owe:'haul',weeks:[8,8,8,8,8],weekly:[200,3000,20000,100000,400000],missedPay:0},
  did:()=>'A storefront with your face on it and a cut of every order. Followers become customers.'}),
];

/** What each kind of week asks for, for the deal cards. */
export const OWE={
 episode:{label:'Record an episode',short:'1 episode a week',icon:'mic-outline'},
 igPost:{label:'Post on Instagram',short:'1 Instagram post a week',icon:'camera-outline'},
 ttPost:{label:'Post a TikTok',short:'1 TikTok a week',icon:'musical-notes-outline'},
 haul:{label:'Post a haul',short:'1 TikTok haul a week',icon:'bag-handle-outline'},
};

// ---------- the post types ----------
// chance: each opportunity's slice of one roll (scaled by Celebrity luck and the city you post from).
// why: what the sender says made them reach out. song: the post needs one of your songs.
export const POST_TYPES=[
 // Instagram: lifestyle and fashion
 {id:'ig.ootd',app:'instagram',name:'Outfit of the day',icon:'shirt-outline',stat:'starQuality',blurb:'A full-length fit check, tagged head to toe.',caption:'fit check ✨',
  why:'Your fit check is all over my explore page.',opportunities:[{id:'modelling-gig',chance:.12},{id:'stylist-offer',chance:.1},{id:'designer-dress',chance:.08},{id:'fashion-ambassador',chance:.04},{id:'ambassador-contract',chance:.03}],cats:['grwm','glam','flex']},
 {id:'ig.shoot',app:'instagram',name:'Photo shoot drop',icon:'camera-outline',stat:'starQuality',blurb:'A carousel from your latest shoot.',caption:'some favourites from the shoot 🤍',
  why:'That shoot you posted stopped my scroll.',opportunities:[{id:'modelling-gig',chance:.12},{id:'campaign-shoot',chance:.1},{id:'magazine-cover',chance:.08},{id:'cover-story',chance:.05}],cats:['glam','bts']},
 {id:'ig.grwm',app:'instagram',name:'Get ready with me',icon:'color-palette-outline',stat:'celebrity',blurb:'Your makeup, your rings, your playlist.',caption:'grwm for tonight 💄',
  why:'Your get-ready-with-me had half my team taking notes.',opportunities:[{id:'sponsored-post',chance:.14},{id:'sponsored-package',chance:.06},{id:'brand-endorsement',chance:.06},{id:'podcast-guest',chance:.05},{id:'lifestyle-brand',chance:.03}],cats:['grwm']},
 {id:'ig.travel',app:'instagram',name:'Travel photo dump',icon:'airplane-outline',stat:'celebrity',blurb:'Ten photos from somewhere warm.',caption:'photo dump from somewhere warm 🌴',
  why:'Your photo dump made the whole office want a holiday.',opportunities:[{id:'brand-trip',chance:.14},{id:'luxury-partnership',chance:.08},{id:'party-invite',chance:.06},{id:'celebrity-event',chance:.05}],cats:['vlog','flex','food']},
 {id:'ig.carpet',app:'instagram',name:'Carpet look',icon:'sparkles-outline',stat:'celebrity',blurb:"Last night's look, from every angle.",caption:'last night 🖤',
  why:'Everyone is still talking about last night’s look.',opportunities:[{id:'fashion-event',chance:.12},{id:'front-row',chance:.1},{id:'cover-story',chance:.06},{id:'celebrity-event',chance:.06}],cats:['glam','flex']},
 {id:'ig.product',app:'instagram',name:'Product post',icon:'pricetag-outline',stat:'fame',blurb:'Your favourite things, tagged.',caption:'current obsessions, all tagged 🛍️',
  why:'People bought everything you tagged in that post.',opportunities:[{id:'brand-endorsement',chance:.1},{id:'ambassador-contract',chance:.07},{id:'sponsored-package',chance:.08},{id:'sponsored-post',chance:.08}],cats:['flex','grwm']},
 {id:'ig.studio',app:'instagram',name:'Studio teaser',icon:'mic-outline',stat:'fame',blurb:'A snippet from the booth, coming soon.',caption:'something new 🤫',
  why:'That studio teaser has my whole team counting down.',opportunities:[{id:'podcast-guest',chance:.12},{id:'collab-offer',chance:.08},{id:'playlist-add',chance:.06},{id:'podcast-deal',chance:.04}],cats:['studio','bts']},
 // TikTok: the creator
 {id:'tt.dance',app:'tiktok',name:'Dance to your song',icon:'musical-notes-outline',stat:'fame',song:true,blurb:'Your own choreo to your own sound.',viral:1,
  why:'Your dance is on every For You page I have.',opportunities:[{id:'choreographer',chance:.1},{id:'playlist-add',chance:.08},{id:'sync-deal',chance:.06},{id:'creator-collab',chance:.06}]},
 {id:'tt.challenge',app:'tiktok',name:'Start a challenge',icon:'flash-outline',stat:'fame',song:true,blurb:'A hook step and a hashtag, for everyone to copy.',viral:1.5,
  why:'Your challenge is everywhere. My kids are doing it.',opportunities:[{id:'brand-challenge',chance:.12},{id:'sync-deal',chance:.08},{id:'creator-collab',chance:.06},{id:'remix-offer',chance:.05}]},
 {id:'tt.snippet',app:'tiktok',name:'Unreleased snippet',icon:'disc-outline',stat:'fame',song:true,blurb:'Fifteen seconds of something nobody has heard.',viral:.6,
  why:"I can't stop replaying the snippet you posted.",opportunities:[{id:'sync-deal',chance:.09},{id:'label-offer',chance:.08},{id:'remix-offer',chance:.06},{id:'producer-session',chance:.07}]},
 {id:'tt.duet',app:'tiktok',name:'Duet a star',icon:'people-outline',stat:'celebrity',blurb:'Your side of a big creator’s video.',caption:'had to duet this 😭',
  why:'That duet got more views than the original.',opportunities:[{id:'creator-collab',chance:.14},{id:'party-invite',chance:.06},{id:'panel',chance:.05},{id:'guest-appearance',chance:.05}]},
 {id:'tt.live',app:'tiktok',name:'Go live',icon:'radio-outline',stat:'celebrity',blurb:'An hour with your fans. They send gifts.',caption:'LIVE now 🔴',gifts:true,
  why:'I caught your live. The chat was unreal.',opportunities:[{id:'creator-fund',chance:.1},{id:'reality-offer',chance:.04},{id:'interview-special',chance:.04},{id:'podcast-guest',chance:.06}]},
 {id:'tt.storytime',app:'tiktok',name:'Storytime',icon:'chatbubbles-outline',stat:'celebrity',blurb:'The story you only tell close friends.',caption:'storytime: the night everything went wrong',
  why:'Your storytime had a million people in the comments.',opportunities:[{id:'podcast-guest',chance:.14},{id:'creator-fund',chance:.06},{id:'reality-offer',chance:.05},{id:'podcast-deal',chance:.04},{id:'documentary-offer',chance:.03}]},
 {id:'tt.haul',app:'tiktok',name:'Haul or unboxing',icon:'bag-handle-outline',stat:'starQuality',blurb:'Try-ons, first impressions, honest reviews.',caption:'try-on haul, honest review 🛍️',
  why:'Your haul sold out half the things in it.',opportunities:[{id:'brand-haul',chance:.16},{id:'tiktok-shop',chance:.08},{id:'stylist-offer',chance:.05},{id:'fashion-ambassador',chance:.03}]},
];

// ---------- the city you post from ----------
// Every city keeps every kind of offer; a city only tilts the odds towards what it's known for (×TILT), and an
// offer that lands in another city goes to the cities known for it more often (×AWAY_TILT).
export const TILT=1.6,AWAY_TILT=3;
export const CITY_TILT={
 paris:{label:'Couture and luxury',instagram:['fashion-event','front-row','designer-dress','fashion-ambassador','ambassador-contract'],tiktok:['brand-haul']},
 newyork:{label:'Fashion week, magazines and podcasts',instagram:['fashion-event','magazine-cover','cover-story','campaign-shoot'],tiktok:['podcast-guest','podcast-deal','sync-deal']},
 london:{label:'Fashion week, stylists and radio',instagram:['fashion-event','stylist-offer','front-row'],tiktok:['podcast-guest','podcast-deal','radio-interview']},
 tokyo:{label:'Street style and syncs',instagram:['modelling-gig','campaign-shoot','sponsored-post'],tiktok:['sync-deal','brand-haul']},
 seoul:{label:'Beauty deals and dance challenges',instagram:['sponsored-post','sponsored-package','brand-endorsement'],tiktok:['brand-challenge','creator-collab','choreographer']},
 poppywood:{label:'Lifestyle, trips and creator houses',instagram:['brand-trip','luxury-partnership','party-invite','lifestyle-brand'],tiktok:['creator-collab','sync-deal','reality-offer']},
 atlanta:{label:'Dance challenges and sounds',instagram:['party-invite'],tiktok:['brand-challenge','choreographer','creator-fund']},
 lagos:{label:'Sounds and challenges',instagram:['sponsored-post'],tiktok:['brand-challenge','creator-fund','playlist-add']},
 rio:{label:'Swimwear, trips and lives',instagram:['brand-trip','modelling-gig'],tiktok:['brand-challenge','creator-fund']},
};
/** Some invitations name their city ("an invite to Paris Fashion Week"): at that tier the offer is always there. */
export const FIXED_CITY={
 'fashion-event':['','newyork','london','paris','paris'],
 'front-row':['','newyork','newyork','','paris'],
};
/** How often a social offer is for another city (map offers: 20%). Those are the trips with travel paid. */
export const SOCIAL_AWAY_SHARE=.35;

// ---------- Fantasy World's post types (Going Live's, reskinned) ----------
// In the Realms nobody posts a dance to their own song or a studio teaser: you send out word of your armour, your
// horse, your room, your nights out and your deeds, and the people who see it are the Realms' (classic-data/vice-city.js
// VICE_OPPORTUNITIES). None of them needs a song. They replace POST_TYPES in the Realms (classic-socials.js
// postTypes). Ids keep the old 'vc-' names so saves keep their history.
export const VICE_POST_TYPES=[
 // Instagram
 {id:'ig.vc-fit',app:'instagram',name:'Armour check',icon:'shirt-outline',stat:'starQuality',blurb:'Today’s armour, from the gorget to the boots.',caption:'fresh from Hal’s forge today ⚔️',
  why:'Saw the armour. We should talk about putting your sigil on a run of tunics.',opportunities:[{id:'sl-merch',chance:0.1},{id:'sl-brand',chance:0.08},{id:'vc-intro',chance:0.06}],cats:['grwm','glam']},
 {id:'ig.vc-ride',app:'instagram',name:'New horse',icon:'car-sport-outline',stat:'fame',blurb:'The horse, the saddle, and the whole yard losing its mind.',caption:'meet my new horse 🐎',
  why:'That horse in your portrait. Want to ride it in our procession?',opportunities:[{id:'sl-car',chance:0.1},{id:'sl-brand',chance:0.06}],cats:['flex']},
 {id:'ig.vc-boat',app:'instagram',name:'Room tour',icon:'desktop-outline',stat:'celebrity',blurb:'Your room at The Prancing Pony: the maps, the candles, the sword on the wall.',caption:'my corner of the Pony 🕯️',
  why:'Your room was handsome. Our sweets would look grand on that table.',opportunities:[{id:'sl-brand',chance:0.1},{id:'sl-collab',chance:0.06}],cats:['vlog','flex']},
 {id:'ig.vc-night',app:'instagram',name:'Night at The Chameleon',icon:'wine-outline',stat:'celebrity',blurb:'Priscilla and her lute in the lamplight, your company at the front table, every angle.',caption:'last night at The Chameleon 🍷',
  why:'You were the best thing at The Chameleon last night. Come to our feast.',opportunities:[{id:'vc-hang-out',chance:0.12},{id:'sl-house-party',chance:0.08}],cats:['glam','vlog']},
 {id:'ig.vc-money',app:'instagram',name:'Milestone proclamation',icon:'trophy-outline',stat:'fame',blurb:'A herald’s thank-you with your bannermen counted on it.',caption:'to every one of you who rides with me 🛡️',
  why:'Congratulations on the milestone. Dandelion wants to put it in a ballad.',opportunities:[{id:'sl-podcast',chance:0.08},{id:'sl-brand',chance:0.06}],cats:['flex']},
 // TikTok
 {id:'tt.vc-drive',app:'tiktok',name:'Best moment',icon:'film-outline',stat:'starQuality',blurb:'The ten seconds of last night’s deed every tavern is retelling.',caption:'nobody was ready for that ⚔️',
  why:'Heard the tale of your deed. We should ride out together.',opportunities:[{id:'sl-collab',chance:0.12},{id:'sl-guest',chance:0.06}],cats:['vlog','flex']},
 {id:'tt.vc-crib',app:'tiktok',name:'Lodgings tour',icon:'home-outline',stat:'fame',blurb:'Where you sleep between quests. And the mess.',caption:'a look round my lodgings 🏠',
  why:'Nice lodgings. You should see Bag End.',opportunities:[{id:'sl-house-party',chance:0.08},{id:'sl-collab',chance:0.06}],cats:['flex','vlog']},
 {id:'tt.vc-live',app:'tiktok',name:'Hold court',icon:'radio-outline',stat:'celebrity',blurb:'An hour by the fire with your bannermen. They throw tribute.',caption:'by the fire at the Pony now 🔥',gifts:true,
  why:'I was in the taproom last night. Half of Bree was listening to you.',opportunities:[{id:'sl-guest',chance:0.06},{id:'sl-collab',chance:0.05}]},
 {id:'tt.vc-story',app:'tiktok',name:'A tale',icon:'chatbubbles-outline',stat:'celebrity',blurb:'The story you only tell close friends.',caption:'a tale: the quest that went wrong',
  why:'That tale of yours. Come and tell it at the Hall of Fire.',opportunities:[{id:'sl-podcast',chance:0.06},{id:'sl-talkshow',chance:0.04}]},
 {id:'tt.vc-haul',app:'tiktok',name:'Gifts from the houses',icon:'bag-handle-outline',stat:'starQuality',blurb:'Everything the great houses sent you this week, honest verdicts.',caption:'what the houses sent me, honestly 🎁',
  why:'Saw you open the gifts. Honeydukes wants to send you something.',opportunities:[{id:'sl-brand',chance:0.1},{id:'sl-merch',chance:0.06}],cats:['ad','flex']},
];
