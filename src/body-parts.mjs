// Rest-pose regions measured from episodes7, in its 1200 × 1250 artboard.
// Later regions take precedence where anatomy overlaps.
export const bodyParts = [
  {id:'torso', label:'Torso clothing', tab:'Clothing', control:'shirtStyle', box:[553,258,210,272]},
  {id:'pelvis', label:'Pelvis', tab:'Pelvis', control:'waistClothingVariant', box:[604,530,161,83]},
  {id:'backThigh', label:'Back thigh', tab:'Legs & shoes', side:'back', control:'backThighStyle', box:[693,600,92,132]},
  {id:'frontThigh', label:'Front thigh', tab:'Legs & shoes', side:'front', control:'frontThighStyle', box:[604,600,89,134]},
  {id:'backShin', label:'Back shin', tab:'Legs & shoes', side:'back', control:'backShinStyle', box:[678,734,72,180]},
  {id:'frontShin', label:'Front shin', tab:'Legs & shoes', side:'front', control:'frontShinStyle', box:[589,734,70,193]},
  {id:'backShoe', label:'Back shoe', tab:'Legs & shoes', side:'back', control:'shoes', box:[708,914,90,62]},
  {id:'frontShoe', label:'Front shoe', tab:'Legs & shoes', side:'front', control:'shoes', box:[588,927,120,64]},
  {id:'backShoulder', label:'Back shoulder', tab:'Sleeves', side:'back', control:'backSleeveStyle', box:[722,278,63,154]},
  {id:'frontShoulder', label:'Front shoulder', tab:'Sleeves', side:'front', control:'frontSleeveStyle', box:[509,293,87,156]},
  {id:'backArm', label:'Back arm and hand', tab:'Sleeves', side:'back', control:'backArmStyle', box:[755,432,67,239]},
  {id:'frontArm', label:'Front arm and hand', tab:'Sleeves', side:'front', control:'frontArmStyle', box:[494,449,67,234]},
  {id:'face', label:'Face and head', tab:'Face & body', control:'headStyle', box:[609,153,120,106]},
  {id:'hair', label:'Hair and accessories', tab:'Hair & details', control:'maleHairStyle', box:[590,82,150,71]},
];

export function bodyPartLayout(width, height, box) {
  const scale = Math.min(width / 1200, height / 1250);
  return {left:(width-1200*scale)/2+box[0]*scale, top:(height-1250*scale)/2+box[1]*scale,
    width:box[2]*scale, height:box[3]*scale};
}
