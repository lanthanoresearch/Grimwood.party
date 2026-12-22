/* ===== What's new: the release notes players see (the page and the pop-up are 96e-news-page.js) =====
   Every release adds one entry AT THE TOP (docs/work/README.md, Releasing). Rules for the words:
   - only what a player notices, in the game's plain, friendly voice;
   - never developer notes, test or file names, internal names, branch names or commit hashes;
   - a short title, then a handful of one-line points, the biggest first.
   id: unique and never reused (the date, with a letter after it for a second release on the same day: 2026-12-22b).
   It decides whether the pop-up shows: a player who last saw an older id gets the pop-up once. */
const NEWS = [
  {id: '2026-12-22', date: '2026-12-22', title: 'Achievements, and a monster you can bring down', items: [
    'Achievements: more than 150 of them, from the strangest ways to die to the far edge of the world. Find them on the main menu or in the pause screen. A small card tells you the moment you unlock one.',
    'The monster can be killed: far less life (about 700 on Normal), and your weapon matters. Bare hands barely scratch it, a stick does little, an axe hurts, guns hit hard.',
    'Choose how tough the monster is: Weak, Normal, Tough or Ridiculous, in the game setup\'s Advanced options.',
    'This What\'s new page, and a short note like this one after each update. You can turn the note off.',
    'Fixed a rare freeze when holding a flashlight on high graphics.'
  ]},
  {id: '2026-12-20', date: '2026-12-20', title: 'Steadier all round', items: [
    'Your figure on the profile page no longer disappears when you turn it.',
    'The monster\'s hands grip the trunk properly when it climbs.',
    'AI players steer around fences and over bridges instead of getting caught on them.',
    'Slow phones get more time to connect and to come back after reloading.'
  ]},
  {id: '2026-12-19', date: '2026-12-19', title: 'Smarter AI, safer water, and profiles', items: [
    'AI players no longer freeze in place, and AI teammates work with you: they follow you, go their own way, and hand things over when you ask.',
    'Water is no longer a death trap. You can climb out of rivers and ponds.',
    'Every player has a profile. Search all players by name or code and add them as friends.',
    'Lost your connection? You go straight back into your game.',
    'Smoother movement, and better play on a slow or laggy connection.'
  ]},
  {id: '2026-12-18', date: '2026-12-18', title: 'Friends, water, and playing the monster', items: [
    'Friends and parties: add friends, see who is online, invite them in one tap, and stay together from one game to the next.',
    'Rivers, creeks and ponds: wade, swim, hold your breath, and try not to drown.',
    'Playing the monster: climb trees hand over hand, throw rocks and boulders, see in the dark.',
    'Game codes last as long as the game. Join a game at any time, or join an open game anyone can play.',
    'Made for phones: menus that fit the screen, a back button that works, sharing, and feet and inches (metric in Settings).'
  ]},
  {id: '2026-12-17', date: '2026-12-17', title: 'A new forest', items: [
    'A huge new forest: cliffs, creeks, ponds, trails, an old road, and the rim where the world drops into a misty chasm.',
    'Lifelike people and a new monster, with eyes that catch your light.',
    'A new main menu and a full Customize screen: your look, clothes, starting kit and feats.',
    'A sunset before each night and a sunrise when it ends.',
    'Snap branches off trees, and ask a teammate for what they are carrying.',
    'The game keeps itself up to date.'
  ]}
];
