import {Platform,Text,View} from 'react-native';
import type {LocationId} from '../../location-assets';
import {useShow} from '../places/show-context';
import {eventMark,showLook} from '../places/show';

// The event rooms' walls, made for the show that's on. The red carpet's step-and-repeat was painted with made-up
// sponsors (Vanta Sound, Auralux), the press room's with GALA and the arrivals marquee with PREMIERE TONIGHT, so every
// show looked the same. Here they're covered with the show's own wall: its name in its own colours and emblem, with the
// venue's name between, the way a real step-and-repeat alternates the event and its host. When no show is known
// (a quiet week), the wall carries the venue's name; with neither, the art stays as it was painted.

type Wall={layer:string;box:[number,number,number,number];kind:'repeat'|'marquee';rows?:number};
// Boxes are in the layer's own world pixels (x0, y0, x1, y1).
const WALLS:Partial<Record<LocationId,Wall[]>>={
 redcarpet:[{layer:'Black sponsor board',box:[12,14,1718,522],kind:'repeat',rows:5}],
 // The press board runs from the wall (y 148) down onto the floor layer (to 800): drawn once, from the floor layer
 // (which is painted over the wall), reaching up past its top edge.
 'events-press':[{layer:'Floor',box:[265,-500,1656,152],kind:'repeat',rows:5}],
 'events-arrival':[{layer:'Wall',box:[288,0,1628,54],kind:'marquee'}],
};
const FONT=Platform.select({ios:'Futura',android:'sans-serif-medium',default:'Futura, "Avenir Next", "Helvetica Neue", Arial, sans-serif'});
const MARQUEE=Platform.select({ios:'Helvetica Neue',android:'sans-serif-condensed',default:'"Arial Black", "Helvetica Neue", Arial, sans-serif'});

export function hasEventWall(location:LocationId,layer:string){return !!WALLS[location]?.some(w=>w.layer===layer);}

export function EventWalls({location,layer,rect,native,blur,zIndex}:{location:LocationId;layer:string;rect:{left:number;top:number;width:number;height:number};native:{width:number;height:number};blur?:number;zIndex?:number}){
 const show=useShow();
 const walls=(WALLS[location]||[]).filter(w=>w.layer===layer);
 const mark=eventMark(show.event)||String(show.venue||'');
 if(!walls.length||!mark||!rect.width||!native.width)return null;
 const sx=rect.width/native.width,sy=rect.height/native.height;
 const venue=show.event&&show.venue?show.venue:'';
 return <View pointerEvents="none" style={{position:'absolute',zIndex,left:rect.left,top:rect.top,width:rect.width,height:rect.height,opacity:blur?.85:1}}>
  {walls.map((w,i)=>{
   const [x0,y0,x1,y1]=w.box,W=(x1-x0)*sx,H=(y1-y0)*sy;
   if(w.kind==='marquee'){
    const text=(show.event?mark:`${mark} tonight`).toUpperCase(),f=Math.min(H*.8,W*.95/(text.length*.78));
    return <View key={i} style={{position:'absolute',left:x0*sx,top:y0*sy,width:W,height:H,backgroundColor:'#120d0b',alignItems:'center',justifyContent:'center'}}>
     <Text numberOfLines={1} style={{color:'#efe4d6',fontFamily:MARQUEE,fontWeight:'900',fontSize:f,lineHeight:f*1.1,letterSpacing:f*.04}}>{text}</Text>
    </View>;
   }
   return <RepeatWall key={i} left={x0*sx} top={y0*sy} width={W} height={H} rows={w.rows||5} mark={mark} venue={venue} look={showLook(show.event||show.venue)}/>;
  })}
 </View>;
}

/** The step-and-repeat: rows of the show's logo, every other cell the venue, each row shifted half a cell. */
function RepeatWall({left,top,width,height,rows,mark,venue,look}:{left:number;top:number;width:number;height:number;rows:number;mark:string;venue:string;look:ReturnType<typeof showLook>}){
 const MARK=mark.toUpperCase(),VENUE=venue.toUpperCase();
 const cols=MARK.length>22?4:MARK.length>12?5:6,cw=width/cols,rh=height/rows;
 // The longest line once a name breaks over two lines at the space nearest its middle.
 const longest=(t:string,lines:number)=>{if(lines<2||!t.includes(' '))return t.length;let best=t.length;
  for(let i=t.indexOf(' ');i>0;i=t.indexOf(' ',i+1))best=Math.min(best,Math.max(i,t.length-i-1));return best;};
 const fit=(t:string,max:number,lines:number)=>Math.min(max,cw*.86/(Math.max(1,longest(t,lines))*.74));
 const fm=fit(MARK,rh*.24,2),fv=fit(VENUE,rh*.17,1);
 const cell=(r:number,c:number)=>{
  const x=c*cw-(r%2?cw/2:0),own=(r+c)%2===0||!VENUE;
  return <View key={r+'-'+c} style={{position:'absolute',left:x,top:r*rh,width:cw,height:rh,alignItems:'center',justifyContent:'center',paddingHorizontal:cw*.06}}>
   {own?<>
    <Text style={{color:look.accent,fontSize:rh*.26,lineHeight:rh*.3}}>{look.emblem}</Text>
    <Text numberOfLines={2} style={{color:look.ink,fontFamily:FONT,fontWeight:'700',fontSize:fm,lineHeight:fm*1.1,textAlign:'center',letterSpacing:fm*.04}}>{MARK}</Text>
   </>:<Text numberOfLines={1} style={{color:look.accent,fontFamily:FONT,fontWeight:'700',fontSize:fv,lineHeight:fv*1.2,textAlign:'center',letterSpacing:fv*.12}}>{VENUE}</Text>}
  </View>;
 };
 const list=[];for(let r=0;r<rows;r++)for(let c=0;c<=cols;c++)list.push(cell(r,c));
 return <View style={{position:'absolute',left,top,width,height,backgroundColor:look.board,overflow:'hidden'}}>{list}</View>;
}
