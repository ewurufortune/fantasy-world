// Fails when new player-facing English text ships without Brazilian Portuguese and French.
// It reads the current code, not the saved source.json, so content added later is counted.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {t} from '../src/localization/index.mjs';
import {reviewed} from '../src/localization/overrides.mjs';
import {OFFERED_LANGUAGES} from '../src/localization/index.mjs';
const OFFERED=OFFERED_LANGUAGES.map(l=>l.id);
const require=createRequire(import.meta.url);
const {collect}=require('./localization/extract.cjs');
// Developer-only screens and raw name pools that are never shown as sentences.
const IGNORED=/DevCopyLook|classic-data\/names\.js/;
const MINIMUM=0.9;
const {texts,origins}=collect();
for(const locale of OFFERED.filter(id=>id!=='en')){
 test(`${locale}: at least ${MINIMUM*100}% of current game text is translated`,()=>{
  const raw=JSON.parse(readFileSync(new URL(`../src/localization/${locale}.json`,import.meta.url),'utf8'));
  let total=0,done=0;const missing={};
  for(const text of texts){
   const file=origins.get(text)||'';if(IGNORED.test(file)||!/[A-Za-z]{2,}/.test(text))continue;
   total+=text.length;
   if(Object.hasOwn(raw,text)||Object.hasOwn(reviewed[locale],text)||t(text,locale)!==text)done+=text.length;
   else missing[file]=(missing[file]||0)+text.length;
  }
  const worst=Object.entries(missing).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([f,n])=>`  ${f}: ${n} characters`).join('\n');
  assert.ok(done/total>=MINIMUM,`${locale} covers ${(done/total*100).toFixed(1)}% of game text. Translate the new strings (scripts/localization) before merging. Largest gaps:\n${worst}`);
 });
}
