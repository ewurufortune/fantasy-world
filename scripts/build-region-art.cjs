const fs=require('fs'),path=require('path');
const sharp=require('/Users/mac/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
// Stylised region silhouettes for the venue browser, not geographic boundaries.
const shapes={
 'North America':'M20 32L45 18 60 24 76 13 97 29 122 25 139 44 113 59 105 81 90 93 78 84 70 67 50 62 39 46 21 46Z M78 83L91 96 104 101 110 114 102 113 91 103 81 100Z M126 18L152 10 159 29 145 49 131 39Z',
 'South America':'M56 14L83 10 98 21 113 31 131 44 121 67 105 76 95 98 81 112 76 135 68 126 68 104 59 85 58 66 46 47 48 29Z',
 'Africa':'M62 17L88 12 107 18 120 37 127 53 149 51 137 67 119 75 112 98 94 125 79 129 69 109 71 87 60 70 36 64 28 47 38 27Z M137 93L144 91 141 115 134 122 131 111Z',
 'Europe':'M83 11L96 15 89 39 100 44 114 31 140 41 147 63 125 69 117 85 102 79 95 99 84 91 78 72 62 73 61 91 40 89 35 74 50 62 45 49 64 45 73 30Z M92 90L103 103 107 98 101 86Z M30 44L38 48 36 66 27 65Z',
 'Asia':'M28 34L58 20 88 24 113 12 158 23 170 43 156 57 135 61 124 78 108 80 99 103 91 120 84 102 71 92 63 75 46 79 38 62 18 59Z M112 92L126 100 133 120 122 116Z M155 69L159 75 151 87 148 81Z',
 'Australia':'M45 60L61 49 78 48 89 31 103 34 111 24 120 48 137 61 147 91 130 109 112 110 94 100 72 105 52 95 37 94 32 76Z M118 120L129 123 124 135 116 129Z',
 'UK':'M83 12L108 16 104 31 92 43 99 53 94 68 103 83 113 97 119 112 99 118 88 114 71 121 62 113 83 102 87 93 74 87 70 77 78 67 72 52 82 40 77 30Z M55 66L69 67 67 89 49 95 45 81Z',
 'Middle East':'M49 33L81 23 113 33 128 51 151 61 154 80 134 85 109 77 111 101 88 116 68 104 54 79 44 68 29 61 33 43Z'
};
const dir=path.join(__dirname,'../assets/ui/regions');fs.mkdirSync(dir,{recursive:true});
(async()=>{let entries=[];for(const [i,name] of ['All',...Object.keys(shapes)].entries()){const file=name.toLowerCase().replaceAll(' ','-'),hue=[208,198,262,28,164,215,185,246,32][i];const body=name==='All'?'<circle cx="90" cy="73" r="52"/><ellipse cx="90" cy="73" rx="25" ry="52" fill="none" stroke="#e9f5ff" stroke-width="3"/><path d="M40 58h100M40 88h100" fill="none" stroke="#e9f5ff" stroke-width="3"/>':`<path d="${shapes[name]}"/>`;const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="260" viewBox="0 0 180 145"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="hsl(${hue},65%,73%)"/><stop offset="1" stop-color="hsl(${hue},50%,42%)"/></linearGradient></defs><rect width="180" height="145" rx="18" fill="hsl(${hue},50%,95%)"/><circle cx="91" cy="71" r="64" fill="hsl(${hue},50%,90%)"/><g fill="url(#g)" stroke="hsl(${hue},50%,40%)" stroke-width="1.2" stroke-linejoin="round">${body}</g></svg>`;fs.writeFileSync(path.join(dir,file+'.svg'),svg);await sharp(Buffer.from(svg)).png().toFile(path.join(dir,file+'.png'));entries.push(`${JSON.stringify(name)}:require('../assets/ui/regions/${file}.png')`);}fs.writeFileSync(path.join(__dirname,'../src/region-art.ts'),'export const regionArt:Record<string,any>={'+entries.join(',')+'};\n');})();
