// Presentation vocabulary only. Simulation IDs and save keys remain stable.
export const SIDE_NAMES={movement:'Your Circle',regime:'The Establishment',our:'our circle',your:'your circle',establishment:'the establishment'};
export function factionText(text){
 return text.replace(/\bIdeological agreement\b/g,'Shared interests').replace(/\bideology\b/gi,m=>m[0]==='I'?'Shared interests':'shared interests').replace(/\blegitimacy\b/gi,m=>m[0]==='L'?'Trust':'trust').replace(/\bfinancial support\b/gi,m=>m[0]==='F'?'Business ties':'business ties').replace(/The action fails to win its target\./g,'The assignment did not achieve its intended effect.').replace(/Funds and time were spent; organizers need a better match of skills, support and preparation\./g,'The time and funds spent on the attempt are still used up. Check the coordinator’s skills and the forecast before trying again.').replace(/\bour movement\b/gi,SIDE_NAMES.our).replace(/\byour movement\b/gi,SIDE_NAMES.your)
 .replace(/\bthe movement\b/gi,SIDE_NAMES.your).replace(/\bthe regime\b/gi,m=>m[0]==='T'?'The '+SIDE_NAMES.establishment.slice(4):SIDE_NAMES.establishment)
 .replace(/\bmovement\b/gi,m=>m[0]==='M'?SIDE_NAMES.movement:SIDE_NAMES.your)
 .replace(/\bregime\b/gi,m=>m[0]==='R'?SIDE_NAMES.regime:SIDE_NAMES.establishment);
}
