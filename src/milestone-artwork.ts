import {generatedCareerArt} from './generated-career-art';
// Ten event identities; other milestones use shared generated category artwork.
const brands:[RegExp,string][]=[
 [/Latin Grammy/,'latin-grammy'],[/Grammy/,'grammy'],[/COLORS/,'colors'],
 [/Coachella/,'coachella'],[/Glastonbury/,'glastonbury'],[/Sphere/,'sphere'],
 [/Wembley/,'wembley'],[/Super Bowl/,'super-bowl'],[/Vogue Cover/,'vogue'],[/TIME/,'time'],
];
export function milestoneArtwork(objective:{title:string}){
 const match=brands.find(([pattern])=>pattern.test(objective.title));
 return match?generatedCareerArt[match[1]]:undefined;
}
