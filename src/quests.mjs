/** The starter goal follows completed game actions, not taps on the tracker.
 * @param {{questVisits?:string[],music:{kind:string,released:boolean}[]}} career
 */
export function firstReleaseQuest(career){
 const songs=career.music.filter(item=>item.kind==='song');
 const recorded=songs.length>0,released=songs.some(item=>item.released);
 const steps=[
  {id:'home-studio',label:'Visit your bedroom',done:recorded||!!career.questVisits?.includes('bedroom'),hint:'Select Apartment on the map, then Enter bedroom.'},
  {id:'record-song',label:'Record a written song',done:recorded,hint:'At the home-studio desk, tap Record. Choose a song and instrument, then confirm.'},
  {id:'release-song',label:'Release your first song',done:released,hint:'Return to the city. Open Music, choose your recording, then release it.'},
 ];
 return {id:'first-release',title:'Your first release',steps,completed:steps.filter(step=>step.done).length,total:steps.length,next:steps.find(step=>!step.done)};
}
