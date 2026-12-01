import test from 'node:test';
import assert from 'node:assert/strict';
import {t} from '../src/localization/index.mjs';
const samples=[
 ['Edit appearance','Editar aparência','Modifier l’apparence'],
 ['♛ Edit appearance · Premium','♛ Editar aparência · Premium','♛ Modifier l’apparence · Premium'],
 ['3 active','3 em andamento','3 en cours'],
 ['2 upcoming','2 em breve','2 à venir'],
 ['In your circle','No seu círculo','Dans votre cercle'],
 ['YEAR 1 · DAY 50','ANO 1 · DIA 50','ANNÉE 1 · JOUR 50'],
 ['Year 2 · Day 10','Ano 2 · Dia 10','Année 2 · Jour 10'],
 ['Social media posts','Publicações nas redes sociais','Publications sur les réseaux sociaux'],
 ['Get the word out','Divulgue seu lançamento','Faites parler de votre sortie'],
 ['Streams & sales','Reproduções e vendas','Écoutes et ventes'],
 ['+8% streams & sales · 7 days','+8% de reproduções e vendas · 7 dias','+8% d’écoutes et de ventes · 7 jours'],
];
for(const [locale,index] of [['pt-BR',1],['fr',2]])test(`${locale}: live UI labels and interpolated dates/counts`,()=>{
 for(const row of samples)assert.equal(t(row[0],locale),row[index],row[0]);
 for(const text of ['Post with your team, choose a group, or continue without promotion.','Your team shares your release on social media.','Your team will share this release now. No funds or crew are needed.','Critics’ scores stay the same.'])assert.notEqual(t(text,locale),text);
});
