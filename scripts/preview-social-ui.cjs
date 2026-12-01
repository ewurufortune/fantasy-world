const fs=require('fs'),path=require('path'),ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),RN=require('react-native-web');
const {chromium}=require('/Users/mac/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'outputs/social-ui');fs.mkdirSync(out,{recursive:true});
const uri=f=>'data:image/'+(f.endsWith('.jpg')?'jpeg':'png')+';base64,'+fs.readFileSync(f).toString('base64');
const Portrait=({character,style})=>React.createElement(RN.Image,{source:{uri:uri(path.join(root,'strategy/assets/portraits',`${character.portraitKey||character.id}.png`))},resizeMode:'contain',style});
const Cover=({size})=>React.createElement(RN.Image,{source:{uri:uri(path.join(root,'assets/ui/music-covers/catalog/00.jpg'))},style:{width:size,height:size,borderRadius:6}});
const cache={};function load(file){if(cache[file])return cache[file];const mod={exports:{}};new Function('require','module','exports',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText)(name=>{
 if(name==='react'||name==='react/jsx-runtime')return require(name);
 if(name==='react-native')return RN;
 if(name==='react-native-safe-area-context')return {SafeAreaView:RN.View};
 if(name==='expo-status-bar')return {StatusBar:()=>null};
 if(name==='expo-linear-gradient')return {LinearGradient:({colors,style,children})=>React.createElement(RN.View,{style:[style,{backgroundImage:`linear-gradient(${colors.join(',')})`}]},children)};
 if(name.endsWith('CampaignText'))return {__esModule:true,default:({translate,...props})=>React.createElement(RN.Text,props)};
 if(name.endsWith('CampaignPortrait'))return {__esModule:true,default:Portrait,CampaignPortraitProvider:({children})=>children};
 if(name.endsWith('MusicCover'))return {__esModule:true,default:Cover};
 if(name==='./audio')return {sound:()=>{}};if(name==='./haptics')return {tapHaptic:()=>{}};
 if(/\.(png|jpg)$/.test(name))return {uri:uri(path.resolve(path.dirname(file),name))};
 const base=path.resolve(path.dirname(file),name);return load(fs.existsSync(base+'.tsx')?base+'.tsx':base+'.ts');
},mod,mod.exports);return cache[file]=mod.exports;}
(async()=>{
 const files=fs.readdirSync(path.join(root,'strategy/assets/portraits'));const id=files.find(f=>f.includes('normani')).replace('.png','');
 const p={id:'preview',name:'Normani',handle:'@normani',author:{id,name:'Normani'},player:{id,name:'Normani'},day:50,theme:1,layout:1,score:null,text:'You gave my song to HER? After everything I did for you? Keep smiling for the cameras. I have the messages.',comments:[{name:'Mika',text:'Wait… she was still thanking him on stage last night.'},{name:'Rae',text:'Post the messages. We deserve to know.'}]};
 const Screen=load(path.join(root,'src/CampaignSocialScreen.tsx')).default;
 const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 for(const width of [375,430])for(const platform of ['twitter','instagram','story']){
 const body=renderToStaticMarkup(React.createElement(Screen,{social:{...p,platform},onContinue:()=>{},onBack:()=>{}}));const css=RN.StyleSheet.getSheet().textContent;
 const html=`<html><head><meta charset="utf-8"><style>${css}html,body,#root{margin:0;height:100%;width:100%;display:flex;flex-direction:column;background:#0b1014}</style></head><body><div id="root">${body}</div></body></html>`;
 const file=path.join(out,`${platform}-${width}.html`);fs.writeFileSync(file,html);const page=await browser.newPage({viewport:{width,height:844},deviceScaleFactor:1});await page.goto('file://'+file);await page.screenshot({path:path.join(out,`${platform}-${width}.png`)});await page.close();}
 await browser.close();console.log(out);
})();
