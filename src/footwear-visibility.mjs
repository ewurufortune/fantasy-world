/** Per-renderer asset overrides: no wardrobe mutation and no shared character state.
 * Self-contained so the native WebView runs the same implementation as web.
 */
export function createFootwearVisibility(decodeImage,onError=(_error)=>{}) {
 const entries=[],pending=[];
 let appearance={},disposed=false,epoch=0,blank;
 const transparent=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGNgAAIAAAUAAXpeqz8AAAAASUVORK5CYII='),c=>c.charCodeAt(0));
 function hidden(name){
  if(name==='f_Feet - Brown')return appearance.frontShoe===4;
  if(name==='b_Feet - Brown')return appearance.backShoe===4;
  // The light-skin rig uses a single image for both feet. The wardrobe's
  // paired shoe selector always updates frontShoe and backShoe together.
  return appearance.frontShoe===4&&appearance.backShoe===4;
 }
 function apply(entry){
  const image=hidden(entry.name)?entry.empty:entry.original;
  if(!disposed&&entry.current!==image){entry.asset.setRenderImage(image);entry.current=image;}
 }
 return {
  load(asset,bytes){
   if(!asset.isImage||!['Feet_L','f_Feet - Brown','b_Feet - Brown'].includes(asset.name))return false;
   blank??=decodeImage(transparent);
   const generation=epoch;
   const job=Promise.all([decodeImage(new Uint8Array(bytes)),blank]).then(([original,empty])=>{
    if(disposed||generation!==epoch)return;
    const entry={asset,name:asset.name,original,empty};entries.push(entry);apply(entry);
   }).catch(error=>{if(!disposed)onError(error);});
   pending.push(job);return true;
  },
  update(next){appearance=next;entries.forEach(apply);},
  ready(){return Promise.all(pending);},
  activate(){disposed=false;},
  dispose(){disposed=true;epoch++;entries.length=0;},
 };
}
