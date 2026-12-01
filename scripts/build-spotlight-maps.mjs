// Builds strategy/classic-data/spotlight-maps.js: dotted world and US maps plus city positions.
// Dev-only: `npm i --no-save dotted-map@3.1.0 && node scripts/build-spotlight-maps.mjs`.
import fs from 'node:fs';
import DottedMap from 'dotted-map';
import {createCanvas} from '@napi-rs/canvas';

// Radio markets: [city, state, lat, lng, market size 1-10].
export const US_MARKETS=[
 ['New York','NY',40.71,-74.0,10],['Los Angeles','CA',34.05,-118.24,10],['Chicago','IL',41.88,-87.63,9],['Dallas','TX',32.78,-96.8,8],['Houston','TX',29.76,-95.37,8],
 ['Atlanta','GA',33.75,-84.39,8],['Washington','DC',38.9,-77.04,8],['Philadelphia','PA',39.95,-75.17,8],['Miami','FL',25.76,-80.19,8],['San Francisco','CA',37.77,-122.42,8],
 ['Boston','MA',42.36,-71.06,7],['Phoenix','AZ',33.45,-112.07,7],['Seattle','WA',47.61,-122.33,7],['Detroit','MI',42.33,-83.05,7],['Minneapolis','MN',44.98,-93.27,6],
 ['San Diego','CA',32.72,-117.16,6],['Tampa','FL',27.95,-82.46,6],['Denver','CO',39.74,-104.99,6],['Baltimore','MD',39.29,-76.61,5],['St. Louis','MO',38.63,-90.2,5],
 ['Charlotte','NC',35.23,-80.84,5],['Orlando','FL',28.54,-81.38,5],['Portland','OR',45.52,-122.68,5],['San Antonio','TX',29.42,-98.49,5],['Sacramento','CA',38.58,-121.49,5],
 ['Pittsburgh','PA',40.44,-79.99,5],['Las Vegas','NV',36.17,-115.14,5],['Austin','TX',30.27,-97.74,5],['Cincinnati','OH',39.1,-84.51,4],['Kansas City','MO',39.1,-94.58,4],
 ['Columbus','OH',39.96,-83.0,4],['Cleveland','OH',41.5,-81.69,4],['Indianapolis','IN',39.77,-86.16,4],['Nashville','TN',36.16,-86.78,5],['Salt Lake City','UT',40.76,-111.89,4],
 ['Raleigh','NC',35.78,-78.64,4],['Milwaukee','WI',43.04,-87.91,4],['Jacksonville','FL',30.33,-81.66,4],['Memphis','TN',35.15,-90.05,3],['New Orleans','LA',29.95,-90.07,4],
 ['Oklahoma City','OK',35.47,-97.52,3],['Louisville','KY',38.25,-85.76,3],['Richmond','VA',37.54,-77.44,3],['Birmingham','AL',33.52,-86.81,3],['Buffalo','NY',42.89,-78.88,3],
 ['Albuquerque','NM',35.08,-106.65,3],['Tucson','AZ',32.22,-110.97,3],['Fresno','CA',36.74,-119.79,3],['Omaha','NE',41.26,-95.93,3],['El Paso','TX',31.76,-106.49,3],
 ['Boise','ID',43.62,-116.2,2],['Spokane','WA',47.66,-117.43,2],['Little Rock','AR',34.75,-92.29,2],['Des Moines','IA',41.59,-93.62,2],['Charleston','SC',32.78,-79.93,2],
 ['Knoxville','TN',35.96,-83.92,2],['Tulsa','OK',36.15,-95.99,2],['Wichita','KS',37.69,-97.34,2],['Albany','NY',42.65,-73.76,2],['Hartford','CT',41.76,-72.69,3],
 ['Billings','MT',45.78,-108.5,1],['Fargo','ND',46.88,-96.79,1],['Sioux Falls','SD',43.55,-96.73,1],['Cheyenne','WY',41.14,-104.82,1],['Reno','NV',39.53,-119.81,2],
 ['Lubbock','TX',33.58,-101.85,1],['Jackson','MS',32.3,-90.18,2],['Savannah','GA',32.08,-81.09,2],['Madison','WI',43.07,-89.4,2],['Grand Rapids','MI',42.96,-85.67,2],
 ['Portland','ME',43.66,-70.26,1],['Burlington','VT',44.48,-73.21,1],['Bakersfield','CA',35.37,-119.02,2],['McAllen','TX',26.2,-98.23,2],['Corpus Christi','TX',27.8,-97.4,2],
];
// Listener cities: [city, country, region, lat, lng, size 1-10].
export const WORLD_CITIES=[
 ['Poppywood','US','na',34.1,-118.33,9],['New York','US','na',40.71,-74.0,10],['Los Angeles','US','na',33.98,-118.2,10],['Chicago','US','na',41.88,-87.63,8],['Houston','US','na',29.76,-95.37,7],['Atlanta','US','na',33.75,-84.39,8],
 ['Dallas','US','na',32.78,-96.8,7],['Miami','US','na',25.76,-80.19,7],['Toronto','CA','na',43.65,-79.38,8],['Mexico City','MX','latam',19.43,-99.13,10],['Guadalajara','MX','latam',20.66,-103.35,6],
 ['São Paulo','BR','latam',-23.55,-46.63,10],['Rio de Janeiro','BR','latam',-22.91,-43.17,7],['Buenos Aires','AR','latam',-34.6,-58.38,8],['Santiago','CL','latam',-33.45,-70.67,8],['Bogotá','CO','latam',4.71,-74.07,7],
 ['Lima','PE','latam',-12.05,-77.04,7],['San Juan','PR','latam',18.47,-66.11,5],['London','GB','eu',51.51,-0.13,10],['Manchester','GB','eu',53.48,-2.24,5],['Paris','FR','eu',48.86,2.35,8],
 ['Berlin','DE','eu',52.52,13.4,7],['Amsterdam','NL','eu',52.37,4.9,7],['Madrid','ES','eu',40.42,-3.7,7],['Barcelona','ES','eu',41.39,2.17,6],['Stockholm','SE','eu',59.33,18.07,6],
 ['Milan','IT','eu',45.46,9.19,5],['Warsaw','PL','eu',52.23,21.01,5],['Istanbul','TR','eu',41.01,28.98,6],['Lagos','NG','africa',6.52,3.38,8],['Johannesburg','ZA','africa',-26.2,28.05,6],
 ['Nairobi','KE','africa',-1.29,36.82,5],['Accra','GH','africa',5.6,-0.19,5],['Cairo','EG','africa',30.04,31.24,5],['Dubai','AE','me',25.2,55.27,5],['Riyadh','SA','me',24.71,46.68,5],
 ['Mumbai','IN','asia',19.08,72.88,7],['Delhi','IN','asia',28.61,77.21,6],['Jakarta','ID','asia',-6.21,106.85,9],['Manila','PH','asia',14.6,120.98,9],['Bangkok','TH','asia',13.76,100.5,7],
 ['Singapore','SG','asia',1.35,103.82,6],['Kuala Lumpur','MY','asia',3.14,101.69,6],['Seoul','KR','asia',37.57,126.98,8],['Tokyo','JP','asia',35.68,139.69,8],['Taipei','TW','asia',25.03,121.57,5],
 ['Ho Chi Minh City','VN','asia',10.82,106.63,5],['Sydney','AU','oceania',-33.87,151.21,8],['Melbourne','AU','oceania',-37.81,144.96,7],['Auckland','NZ','oceania',-36.85,174.76,4],
];
const round=n=>Math.round(n*10000)/10000;
function build(options,places,latIdx){
 const map=new DottedMap(options),points=map.getPoints(),W=Math.max(...points.map(p=>p.x))+1,H=Math.max(...points.map(p=>p.y))+1;
 const pins=places.map(c=>{const p=map.getPin({lat:c[latIdx],lng:c[latIdx+1]});return [round(p.x/W),round(p.y/H)];});
 return {aspect:round(W/H),dots:points.map(p=>[round(p.x/W),round(p.y/H)]),pins};
}
const world=build({height:52,grid:'diagonal',region:{lat:{min:-50,max:72},lng:{min:-170,max:180}}},WORLD_CITIES,3);
const us=build({height:40,grid:'diagonal',countries:['USA'],region:{lat:{min:24,max:50},lng:{min:-125,max:-66}}},US_MARKETS,2);
// The dotted land is baked into a PNG so phones draw one image, not thousands of views.
function png(map,file,width){
 const height=Math.round(width/map.aspect),canvas=createCanvas(width,height),g=canvas.getContext('2d');
 const step=width/Math.sqrt(map.dots.length*map.aspect),r=Math.max(2,step*.26);
 g.fillStyle='#ffffff';
 for(const [x,y] of map.dots){g.beginPath();g.arc(x*width,y*height,r,0,Math.PI*2);g.fill();}
 fs.mkdirSync(new URL('../assets/spotlight/',import.meta.url),{recursive:true});
 fs.writeFileSync(new URL(`../assets/spotlight/${file}`,import.meta.url),canvas.toBuffer('image/png'));
}
png(world,'world-dots.png',1400);
png(us,'us-dots.png',1200);
const out=`// Generated by scripts/build-spotlight-maps.mjs (dotted-map). Do not edit by hand.\n`+
`export const US_MARKETS=${JSON.stringify(US_MARKETS.map((m,i)=>({city:m[0],state:m[1],size:m[4],x:us.pins[i][0],y:us.pins[i][1]})))};\n`+
`export const WORLD_CITIES=${JSON.stringify(WORLD_CITIES.map((c,i)=>({city:c[0],country:c[1],region:c[2],size:c[5],x:world.pins[i][0],y:world.pins[i][1]})))};\n`+
`export const US_MAP_ASPECT=${us.aspect};\nexport const WORLD_MAP_ASPECT=${world.aspect};\n`;
fs.writeFileSync(new URL('../strategy/classic-data/spotlight-maps.js',import.meta.url),out);
console.log('us dots',us.dots.length,'aspect',us.aspect,'world dots',world.dots.length,'aspect',world.aspect);
