// The Classic Luxury Store's yachts. Most use the original painted speedboat, cabin cruiser and superyacht in a
// different colourway each (the finishes in ../luxury-finishes, plus emerald and amethyst made from the turquoise
// originals), ordered so no two neighbouring tiles in the price-sorted grid match. Four Blender renders
// (scripts/render-yachts.py) are kept for a few in-between and top-end superyachts.
const sb={pearl:require('../../assets/luxury/finishes/speedboat-pearl.webp'),sapphire:require('../../assets/luxury/finishes/speedboat-sapphire.webp'),graphite:require('../../assets/luxury/finishes/speedboat-graphite.webp'),turquoise:require('../../assets/luxury/speedboat.webp')};
const cc={ruby:require('../../assets/luxury/finishes/cabin-cruiser-ruby.webp'),gold:require('../../assets/luxury/finishes/cabin-cruiser-gold.webp'),rose:require('../../assets/luxury/finishes/cabin-cruiser-rose.webp'),emerald:require('../../assets/luxury/finishes/cabin-cruiser-emerald.png')};
const sy={pearl:require('../../assets/luxury/finishes/superyacht-pearl.webp'),ruby:require('../../assets/luxury/finishes/superyacht-ruby.webp'),turquoise:require('../../assets/luxury/superyacht.webp'),emerald:require('../../assets/luxury/finishes/superyacht-emerald.png'),sapphire:require('../../assets/luxury/finishes/superyacht-sapphire.webp'),graphite:require('../../assets/luxury/finishes/superyacht-graphite.webp'),amethyst:require('../../assets/luxury/finishes/superyacht-amethyst.png')};
export const yachtArt:Record<string,number>={
 'Elven rowboat from Lórien':sb.pearl,
 'Bucklebury ferry boat':sb.sapphire,
 'Lake-town barge':cc.ruby,
 'River barge on the Pontar':sb.graphite,
 'Fishing sloop from the Great River':sb.turquoise,
 'River galley from Oxenfurt':cc.gold,
 'Merchant cog from Novigrad':cc.rose,
 'Galley from the Redwyne fleet':cc.emerald,
 'Skellige drakkar from Kaer Trolde':require('../../assets/luxury/yachts/yacht-mangusta-gransport-54.webp'),
 'Swan-prowed galley from Dol Amroth':sy.pearl,
 'Dromond from the Oldtown shipyards':sy.ruby,
 'Pentoshi cog':sy.turquoise,
 'Skellige longship from An Skellig':require('../../assets/luxury/yachts/yacht-nobiskrug-custom-superyacht.webp'),
 'Braavosi trading galley':sy.emerald,
 'Ironborn longship from Pyke':require('../../assets/luxury/yachts/yacht-lurssen-custom-megayacht.webp'),
 'Galleon built at Cair Paravel':sy.sapphire,
 'Great cog from Kovir':sy.graphite,
 'Summer Isles swan ship':require('../../assets/luxury/yachts/yacht-abeking-rasmussen-custom-superyacht.webp'),
 'Elven ship from Círdan’s yards at the Grey Havens':sy.amethyst,
};
