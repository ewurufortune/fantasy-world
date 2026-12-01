// Vice City switches off Popstar's places, actions and opportunities (classic-vice.js). The tests that check Popstar's
// own systems (the arena, the label, award shows, cities, promo) play them where they still live: Poppywood.
// Vice City has its own people, so the places fill again with Popstar's crowd once you're there (ensureStar).
import {ensureStar} from '../classic-star.js';
export function popstarCity(s){s.star={...(s.star||{}),city:'poppywood'};if(s.star.cast)ensureStar(s);return s;}
