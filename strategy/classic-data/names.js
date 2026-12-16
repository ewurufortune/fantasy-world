// Copied from Essential Popstar 1 (app/utils/songNameGenerator.tsx). Random source is swappable so Classic stays deterministic.
let R=Math.random;
export const setNameRandom=f=>{R=f||Math.random;};
// Types for our song name components

  
  // Extensive word banks
  const wordBank = {
     adjectives: [
      'Velvet', 'Crystal', 'Savage', 'Electric', 'Lost', 'Raw', 'Toxic', 'Divine', 'Wild', 'Broken', 
      'Golden', 'Silent', 'Dark', 'Sweet', 'Pure', 'Cold', 'Hot', 'Rich', 'Bad', 'Good', 'Icy', 'Dripped', 
      'Flawless', 'Heavy', 'Legendary', 'Fierce', 'Loyal', 'Fresh', 'Lit', 'Wavy', 'Royal', 'Epic', 'Loud',
      'Bold', 'Dope', 'Iconic', 'Gritty', 'Solid', 'Trill', 'Blessed', 'Mystic', 'Neon', 'Cosmic', 'Eternal',
      'Infinite', 'Rare', 'Sacred', 'Crimson', 'Chrome', 'Platinum', 'Silver', 'Steel', 'Bronze', 'Marble',
      'Silk', 'Cursed', 'Chosen', 'Vital', 'Primal', 'Chaos', 'Perfect', 'Pristine', 'Smooth', 'Rough',
      'Sharp', 'Soft', 'Harsh', 'Gentle', 'Cruel', 'Kind', 'Wise', 'Young', 'Ancient', 'Timeless', 'Modern',
      'Classic', 'Vintage', 'Retro', 'Future', 'Past', 'Present', 'Endless', 'Finite', 'Limited', 'Unlimited',
      'Supreme', 'Ultimate', 'Prime', 'Core', 'Deep', 'Shallow', 'High', 'Low', 'True', 'False', 'Real',
      'Fake', 'Genuine', 'Artificial', 'Natural', 'Synthetic', 'Organic', 'Digital', 'Analog', 'Virtual',
      'Physical', 'Spiritual', 'Mental', 'Emotional', 'Complex', 'Simple', 'Easy', 'Hard', 'Light', 'Dense',
      'Thin', 'Thick', 'Slim', 'Massive', 'Tiny', 'Huge', 'Giant', 'Dwarf', 'Mighty', 'Weak', 'Strong',
      'Fragile', 'Sturdy', 'Delicate', 'Refined', 'Crude', 'Polished', 'Rustic', 'Urban', 'Rural', 'Cosmic',
      'Earthly', 'Heavenly', 'Hellish', 'Mortal', 'Immortal', 'Eternal', 'Temporary', 'Permanent', 'Fleeting',
      'Swift', 'Slow', 'Fast', 'Steady', 'Stable', 'Unstable', 'Balanced', 'Chaotic', 'Ordered', 'Random',
      'Planned', 'Spontaneous', 'Calculated', 'Impulsive', 'Thoughtful', 'Reckless', 'Careful', 'Careless',
      'Precise', 'Vague', 'Clear', 'Cloudy', 'Sunny', 'Stormy', 'Calm', 'Turbulent', 'Peaceful', 'Violent',
      'Gentle', 'Harsh', 'Soft', 'Hard', 'Smooth', 'Rough', 'Jagged', 'Round', 'Sharp', 'Dull', 'Bright',
      'Dim', 'Radiant', 'Shadowy', 'Luminous', 'Dark', 'Brilliant', 'Matte', 'Glossy', 'Opaque', 'Transparent',
      'Translucent', 'Solid', 'Liquid', 'Gaseous', 'Plasma', 'Crystal', 'Amorphous', 'Structured', 'Flowing',
      'Static', 'Dynamic', 'Active', 'Passive', 'Reactive', 'Proactive', 'Positive', 'Negative', 'Neutral',
      'Charged', 'Grounded', 'Elevated', 'Sunken', 'Rising', 'Falling', 'Growing', 'Shrinking', 'Expanding',
      'Contracting', 'Evolving', 'Stagnant'
    ],
    
     nouns: [
      'Heart', 'Ghost', 'Queen', 'King', 'God', 'Boy', 'Girl', 'Angel', 'Devil', 'Beast', 'Diamond',
      'Star', 'Wave', 'Blood', 'Mind', 'Soul', 'Love', 'Life', 'Death', 'Night', 'Dawn', 'Dusk',
      'Twilight', 'Shadow', 'Light', 'Fire', 'Ice', 'Storm', 'Thunder', 'Lightning', 'Rain', 'Snow',
      'Wind', 'Earth', 'Sky', 'Sun', 'Moon', 'Cloud', 'Ocean', 'Mountain', 'River', 'Forest', 'Desert',
      'Garden', 'Tree', 'Flower', 'Rose', 'Thorn', 'Crown', 'Throne', 'Kingdom', 'Empire', 'Nation',
      'World', 'Universe', 'Galaxy', 'Planet', 'Comet', 'Meteor', 'Asteroid', 'Crystal', 'Gem', 'Ruby',
      'Sapphire', 'Emerald', 'Pearl', 'Gold', 'Silver', 'Bronze', 'Steel', 'Iron', 'Metal', 'Stone',
      'Rock', 'Sand', 'Dust', 'Ash', 'Smoke', 'Flame', 'Spark', 'Ember', 'Phoenix', 'Dragon', 'Unicorn',
      'Pegasus', 'Griffin', 'Sphinx', 'Wolf', 'Lion', 'Tiger', 'Bear', 'Eagle', 'Hawk', 'Owl', 'Raven',
      'Crow', 'Dove', 'Snake', 'Spider', 'Butterfly', 'Moon', 'Star', 'Planet', 'Cosmos', 'Space', 'Time',
      'Reality', 'Dream', 'Nightmare', 'Vision', 'Illusion', 'Truth', 'Lie', 'Secret', 'Mystery', 'Riddle',
      'Puzzle', 'Game', 'Dance', 'Song', 'Music', 'Poetry', 'Art', 'Paint', 'Canvas', 'Brush', 'Pen',
      'Sword', 'Shield', 'Armor', 'Weapon', 'Battle', 'War', 'Peace', 'Victory', 'Defeat', 'Glory',
      'Honor', 'Pride', 'Courage', 'Fear', 'Hope', 'Faith', 'Trust', 'Betrayal', 'Loyalty', 'Friend',
      'Enemy', 'Ally', 'Rival', 'Hero', 'Villain', 'Warrior', 'Knight', 'Wizard', 'Witch', 'Sage',
      'Prophet', 'Oracle', 'Seer', 'Healer', 'Guardian', 'Protector', 'Hunter', 'Prey', 'Predator',
      'Master', 'Student', 'Teacher', 'Leader', 'Follower', 'Champion', 'Legend', 'Myth', 'Story', 'Tale',
      'Book', 'Page', 'Word', 'Letter', 'Message', 'Signal', 'Sign', 'Symbol', 'Icon', 'Image', 'Mirror',
      'Glass', 'Window', 'Door', 'Gate', 'Path', 'Road', 'Journey', 'Quest', 'Mission', 'Goal', 'Dream',
      'Wish', 'Desire', 'Need', 'Want', 'Love', 'Hate', 'Joy', 'Sorrow', 'Pain', 'Pleasure', 'Body',
      'Spirit', 'Energy', 'Power', 'Force', 'Magic', 'Science', 'Nature', 'Chaos', 'Order', 'Balance',
      'Harmony', 'Discord', 'Unity', 'Division', 'Beginning', 'End', 'Cycle', 'Circle', 'Spiral', 'Line',
      'Point', 'Edge', 'Center', 'Core', 'Heart', 'Soul', 'Mind', 'Brain', 'Eye', 'Hand', 'Voice',
      'Echo', 'Sound', 'Silence'
    ],
    
     verbs: [
      'Run', 'Fall', 'Break', 'Dream', 'Burn', 'Fly', 'Cry', 'Rise', 'Fade', 'Glow', 'Kiss', 'Dance',
      'Shine', 'Hide', 'Push', 'Pull', 'Rush', 'Drift', 'Dive', 'Flow', 'Soar', 'Sink', 'Float', 'Swim',
      'Glide', 'Leap', 'Jump', 'Skip', 'Hop', 'Crawl', 'Walk', 'Sprint', 'Race', 'Chase', 'Escape',
      'Flee', 'Fight', 'Battle', 'Clash', 'Strike', 'Hit', 'Punch', 'Kick', 'Slash', 'Stab', 'Pierce',
      'Cut', 'Slice', 'Tear', 'Rip', 'Shred', 'Split', 'Break', 'Shatter', 'Crack', 'Crush', 'Crumble',
      'Dissolve', 'Melt', 'Freeze', 'Boil', 'Simmer', 'Cook', 'Bake', 'Brew', 'Mix', 'Blend', 'Stir',
      'Shake', 'Rattle', 'Roll', 'Spin', 'Twist', 'Turn', 'Bend', 'Fold', 'Wrap', 'Bind', 'Tie',
      'Connect', 'Link', 'Join', 'Unite', 'Separate', 'Divide', 'Split', 'Merge', 'Combine', 'Fuse',
      'Build', 'Create', 'Make', 'Form', 'Shape', 'Mold', 'Craft', 'Design', 'Draw', 'Paint', 'Color',
      'Shade', 'Tint', 'Dye', 'Stain', 'Mark', 'Write', 'Type', 'Print', 'Speak', 'Talk', 'Sing',
      'Shout', 'Whisper', 'Murmur', 'Hum', 'Buzz', 'Beep', 'Ring', 'Chime', 'Toll', 'Echo', 'Resound',
      'Vibrate', 'Shake', 'Quiver', 'Tremble', 'Shiver', 'Quake', 'Rumble', 'Roar', 'Growl', 'Howl',
      'Bark', 'Meow', 'Chirp', 'Tweet', 'Squeak', 'Squeal', 'Screech', 'Scream', 'Yell', 'Call',
      'Answer', 'Reply', 'Respond', 'React', 'Act', 'Perform', 'Play', 'Work', 'Labor', 'Toil', 'Strain',
      'Struggle', 'Fight', 'Battle', 'War', 'Compete', 'Race', 'Run', 'Sprint', 'Dash', 'Bolt', 'Speed',
      'Accelerate', 'Slow', 'Stop', 'Halt', 'Pause', 'Wait', 'Rest', 'Sleep', 'Dream', 'Wake', 'Rise',
      'Stand', 'Sit', 'Lay', 'Recline', 'Lean', 'Balance', 'Steady', 'Wobble', 'Topple', 'Fall', 'Drop',
      'Plummet', 'Descend', 'Climb', 'Ascend', 'Scale', 'Mount', 'Summit', 'Peak', 'Valley', 'Sink',
      'Submerge', 'Surface', 'Float', 'Hover', 'Levitate', 'Lift', 'Raise', 'Lower', 'Dip', 'Duck',
      'Dodge', 'Weave', 'Thread', 'Sew', 'Knit', 'Crochet', 'Weave', 'Braid', 'Plait', 'Twist', 'Wind',
      'Coil', 'Spiral', 'Circle', 'Orbit', 'Rotate', 'Revolve', 'Spin', 'Whirl', 'Twirl', 'Pirouette',
      'Dance', 'Sway', 'Rock', 'Swing', 'Bounce', 'Spring', 'Leap', 'Jump', 'Hop', 'Skip', 'Trip',
      'Stumble', 'Fumble', 'Catch', 'Throw', 'Toss', 'Pitch', 'Hurl', 'Launch', 'Fire', 'Shoot', 'Aim',
      'Target', 'Hit', 'Miss', 'Strike', 'Impact'
    ],

    emotions: [
      'Joy', 'Rage', 'Bliss', 'Fear', 'Hope', 'Pride', 'Love',
      'Hate', 'Pain', 'Peace', 'Calm', 'Rush', 'Chill', 'Mood',
      'Vibe', 'Feel', 'Blues', 'High', 'Low', 'Zen'
    ],
    places: [
      'Hood', 'Club', 'City', 'Beach', 'Street', 'Hills', 'Bay',
      'Zone', 'Room', 'Home', 'Road', 'Trap', 'Spot', 'Park',
      'House', 'Block', 'Court', 'Lane', 'Town', 'Cave', 'Alley', 
      'Harbor', 'Yard', 'Port', 'Outskirts', 'Boulevard', 'Mall', 'Market',
      'Desert', 'Tunnel', 'Fort', 'Palace', 'Fortress', 'Plaza', 'Square',
      'Jungle', 'Dock', 'Warehouse', 'Station', 'Arena', 'Lab', 'Barracks',
      'Gym', 'Arena', 'Stadium', 'Skyscraper', 'Terrace', 'Campus', 'Hall',
      'Auditorium', 'Library', 'Bridge', 'Lounge', 'Playground', 'Diner',
      'Hangar', 'Mansion', 'Ranch', 'Forest', 'Valley', 'Bridge', 'Sanctuary',
      'Grove', 'Waterfall', 'Mountain', 'Skyline', 'Barrio', 'Arena', 'Chapel',
      'Hut', 'Cabin', 'Cottage', 'Lake', 'Pool', 'Fountain', 'River', 'Temple',
      'Gardens', 'Castle', 'Island', 'Field', 'Oasis', 'Crossroads', 'District',
      'Court', 'Peninsula', 'Bayou', 'Avenue', 'Corridor', 'Backyard', 'Headquarters',
      'Clubhouse', 'Labyrinth', 'Basement', 'Rooftop', 'Boardwalk', 'Horizon', 'Tower',
      'Arch', 'Dam', 'Outpost', 'Plains', 'Burrow', 'Hideout', 'Launchpad', 'Peak',
      'Quarters', 'Camp', 'Church', 'Cathedral', 'Mosque', 'Monument', 'Observatory',
      'Overlook', 'Plantation', 'Highway', 'Shrine', 'Bay', 'Compound', 'Corridor',
      'Fortress', 'Depot', 'Village', 'Shrine', 'Nest', 'Harbor', 'Retreat', 'Hacienda',
      'Ridge', 'Slope', 'Pier', 'Ridge', 'Plateau', 'Patio', 'Desert', 'Trail', 'Beach',
      'Quarry', 'Sanctuary', 'Aisle', 'Wilderness', 'Canal', 'Street', 'Park', 'Coast',
      'Overpass', 'Seaside', 'Lab', 'Drive', 'Pathway', 'Backstreets', 'Pavilion', 'Square',
      'Courtyard', 'Refuge', 'Port', 'Expanse', 'Compound', 'Dungeon', 'Plains', 'Sanctum'
    ],
    
    abstract: [
      'Fame', 'Fate', 'Time', 'Truth', 'Dream', 'Power', 'Game',
      'Life', 'Death', 'Risk', 'Luck', 'Soul', 'Mind', 'Flow',
      'Vibe', 'Style', 'Swag', 'Flex', 'Drip', 'Wave', 'Hope',
      'Pride', 'Mystery', 'Honor', 'Strength', 'Wisdom', 'Grace',
      'Chaos', 'Desire', 'Glory', 'Hate', 'Love', 'Courage', 'Will',
      'Force', 'Justice', 'Mercy', 'Serenity', 'Echo', 'Pulse', 'Spirit',
      'Force', 'Destiny', 'Balance', 'Gravity', 'Freedom', 'Shadow', 'Legend',
      'Path', 'Light', 'Fear', 'Faith', 'Destiny', 'Infinity', 'Wonder', 'Energy',
      'Edge', 'Bliss', 'Aura', 'Zen', 'Vigor', 'Edge', 'Glance', 'Purity', 'Pace',
      'Ambition', 'Curse', 'Truth', 'Grace', 'Riddle', 'Goal', 'Saga', 'Quest', 'Code',
      'Impulse', 'Blaze', 'Charm', 'Aura', 'Zenith', 'Rage', 'Chill', 'Maze', 'Gift',
      'Whisper', 'Echo', 'Glimpse', 'Peak', 'Quest', 'Urge', 'Blaze', 'Motive', 'Mirage',
      'Essence', 'Bliss', 'Focus', 'Bound', 'Wisdom', 'Purpose', 'Bond', 'Tone', 'Clarity',
      'Aura', 'Limit', 'Choice', 'Aura', 'Bliss', 'Maze', 'Dare', 'Hush', 'Myth', 'Instinct',
      'Echo', 'Pulse', 'Core', 'Legend', 'Crown', 'Impact', 'Essence', 'Drift', 'Bond',
      'Pulse', 'Joy', 'Depth', 'Sight', 'Force', 'Mind', 'Peak', 'Heart', 'Echo', 'Rite',
      'Lust', 'Quest', 'Zest', 'Drive', 'Memory', 'Frame', 'Bane', 'Will', 'Glare', 'Chill',
      'Vow', 'Need', 'Fate', 'Pride', 'Bond', 'Zone', 'Pulse', 'Tone', 'Climb', 'Vista',
      'Omen', 'Dread', 'Haste', 'Blaze', 'Vow', 'Truth', 'Push', 'Vast', 'Limit', 'Grasp',
      'Plan', 'Design', 'Loom', 'Gaze', 'Whisper', 'Blaze', 'Flash', 'Wish', 'Faith',
      'Fable', 'Muse'
    ],
    
    objects: [
      'Chain', 'Ring', 'Crown', 'Phone', 'Glass', 'Ice', 'Wheels',
      'Keys', 'Card', 'Cash', 'Bag', 'Gun', 'Blade', 'Ride',
      'Throne', 'Lock', 'Box', 'Pills', 'Mirror', 'Door',
      'Grill', 'Whip', 'Watch', 'Stacks', 'Bottle', 'Blunt', 'Glock',
      'Rollie', 'Strap', 'Lambo', 'Chopper', 'Bracelet', 'Jet', 'Lighter',
      'Plaque', 'Bracelet', 'Mask', 'Helicopter', 'Rims', 'Yacht', 'Flag',
      'Headphones', 'Microphone', 'Speaker', 'Console', 'Laptop', 'Tablet',
      'Pen', 'Sword', 'Helmet', 'Bracelet', 'Drum', 'Cap', 'Guitar', 'Necklace',
      'Sunglasses', 'Earrings', 'Pendant', 'Clutch', 'Medal', 'Badge', 'Toolkit',
      'Binoculars', 'Flask', 'Hoodie', 'Boots', 'Shield', 'Briefcase', 'Wallet',
      'Chess', 'Quill', 'Compass', 'Lamp', 'Anchor', 'Paint', 'Pencil', 'Shovel',
      'Poster', 'Bottle', 'Canvas', 'Dagger', 'Torch', 'Speakers', 'Suitcase',
      'Lantern', 'Harness', 'Ladder', 'Goggles', 'Suit', 'Cane', 'Map', 'Boots',
      'Puzzle', 'Bin', 'Drone', 'Gloves', 'Clamps', 'Badge', 'Axe', 'Fur', 'Trident',
      'Basket', 'Toolbox', 'Cape', 'Flag', 'Banner', 'Helmet', 'Raft', 'Fishing Rod',
      'Cannon', 'Bow', 'Arrow', 'Cape', 'Spade', 'Horns', 'Pistol', 'Gold', 'Medallion',
      'Trophy', 'Shield', 'Robe', 'Flares', 'Rifle', 'Notebook', 'Bookmark', 'Knife',
      'Baton', 'Medkit', 'Rations', 'Tape', 'Wand', 'Books', 'Cards', 'Sandals', 'Tent',
      'Bicycle', 'Glider', 'Scarf', 'Fireworks', 'Darts', 'Record', 'Pipe', 'Ammo',
      'Chisel', 'Brush', 'Lasso', 'Flare', 'Beads', 'Decanter', 'Wine', 'Scroll', 'Flute',
      'Lantern', 'Blazer', 'Scales', 'Gemstone', 'Mace', 'Grail', 'Relic', 'Handlebars',
      'Ray Gun', 'Brace', 'Carabiner', 'Quiver', 'Mallet', 'Glider', 'Scepter', 'Dice',
      'Fiddle', 'Boots', 'Bracelet', 'Brace', 'Bomb', 'Bullets', 'Podium', 'Feather',
      'Scroll', 'Grail', 'Amulet', 'Sash', 'Mask', 'Totem', 'Wand', 'Helmet', 'Talisman'
    ],
    
    times: [
      'Dawn', 'Dusk', 'Night', 'Day', '24/7', 'Never', 'Now',
      'Then', 'Today', 'Tonight', 'Forever', 'Always', 'Once', 'Noon',
      'Midnight', 'Summer', 'Winter', 'Spring', 'Fall', 'Daily'
    ],
    nature: [
      'Moon', 'Sun', 'Star', 'Rain', 'Snow', 'Ice', 'Fire',
      'Wind', 'Storm', 'Cloud', 'Wave', 'Rose', 'Tree', 'Sky',
      'Sea', 'Earth', 'Light', 'Heat', 'Frost', 'Flame'
    ],
    colors: [
      'Red', 'Blue', 'Gold', 'Black', 'White', 'Pink', 'Green',
      'Chrome', 'Neon', 'Silver', 'Ruby', 'Jade', 'Rose', 'Pearl',
      'Crystal', 'Bronze', 'Purple', 'Orange', 'Yellow', 'Gray'
    ],

    slang: [
      'Flex', 'Vibes', 'Squad', 'Fam', 'Lit', 'Cap', 'Tea',
      'Drip', 'Mood', 'Slay', 'Based', 'Fire', 'Facts', 'Goals',
      'Sauce', 'Shade', 'Salty', 'Flex', 'Hype', 'Woke', 'Bussin',
      'No Cap', 'Bet', 'Deadass', 'Guap', 'Clout', 'Turnt', 'Ghosted',
      'Bruh', 'Yeet', 'Snatched', 'Glow Up', 'Finesse', 'Szn', 'On Fleek',
      'Savage', 'Thirsty', 'Blessed', 'Racks', 'Receipts', 'Extra', 'Lowkey'
    ],    
    numbers: [
      '808', '187', '24/7', '365', '99', '100', '1000',
      '2020', '2025', '777', '666', '333', '444', '911',
      '101', '1017', '420', '247', '23', '13', '50', '21', 
      '69', '1', '3', '9', '0', '18', '40', '64', '88', '11', 
      '108', '2', '212', '305', '4', '36', '6', '16', '1999', '4:44', '99 problems'
    ],    
    abbreviations: [
      'XO', 'MVP', 'CEO', 'VIP', 'OG', 'ICE', 'LA',
      'NYC', 'ATL', 'CHI', 'DMV', 'TMZ', 'BRB', 'TBH',
      'IDK', 'IRL', 'GOAT', 'POV', 'BFF', 'TBA', 'FOMO', 
      'WFH', 'LOL', 'LMAO', 'IMO', 'SMH', 'AF', 'BTW', 
      'WYA', 'ASAP', 'NBD', 'FTW', 'FYI', 'NFS', 'YSL'
    ],    
    organizations: [
      'Cartel', 'Squad', 'Gang', 'Crew', 'Fam', 'Team', 'Club',
      'Mafia', 'Army', 'Corp', 'Label', 'House', 'Empire', 'Nation',
      'League', 'Tribe', 'Unit', 'Set', 'Mob', 'Clan', 'Clique',
      'Posse', 'Syndicate', 'Brotherhood', 'Collective', 'Dynasty',
      'Union', 'Faction', 'Federation', 'Alliance', 
    ],    
    prepositions: [
        'of', 'in', 'under', 'beyond', 'through', 'between', 'beneath',
        'above', 'within', 'without', 'among', 'across', 'behind', 'before',
        'after', 'beside', 'against', 'upon', 'over', 'below'
      ]
  };
  
  // Utility functions
  const getRandomElement = (array) => 
    array[Math.floor(R() * array.length)];
  
  const capitalize = (str) => 
    str.charAt(0).toUpperCase() + str.slice(1);
  
  const shouldInclude = (probability) =>
    R() < probability;
  
  // Pattern generators for short titles
  const generateOneWord = () => {
    const patterns = [
      () => getRandomElement(wordBank.abbreviations),
      () => getRandomElement(wordBank.organizations),
      () => getRandomElement(wordBank.objects),
      () => getRandomElement(wordBank.places),
      () => getRandomElement(wordBank.adjectives),
      () => getRandomElement(wordBank.verbs),
      () => getRandomElement(wordBank.times),

      () => getRandomElement(wordBank.slang),
      () => getRandomElement(wordBank.nouns),
      () => getRandomElement(wordBank.emotions),
      () => getRandomElement(wordBank.abstract),
      () => shouldInclude(0.1) ? getRandomElement(wordBank.numbers) : getRandomElement(wordBank.nouns),
      () => shouldInclude(0.1) ? getRandomElement(wordBank.abbreviations) : getRandomElement(wordBank.abstract)
    ];
    return capitalize(getRandomElement(patterns)());
  };
  
  const generateTwoWords = () => {
    const patterns = [
      () => `${getRandomElement(wordBank.adjectives)} ${getRandomElement(wordBank.nouns)}`,
      () => `${getRandomElement(wordBank.colors)} ${getRandomElement(wordBank.objects)}`,
      () => `${getRandomElement(wordBank.emotions)} ${getRandomElement(wordBank.slang)}`,
      () => `${getRandomElement(wordBank.verbs)} ${getRandomElement(wordBank.abstract)}`,
      () => shouldInclude(0.15) ? `${getRandomElement(wordBank.abbreviations)} ${getRandomElement(wordBank.slang)}` : `${getRandomElement(wordBank.adjectives)} ${getRandomElement(wordBank.nouns)}`,
      () => shouldInclude(0.1) ? `${getRandomElement(wordBank.numbers)} ${getRandomElement(wordBank.objects)}` : `${getRandomElement(wordBank.colors)} ${getRandomElement(wordBank.abstract)}`,
      () => `${getRandomElement(wordBank.slang)} ${getRandomElement(wordBank.organizations)}`,
      () => `${getRandomElement(wordBank.adjectives)} ${getRandomElement(wordBank.objects)}`
    ];
    return getRandomElement(patterns)();
  };

  const pluralize = (word) => {
    if (word.endsWith('y')) return word.slice(0, -1) + 'ies';
    return word + 's';
  };
  
  const generateSimplePhrase = () => {
    const patterns = [
      () => `${getRandomElement(wordBank.adjectives)} ${getRandomElement(wordBank.nouns)}`,
      () => `The ${getRandomElement(wordBank.adjectives)} ${getRandomElement(wordBank.nouns)}`,
      () => `${getRandomElement(wordBank.verbs)} ${getRandomElement(wordBank.prepositions)} ${getRandomElement(wordBank.nouns)}`
    ];
    return getRandomElement(patterns)();
  };
  
  const generateComplexPhrase = () => {
    const patterns = [
      () => `${getRandomElement(wordBank.adjectives)} ${getRandomElement(wordBank.nouns)} ${getRandomElement(wordBank.prepositions)} ${getRandomElement(wordBank.abstract)}`,
      () => `${getRandomElement(wordBank.emotions)} ${getRandomElement(wordBank.prepositions)} the ${getRandomElement(wordBank.colors)} ${getRandomElement(wordBank.nature)}`,
      () => `${getRandomElement(wordBank.verbs)} ${getRandomElement(wordBank.prepositions)} ${getRandomElement(wordBank.times)} ${getRandomElement(wordBank.places)}`
    ];
    return getRandomElement(patterns)();
  };
  
  const generatePoetic = () => {
    const patterns = [
      () => `Where ${pluralize(getRandomElement(wordBank.nouns))} ${getRandomElement(wordBank.verbs)}`,
      () => `When ${getRandomElement(wordBank.abstract)} ${getRandomElement(wordBank.verbs)}`,
      () => `As ${getRandomElement(wordBank.adjectives)} as the ${getRandomElement(wordBank.nature)}`
    ];
    return getRandomElement(patterns)();
  };
  
  const generateAbstract = () => {
    const patterns = [
      () => `${getRandomElement(wordBank.abstract)} ${getRandomElement(wordBank.prepositions)} ${getRandomElement(wordBank.emotions)}`,
      () => `${getRandomElement(wordBank.colors)} ${getRandomElement(wordBank.abstract)}`,
      () => `${capitalize(getRandomElement(wordBank.times))} ${getRandomElement(wordBank.prepositions)} ${getRandomElement(wordBank.places)}`
    ];
    return getRandomElement(patterns)();
  };
  
  // Main generator function
  export const generateSongName = () => {
    const random = R();
    
    // Probability distribution:
    // 30% - one word
    // 30% - two words
    // 10% - simple phrase
    // 10% - complex phrase
    // 10% - poetic
    // 10% - abstract
    
    if (random < 0.30) {
      return generateOneWord();
    } else if (random < 0.60) {
      return generateTwoWords();
    } else if (random < 0.70) {
      return generateSimplePhrase();
    } else if (random < 0.80) {
      return generateComplexPhrase();
    } else if (random < 0.90) {
      return generatePoetic();
    } else {
      return generateAbstract();
    }
  
  
  };
  
  // Example usage:
  // console.log(generateSongName());
  // Possible outputs:
  // "Toxic"
  // "Crystal Mirror"
  // "OG Squad"
  // "Golden Chain"
  // "808 Dreams"
  // "Dark Ice"
  // "Mood Gang"
  // "Sweet Poison"
  // "Drip"
  // "Chrome Beast"

  // Types for content generation



  
  // Emoji collections
  const emojiBank = {
    music: ['🎵', '🎶', '🎼', '🎧', '🎹', '🎸', '🎙️', '🔊', '🎺', '🥁'],
    emotions: ['❤️', '✨', '💫', '🔥', '💯', '💪', '🙏', '😊', '🥺', '😈'],
    nature: ['🌙', '⭐', '🌟', '☀️', '🌊', '🌈', '🌺', '🍃', '🌴', '🌸'],
    symbols: ['💎', '👑', '💫', '⚡', '💥', '🎯', '🎪', '🎭', '🎨', '🎬'],
    actions: ['🎬', '📝', '🎨', '🎭', '💃', '🕺', '🎪', '🎯', '🎮', '🎲'],
    places: ['🏟️', '🏰', '🌃', '🌉', '🌆', '🏢', '🏬', '🏭', '🏛️', '⛩️'],
    time: ['⌛', '⏰', '🕐', '📅', '🗓️', '⚡', '💫', '🌙', '☀️', '🌟'],
    status: ['💎', '💫', '⭐', '🔥', '💯', '✅', '📈', '🎯', '🎪', '🎭']
  };
  
  // Phrase collections
  const phraseBank = {
    intros: [
      "Just dropped", "Back in the studio", "Creating magic", "Living for",
      "Can't stop", "Blessed to be", "All about", "Getting lost in",
      "Chasing", "Manifesting", "Embracing", "Floating through"
    ],
    actions: [
      "working on", "creating", "mixing", "producing", "writing",
      "collaborating on", "experimenting with", "vibing with",
      "crafting", "building", "designing", "developing"
    ],
    feelings: [
      "feeling blessed", "feeling inspired", "in my element",
      "channeling energy", "connecting with the universe",
      "flowing with creativity", "riding the wave",
      "embracing the journey", "living the dream"
    ],
    musicTerms: [
      "beats", "melodies", "rhythms", "harmonies", "vibes",
      "sounds", "frequencies", "waves", "energy", "groove"
    ],
    locations: [
      "in the studio", "on stage", "in the lab", "at the venue",
      "behind the scenes", "in the booth", "on set",
      "in the streets", "worldwide", "across dimensions"
    ],
    timeframes: [
      "today", "tonight", "all day", "24/7", "non-stop",
      "always", "forever", "since day one", "till infinity"
    ],
    statusUpdates: [
      "Project loading", "New chapter", "Level up", "Evolution",
      "Game changer", "Breaking boundaries", "Raising the bar",
      "Setting trends", "Making history", "Changing the game"
    ],
    callsToAction: [
      "Stay tuned", "Watch this space", "Mark your calendars",
      "Get ready", "Don't sleep", "Keep watching",
      "Tag someone", "Share the love", "Spread the word"
    ],
    gratitude: [
      "Grateful for", "Blessed with", "Thanks for", "Appreciation post",
      "Sending love to", "Shoutout to", "Big love to",
      "Special thanks to", "Forever grateful", "Much love to"
    ],
    teasers: [
      "Something big coming", "You're not ready", "Wait for it",
      "The next level", "Biggest yet", "Game changing",
      "Revolutionary", "Mind-blowing", "Unprecedented"
    ]
  };
  
  // Tour name components
  const tourThemes = {
    conceptual: [
      "Odyssey", "Revolution", "Evolution", "Renaissance", "Awakening",
      "Metamorphosis", "Transcendence", "Ascension", "Genesis", "Epoch"
    ],
    elemental: [
      "Thunder", "Lightning", "Fire", "Ice", "Storm",
      "Hurricane", "Tsunami", "Earthquake", "Volcano", "Avalanche"
    ],
    emotional: [
      "Euphoria", "Ecstasy", "Nirvana", "Paradise", "Utopia",
      "Dreams", "Fantasy", "Imagination", "Wonder", "Magic"
    ],
    temporal: [
      "Eternity", "Infinity", "Forever", "Beyond", "Timeless",
      "Endless", "Immortal", "Eternal", "Perpetual", "Everlasting"
    ],
    cosmic: [
      "Constellation", "Galaxy", "Universe", "Nebula", "Stardust",
      "Solar", "Lunar", "Celestial", "Astral", "Cosmic"
    ],
    cultural: [
      "Dynasty", "Empire", "Kingdom", "Legacy", "Heritage",
      "Ritual", "Ceremony", "Festival", "Carnival", "Celebration"
    ],
    natural: [
      "Ocean", "Mountain", "Forest", "Desert", "Valley",
      "River", "Canyon", "Island", "Oasis", "Horizon"
    ],
    architectural: [
      "Cathedral", "Palace", "Castle", "Temple", "Pyramid",
      "Citadel", "Fortress", "Tower", "Arena", "Coliseum"
    ]
  };
  
  // Utility functions
 
  const getRandomElements = (array, count) => {
    const shuffled = [...array].sort(() => 0.5 - R());
    return shuffled.slice(0, count);
  };

  
  // Social media caption generator
  export const generateSocialMediaCaption = () => {
    const patterns = [
      // Standard updates
      () => `${getRandomElement(phraseBank.intros)} ${getRandomElement(phraseBank.musicTerms)} ${getRandomElement(phraseBank.locations)} ${getRandomElement(emojiBank.music)} ${getRandomElement(emojiBank.emotions)}`,
      
      // Creative process
      () => `${getRandomElement(phraseBank.actions)} something special ${getRandomElement(phraseBank.timeframes)} ${getRandomElement(emojiBank.music)} ${getRandomElement(emojiBank.actions)}`,
      
      // Emotional/Inspirational
      () => `${getRandomElement(phraseBank.feelings)} ${getRandomElement(emojiBank.emotions)} ${getRandomElement(emojiBank.nature)}`,
      
      // Teasers
      () => `${getRandomElement(phraseBank.teasers)}... ${getRandomElement(phraseBank.callsToAction)} ${getRandomElement(emojiBank.symbols)} ${getRandomElement(emojiBank.time)}`,
      
      // Gratitude
      () => `${getRandomElement(phraseBank.gratitude)} the best fans in the world ${getRandomElement(emojiBank.emotions)} ${getRandomElement(emojiBank.music)}`,
      
      // Status updates
      () => `${getRandomElement(phraseBank.statusUpdates)}: ${getRandomElement(phraseBank.musicTerms)} ${getRandomElement(emojiBank.status)} ${getRandomElement(emojiBank.music)}`
    ];
  
    // Sometimes add hashtags
    const caption = getRandomElement(patterns)();
    if (R() < 0.3) {
      const hashtags = [
        "#NewMusic", "#Studio", "#Producer", "#Artist", "#Music",
        "#Musician", "#Singer", "#Producer", "#Recording", "#Vibes"
      ];
      const selectedHashtags = getRandomElements(hashtags, 2).join(" ");
      return `${caption}\n\n${selectedHashtags}`;
    }
  
    return caption;
  };
  
  // Tour name generator
  export const generateTourName = () => {
    const patterns = [
      // Classic pattern
      () => `The ${getRandomElement(tourThemes.cosmic)} ${getRandomElement(tourThemes.conceptual)} Tour`,
      
      // Elemental pattern
      () => `${getRandomElement(tourThemes.elemental)} & ${getRandomElement(tourThemes.emotional)} Tour`,
      
      // Temporal pattern
      () => `${getRandomElement(tourThemes.temporal)} ${getRandomElement(tourThemes.cultural)} Tour`,
      
      // Natural pattern
      () => `The ${getRandomElement(tourThemes.natural)} ${getRandomElement(tourThemes.architectural)} Experience`,
      
      // Complex pattern
      () => {
        const prefix = R() < 0.5 ? "The" : "";
        const main = `${getRandomElement(tourThemes.cosmic)} ${getRandomElement(tourThemes.conceptual)}`;
        const suffix = R() < 0.5 ? "Tour" : "Experience";
        return [prefix, main, suffix].filter(Boolean).join(" ");
      }
    ];
  
    // Add year or number for world tours
    const tourName = getRandomElement(patterns)();
    if (R() < 0.2) {
      const currentYear = new Date().getFullYear();
      return `${tourName} World Tour ${currentYear}`;
    }
  
    return tourName;
  };
  
  // Example usage:
  // Fantasy World: what a hero sends out by herald or raven in the Realms, built the same way from its own banks.
  const viceBank = {
    openers: ['Back from', 'Riding out to', 'One more night at', 'Fresh off the road from', 'Woke up in', 'Still dusty from', 'Raising a cup at', 'Packing for'],
    places: ['The Prancing Pony', 'the Green Dragon in Bywater', 'The Three Broomsticks', 'The Chameleon', 'Hierarch Square', 'the Street of Steel', 'the Winterfell training yard', 'Castle Black', 'the Hall of Fire in Rivendell', 'the Tourney Grounds', 'Kaer Morhen', 'the Lantern Waste', 'Cair Paravel', 'Minas Tirith'],
    deeds: ['Sharpened the sword, oiled the boots, fed the horse', 'Three days in the saddle and not one dry night', 'Lost a bout to Brienne of Tarth and learned more than I would from winning ten', 'Hal finally finished my new mail shirt', 'Spent the evening telling the Bree children about the Barrow-downs', 'Zoltan beat me at Gwent again, for the fun of it', 'Mended my cloak by candlelight', 'Wrote twelve letters and sent twelve ravens'],
    thanks: ['To every one of you who rides with me', 'Thank you to my bannermen', 'A cup raised to my squires', 'Grateful to the folk of Bree', 'Thank you to everyone who stood in the cold to watch'],
    teasers: ['Something big at the Tourney Grounds soon', 'A new quest is coming', 'The bards will have a new verse by next week', 'Watch the West Gate on market day', 'Big news from King’s Landing soon'],
    closers: ['Ride with me.', 'See you on the road.', 'Keep your swords sharp.', 'Watch for the herald.', 'More soon.'],
    emoji: ['⚔️', '🛡️', '🐎', '🍺', '🏰', '🔥', '🌙', '🗡️', '🎶', '🕯️', '👑', '🐉'],
    tags: ['#therealms', '#bannermen', '#deeds', '#quest', '#tourney', '#sellsword', '#ballad', '#hallofheroes'],
  };
  export const generateViceCaption = () => {
    const patterns = [
      () => `${getRandomElement(viceBank.openers)} ${getRandomElement(viceBank.places)} ${getRandomElement(viceBank.emoji)}`,
      () => `${getRandomElement(viceBank.deeds)}. ${getRandomElement(viceBank.emoji)}`,
      () => `${getRandomElement(viceBank.thanks)}. ${getRandomElement(viceBank.emoji)} ${getRandomElement(viceBank.emoji)}`,
      () => `${getRandomElement(viceBank.teasers)}. ${getRandomElement(viceBank.closers)} ${getRandomElement(viceBank.emoji)}`,
    ];
    const caption = getRandomElement(patterns)();
    if (R() < 0.3) return `${caption}\n\n${getRandomElements(viceBank.tags, 2).join(' ')}`;
    return caption;
  };

  // console.log(generateSocialMediaCaption());
  // Possible outputs:
  // "Creating magic with these melodies in the studio 🎵 ✨"
  // "Feeling blessed and flowing with creativity 🙏 🌟"
  // "Something big coming... Stay tuned 👑 ⏰ #NewMusic #Studio"
  
  // console.log(generateTourName());
  // Possible outputs:
  // "The Celestial Odyssey Tour"
  // "Thunder & Euphoria Tour"
  // "The Ocean Cathedral Experience"
  // "Nebula Transcendence World Tour 2024"