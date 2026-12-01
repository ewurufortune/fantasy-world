import {supportVocabulary} from './support-vocabulary.mjs';
import pt from './pt-BR.mjs';
import names from './proper-names.mjs';
import fr from './fr.mjs';
import {reviewed} from './overrides.mjs';
export const LANGUAGES=[{id:'en',label:'English'},{id:'pt-BR',label:'Português (Brasil)'},{id:'fr',label:'Français'}];
// Fantasy World launches in English: the catalogs from Going Live don't cover the fantasy text yet. Add a locale back
// here once its catalog covers the game again (scripts/localization-coverage.test.mjs checks every offered locale).
export const OFFERED_LANGUAGES=LANGUAGES.filter(l=>l.id==='en');
const vocabulary=(dict,locale)=>Object.fromEntries(Object.entries(dict).flatMap(([key,value])=>[[key,supportVocabulary(value,locale)],[supportVocabulary(key),supportVocabulary(value,locale)]]));
const dictionaries={'pt-BR':vocabulary({...pt,...reviewed['pt-BR']},'pt-BR'),fr:vocabulary({...fr,...reviewed.fr},'fr')};
let language='en';const listeners=new Set();
export const getLanguage=()=>language;
export const validLanguage=value=>OFFERED_LANGUAGES.some(l=>l.id===value)?value:'en';
export function setLanguage(value){const next=validLanguage(value);if(next===language)return;language=next;for(const fn of listeners)fn();}
export function subscribeLanguage(fn){listeners.add(fn);return ()=>listeners.delete(fn);}
const properNames=new Set([...names,'Essential Popstar 2'].map(name=>name.toLowerCase()));
const cache=new Map();
const normalize=value=>value.replace(/\s+/g,' ').trim();
const escape=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const folded=Object.fromEntries(Object.entries(dictionaries).map(([locale,dict])=>[locale,Object.fromEntries(Object.entries(dict).map(([key,value])=>[key.toLowerCase(),value]))]));
const patterns={};
function templates(locale){if(patterns[locale])return patterns[locale];// {caller|Kai Cenat} is a slot the engine fills with a name, so it matches like {caller}.
 const slot=v=>v.replace(/\{(\w+)\|[^}]+\}/g,'{$1}');return patterns[locale]=Object.entries(dictionaries[locale]).map(([key,value])=>[slot(key),slot(value)]).filter(([key])=>/\{\w+\}/.test(key)&&key.replace(/\{\w+\}/g,'').length>=3&&/[A-Za-z]{2}/.test(key.replace(/\{\w+\}/g,''))).map(([key,value])=>{const tokens=key.match(/\{\w+\}/g);return {specificity:key.replace(/\{\w+\}/g,'').length,prefix:key.split('{')[0],regex:new RegExp('^'+key.split(/\{\w+\}/g).map(escape).join('(.+?)')+'$'),tokens,value};}).sort((a,b)=>b.specificity-a.specificity);}
// English words the engine already filled into a template ({they} know{s}, an {v0} celebrity…).
// Pronoun slots get the locale's pronoun; any other filled-in phrase is translated if the catalog knows it.
const PRONOUNS={'pt-BR':{'{their}':{his:'dele',her:'dela',their:'delu'},'{they}':{he:'ele',she:'ela',they:'elu'},'{them}':{him:'ele',her:'ela',them:'elu'},'{They}':{He:'Ele',She:'Ela',They:'Elu'},'{s}':{s:''},'{have}':{has:'tem',have:'tem'}},
 fr:{'{their}':{his:'de lui',her:'d’elle',their:'d’iel'},'{they}':{he:'il',she:'elle',they:'iel'},'{them}':{him:'lui',her:'elle',them:'iel'},'{They}':{He:'Il',She:'Elle',They:'Iel'},'{s}':{s:''},'{have}':{has:'a',have:'a'}}};
function filled(token,value,locale){const pronoun=PRONOUNS[locale]?.[token];if(pronoun&&Object.hasOwn(pronoun,value))return pronoun[value];return value.length>2&&/[a-z]/.test(value)?t(value,locale):value;}
/** Presentation only: English simulation IDs and save data are never translated. */
export function t(value,locale=language){
 if(typeof value!=='string')return value;
 if(locale==='en'||!dictionaries[locale])return supportVocabulary(value);
 const key=supportVocabulary(normalize(value)),dict=dictionaries[locale];if(properNames.has(key.toLowerCase()))return value;
 const cacheKey=locale+'|'+value;if(cache.has(cacheKey))return cache.get(cacheKey);let result=Object.hasOwn(dict,key)?dict[key]:undefined;
 if(result===undefined&&Object.hasOwn(folded[locale],key.toLowerCase())){result=folded[locale][key.toLowerCase()];if(key===key.toUpperCase())result=result.toUpperCase();}
 if(result===undefined){const numbered=/^(\d+[.)]?\s+)(.+)$/.exec(key);if(numbered&&Object.hasOwn(dict,numbered[2]))result=numbered[1]+dict[numbered[2]];}
 if(result===undefined){for(const entry of templates(locale)){if(!key.startsWith(entry.prefix))continue;const match=entry.regex.exec(key);if(!match)continue;if(match.slice(1).some(v=>v.split(" ").length>(entry.specificity<12?3:8)))continue;const replacements=Object.fromEntries(entry.tokens.map((token,i)=>[token,match[i+1]]));result=entry.value.replace(/\{\w+\}/g,token=>replacements[token]===undefined?token:filled(token,replacements[token],locale));break;}}
 if(key.includes(' · ')){const parts=(result??key).split(' · ');const localized=parts.map(part=>t(part,locale));if(localized.some((part,i)=>part!==parts[i]))result=localized.join(' · ');}
 const output=result===undefined?value:value.slice(0,value.length-value.trimStart().length)+result+value.slice(value.trimEnd().length);
 if(cache.size>2000)cache.clear();const presented=supportVocabulary(supportVocabulary(output),locale);cache.set(cacheKey,presented);return presented;
}
