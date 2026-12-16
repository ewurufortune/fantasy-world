import {medievalLook} from './medieval-look.mjs';
// Exclude combinations without removing or renumbering any underlying assets.
export function storyOptionAllowed(appearance,name,value){
 return !(name==='headStyle'&&appearance.skinTone===1&&value===5)
   && !(name==='shirtVariant'&&appearance.shirtStyle===10&&value===11);
}
export function storyAppearance(appearance){
 const next={...appearance};
 if(next.skinTone===1&&next.headStyle===5)next.headStyle=1;
 if(next.shirtStyle===10&&next.shirtVariant===11)next.shirtVariant=1;
 // A look with no garb yet gets the garment and boots it will be drawn in, so the editor shows them picked.
 if(!(next.armourStyle>0)&&!(next.garb>0&&next.garbBoots>0)){const m=medievalLook(next);next.garb=m.garb;next.garbBoots=m.garbBoots;}
 return next;
}
