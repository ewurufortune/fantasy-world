// The Classic Luxury Store's yachts. Most use the original painted speedboat, cabin cruiser and superyacht in a
// different colourway each (the finishes in ../luxury-finishes, plus emerald and amethyst made from the turquoise
// originals), ordered so no two neighbouring tiles in the price-sorted grid match. Four Blender renders
// (scripts/render-yachts.py) are kept for a few in-between and top-end superyachts.
const sb={pearl:require('../../assets/luxury/finishes/speedboat-pearl.webp'),sapphire:require('../../assets/luxury/finishes/speedboat-sapphire.webp'),graphite:require('../../assets/luxury/finishes/speedboat-graphite.webp'),turquoise:require('../../assets/luxury/speedboat.webp')};
const cc={ruby:require('../../assets/luxury/finishes/cabin-cruiser-ruby.webp'),gold:require('../../assets/luxury/finishes/cabin-cruiser-gold.webp'),rose:require('../../assets/luxury/finishes/cabin-cruiser-rose.webp'),emerald:require('../../assets/luxury/finishes/cabin-cruiser-emerald.png')};
const sy={pearl:require('../../assets/luxury/finishes/superyacht-pearl.webp'),ruby:require('../../assets/luxury/finishes/superyacht-ruby.webp'),turquoise:require('../../assets/luxury/superyacht.webp'),emerald:require('../../assets/luxury/finishes/superyacht-emerald.png'),sapphire:require('../../assets/luxury/finishes/superyacht-sapphire.webp'),graphite:require('../../assets/luxury/finishes/superyacht-graphite.webp'),amethyst:require('../../assets/luxury/finishes/superyacht-amethyst.png')};
export const yachtArt:Record<string,number>={
 'Hanse 588':sb.pearl,
 'Beneteau Oceanis 46.1':sb.sapphire,
 'Ferretti Yachts 920':cc.ruby,
 'Pershing 9X':sb.graphite,
 'Azimut Verve 47':sb.turquoise,
 'Arcadia Sherpa XL':cc.gold,
 'Azimut Grande 35 Metri':cc.rose,
 'Wider 165':cc.emerald,
 'Mangusta GranSport 54':require('../../assets/luxury/yachts/yacht-mangusta-gransport-54.webp'),
 'Heesen Custom Yacht':sy.pearl,
 'Amels Limited Editions Yacht':sy.ruby,
 'CRN Custom Yacht':sy.turquoise,
 'Nobiskrug Custom Superyacht':require('../../assets/luxury/yachts/yacht-nobiskrug-custom-superyacht.webp'),
 'Oceanco Custom Superyacht':sy.emerald,
 'Lürssen Custom Megayacht':require('../../assets/luxury/yachts/yacht-lurssen-custom-megayacht.webp'),
 'Feadship Custom Yacht':sy.sapphire,
 'Blohm+Voss Custom Megayacht':sy.graphite,
 'Abeking & Rasmussen Custom Superyacht':require('../../assets/luxury/yachts/yacht-abeking-rasmussen-custom-superyacht.webp'),
 'Benetti Custom Superyacht':sy.amethyst,
};
