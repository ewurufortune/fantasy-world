import controls from '../../controls.json' with {type:'json'};
import {careerChoice} from './progression.mjs';
// A temporary matching fabric change for the launch bargain; never changes the saved look.
export function storyWardrobe(s,quest,progress,block){
 const appearance=s.roster.find(c=>c.id==='player').appearance;
 const changed=quest.id==='fame-09'?careerChoice(s,'fame-08','launch-trade'):quest.id==='fame-08'&&block.id==='normani'&&progress.decisions?.some(c=>c.id==='launch-trade');
 if(!changed)return appearance;
 const variant=(appearance.bodyType===1?appearance.femaleShirtVariant:appearance.shirtVariant)===12?4:12;
 const keys=['shirtVariant','femaleShirtVariant','outerwearVariant',...['front','back'].flatMap(side=>['ShoulderSleeve','ShortSleeve','ExtendedSleeve','FullSleeve'].map(part=>`${side}${part}Variant`))];
 return {...appearance,...Object.fromEntries(keys.filter(key=>controls.find(c=>c.name===key)?.options.some(o=>o.value===variant)).map(key=>[key,variant]))};
}
