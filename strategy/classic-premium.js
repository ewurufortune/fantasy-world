// What Premium unlocks in Classic mode. Premium is one membership for the whole game (src/purchases/membership.ts):
// it is not tied to a mode. The engine can't read the membership itself, so the app tells it with setPremiumAccess().
// Poppywood and New York are free. Atlanta and the six cities abroad need Premium to fly to, from the airport or the
// Travel app. Once there, you can always fly home to a free city, even if Premium has lapsed, and a career already in a
// Premium city (an Atlanta save from before it was Premium) keeps playing there.
// Save slot 1 is free; slots 2 to 5 need Premium to start a new career in. A career already saved in one of those slots
// stays playable, so nobody loses a save.
// Going Live: Miami (internal id 'vicecity') and Los Angeles are free. Tokyo, Sao Paulo, Sydney, London and Lagos
// (stream-cities/) need Premium to fly to, the same way Popstar's cities abroad do.
// Fantasy World has one map (The Realms); Going Live's other cities aren't registered (stream-cities/index.js).
export const FREE_STREAM_CITIES=[];
export const PREMIUM_STREAM_CITIES=[];
export const FREE_CITIES=['vicecity','poppywood','newyork',...FREE_STREAM_CITIES];
export const PREMIUM_CITIES=['atlanta','london','paris','rio','seoul','tokyo','lagos',...PREMIUM_STREAM_CITIES];
export const FREE_CLASSIC_SLOTS=1;
// The Family name backstory (id famous-parent, the Nepo baby path) is Premium. It stays on the backstory screen for everyone, with a
// Premium button in place of Start. A save that already has it keeps it.
export const PREMIUM_ORIGINS=['famous-parent'];

// Your own label (strategy/classic-imprint.js) is Premium to found. Everyone can open its screen and see what it offers;
// founding needs Premium. A label founded before keeps running with or without it.

let premium=false,god=false;
/** The app sets this from the cached membership whenever it changes. */
// God Mode is the top subscription tier: everything Premium gives, plus GOD_ENERGY a week and double the followers from
// every stream (classic-stream.js rollStream). It never comes without Premium.
export function setPremiumAccess(on,godMode=false){premium=!!on;god=premium&&!!godMode;}
export const premiumAccess=()=>premium;
export const godModeAccess=()=>god;
export const GOD_ENERGY=300;
export const GOD_FOLLOWERS=2;
/** True when flying to this city needs Premium the player doesn't have. */
export const cityLocked=id=>PREMIUM_CITIES.includes(id)&&!premium;
/** True when picking this backstory needs Premium the player doesn't have. */
export const originLocked=(id,on=premium)=>PREMIUM_ORIGINS.includes(id)&&!on;
/** True when founding your own label needs Premium the player doesn't have. A label already founded is never locked. */
export const imprintLocked=(s,on=premium)=>!on&&!s?.imprint?.name;
/** True when starting a new career in this slot (0-based) needs Premium the player doesn't have. */
export const slotLocked=(n,on=premium)=>n>=FREE_CLASSIC_SLOTS&&!on;

// Premium adds 50 to Classic's weekly energy: Next Week refills you to 150 instead of 100.
export const PREMIUM_ENERGY=50;
/** The energy Next Week refills you to, with Premium's extra 50 when it's active. */
export const energyMax=s=>god?Math.max(GOD_ENERGY,Number(s?.energy?.max)||100):(Number(s?.energy?.max)||100)+(premium?PREMIUM_ENERGY:0);
