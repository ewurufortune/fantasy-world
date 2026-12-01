// EP1 app/utils/documentaryConsequences.tsx.
// Helper function to scale rewards based on player reach
export const scaleReward = (baseAmount, playerReach) => {
  if (playerReach < 1000000) return Math.floor(baseAmount * 0.3); // Small artist
  if (playerReach < 5000000) return Math.floor(baseAmount * 0.6); // Rising artist
  if (playerReach < 25000000) return Math.floor(baseAmount); // Established artist
  if (playerReach < 100000000) return Math.floor(baseAmount * 1.5); // Major artist
  return Math.floor(baseAmount * 2); // Megastar
};

export const getDocumentaryChoices = (playerReach = 0) => ({
  storyAngle: [
    {
      option: 'Behind-the-scenes tour journey',
      consequences: [
        {
          type: 'fans',
          value: scaleReward(15000, playerReach),
          description: `+${scaleReward(15000, playerReach).toLocaleString()} fans (appeals to current fanbase)`
        },
        {
          type: 'brand',
          value: 'Fan Favorite',
          description: 'Gain "Fan Favorite" brand (shows dedication to fans)'
        }
      ]
    },
    {
      option: 'Personal mental health journey',
      consequences: [
        {
          type: 'relationships',
          value: 3,
          description: '+3 relationships with random NPCs (emotional connection)'
        },
        {
          type: 'brand',
          value: 'Inspirational Overcomer',
          description: 'Gain "Inspirational Overcomer" brand (vulnerability builds trust)'
        },
        {
          type: 'fans',
          value: scaleReward(8000, playerReach),
          description: `+${scaleReward(8000, playerReach).toLocaleString()} fans (deeper emotional connection)`
        }
      ]
    },
    {
      option: 'Rise to fame story',
      consequences: [
        {
          type: 'money',
          value: scaleReward(50000, playerReach),
          description: `+$${scaleReward(50000, playerReach).toLocaleString()} (mainstream appeal)`
        },
        {
          type: 'brand',
          value: 'Rising Star',
          description: 'Gain "Rising Star" brand (aspirational narrative)'
        },
        {
          type: 'relationships',
          value: 2,
          description: '+2 relationships with industry NPCs (networking value)'
        }
      ]
    },
    {
      option: 'Creative process deep-dive',
      consequences: [
        {
          type: 'songHype',
          value: 25,
          description: '+25 hype to all setlist songs (showcases artistry)'
        },
        {
          type: 'brand',
          value: 'Visionary',
          description: 'Gain "Visionary" brand (artistic credibility)'
        }
      ]
    }
  ],

  targetAudience: [
    {
      option: 'Diehard fans',
      consequences: [
        {
          type: 'fans',
          value: scaleReward(20000, playerReach),
          description: `+${scaleReward(20000, playerReach).toLocaleString()} fans (devoted fanbase growth)`
        },
        {
          type: 'songHype',
          value: 15,
          description: '+15 hype to setlist songs (fan excitement)'
        }
      ]
    },
    {
      option: 'General public',
      consequences: [
        {
          type: 'money',
          value: scaleReward(75000, playerReach),
          description: `+$${scaleReward(75000, playerReach).toLocaleString()} (broader market appeal)`
        },
        {
          type: 'fans',
          value: scaleReward(35000, playerReach),
          description: `+${scaleReward(35000, playerReach).toLocaleString()} fans (mainstream discovery)`
        }
      ]
    },
    {
      option: 'Award season voters',
      consequences: [
        {
          type: 'relationships',
          value: 4,
          description: '+4 relationships with industry professionals (awards credibility)'
        },
        {
          type: 'brand',
          value: 'Cultural Pioneer',
          description: 'Gain "Cultural Pioneer" brand (artistic recognition)'
        }
      ]
    },
    {
      option: 'Industry professionals',
      consequences: [
        {
          type: 'money',
          value: scaleReward(100000, playerReach),
          description: `+$${scaleReward(100000, playerReach).toLocaleString()} (business opportunities)`
        },
        {
          type: 'relationships',
          value: 5,
          description: '+5 relationships with industry NPCs (networking gold mine)'
        }
      ]
    }
  ],

  director: [
    {
      option: 'Established documentary filmmaker',
      consequences: [
        {
          type: 'money',
          value: scaleReward(120000, playerReach),
          description: `+$${scaleReward(120000, playerReach).toLocaleString()} (prestige premium)`
        },
        {
          type: 'relationships',
          value: 3,
          description: '+3 relationships with film industry NPCs (crossover appeal)'
        },
        {
          type: 'brand',
          value: 'Icon',
          description: 'Gain "Icon" brand (elevated status)'
        }
      ]
    },
    {
      option: 'I will',
      consequences: [
        {
          type: 'fans',
          value: scaleReward(25000, playerReach),
          description: `+${scaleReward(25000, playerReach).toLocaleString()} fans (authentic self-direction)`
        },
        {
          type: 'brand',
          value: 'Maverick',
          description: 'Gain "Maverick" brand (independent creative control)'
        },
        {
          type: 'songHype',
          value: 20,
          description: '+20 hype to setlist songs (personal storytelling)'
        }
      ]
    },
    {
      option: 'Independent filmmaker',
      consequences: [
        {
          type: 'relationships',
          value: 2,
          description: '+2 relationships with indie creators (artistic community)'
        },
        {
          type: 'brand',
          value: 'Avant-Garde Artist',
          description: 'Gain "Avant-Garde Artist" brand (creative edge)'
        },
        {
          type: 'fans',
          value: scaleReward(12000, playerReach),
          description: `+${scaleReward(12000, playerReach).toLocaleString()} fans (artistic credibility)`
        }
      ]
    },
    {
      option: 'Close friend/collaborator',
      consequences: [
        {
          type: 'relationships',
          value: 4,
          description: '+4 relationships with close collaborators (strengthened bonds)'
        },
        {
          type: 'fans',
          value: scaleReward(18000, playerReach),
          description: `+${scaleReward(18000, playerReach).toLocaleString()} fans (intimate perspective)`
        }
      ]
    }
  ],

  budget: [
    {
      option: 'Low-budget fan focus',
      consequences: [
        {
          type: 'fans',
          value: scaleReward(30000, playerReach),
          description: `+${scaleReward(30000, playerReach).toLocaleString()} fans (grassroots appeal)`
        },
        {
          type: 'brand',
          value: 'Industry Sweetheart',
          description: 'Gain "Industry Sweetheart" brand (humble approach)'
        }
      ]
    },
    {
      option: 'Mid-range professional',
      consequences: [
        {
          type: 'money',
          value: scaleReward(85000, playerReach),
          description: `+$${scaleReward(85000, playerReach).toLocaleString()} (balanced investment return)`
        },
        {
          type: 'fans',
          value: scaleReward(20000, playerReach),
          description: `+${scaleReward(20000, playerReach).toLocaleString()} fans (professional quality)`
        }
      ]
    },
    {
      option: 'High-budget cinematic',
      consequences: [
        {
          type: 'money',
          value: scaleReward(150000, playerReach),
          description: `+$${scaleReward(150000, playerReach).toLocaleString()} (premium production value)`
        },
        {
          type: 'brand',
          value: 'Superstar',
          description: 'Gain "Superstar" brand (A-list treatment)'
        },
        {
          type: 'relationships',
          value: 3,
          description: '+3 relationships with high-end production NPCs'
        }
      ]
    },
    {
      option: 'Premium streaming quality',
      consequences: [
        {
          type: 'money',
          value: scaleReward(200000, playerReach),
          description: `+$${scaleReward(200000, playerReach).toLocaleString()} (streaming platform premium)`
        },
        {
          type: 'fans',
          value: scaleReward(40000, playerReach),
          description: `+${scaleReward(40000, playerReach).toLocaleString()} fans (wide platform reach)`
        }
      ]
    }
  ],

  filmingStyle: [
    {
      option: 'Raw handheld footage',
      consequences: [
        {
          type: 'fans',
          value: scaleReward(22000, playerReach),
          description: `+${scaleReward(22000, playerReach).toLocaleString()} fans (authentic intimacy)`
        },
        {
          type: 'brand',
          value: 'Rebel',
          description: 'Gain "Rebel" brand (anti-establishment aesthetic)'
        }
      ]
    },
    {
      option: 'Cinematic professional shots',
      consequences: [
        {
          type: 'money',
          value: scaleReward(110000, playerReach),
          description: `+$${scaleReward(110000, playerReach).toLocaleString()} (polished presentation value)`
        },
        {
          type: 'brand',
          value: 'Powerhouse Performer',
          description: 'Gain "Powerhouse Performer" brand (professional excellence)'
        }
      ]
    },
    {
      option: 'Mix of intimate and polished',
      consequences: [
        {
          type: 'fans',
          value: scaleReward(28000, playerReach),
          description: `+${scaleReward(28000, playerReach).toLocaleString()} fans (best of both worlds)`
        },
        {
          type: 'money',
          value: scaleReward(80000, playerReach),
          description: `+$${scaleReward(80000, playerReach).toLocaleString()} (balanced appeal)`
        },
        {
          type: 'songHype',
          value: 18,
          description: '+18 hype to setlist songs (versatile storytelling)'
        }
      ]
    },
    {
      option: 'Artistic experimental approach',
      consequences: [
        {
          type: 'brand',
          value: 'Genius',
          description: 'Gain "Genius" brand (artistic innovation)'
        },
        {
          type: 'relationships',
          value: 3,
          description: '+3 relationships with avant-garde artists (creative respect)'
        },
        {
          type: 'songHype',
          value: 30,
          description: '+30 hype to setlist songs (artistic elevation)'
        }
      ]
    }
  ],

  distributionPlatform: [
    {
      option: 'Netflix/Apple TV+ exclusive - Premium streaming with millions in funding',
      consequences: [
        {
          type: 'money',
          value: scaleReward(300000, playerReach),
          description: `+$${scaleReward(300000, playerReach).toLocaleString()} (streaming giant premium)`
        },
        {
          type: 'fans',
          value: scaleReward(50000, playerReach),
          description: `+${scaleReward(50000, playerReach).toLocaleString()} fans (global platform reach)`
        },
        {
          type: 'brand',
          value: 'Living Legend',
          description: 'Gain "Living Legend" brand (elite platform status)'
        }
      ]
    },
    {
      option: 'Theatrical release first - For prestige and awards consideration',
      consequences: [
        {
          type: 'relationships',
          value: 6,
          description: '+6 relationships with film industry professionals (awards circuit)'
        },
        {
          type: 'brand',
          value: 'Cultural Hero',
          description: 'Gain "Cultural Hero" brand (artistic prestige)'
        },
        {
          type: 'money',
          value: scaleReward(180000, playerReach),
          description: `+$${scaleReward(180000, playerReach).toLocaleString()} (prestige premium)`
        }
      ]
    },
    {
      option: 'TV Networks (MTV, BBC, Showtime) - Traditional broadcast approach',
      consequences: [
        {
          type: 'fans',
          value: scaleReward(35000, playerReach),
          description: `+${scaleReward(35000, playerReach).toLocaleString()} fans (broad TV audience)`
        },
        {
          type: 'money',
          value: scaleReward(120000, playerReach),
          description: `+$${scaleReward(120000, playerReach).toLocaleString()} (traditional media value)`
        }
      ]
    },
    {
      option: 'YouTube/Social media - Budget-friendly episodic docuseries style',
      consequences: [
        {
          type: 'fans',
          value: scaleReward(60000, playerReach),
          description: `+${scaleReward(60000, playerReach).toLocaleString()} fans (social media viral potential)`
        },
        {
          type: 'songHype',
          value: 35,
          description: '+35 hype to setlist songs (social media buzz)'
        },
        {
          type: 'brand',
          value: 'Trendsetter',
          description: 'Gain "Trendsetter" brand (digital innovation)'
        }
      ]
    }
  ],

  marketingApproach: [
    {
      option: 'Trailer drop timed with album/tour announcement',
      consequences: [
        {
          type: 'songHype',
          value: 40,
          description: '+40 hype to all setlist songs (cross-promotional boost)'
        },
        {
          type: 'fans',
          value: scaleReward(25000, playerReach),
          description: `+${scaleReward(25000, playerReach).toLocaleString()} fans (strategic timing)`
        }
      ]
    },
    {
      option: 'Full press tour - Interviews, magazines, podcasts',
      consequences: [
        {
          type: 'relationships',
          value: 7,
          description: '+7 relationships with media professionals (press connections)'
        },
        {
          type: 'money',
          value: scaleReward(160000, playerReach),
          description: `+$${scaleReward(160000, playerReach).toLocaleString()} (media attention value)`
        },
        {
          type: 'fans',
          value: scaleReward(45000, playerReach),
          description: `+${scaleReward(45000, playerReach).toLocaleString()} fans (media exposure)`
        }
      ]
    },
    {
      option: 'Fan engagement - Early screenings and behind-the-scenes teasers',
      consequences: [
        {
          type: 'fans',
          value: scaleReward(55000, playerReach),
          description: `+${scaleReward(55000, playerReach).toLocaleString()} fans (exclusive fan experience)`
        },
        {
          type: 'songHype',
          value: 25,
          description: '+25 hype to setlist songs (fan excitement)'
        },
        {
          type: 'brand',
          value: 'Fan Favorite',
          description: 'Gain "Fan Favorite" brand (dedication to fanbase)'
        }
      ]
    },
    {
      option: 'Cross-promotion - Merchandise bundles and special editions',
      consequences: [
        {
          type: 'money',
          value: scaleReward(250000, playerReach),
          description: `+$${scaleReward(250000, playerReach).toLocaleString()} (merchandise revenue boost)`
        },
        {
          type: 'fans',
          value: scaleReward(30000, playerReach),
          description: `+${scaleReward(30000, playerReach).toLocaleString()} fans (collectible appeal)`
        },
        {
          type: 'brand',
          value: 'Industry Mogul',
          description: 'Gain "Industry Mogul" brand (business savvy)'
        }
      ]
    }
  ]
});
