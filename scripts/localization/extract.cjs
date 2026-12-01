const ts=require('typescript');const fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'../..');let texts=new Set(),origins=new Map(),current='';
function add(s){s=s.replace(/\s+/g,' ').trim();if(!s||s.length<2||!/[a-zA-Z]/.test(s)||/^(https?:|\.?\.?\/|#|rgba?\(|[\w.-]+\.(png|riv|mp3|mjs|js|ts|json|webp))/.test(s))return;if(!s.includes(' ')&&!/^[A-Z][a-z]+$|[?!…*]/.test(s))return; if(/<[/!a-zA-Z]|\}\);|document\.|window\./.test(s))return;if(s.includes('=>')||s.includes('function(')||s.includes('import ')||s.length>2500)return;texts.add(s);if(!origins.has(s))origins.set(s,current);}
function walkFile(f){current=path.relative(root,f);const code=fs.readFileSync(f,'utf8'),sf=ts.createSourceFile(f,code,99,true,f.endsWith('tsx')?4:1);function visit(n){const p=n.parent; if(ts.isJsxText(n))add(n.text);else if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)){
 if(ts.isImportDeclaration(p)||ts.isExportDeclaration(p)||ts.isImportSpecifier(p)||ts.isLiteralTypeNode(p))return;
 if(ts.isPropertyAssignment(p)&&p.initializer===n&&/^(id|speaker|character|group|groupId|key|image|asset|role|type|kind|fontFamily|location|scene|animation|testID|color|backgroundColor)$/.test(p.name.getText(sf)))return;
 add(n.text);
 }else if(ts.isTemplateExpression(n)){let s=n.head.text;n.templateSpans.forEach((span,i)=>s+='{v'+i+'}'+span.literal.text);add(s);}ts.forEachChild(n,visit)}visit(sf);}
function dir(d){for(const x of fs.readdirSync(d,{withFileTypes:true})){let f=path.join(d,x.name);if(x.isDirectory()){if(!['locales','localization','generated','tests'].includes(x.name))dir(f);}else if(/\.(tsx|ts|mjs|js)$/.test(f)&&!f.includes('.test.')&&!f.endsWith('.d.ts'))walkFile(f);}}
/** Every source string in the current code, with the first file it appears in. */
function collect(){texts=new Set();origins=new Map();dir(root+'/src');dir(root+'/strategy');walkFile(root+'/App.tsx');walkFile(root+'/CharacterScreens.tsx');return {texts:[...texts].sort(),origins};}
module.exports={collect};
if(require.main===module){collect();fs.mkdirSync(root+'/src/localization',{recursive:true});fs.writeFileSync(root+'/src/localization/source.json',JSON.stringify([...texts].sort(),null,2));console.log(texts.size,[...texts].reduce((s,x)=>s+x.length,0));}
