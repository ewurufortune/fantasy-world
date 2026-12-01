import {supportBalance} from '../../strategy/play-mode.js';
// Presentation only; the simulation still owns allegiance and support scores.
export const SUPPORT_LABELS={legitimacy:'Trust',ideology:'Shared interests',financial:'Business ties',overall:'Support'};
export const SUPPORT_EXPLANATIONS={
 legitimacy:'How much they trust this side. Favors, private conversations and public appeals can build trust.',
 ideology:'How much their interests align with this side. Shared interests also help some tactics succeed, including recruiting, hanging out and talking privately.',
 financial:'How strongly business connections tie them to this side. Boycotts, strikes and cutting ties can weaken the establishment’s hold. This is not their weekly income.',
 overall:'Support uses the strongest of Trust, Shared interests and Business ties, not their average. Each side is scored separately. Audience support uses Trust only.',
};
export function supportOutlook(entity,audience=false){
 if(audience)return 'Audiences do not join either side. These scores show who they trust.';
 if(entity.supportMode==='simple'){const value=supportBalance(entity);return value>=60?(entity.fear>=entity.enthusiasm?'They favor you, but fear is holding them back.':'They favor you.'):value<=40?'They favor The Establishment.':'They are undecided.';}
 const keys=['legitimacy','ideology','financial'];
 const ours=Math.max(...keys.map(k=>entity.movement[k])),theirs=Math.max(...keys.map(k=>entity.regime[k]));
 if(entity.side==='movement')return theirs>=ours&&theirs>=50?'They are in your circle, but the establishment’s support is now as strong or stronger. Their loyalty is at risk.':'They are in your circle. Keep their support stronger than the establishment’s to hold onto them.';
 if(ours>=60&&ours>theirs)return entity.enthusiasm<=entity.fear?'They favor you, but fear is holding them back. Help them feel confident enough to join.':'Their support is strong enough to join you. Their allegiance is checked as time advances.';
 const tied=keys.filter(k=>entity.regime[k]===theirs);
 if(theirs>=ours&&theirs>=60){
  if(tied.length>1)return 'Several ties keep them close to the establishment. Build your support above its strongest score.';
  return {legitimacy:'They trust the establishment more. Build their trust in you or weaken their trust in the establishment.',ideology:'Their interests align more strongly with the establishment. Bring them closer to your side.',financial:'Their business ties to the establishment are holding them back. Weaken those ties or build stronger support for you.'}[tied[0]];
 }
 return 'Build your support to at least 60 and above the establishment’s. They also need more enthusiasm than fear.';
}
