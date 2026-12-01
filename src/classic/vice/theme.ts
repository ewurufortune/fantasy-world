import {useFonts} from 'expo-font';

// Fantasy World's look: parchment pages and leather-bound cards with gold trim, readable in daylight.
//  · Screens are warm parchment, cards are a lighter vellum and float. Anything you can tap is raised: a soft lip and shadow.
//  · One accent, LAPIS, for Next Week, the chosen tab and progress. GOLD only for money. CRIMSON only for alerts.
//  · Text is iron-gall ink, secondary text faded umber. Realm colours stay on their own banners.
//  · Text laid over a painting (heroes, tiles with art) uses `onArt` (white) on a dark scrim.
// The keys keep their old names (midnight, velvet, cyan, amber...) so every screen picks the look up by role:
//  midnight/water = background · velvet = card · plush = raised/pressed · moon = text · chrome = secondary text
//  cyan = on/up (lapis) · amber = money (gold) · pink = alert (crimson) · onArt = text over pictures.
export const V={
 midnight:'#EFE5CF',water:'#E6DABF',velvet:'#FBF5E6',plush:'#FFFAEE',
 chrome:'#6B5A45',moon:'#24180F',mute:'#857259',dim:'#BFAE90',hair:'rgba(60,38,16,.14)',
 cyan:'#2D4F94',pink:'#A8261C',pinkCore:'#6E140D',amber:'#9A6A12',amberDeep:'#7A520A',
 paper:'#F4ECD8',paperEdge:'#DCCDAA',dayTeal:'#3F7A3A',roof:'#A8261C',ink:'#1E140C',inkSoft:'#6E5E4A',
 // Raised controls: the lip under a vellum button, the soft box behind a chosen tab, the lip under the lapis button.
 lip:'#CDBB95',well:'#E7E2EE',accentDeep:'#1E3770',
 // Text and marks over paintings, always on a dark scrim.
 onArt:'#FFFFFF',onArtSoft:'rgba(255,255,255,.80)',
};
/** The old graphite "studio" palette, kept for the character creator's camera viewfinder (its own screen, owned separately). */
export const STUDIO={...V,
 midnight:'#101113',water:'#0B0C0E',velvet:'#191A1D',plush:'#24252A',
 chrome:'#A9A6A0',moon:'#F3F1EC',mute:'#8A8883',dim:'#4A4946',hair:'rgba(243,241,236,.09)',
 cyan:'#3DDC97',pink:'#FF4B3A',pinkCore:'#FFE3DF',amber:'#3DDC97',amberDeep:'#22B87A',roof:'#FF4B3A',
};
/** The two tally lights by name, for new code. */
export const LIVE=V.pink,GOOD=V.cyan;

/**
 * Type. Everyday UI uses ONE family, Alegreya Sans, in a fixed weight scale:
 *   body 500 · semi 700 (labels, ledger rows) · caps 800 (kickers, buttons, tabs, card names) · heavy 900 (money).
 * Titles and showcase moments use Cinzel Bold (`display`, `serif`), the carved-stone capitals.
 * Numbers (`mono`, `receipt`) use Alegreya Sans Bold. One file per weight so iOS, Android and the web match.
 * (The GL* family keys are internal names kept from the template.)
 */
export const F={
 body:'GLSans',semi:'GLSansSemi',caps:'GLSansBold',heavy:'GLSansHeavy',
 serif:'FWDisplay',serifSemi:'GLSansBold',serifItalic:'FWDisplay',tube:'FWDisplay',mono:'GLMono',num:'GLSansHeavy',
 display:'FWDisplay',displayItalic:'FWDisplay',receipt:'GLMono',
};
export function useGoingLiveFonts(){
 const [ready]=useFonts({
  GLSans:require('../../../assets/fonts/fantasy-world/AlegreyaSans-Medium.ttf'),
  GLSansSemi:require('../../../assets/fonts/fantasy-world/AlegreyaSans-Bold.ttf'),
  GLSansBold:require('../../../assets/fonts/fantasy-world/AlegreyaSans-ExtraBold.ttf'),
  GLSansHeavy:require('../../../assets/fonts/fantasy-world/AlegreyaSans-Black.ttf'),
  GLMono:require('../../../assets/fonts/fantasy-world/AlegreyaSans-Bold.ttf'),
  FWDisplay:require('../../../assets/fonts/fantasy-world/Cinzel-Bold.ttf'),
 });
 return ready;
}
/** Older name. */
export const useViceFonts=useGoingLiveFonts;

/** Small caps labels: "NEXT MILESTONE · 100". Mono, like an overlay label. */
export const kicker={fontFamily:F.mono,fontSize:10.5,letterSpacing:1.2,textTransform:'uppercase' as const,color:V.chrome};
