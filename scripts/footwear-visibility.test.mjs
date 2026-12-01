import test from 'node:test';
import assert from 'node:assert/strict';
import {createFootwearVisibility} from '../src/footwear-visibility.mjs';

test('both boot heights hide skin feet, regular footwear restores them, and characters stay independent',async()=>{
 const make=()=>{
  const decoded=[];
  const visibility=createFootwearVisibility(async bytes=>{const image={bytes};decoded.push(image);return image;});
  const feet=['Feet_L','f_Feet - Brown','b_Feet - Brown'].map(name=>({name,isImage:true,setRenderImage(image){this.image=image;}}));
  for(const foot of feet)assert.equal(visibility.load(foot,new Uint8Array([123])),true);
  const boot={isImage:true,name:'Boots - Front Foot - Brown'};
  assert.equal(visibility.load(boot,new Uint8Array()),false);
  return {visibility,feet,decoded};
 };
 const a=make(),b=make();await Promise.all([a.visibility.ready(),b.visibility.ready()]);
 const originals=a.feet.map(f=>f.image);
 for(const bootShinLength of [0,1]){
  a.visibility.update({frontShoe:4,backShoe:4,bootShinLength});
  assert.ok(a.feet.every(f=>f.image===a.decoded[0]));
  assert.ok(b.feet.every(f=>f.image!==b.decoded[0]));
  for(const shoe of [0,1,2,3]){
   a.visibility.update({frontShoe:shoe,backShoe:shoe,bootShinLength});
   assert.deepEqual(a.feet.map(f=>f.image),originals);
  }
 }
 // A wardrobe change before decoding completes uses the latest choice.
 const c=make();c.visibility.update({frontShoe:4,backShoe:4});await c.visibility.ready();
 assert.ok(c.feet.every(f=>f.image===c.decoded[0]));
});
