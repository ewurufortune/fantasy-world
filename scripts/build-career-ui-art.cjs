const fs=require('fs'),path=require('path'),sharp=require('/Users/mac/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
const dir=path.join(__dirname,'../assets/ui/career');fs.mkdirSync(dir,{recursive:true});
const star='<path d="m160 48 13 27 30 4-22 22 5 30-26-14-27 14 5-30-22-22 30-4z" fill="url(#gold)"/>';
const art={
people:`<rect x="95" y="45" width="130" height="123" rx="10" fill="#eee3fb" transform="rotate(-9 160 110)"/><path d="m99 49 61 55 61-55" fill="none" stroke="#bc96cb" stroke-width="3"/><circle cx="131" cy="119" r="18" fill="#6c547e"/><circle cx="190" cy="115" r="18" fill="#aa7498"/><path d="M98 166q0-37 33-37t33 37M158 166q0-40 33-40t33 40" fill="#88749e"/>`,
support:`<path d="M59 145l147-75v102L59 151z" fill="#d4e8ff"/><path d="M112 133l22 60h31l-20-74z" fill="#637baa"/><ellipse cx="210" cy="120" rx="23" ry="53" fill="#6a82c2"/><path d="M249 92l29-15m-26 43h35m-39 26 30 20" stroke="#f1cd8b" stroke-width="7" stroke-linecap="round"/>`,
money:`<rect x="73" y="92" width="179" height="100" rx="9" fill="#31675d" transform="rotate(-8 160 135)"/><rect x="61" y="70" width="182" height="100" rx="9" fill="#88bca4" stroke="#c7e6d6" stroke-width="5"/><rect x="78" y="85" width="147" height="70" rx="12" fill="none" stroke="#376e61" stroke-width="4"/><circle cx="153" cy="120" r="26" fill="#d1ead4"/><path d="M157 99v42m13-33q-29-14-28 3t26 14q0 21-29 6" stroke="#3e7868" stroke-width="4" fill="none"/>`,
rival:`<path d="M83 183h154l-9-24H93zM115 149h94l-16-27V68l-33-26-34 29v51z" fill="#b898c0" stroke="#efdbf4" stroke-width="3"/><path d="m97 66 126 117" stroke="#eb869a" stroke-width="12"/><path d="m232 60-32 11 16 14-120 110" stroke="#f2c8d3" stroke-width="6" fill="none"/>`,
self:`<circle cx="160" cy="114" r="76" fill="#cbb5e0"/><circle cx="160" cy="114" r="61" fill="#674d84" stroke="#e4d6ed" stroke-width="3"/>${star}<path d="M138 171h44" stroke="#e7d5f2" stroke-width="5"/>`,
award:`<ellipse cx="160" cy="196" rx="55" ry="6" fill="#100e23" opacity=".3"/>
<path d="M129 67H98q-3 54 39 55M191 67h31q3 54-39 55" fill="none" stroke="#a87842" stroke-width="12"/>
<path d="M128 64H98q-3 54 39 55M192 64h30q3 54-39 55" fill="none" stroke="url(#gold)" stroke-width="7"/>
<path d="M127 50h66v43q0 52-33 52t-33-52z" fill="url(#gold)" stroke="#f4db9e" stroke-width="1.5"/>
<path d="M135 59v32q0 33 13 41" fill="none" stroke="#fff2cb" stroke-width="4" stroke-linecap="round" opacity=".65"/>
<path d="M128 51h64" stroke="#fff0c2" stroke-width="4" stroke-linecap="round"/>
<path d="M156 145h8v25h21v9h-50v-9h21z" fill="url(#gold)"/>
<rect x="123" y="179" width="74" height="14" rx="3" fill="#796489" stroke="#b59ec3" stroke-width="1.5"/>
<path d="M126 182h68" stroke="#dac7e4" stroke-width="1.5"/>
<rect x="145" y="183" width="30" height="6" rx="1" fill="url(#gold)"/>`,
stage:`<defs><linearGradient id="curtain" x2="1" y2="0"><stop stop-color="#68517e"/><stop offset=".5" stop-color="#b498cf"/><stop offset="1" stop-color="#73578c"/></linearGradient><linearGradient id="platform" x2="0" y2="1"><stop stop-color="#afbadc"/><stop offset="1" stop-color="#69779f"/></linearGradient></defs>
<ellipse cx="160" cy="201" rx="99" ry="6" fill="#100e23" opacity=".3"/>
<rect x="76" y="49" width="168" height="126" rx="4" fill="#23283e" stroke="#b49bcf" stroke-width="3"/>
<path d="M79 53h44q-5 47-20 64l-3 53H79zM241 53h-44q5 47 20 64l3 53h21z" fill="url(#curtain)"/>
<path d="M90 58v103M230 58v103" stroke="#d9c4ef" opacity=".45" stroke-width="2"/>
<path d="m119 58 65 112h-69zm82 0-65 112h69z" fill="#e3d3fa" opacity=".13"/>
<rect x="113" y="51" width="13" height="7" rx="2" fill="#f5ddb7"/><rect x="194" y="51" width="13" height="7" rx="2" fill="#f5ddb7"/>
<circle cx="161" cy="116" r="13" fill="#f2d5b3"/>
<path d="M141 166v-23q20-29 40 0v23" fill="#cdd7eb"/><path d="M148 145q6-7 12-7" fill="none" stroke="#f7f1ff" stroke-width="2"/>
<path d="m76 173-12 11h192l-12-11z" fill="#b9c4e4"/>
<path d="M64 184h192v13H64z" fill="url(#platform)"/><path d="M67 185h186" stroke="#e2e8fc" stroke-width="1.5"/>`,
cover:`<defs><linearGradient id="coverPaper" x2=".3" y2="1"><stop stop-color="#fff7ed"/><stop offset="1" stop-color="#decbba"/></linearGradient><linearGradient id="portrait" x2="0" y2="1"><stop stop-color="#b7a1c4"/><stop offset="1" stop-color="#78658e"/></linearGradient></defs>
<ellipse cx="160" cy="205" rx="78" ry="6" fill="#100e23" opacity=".3"/>
<g transform="rotate(7 160 110)">
<rect x="90" y="27" width="149" height="180" rx="3" fill="#9c879b"/>
<rect x="86" y="23" width="148" height="180" rx="3" fill="url(#coverPaper)" stroke="#f8ece2" stroke-width="1.5"/>
<path d="M92 27v170" stroke="#baa598" stroke-width="2" opacity=".5"/>
<path d="M106 43h109" stroke="#9c7c8b" stroke-width="8"/>
<path d="M106 54h74" stroke="#c3a69c" stroke-width="3"/>
<rect x="105" y="67" width="111" height="104" rx="2" fill="url(#portrait)"/>
<circle cx="160" cy="104" r="23" fill="#e1bdb9"/>
<path d="M139 103q-3-33 23-27 20 0 20 29-8-9-14-19-9 16-29 17" fill="#50435f"/>
<path d="M120 170v-21q40-39 81 0v21z" fill="#4c405f"/>
<path d="M137 145q22 12 46 0" fill="none" stroke="#dbc29e" stroke-width="2"/>
<path d="M106 184h69m-69 7h96" stroke="#ad9290" stroke-width="3"/>
</g>`,
invitation:`<defs>
<linearGradient id="paper" x2="0.25" y2="1"><stop stop-color="#fff9ff"/><stop offset="1" stop-color="#d8cbe7"/></linearGradient>
<linearGradient id="envelope" x2=".3" y2="1"><stop stop-color="#e0cfef"/><stop offset="1" stop-color="#ae90c6"/></linearGradient>
<linearGradient id="fold" x2="0" y2="1"><stop stop-color="#e6d7f0"/><stop offset="1" stop-color="#b79bcd"/></linearGradient>
</defs>
<ellipse cx="160" cy="199" rx="82" ry="7" fill="#100e23" opacity=".3"/>
<path d="M73 99l87-65 87 65v90q0 6-6 6H79q-6 0-6-6z" fill="#8c719f" stroke="#ccb5df" stroke-width="1.5"/>
<path d="m79 99 81-59 81 59-81 62z" fill="#705a85"/>
<rect x="96" y="54" width="128" height="122" rx="6" fill="#332741" opacity=".24"/>
<rect x="94" y="49" width="132" height="119" rx="6" fill="url(#paper)"/>
<path d="M104 67v-8h112v8" fill="none" stroke="#c5a570" stroke-width="2"/>
<path d="M123 81h74m-74 12h74m-56 12h38" stroke="#b3a1c5" stroke-width="3" stroke-linecap="round"/>
<path d="m73 99 87 58 87-58v90q0 6-6 6H79q-6 0-6-6z" fill="url(#envelope)"/>
<path d="m76 191 68-56q16-12 32 0l68 56q-2 4-7 4H83q-5 0-7-4z" fill="url(#fold)"/>
<path d="m77 101 64 43m38 0 64-43M78 190l66-54q16-12 32 0l66 54" fill="none" stroke="#f6e9ff" stroke-width="1.5" opacity=".65"/>
<ellipse cx="160" cy="165" rx="19" ry="18" fill="#705577" opacity=".3"/>
<circle cx="160" cy="160" r="18" fill="url(#gold)" stroke="#f9e8b6" stroke-width="1"/>
<circle cx="160" cy="160" r="13" fill="none" stroke="#aa7b46" stroke-width="1.2"/>
<path d="m153 160 5 5 9-10" fill="none" stroke="#996d3d" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
`,
legacy:`<defs><linearGradient id="medal" x2=".8" y2="1"><stop stop-color="#a488b1"/><stop offset="1" stop-color="#554360"/></linearGradient></defs>
<ellipse cx="160" cy="197" rx="88" ry="6" fill="#100e23" opacity=".3"/>
<path d="M115 188q-80-48-31-137M205 188q80-48 31-137" fill="none" stroke="#b7975f" stroke-width="3"/>
${Array.from({length:5},(_,i)=>{const y=67+i*24,x=76+(i-1)*(i-1)*2;return `<ellipse cx="${x}" cy="${y}" rx="7" ry="15" fill="url(#gold)" transform="rotate(-35 ${x} ${y})"/><ellipse cx="${320-x}" cy="${y}" rx="7" ry="15" fill="url(#gold)" transform="rotate(35 ${320-x} ${y})"/>`}).join('')}
<circle cx="160" cy="121" r="58" fill="#352d45" opacity=".5"/>
<circle cx="160" cy="116" r="58" fill="url(#gold)" stroke="#f1dfb1" stroke-width="1"/>
<circle cx="160" cy="116" r="51" fill="url(#medal)" stroke="#9c7645" stroke-width="1.5"/>
<path d="M117 96a46 46 0 0 1 66-20" fill="none" stroke="#e8d5ef" stroke-width="2" opacity=".5"/>
<path d="m160 79 12 24 27 4-20 19 5 27-24-13-24 13 5-27-20-19 27-4z" fill="url(#gold)" stroke="#f5deb0" stroke-width="1.3"/>
<path d="m160 81 1 35-23 33 4-24-19-17 26-4z" fill="#fff0bf" opacity=".23"/>`,
};
(async()=>{for(const [name,body] of Object.entries(art)){const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="440" viewBox="0 0 320 220"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#41445e"/><stop offset="1" stop-color="#1d1c31"/></linearGradient><linearGradient id="gold" x2="1" y2="1"><stop stop-color="#fff0bb"/><stop offset=".5" stop-color="#e4c176"/><stop offset="1" stop-color="#a77543"/></linearGradient></defs><rect width="320" height="220" fill="url(#bg)"/><circle cx="155" cy="103" r="100" fill="#b29bc1" opacity=".07"/><circle cx="270" cy="28" r="1.5" fill="#c9bcdc"/><circle cx="45" cy="157" r="2" fill="#c9bcdc"/>${body}</svg>`;fs.writeFileSync(path.join(dir,name+'.svg'),svg);await sharp(Buffer.from(svg)).png().toFile(path.join(dir,name+'.png'));}fs.writeFileSync(path.join(__dirname,'../src/career-ui-art.ts'),"import {generatedCareerArt} from './generated-career-art';\nexport const careerArt:Record<string,any>={"+Object.keys(art).map(k=>`${k}:require('../assets/ui/career/${k}.png')`).join(',')+',...generatedCareerArt};\n');})();
