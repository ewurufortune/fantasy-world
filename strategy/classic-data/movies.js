// EP1 app/package/movieData.ts (dummyMovies, without images) and app/utils/movieTitleUtil.tsx.
export const IMDB_MOVIES= [
  // Documentary (12 movies)
  {
    id: 'doc-1',
    title: 'Neon Nights: The Concert Film',
    releaseYear: 2024,
    genre: 'Documentary',
    rating: 8.7,
    description: 'An electrifying concert film capturing the energy of the biggest pop stars of 2024.',
    poster: '🎬',
    availableFrom: { month: 1, day: 1 },
    availableTo: { month: 3, day: 31 }
  },
  {
    id: 'doc-2',
    title: 'Festival Fever',
    releaseYear: 2024,
    genre: 'Documentary',
    rating: 8.2,
    description: 'Behind the scenes of the world\'s biggest music festivals.',
    poster: '🎪',
    availableFrom: { month: 3, day: 1 },
    availableTo: { month: 5, day: 31 }
  },
  {
    id: 'doc-3',
    title: 'The Evolution of Pop',
    releaseYear: 2024,
    genre: 'Documentary',
    rating: 9.0,
    description: 'A comprehensive look at how pop music has evolved over the decades.',
    poster: '🎵',
    availableFrom: { month: 5, day: 1 },
    availableTo: { month: 7, day: 31 }
  },
  {
    id: 'doc-4',
    title: 'Backstage Pass',
    releaseYear: 2024,
    genre: 'Documentary',
    rating: 7.8,
    description: 'Exclusive access to the lives of touring musicians.',
    poster: '🎤',
    availableFrom: { month: 7, day: 1 },
    availableTo: { month: 9, day: 30 }
  },
  {
    id: 'doc-5',
    title: 'Vinyl Revival',
    releaseYear: 2023,
    genre: 'Documentary',
    rating: 8.5,
    description: 'The resurgence of vinyl records in the digital age.',
    poster: '💿',
    availableFrom: { month: 9, day: 1 },
    availableTo: { month: 11, day: 30 }
  },
  {
    id: 'doc-6',
    title: 'Sound Engineers: Unsung Heroes',
    releaseYear: 2023,
    genre: 'Documentary',
    rating: 8.1,
    description: 'A tribute to the audio wizards behind your favorite tracks.',
    poster: '🎧',
    availableFrom: { month: 11, day: 1 },
    availableTo: { month: 12, day: 31 }
  },
  {
    id: 'doc-7',
    title: 'Global Beats',
    releaseYear: 2024,
    genre: 'Documentary',
    rating: 8.6,
    description: 'Exploring music traditions from around the world.',
    poster: '🌍',
    availableFrom: { month: 2, day: 1 },
    availableTo: { month: 4, day: 30 }
  },
  {
    id: 'doc-8',
    title: 'Studio Sessions',
    releaseYear: 2024,
    genre: 'Documentary',
    rating: 7.9,
    description: 'Inside the creative process of album recording.',
    poster: '🎙️',
    availableFrom: { month: 4, day: 1 },
    availableTo: { month: 6, day: 30 }
  },
  {
    id: 'doc-9',
    title: 'The Indie Revolution',
    releaseYear: 2024,
    genre: 'Documentary',
    rating: 8.3,
    description: 'How independent artists changed the music industry.',
    poster: '🎸',
    availableFrom: { month: 6, day: 1 },
    availableTo: { month: 8, day: 31 }
  },
  {
    id: 'doc-10',
    title: 'Electronic Dreams',
    releaseYear: 2023,
    genre: 'Documentary',
    rating: 8.4,
    description: 'The history and future of electronic music.',
    poster: '🎹',
    availableFrom: { month: 8, day: 1 },
    availableTo: { month: 10, day: 31 }
  },
  {
    id: 'doc-11',
    title: 'Hip-Hop Chronicles',
    releaseYear: 2023,
    genre: 'Documentary',
    rating: 9.2,
    description: 'The cultural impact of hip-hop across generations.',
    poster: '🎤',
    availableFrom: { month: 10, day: 1 },
    availableTo: { month: 12, day: 31 }
  },
  {
    id: 'doc-12',
    title: 'Country Roads: A Journey',
    releaseYear: 2024,
    genre: 'Documentary',
    rating: 7.7,
    description: 'Following country music stars on their national tour.',
    poster: '🤠',
    availableFrom: { month: 1, day: 15 },
    availableTo: { month: 3, day: 15 }
  },

  // Action (8 movies)
  {
    id: 'act-1',
    title: 'Thunder Strike',
    releaseYear: 2024,
    genre: 'Action',
    rating: 8.0,
    description: 'A special ops team must stop a global threat before time runs out.',
    poster: '💥',
    availableFrom: { month: 5, day: 1 },
    availableTo: { month: 8, day: 31 }
  },
  {
    id: 'act-2',
    title: 'Desert Storm',
    releaseYear: 2023,
    genre: 'Action',
    rating: 7.9,
    description: 'An elite soldier battles through enemy territory to save hostages.',
    poster: '🔥',
    availableFrom: { month: 11, day: 15 },
    availableTo: { month: 1, day: 31 }
  },
  {
    id: 'act-3',
    title: 'Code Red',
    releaseYear: 2024,
    genre: 'Action',
    rating: 8.8,
    description: 'A hacker and an agent team up to prevent a cyber apocalypse.',
    poster: '⚡',
    availableFrom: { month: 3, day: 1 },
    availableTo: { month: 6, day: 30 }
  },
  {
    id: 'act-4',
    title: 'Velocity',
    releaseYear: 2023,
    genre: 'Action',
    rating: 9.1,
    description: 'High-speed chases and explosive action across three continents.',
    poster: '🏎️',
    availableFrom: { month: 9, day: 1 },
    availableTo: { month: 11, day: 30 }
  },
  {
    id: 'act-5',
    title: 'Shadow Protocol',
    releaseYear: 2024,
    genre: 'Action',
    rating: 7.8,
    description: 'A secret agent uncovers a conspiracy within the agency.',
    poster: '🕵️',
    availableFrom: { month: 10, day: 1 },
    availableTo: { month: 12, day: 31 }
  },
  {
    id: 'act-6',
    title: 'Iron Fist',
    releaseYear: 2024,
    genre: 'Action',
    rating: 8.3,
    description: 'A martial arts master seeks revenge against a powerful crime lord.',
    poster: '🥊',
    availableFrom: { month: 2, day: 1 },
    availableTo: { month: 5, day: 31 }
  },
  {
    id: 'act-7',
    title: 'Extraction Point',
    releaseYear: 2023,
    genre: 'Action',
    rating: 8.7,
    description: 'A rescue mission goes wrong in hostile territory.',
    poster: '🚁',
    availableFrom: { month: 7, day: 1 },
    availableTo: { month: 9, day: 30 }
  },
  {
    id: 'act-8',
    title: 'Nightfall',
    releaseYear: 2024,
    genre: 'Action',
    rating: 9.3,
    description: 'Elite operatives conduct a daring night raid on enemy headquarters.',
    poster: '🌙',
    availableFrom: { month: 4, day: 1 },
    availableTo: { month: 7, day: 31 }
  },

  // Drama (8 movies)
  {
    id: 'drm-1',
    title: 'The Sound of Tomorrow',
    releaseYear: 2024,
    genre: 'Drama',
    rating: 7.4,
    description: 'A futuristic story about sound and technology.',
    poster: '🚀',
    availableFrom: { month: 3, day: 1 },
    availableTo: { month: 5, day: 31 }
  },
  {
    id: 'drm-2',
    title: 'Crescendo',
    releaseYear: 2024,
    genre: 'Drama',
    rating: 8.1,
    description: 'A young musician\'s struggle to make it in the industry.',
    poster: '🎼',
    availableFrom: { month: 1, day: 1 },
    availableTo: { month: 4, day: 30 }
  },
  {
    id: 'drm-3',
    title: 'Symphony of Dreams',
    releaseYear: 2023,
    genre: 'Drama',
    rating: 8.5,
    description: 'An orchestra conductor faces her greatest challenge.',
    poster: '🎻',
    availableFrom: { month: 6, day: 1 },
    availableTo: { month: 9, day: 30 }
  },
  {
    id: 'drm-4',
    title: 'The Last Song',
    releaseYear: 2024,
    genre: 'Drama',
    rating: 7.9,
    description: 'A legendary musician\'s final performance and legacy.',
    poster: '🎵',
    availableFrom: { month: 8, day: 1 },
    availableTo: { month: 11, day: 30 }
  },
  {
    id: 'drm-5',
    title: 'Strings of Fate',
    releaseYear: 2023,
    genre: 'Drama',
    rating: 8.2,
    description: 'Two rival violinists compete for a prestigious position.',
    poster: '🎻',
    availableFrom: { month: 2, day: 1 },
    availableTo: { month: 5, day: 31 }
  },
  {
    id: 'drm-6',
    title: 'Rhythm of the Streets',
    releaseYear: 2024,
    genre: 'Drama',
    rating: 7.6,
    description: 'A street drummer rises from poverty to stardom.',
    poster: '🥁',
    availableFrom: { month: 4, day: 1 },
    availableTo: { month: 7, day: 31 }
  },
  {
    id: 'drm-7',
    title: 'Silent Notes',
    releaseYear: 2024,
    genre: 'Drama',
    rating: 8.8,
    description: 'A deaf composer creates revolutionary music.',
    poster: '🎹',
    availableFrom: { month: 9, day: 1 },
    availableTo: { month: 12, day: 31 }
  },
  {
    id: 'drm-8',
    title: 'Encore',
    releaseYear: 2023,
    genre: 'Drama',
    rating: 7.7,
    description: 'A washed-up singer attempts a comeback.',
    poster: '🎤',
    availableFrom: { month: 10, day: 1 },
    availableTo: { month: 12, day: 31 }
  },

  // Thriller (8 movies)
  {
    id: 'thr-1',
    title: 'The Vanishing',
    releaseYear: 2024,
    genre: 'Thriller',
    rating: 8.5,
    description: 'A detective races against time to find a serial kidnapper.',
    poster: '🕵️',
    availableFrom: { month: 1, day: 1 },
    availableTo: { month: 3, day: 31 }
  },
  {
    id: 'thr-2',
    title: 'Dark Waters',
    releaseYear: 2024,
    genre: 'Thriller',
    rating: 8.9,
    description: 'A submarine crew discovers something terrifying in the depths.',
    poster: '🌊',
    availableFrom: { month: 4, day: 1 },
    availableTo: { month: 7, day: 31 }
  },
  {
    id: 'thr-3',
    title: 'The Witness',
    releaseYear: 2023,
    genre: 'Thriller',
    rating: 9.0,
    description: 'A witness to a murder becomes the next target.',
    poster: '👁️',
    availableFrom: { month: 5, day: 1 },
    availableTo: { month: 8, day: 31 }
  },
  {
    id: 'thr-4',
    title: 'Midnight Hour',
    releaseYear: 2024,
    genre: 'Thriller',
    rating: 8.6,
    description: 'Strange events unfold at an isolated research facility.',
    poster: '⏰',
    availableFrom: { month: 7, day: 1 },
    availableTo: { month: 10, day: 31 }
  },
  {
    id: 'thr-5',
    title: 'The Conspiracy',
    releaseYear: 2023,
    genre: 'Thriller',
    rating: 8.4,
    description: 'A journalist uncovers a deadly government cover-up.',
    poster: '📰',
    availableFrom: { month: 2, day: 1 },
    availableTo: { month: 5, day: 31 }
  },
  {
    id: 'thr-6',
    title: 'Mind Games',
    releaseYear: 2024,
    genre: 'Thriller',
    rating: 7.8,
    description: 'A psychologist becomes entangled with a dangerous patient.',
    poster: '🧠',
    availableFrom: { month: 3, day: 1 },
    availableTo: { month: 6, day: 30 }
  },
  {
    id: 'thr-7',
    title: 'The Last Train',
    releaseYear: 2024,
    genre: 'Thriller',
    rating: 9.2,
    description: 'Passengers on a night train face a mysterious killer.',
    poster: '🚂',
    availableFrom: { month: 8, day: 1 },
    availableTo: { month: 11, day: 30 }
  },
  {
    id: 'thr-8',
    title: 'Echo',
    releaseYear: 2023,
    genre: 'Thriller',
    rating: 8.1,
    description: 'A sound engineer hears voices predicting future murders.',
    poster: '🎧',
    availableFrom: { month: 9, day: 1 },
    availableTo: { month: 12, day: 31 }
  },

  // Romance (6 movies)
  {
    id: 'rom-1',
    title: 'Love Notes',
    releaseYear: 2024,
    genre: 'Romance',
    rating: 7.5,
    description: 'Two musicians fall in love during a world tour.',
    poster: '💕',
    availableFrom: { month: 2, day: 1 },
    availableTo: { month: 4, day: 30 }
  },
  {
    id: 'rom-2',
    title: 'Serenade',
    releaseYear: 2024,
    genre: 'Romance',
    rating: 8.0,
    description: 'A street musician wins the heart of a classical pianist.',
    poster: '❤️',
    availableFrom: { month: 5, day: 1 },
    availableTo: { month: 7, day: 31 }
  },
  {
    id: 'rom-3',
    title: 'Duet of Hearts',
    releaseYear: 2023,
    genre: 'Romance',
    rating: 7.8,
    description: 'Singing duo navigates fame and romance.',
    poster: '💑',
    availableFrom: { month: 1, day: 1 },
    availableTo: { month: 3, day: 31 }
  },
  {
    id: 'rom-4',
    title: 'Summer Melody',
    releaseYear: 2024,
    genre: 'Romance',
    rating: 7.2,
    description: 'A summer music camp romance that lasts a lifetime.',
    poster: '🌅',
    availableFrom: { month: 6, day: 1 },
    availableTo: { month: 9, day: 30 }
  },
  {
    id: 'rom-5',
    title: 'The Songwriter',
    releaseYear: 2023,
    genre: 'Romance',
    rating: 8.3,
    description: 'A songwriter pens his greatest love song for a mysterious woman.',
    poster: '✍️',
    availableFrom: { month: 10, day: 1 },
    availableTo: { month: 12, day: 31 }
  },
  {
    id: 'rom-6',
    title: 'Backstage Romance',
    releaseYear: 2024,
    genre: 'Romance',
    rating: 7.6,
    description: 'A forbidden love story between a star and her manager.',
    poster: '🎭',
    availableFrom: { month: 8, day: 1 },
    availableTo: { month: 11, day: 30 }
  },

  // Comedy (6 movies)
  {
    id: 'com-1',
    title: 'Battle of the Bands',
    releaseYear: 2024,
    genre: 'Comedy',
    rating: 7.9,
    description: 'Rival bands compete in the most ridiculous competition ever.',
    poster: '😂',
    availableFrom: { month: 3, day: 1 },
    availableTo: { month: 6, day: 30 }
  },
  {
    id: 'com-2',
    title: 'Garage Band Dreams',
    releaseYear: 2024,
    genre: 'Comedy',
    rating: 7.4,
    description: 'Three friends attempt to become rock stars from their garage.',
    poster: '🎸',
    availableFrom: { month: 1, day: 1 },
    availableTo: { month: 4, day: 30 }
  },
  {
    id: 'com-3',
    title: 'The Backup Singers',
    releaseYear: 2023,
    genre: 'Comedy',
    rating: 8.1,
    description: 'Backup singers steal the spotlight in this hilarious comedy.',
    poster: '🎤',
    availableFrom: { month: 7, day: 1 },
    availableTo: { month: 10, day: 31 }
  },
  {
    id: 'com-4',
    title: 'Karaoke Kings',
    releaseYear: 2024,
    genre: 'Comedy',
    rating: 7.3,
    description: 'A karaoke competition goes hilariously wrong.',
    poster: '🎉',
    availableFrom: { month: 4, day: 1 },
    availableTo: { month: 7, day: 31 }
  },
  {
    id: 'com-5',
    title: 'DJ Disaster',
    releaseYear: 2023,
    genre: 'Comedy',
    rating: 7.6,
    description: 'An amateur DJ accidentally becomes an overnight sensation.',
    poster: '🎧',
    availableFrom: { month: 9, day: 1 },
    availableTo: { month: 12, day: 31 }
  },
  {
    id: 'com-6',
    title: 'One Hit Wonder',
    releaseYear: 2024,
    genre: 'Comedy',
    rating: 7.7,
    description: 'A washed-up one-hit wonder tries to reclaim fame.',
    poster: '🌟',
    availableFrom: { month: 5, day: 1 },
    availableTo: { month: 8, day: 31 }
  },
];
