export type Language='en'|'pt-BR'|'fr';
export const LANGUAGES:{id:Language;label:string}[];
export function getLanguage():Language;
export function validLanguage(value:unknown):Language;
export function setLanguage(value:string):void;
export function subscribeLanguage(fn:()=>void):()=>void;
export function t(value:string,locale?:string):string;
export const OFFERED_LANGUAGES:{id:Language;label:string}[];
