export function achievementPresentation(event,objectives){
 if(event?.type!=='objective'||!/^Awarded:/.test(event.title||''))return null;
 const title=event.title.replace(/^Awarded:\s*/,'');
 const award=/Awards —|Prize —|Hall of Fame —|The Ivors —|MusiCares Person of the Year —|Kennedy Center Honoree|National Medal|National Order/.test(title);
 const performance=!award&&/Headline|Performance|Concert|Halftime|Telecast|Musical Guest|Residency|Live Lounge|Tiny Desk|COLORS|Unplugged|Television Episode|Opry Debut|Tribute|Legend Slot|Opening or Closing Ceremony|Opening, Closing or Final Ceremony|Kick Off Show|Pregame Anthem|National Anthem|Induction Ceremony/i.test(title);
 return {profileGain:event.profileGain||0,profile:event.profile,kind:performance?'performance':award?'award':'spread',title,day:event.day,year:Math.floor(Math.max(0,(event.day||0)-1)/365)+1,works:event.works||[],id:event.id};
}
