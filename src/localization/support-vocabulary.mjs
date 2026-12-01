// Apply to displayed prose only, never simulation keys or saved values.
const keepCase=(match,replacement)=>match===match.toUpperCase()?replacement.toUpperCase():match[0]===match[0].toUpperCase()?replacement[0].toUpperCase()+replacement.slice(1):replacement;
export function supportVocabulary(text,locale='en'){
 if(typeof text!=='string')return text;
 const rules=locale==='pt-BR'?[
 [/\ba ideologia\b/gi,'os interesses em comum'],[/\bda ideologia\b/gi,'dos interesses em comum'],[/\bna ideologia\b/gi,'nos interesses em comum'],[/\bacordo ideológico\b/gi,'interesses em comum'],[/\bapoio ideológico\b/gi,'interesses em comum'],[/\bideologias?\b/gi,'interesses em comum'],[/\blegitimidade\b/gi,'confiança'],[/\b(?:apoio|suporte) financeiro\b/gi,'laços comerciais'],[/^financeir[oa]$/gi,'laços comerciais']
 ]:locale==='fr'?[
 [/\baccord idéologique\b/gi,'intérêts communs'],[/\bsoutien idéologique\b/gi,'intérêts communs'],[/l[’']idéologie/gi,'les intérêts communs'],[/\bidéologies?\b/gi,'intérêts communs'],[/légitimité/gi,'confiance'],[/\b(?:soutien|appui) financier\b/gi,'liens commerciaux'],[/^financi(?:er|ère)$/gi,'liens commerciaux']
 ]:[
 [/\bideological (?:agreement|support|alignment)\b/gi,'shared interests'],[/\bideology\b/gi,'shared interests'],[/\blegitimacy\b/gi,'trust'],[/\bfinancial (?:support|loyalty|dependence|ties)\b/gi,'business ties'],[/^financial$/gi,'business ties']
 ];
 return rules.reduce((value,[pattern,replacement])=>value.replace(pattern,m=>keepCase(m,replacement)),text);
}
