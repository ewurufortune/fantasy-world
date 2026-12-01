import {readFileSync,writeFileSync} from 'node:fs';
import names from '../../src/localization/proper-names.mjs';
const root=new URL('../../src/localization/',import.meta.url);
for(const locale of ['pt-BR','fr']){
 const file=new URL(locale+'.json',root),source=new Set(JSON.parse(readFileSync(new URL('source.json',root),'utf8'))),data=Object.fromEntries(Object.entries(JSON.parse(readFileSync(file,'utf8'))).filter(([key])=>source.has(key)));
 for(const name of names)delete data[name];
 for(const [key,value] of Object.entries(data)){
  if(/establishment|regime/i.test(key))data[key]=locale==='pt-BR'?value.replace(/estabelecimento/gi,m=>m[0]==='E'?'Sistema':'sistema'):value.replace(/établissement/gi,m=>m[0]==='É'?'Establishment':'establishment');
  if(/movement/i.test(key)&&locale==='pt-BR')data[key]=data[key].replace(/movimento/gi,m=>m[0]==='M'?'Círculo':'círculo');
 }
 writeFileSync(new URL(locale+'.mjs',root),'// Generated offline text catalog. Edit reviewed wording in overrides.mjs.\nexport default '+JSON.stringify(data,null,1)+';\n');
 console.log(locale,Object.keys(data).length,'entries');
}
