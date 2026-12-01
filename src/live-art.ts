export const liveArt:any={record:require('../assets/ui/live/record.webp'),
 club:require('../assets/ui/live/club.webp'),hall:require('../assets/ui/live/hall.webp'),arena:require('../assets/ui/live/arena.webp'),stadium:require('../assets/ui/live/stadium.webp'),stage:require('../assets/ui/live/stage.webp'),
 accessible:require('../assets/ui/live/accessible.webp'),standard:require('../assets/ui/live/standard.webp'),premium:require('../assets/ui/live/premium.webp'),
 none:require('../assets/ui/live/none.webp'),essentials:require('../assets/ui/live/essentials.webp'),deluxe:require('../assets/ui/live/deluxe.webp'),
};
export const venueKind=(capacity:number)=>capacity<1500?'club':capacity<10000?'hall':capacity<40000?'arena':'stadium';

const venuePalettes:Record<string,any[]>={
club:[require('../assets/ui/live/club.webp'),require('../assets/ui/live/club-1.webp'),require('../assets/ui/live/club-2.webp'),require('../assets/ui/live/club-3.webp'),require('../assets/ui/live/club-4.webp')],hall:[require('../assets/ui/live/hall.webp'),require('../assets/ui/live/hall-1.webp'),require('../assets/ui/live/hall-2.webp'),require('../assets/ui/live/hall-3.webp'),require('../assets/ui/live/hall-4.webp')],arena:[require('../assets/ui/live/arena.webp'),require('../assets/ui/live/arena-1.webp'),require('../assets/ui/live/arena-2.webp'),require('../assets/ui/live/arena-3.webp'),require('../assets/ui/live/arena-4.webp')],stadium:[require('../assets/ui/live/stadium.webp'),require('../assets/ui/live/stadium-1.webp'),require('../assets/ui/live/stadium-2.webp'),require('../assets/ui/live/stadium-3.webp'),require('../assets/ui/live/stadium-4.webp')]
};
export function venueArtwork(venue:{id:string;capacity:number}){const hash=Array.from(venue.id).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);return venuePalettes[venueKind(venue.capacity)][hash%5];}
