import type {P} from '../ui';
import {FeatsHub} from '../Feats';

// The Feats tab (the route id stays 'live'): a tournament, a pilgrimage and a grand feast (src/classic/Feats.tsx).
// The Great Quest, the rival card, the bannermen bar and the realms' Hall of Heroes were removed with the bannermen
// mechanic (strategy/classic-stream.js BANNERMEN).
export function StreamHub(props:Partial<P>){
 return <FeatsHub {...props}/>;
}
