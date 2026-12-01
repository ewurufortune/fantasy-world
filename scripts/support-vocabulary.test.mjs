import test from 'node:test';
import assert from 'node:assert/strict';
import {t} from '../src/localization/index.mjs';
import {supportVocabulary} from '../src/localization/support-vocabulary.mjs';
import pt from '../src/localization/pt-BR.mjs';
import fr from '../src/localization/fr.mjs';
test('legacy English reports and stat names use the new vocabulary',()=>{
 assert.equal(t('Legitimacy'),'Trust');assert.equal(t('Ideological agreement'),'Shared interests');assert.equal(t('Financial'),'Business ties');
 assert.equal(t('Movement legitimacy +18; regime financial support −20.'),'Movement trust +18; regime business ties −20.');
 assert.equal(t('Financial reports'),'Financial reports');
});
test('translated catalogs do not display retired trust/interest terms',()=>{
 for(const [locale,dict] of [['pt-BR',pt],['fr',fr]])for(const [key,value] of Object.entries(dict))if(/legitim|ideolog/i.test(key))assert.doesNotMatch(supportVocabulary(value,locale),/legitimidade|légitimité|ideologia|idéologie/i,key);
 assert.equal(t('Legitimacy','fr'),'Confiance');assert.equal(t('Ideology','pt-BR'),'Interesses em comum');
});
