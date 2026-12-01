import {useFonts} from 'expo-font';

// Streamer Life's look (layout A, "floating dock", picked by Fortune): light and plain, not thematic.
//  · Screens are a cool off-white, cards are white and float. Anything you can tap is raised: a soft lip and shadow.
//  · One accent, COBALT, for Next Week, the chosen tab and progress. GREEN only for money. RED only for "live" and alerts.
//  · Text is near-black, secondary text cool grey. Platform colours (Twitch purple, YouTube red) stay on their own badges.
//  · Text laid over a photo (heroes, tiles with art) uses `onArt` (white) on a dark scrim, whatever the page colour is.
//  · Live numbers (viewers, followers, timecodes) are set in mono.
// The keys keep their old names (midnight, velvet, cyan, amber...) so every screen picks the new look up by role:
//  midnight/water = background · velvet = card · plush = raised/pressed · moon = text · chrome = secondary text
//  cyan = on/up (cobalt) · amber = money (green) · pink = live/alert (red) · onArt = text over pictures.
export const V={
 midnight:'#F4F6F9',water:'#ECEFF4',velvet:'#FFFFFF',plush:'#FFFFFF',
 chrome:'#5B636E',moon:'#17191D',mute:'#7A828D',dim:'#B3BAC4',hair:'rgba(16,24,40,.10)',
 cyan:'#2F5BEA',pink:'#E0442F',pinkCore:'#9B2A1A',amber:'#13824F',amberDeep:'#0E6A40',
 paper:'#F4F2ED',paperEdge:'#E3DFD6',dayTeal:'#1E9E6A',roof:'#E0442F',ink:'#141416',inkSoft:'#6E6C68',
 // Raised controls: the lip under a white button, the soft box behind a chosen tab, the lip under the cobalt button.
 lip:'#D4D9E2',well:'#EEF2FD',accentDeep:'#1F3FAE',
 // Text and marks over photos, always on a dark scrim.
 onArt:'#FFFFFF',onArtSoft:'rgba(255,255,255,.78)',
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
 * Type. Everyday UI uses ONE family, DM Sans, in a fixed weight scale:
 *   body 500 · semi 600 (labels, ledger rows) · caps 700 (kickers, buttons, tabs, card names) · heavy 800 (titles, money).
 * DM Mono (`mono`, `receipt`) is for live numbers and overlay labels: viewer counts, timecodes, "● LIVE".
 * One file per weight so iOS, Android and the web draw the same letters.
 */
export const F={
 body:'GLSans',semi:'GLSansSemi',caps:'GLSansBold',heavy:'GLSansHeavy',
 // Older names, kept pointing at the solid scale so every screen reads the same.
 serif:'GLSansHeavy',serifSemi:'GLSansBold',serifItalic:'GLSansHeavy',tube:'GLSansHeavy',mono:'GLMono',num:'GLSansHeavy',
 // Showcase moments (the weekly summary, the title) use the heavy weight and mono, never a second display face.
 display:'GLSansHeavy',displayItalic:'GLSansHeavy',receipt:'GLMono',
};
export function useGoingLiveFonts(){
 const [ready]=useFonts({
  GLSans:require('../../../assets/fonts/going-live/DMSans-Medium.ttf'),
  GLSansSemi:require('../../../assets/fonts/going-live/DMSans-SemiBold.ttf'),
  GLSansBold:require('../../../assets/fonts/going-live/DMSans-Bold.ttf'),
  GLSansHeavy:require('../../../assets/fonts/going-live/DMSans-ExtraBold.ttf'),
  GLMono:require('../../../assets/fonts/going-live/DMMono-Medium.ttf'),
 });
 return ready;
}
/** Older name. */
export const useViceFonts=useGoingLiveFonts;

/** Small caps labels: "NEXT MILESTONE · 100". Mono, like an overlay label. */
export const kicker={fontFamily:F.mono,fontSize:10.5,letterSpacing:1.2,textTransform:'uppercase' as const,color:V.chrome};
