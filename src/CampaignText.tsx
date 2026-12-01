import {Text as NativeText,type TextProps} from 'react-native';
import {t} from './localization/index.mjs';
import {useLanguage} from './localization/useLanguage';
import type {ReactNode} from 'react';
import {fundsText} from './strategy/currency.mjs';
import {factionText} from './strategy/terminology.mjs';
function presentation(value:string){return t(fundsText(factionText(t(value))));}
function wording(value:ReactNode):ReactNode{
 if(typeof value==='string')return presentation(value);
 if(Array.isArray(value)){
  if(value.every(v=>typeof v==='string'||typeof v==='number')){
   const joined=value.join(''),translated=presentation(joined);
   if(translated!==joined)return translated;
  }
  return value.map(wording);
 }
 return value;
}
/** Translate presentation text, including saved reports, without changing simulation IDs. */
export default function CampaignText({children,accessibilityLabel,translate=true,...props}:TextProps & {translate?:boolean}){useLanguage();return <NativeText {...props} accessibilityLabel={accessibilityLabel?t(fundsText(factionText(t(accessibilityLabel)))):undefined}>{translate?wording(children):children}</NativeText>;}
