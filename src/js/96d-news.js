/* ===== What's new: the release notes players see (the page and the pop-up are 96e-news-page.js) =====
   Every release adds one entry AT THE TOP (docs/work/README.md, Releasing). Rules for the words:
   - only what a player notices, in the game's plain, friendly voice;
   - never developer notes, test or file names, internal names, branch names or commit hashes;
   - a short title, then a handful of one-line points, the biggest first.
   id: unique and never reused (the date, with a letter after it for a second release on the same day: 2026-12-22b).
   It decides whether the pop-up shows: a player who last saw an older id gets the pop-up once. */
const NEWS = [
  {id: '2027-01-01n', date: '2027-01-01', title: 'The map at the end', items: [
    'Zooming out on the map at the end of a night shows the whole map right away. On phones it used to take a long time to draw.',
    'On a phone or tablet, everyone in the list now has a Path button. Press it to see just their path through the woods. Press it again to see everyone\'s.',
  ]},
  {id: '2027-01-01m', date: '2027-01-01', title: 'Humans and monsters, counted apart', items: [
    'Pick 0 to 12 humans and 0 to 3 monsters. Monsters no longer take a human\'s place, so a full game is 12 humans and 3 monsters.',
    'Play with only humans or with only monsters. With no humans you are a monster yourself.',
    'The number of players now always means how many real people can be in the game: 12 humans and 1 monster is 1 of 13 players. A monster the AI plays does not count.',
    'The helicopter can pick you up before you reach the flares, if you are lucky. It is rare that it passes right over you. But if it does and you have a light, or its spotlight finds you, there is a good chance it comes down. It lowers the rope over you, or in the nearest gap between the trees.',
    'All sliders look alike now: a thick bar with a block to hold. Where you pick a number, like how many humans, it is a row of blocks and snaps from one to the next.',
  ]},
  {id: '2027-01-01l', date: '2027-01-01', title: 'You never know where it starts', items: [
    'Where a monster begins is random every night. It can be far out in the woods, close by in the dark, or between you and where you have to go. Each monster gets its own spot, and nobody is told.',
    'Fixed: after climbing out of the water onto a bank, you or a monster could not swim any more and walked along the bottom instead.',
    'Fixed: the flying monster and the Skinwalker start to swim before their heads are under. Dive from the sky into deep water, and you come up swimming.',
  ]},
  {id: '2027-01-01k', date: '2027-01-01', title: 'From the air, the night is the night', items: [
    'What the flying monster sees below follows the real light. Under a bright moon the woods lie there lit by it. When clouds cover the moon, or on a dark night, they stay dark.',
    'Climbing never makes anything brighter. The farther away something is, the less of it you can make out, until there is only night. You never see where the world ends.',
  ]},
  {id: '2027-01-01j', date: '2027-01-01', title: 'Natural maps, black from above, and your screen stays put', items: [
    'The game no longer turns your screen. Hold your phone upright or sideways, and that is how it stays. If you want it turned for you, switch on "Turn my screen for me" in Settings, Display, and pick which way.',
    'High up at night there is nothing below you but black. You cannot tell the ground from the edge of the world until you come down. Fires and lamps still show.',
    'Houses stand the way people really settle: a few together, a stretch of woods, one by itself, then the next few. Before, they were all about as far apart.',
    'Guns, ammunition and gear belong to the buildings, a fair share in each. No more piles of guns in one spot, and no favourite places.',
    'The legendary finds can be anywhere on the map now. Each one that is out there is circled roughly on the paper map, the goggles too.',
    'The flying monster spreads its wings all the way from the first beat, and keeps them spread when it hovers or flies slowly.',
    'Every action has a key and a controller button from the start. On a controller, press the right stick in and hold it to lie flat, and hold the light button to lower your torch. Anything you changed yourself stays as it was.',
    'More rifle ammunition is lying around, and it is closer.',
    '"Invite all my friends" is a button now: one press, and everybody who is not here yet gets an invite.',
    'The game you set up stays just as you left it on each of your devices, also after you were in the public game or somebody else\'s.',
    'New buttons put things back to the defaults: one for the main options, one for the advanced ones, and one for your settings. They are in Settings, Game. Nothing resets by itself.'
  ]},
  {id: '2027-01-01i', date: '2027-01-01', title: 'Caves, a rifle and a moving moon', items: [
    'New gun: the marksman rifle. Five rounds, a little harder than the revolver, and it hits as far as you can see. Hold aim and you look down its barrel, two and a half times nearer, with a dot. A quick tap on fire shoots without zooming. Zooming gives no light: night vision and heat vision work with it. Pick it in your loadout, or find one.',
    'In a timed night the moon crosses the sky: up in the east, high in the middle of the night, low in the west by morning. Every shadow in the woods turns with it.',
    'Toward the end it gets light in the east, and the sun comes up through the trees.',
    'Now and then you come upon rock in the woods: a cave that goes back a little way, an arch, a table of rock, a narrow cleft, or slabs you can walk up from behind.',
    'A big cave is big enough for a monster to come in after you. Into a small one you crawl, and it can still reach in and drag you out.',
    'They are on the map, and no tree grows out of a cliff any more.',
    'Where people start: together as before, spread out, or super spread out. It is in Advanced options.',
    'The Gatling gun can really be found now: it is out there two nights in five, much closer than before, and somebody has circled roughly where on the paper map. Body armour is circled too.',
    'Legendary finds have one setting: off, very rare, rare, often or all. The Gatling gun can be switched off in the list of things to find, like the others.',
    'Animals can be hurt and killed, by you and by the monster. Hurt, they run on, slower, and drip. Dead, they lie there, heavy, and can be shoved.',
    'Deer sound better: light steps in the leaves instead of a thud.',
    'The flying monster is offered a dive only on somebody it can really see, never on people hidden under the trees.',
    'Knocked out of the sky, the flying monster tumbles and fights for the air by itself. From high enough it catches itself.',
    'The count of people left never gives a kill away. For a while after something happens it glitches back and forth between the numbers it could be, and then it settles on the right one: for the people within seconds, for a monster more slowly.',
    'Nothing else tells at once that somebody died either: an achievement for it shows up after your night.',
    'A monster can pick up a body for about two minutes. After that it has gone cold, and can only be pushed about.',
    'When you can only crawl, the screen says so for a moment, and then it is clear again.',
    'Left-handed? There is a setting for it: everything you hold is in your other hand.'
  ]},
  {id: '2027-01-01h', date: '2027-01-01', title: 'Much less lag', items: [
    'On a weak connection the game no longer falls further and further behind. Night vision, picking things up and everything else you do comes on at once, not half a minute later.',
    'When the one who hosts has a weak connection, the others no longer pay for it.',
    'On a slow connection people move smoothly instead of in jerks.'
  ]},
  {id: '2027-01-01g', date: '2027-01-01', title: 'Lots of fixes', items: [
    'Steep rock can no longer be walked up like a stair. Use Jump where there is a ledge within reach, and you climb it with your hands.',
    'In Hunt, AI people with guns no longer win nearly every time. They get scared, they miss, and in its hands they often never get the gun up.',
    'AI people are as good as you set them. Clueless: worse than you. Decent: average, and never more than the players do. Capable: really good, they go and get things done.',
    'Hits stop at walls: no fist, blade or claw reaches anybody through them.',
    'With a helping hand you are up much faster than alone.',
    'AI people watch where they walk and no longer go over steep edges by themselves.',
    'AI people who are cold or in the dark make a fire if they have what it takes.',
    'Bodies lie and move better.',
    'The phone comes up after the map or what you hold is put away.',
    'A small stutter twice a second on phones during a night is gone.',
    'A quick tap on a thing always picks it up, also when the phone stutters or the connection is slow.',
    'Goggles no longer go on over a gas mask, a hockey mask or a sack.',
    'On small phones nothing is cut off any more, and no words are tiny.'
  ]},
  {id: '2027-01-01f', date: '2027-01-01', title: 'The dome, much better', items: [
    'The glass is the same everywhere now, from the ground to the very top. The sky beyond it is always there: from deep in the woods you only see the night, and the closer you come, the more of it shines through, whatever the weather.',
    'From high up you look down on the whole land by moonlight: woods, clearings, water and roads, until it is lost in the haze.',
    'You stop right at the glass. Nobody, no wing, no claw and no camera goes into it or through it.',
    'The Shrike can hang at it with its beak to the glass. If it smacks into it, it falls.',
    'Falling, the Shrike can catch itself again: beat your wings, again and again. The more often, the better the chance.',
    'Every blow, every shot and every crash rings through the glass, the harder the wider.',
    'The helicopter drifts through anywhere, and you see it grow dim on the other side.'
  ]},
  {id: '2027-01-01e', date: '2027-01-01', title: 'A dome over the world', items: [
    'A dome of clear glass stands over the whole world. It starts at the edge and rises more than six hundred metres in the middle.',
    'From the woods you cannot see it. Walk up to the edge and it is there: colors run through it, small stars sit in it, and the sky beyond shows through.',
    'Nobody gets out and nothing gets in. People, monsters and everything you throw or shoot stop at it, and it rings and ripples where they touch it.',
    'The stars and the clouds are on the dome. Fly up with the Shrike and they come closer and closer. The moon is still far outside.',
    'The Shrike can fly all the way up to the glass.',
    'Only the helicopter glides through it, in rings of light, and then it is gone.',
    'Nobody can fall off the world any more. The awards for that are gone; there is a new one for touching the dome.'
  ]},
  {id: '2027-01-01d', date: '2027-01-01', title: 'Deep wells, and holding on', items: [
    'Wells are real holes now, deep and dark. Fall all the way down and you are dead.',
    'When a monster smashes a well, an open pit stays in the ground for the rest of the night.',
    'Hold on to the edge! Walk off an edge and you catch it with your hands. Running, you might. Hold Use as you fall and you nearly always do. Forward or Jump climbs back up, Crouch lets go. You hang about twenty seconds, less with one good arm. A hit knocks you off.',
    'It works at wells, at pits and at the end of the world.',
    'Monsters are too big to fall into a pit. But one that runs and puts a foot in it trips and goes down.',
    'A monster\'s roar can get a scream out of people far off, most of all from who is alone or with just one other. In a big group it is rare. The scream shows the monster roughly where they are.',
    'The circles of people who died fade slowly from the monster\'s map, as the bodies go cold.'
  ]},
  {id: '2027-01-01c', date: '2027-01-01', title: 'Monster settings, and real sounds', items: [
    'Monster settings are in order. Two choices: how much life they have, and how brutal the AI is. Set them for all monsters at once, or flip the switch and set each one by itself. Speed, senses and how hard they hit are no longer settings.',
    'Random monsters can be picked from just the ones you choose, two or more.',
    'Monsters no longer bounce and tumble off things they run into. They stagger, or fall where they are.',
    'A normal jump ends on a monster\'s feet, also a bit further down. Only a really high fall hurts it.',
    'A monster jumps the way it walks or runs, not toward the dot. The dot is where its attack goes.',
    'Sleeping monsters lie curled up on the ground and cannot turn. You can look around them, or look through their half-closed eyes.',
    'The Pale One sees people only by the noise they make, or when it clicks. A click shows everybody in the open for a moment, even if they stand still. Hide behind something. People look like the woods round them now, without red.',
    'Rain on roofs, the helicopter and every sound of the Shrike are real recordings now.',
    'As a person, the Skinwalker can call out: hello? Who\'s there? Use its roar button.',
    'The wind under the helicopter holds back a Shrike at full speed again: hitting somebody on the rope is very hard, not impossible.'
  ]},
  {id: '2027-01-01b', date: '2027-01-01', title: 'Monsters with real power', items: [
    'Every monster hits with real power: whoever runs and is struck goes flying. The Beast hits hardest and throws farthest. Each of the others has its own strength.',
    'Even looking like a person, the Skinwalker hits harder than anybody and throws people a few feet.',
    'The faster a monster comes at you, the harder it hits.',
    'Every step a monster takes on somebody lying down crushes them, also when it turns on the spot.',
    'Nothing tells a monster that somebody is dead any more. It has to decide for itself whether to go on or to leave.',
    'The Shrike flies twice as fast at full speed. Slowly it hovers as before.',
    'The Pale One only clicks when you press the button. Its clicks are sharper, and what they show is gone sooner. Without a click it is silent, and nearly blind.',
    'The Get up button is gone while your legs or arms cannot lift you.'
  ]},
  {id: '2027-01-01', date: '2027-01-01', title: 'The Shrike flies for real', items: [
    'Playing the Shrike, you fly where you look: no more buttons for up and down. Its ability beats its wings, to climb and go faster. Attack dives at your dot.',
    'Fly into a tree, a wall or the ground at full speed and the Shrike wipes out: it is hurt and dazed. Slow down to land. A dive that ends on its feet does no harm.',
    'The Shrike looks far more frightening: a bare hooked skull with rows of teeth, a starved black body and torn wings.',
    'Every monster played by the computer hunts in its own way: the Beast lies in wait behind trunks, the Pale One circles, the Skinwalker comes as a person, the Shrike looks where it flies. They also search inside houses.',
    'Objectives: find the pieces under the blue smoke, then bring them to any of five places with red flares. A helicopter goes round them and lets down a canister: pull its bottom out and put your pieces in, one or many at once. Its cord is real: something that hits it sets it swinging, and then you have to wait. 1 to 8 pieces. Whoever dies drops theirs, and nothing shows where.',
    'New closing scenes: each monster leaves its last victim in its own way, and people gather round a dead monster or meet the morning together.',
    'Settings has a camera distance, one for people and one for monsters.',
    'A random monster can leave out the ones you do not want. Look under Random when you set up a game.',
    'Escape has one place with flares. The helicopter takes four people at once, flies off, and is back about a minute later.',
    'The helicopter is black, and as big as a real one. You climb in at the door and sit down inside.',
    'The flares are the sure way out. But if the monster waits there, the helicopter searches the woods, and it picks you up wherever its light finds you in the open.',
    'A Shrike cannot hurt the helicopter: its wind throws it about, the rope tangles it and the blades kill it. Anybody on the rope can still be knocked off or pulled down.',
    'The map at the end of a night is one drawing now: closer, everything on it gets bigger, further away smaller, the blood and the crosses too.',
    'A switch now says only what it does the way it is set, and the words change when you flip it.'
  ]},
  {id: '2026-12-31v', date: '2026-12-31', title: 'The helicopter, falling trees, and Realistic mode', items: [
    'Escape has a search helicopter. It flies over the woods with its light and has to see you: wait by the flares, in the open, with a light. It lowers a rope and comes back for the rest.',
    'Every way a night can end has its own closing scene.',
    'Chop a tree with an axe and it falls, and it kills what it lands on. It takes half a minute or more, and goes faster with more people chopping.',
    'Monsters can knock over dead, weak trees when they charge into them, and bring whole houses down. A tree is no safe place any more, for them or for you.',
    'Objectives: the lost station\'s recorder lies in pieces, one under each blue smoke. Find them in any order, 2 to 10 of them, and put the smoke out by hand. You can pick up what somebody else was carrying.',
    'Realistic mode, in Settings: nothing on the screen but the woods. You see and hear everything you need. Monsters keep their display.',
    'Things you can pick up no longer light up, unless you turn that on. What you take is shown for a moment, so you always know what it was.',
    'The woods hide legendary things: body armor, goggles that see heat and the dark, the Gatling gun. One in a night, sometimes two. You can only find them.',
    'Climb onto cars, or crawl under them to hide. Monsters can climb after you and reach in.',
    'Friendly fire has two switches when you set up a game: people can hurt each other (on), and monsters can hurt each other (off).',
    'More or fewer buildings no longer changes the woods themselves, only what people built there.',
    'Choose what each friend may notify you about, and set quiet hours.'
  ]},
  {id: '2026-12-31u', date: '2026-12-31', title: 'More ways to die, and a monster from the sky', items: [
    'Monsters kill in many more ways: into trees and walls, over cliffs, from above, and nine new finishing moves. Playing the monster, tap or hold Finish for a different ending.',
    'Monsters pick up bodies, carry them, throw them and slam them. A thrown body knocks people over.',
    'AI people no longer know where everything is. They have to look for it like you, read maps, and tell each other and you what they have seen. They climb towers, stands and silos to look round.',
    'AI people leave the goals to you. They stand guard, come along, and lend a hand when you do your part.',
    'The Skinwalker changes in a new way: its body twists straight into a person\'s. As a person it wears no clothes and looks as dead as the monster.',
    'The Pale One sees by sound. Every noise shows what is around it for a while, and people who move give themselves away. It clicks as fast as you press.',
    'A new monster: the Shrike. It flies, carries people off, or falls on them from above. Listen for its wings. Roofs and thick trees keep you safe.',
    'When you set up a game you can keep it secret who the monsters are, and which kind. It is off until you turn it on.',
    'Real sounds for the Pale One, the Skinwalker, rain on a roof and flares. New pictures on the buttons.',
    'Fixed: birds that froze in the opening scene, and the message icon that lay on top of the others on the main menu.',
    'The small picture on notifications matches the app icon now: the trees, the moon, and the eyes.',
    'Lobbies with many people run lighter, so menus and settings should not freeze any more.',
    'Aiming a shotgun is fixed: in first person the view zooms and the barrels line up with the dot, the last shell kicks properly, and loading while you hold Aim no longer throws the gun away.',
    'The dead stay down. Bodies no longer float, fly up beside walls, or lie in impossible poses, and everyone sees them lying the same way.',
    'Camps, silos, woodpiles and everything else stand properly on the ground, even on hills.',
    'The Beast has a new jaw and neck. Its mouth no longer looks out of joint.',
    'Your body and all your loadouts are the same on every device with your profile. Graphics, controls, sound and the rest stay as each device has them.',
    'If your connection drops while you hold Talk, you can go on talking as soon as it is back.',
  ]},
  {id: '2026-12-31s', date: '2026-12-31', title: 'Walkie-talkies, and public or private', items: [
    'The walkie-talkie: it clips to your chest, and you just talk. Anyone else who has one hears you from far across the map, with a crackle. Close by you sound normal.',
    'Hills, low ground and silos break it up, and sometimes nothing gets through. Pick one on the Belt page, or find one in houses, barns, cabins, camps and wrecks.',
    'Games are Public or Private, nothing else. Public: anyone can join. Private: only with the code or an invite.',
    'Setting up a private game: turn on Invite all my friends and every friend gets an invite at once, or pick them one by one.',
    'You have a level as a hunter, one as the monster, and one for each mode. Each takes five games. Winning counts most; staying alive and helping count too.',
    'Every monster can have its own difficulty: the Beast ridiculous and the Pale One weak in the same night. More, on its card, sets life, blows, speed, senses and its ability.',
    'Boot or forgive is always on in public games. Booted by three different people in one day? No public games for a week. Private games still work.',
    'People you block cannot join your games. They are not told.',
    'The monster\'s button for its special power is called Ability now. Not every monster sees with it.'
  ]},
  {id: '2026-12-31r', date: '2026-12-31', title: 'No more lines in front of faces', items: [
    'Some people had long lines in front of their faces that never ended. It was hair in a bun under a hat, stretched out far too long. It is fixed.'
  ]},
  {id: '2026-12-31q', date: '2026-12-31', title: 'Fair levels, and loadouts for your friends', items: [
    'Your level now comes from how often you win, how many games you have played, and the mode you play most. A few lucky wins no longer make you a Legend.',
    'Your level may have changed with this update, and it can go up or down with how you play. None of your nights are lost: they all still count.',
    'The mode you play most stands next to your level. Your profile shows how often you win, and what the next level takes.',
    'Share your loadouts with friends. In Customize, open Loadouts, press Share and pick up to ten friends. Only friends can send you one.',
    'Look at yourself in a loadout a friend sent, then keep it or say no thanks. If you are away, it waits for you.'
  ]},
  {id: '2026-12-31p', date: '2026-12-31', title: 'Pick the monsters', items: [
    'Every monster of the night has its own card: who plays it (a random person, AI, or somebody by name), and which kind it is. Everybody in the lobby sees it at once.',
    'Choose who could be the monster, with a switch by each person. Would you rather be hunted? Say so in the lobby, and you are not drawn.',
    'Random picks a real person now whenever somebody is willing, not the AI. If you had chosen Hunted before, it says Either once: change it back in the lobby if you like.',
    'With one monster the game says the monster. With more, the first monster, the second monster.'
  ]},
  {id: '2026-12-31o', date: '2026-12-31', title: 'The Skinwalker', items: [
    'A third monster. It is huge, slow and hard to kill, it looks dead, and heat goggles hardly show it.',
    'It can take the shape of a person. That takes two or three seconds, and you can hear it. As a person it is slow and hits no harder than one.',
    'Pick it when you set up a game, or meet it in the public game.',
    'The Pale One fights in its own way now: three quick slashes, a spring with all four limbs, biting whoever is down, and dragging people off by a leg.',
    'Every kind of kill as a monster counts for your achievements now. Many did not before.'
  ]},
  {id: '2026-12-31n', date: '2026-12-31', title: 'Boot or forgive', items: [
    'Killed by somebody on your side? Boot them from the game or forgive them. When you set up a game you can turn this off, or have it done by itself.',
    'A saved loadout can come on by itself for summer, for winter, or for a mode. Set it in Customize, Loadouts.',
    'Many more farms, barns, cabins and camps in the woods, with more to find.',
    'Writing on the in-game phone: your words are not lost when the connection drops, and it tells you if something was not sent.',
    'You can stand normally in the lobby, and the other poses look more natural.',
    'Games that only open with a code are now called Private.'
  ]},
  {id: '2026-12-31m', date: '2026-12-31', title: 'More for the end map', items: [
    'On phones the map at the end of a night has buttons for closer, further and the whole night. Two fingers work even if one of them is beside the map.',
    'How to play no longer stays open over the results.',
    'In the public game there is more time with the results: about 20 seconds at least.',
    'Settings, Game shows your version, with a button to get the newest one. Playing alone, a waiting update installs when you press Play again.'
  ]},
  {id: '2026-12-31l', date: '2026-12-31', title: 'Poorer eyes, and a click of its own', items: [
    'The Pale One sees about half as far as the Beast now. Use its sound sight to find people.',
    'As the Pale One you can click whenever you want, with the button the Beast roars with. It shows you the woods for a moment, but people can hear it. With its sound sight on, it still clicks by itself.'
  ]},
  {id: '2026-12-31j', date: '2026-12-31', title: 'Pictures at once', items: [
    'The pictures and icons in Customize are there when you open it, not after a wait. After an update much less has to load again.',
    'A long name shrinks until it fits on one line, everywhere names are shown.'
  ]},
  {id: '2026-12-31i', date: '2026-12-31', title: 'The end map works on phones', items: [
    'After a night with others, on a phone held sideways, nothing on the last screen answered. Now you can move the map, zoom it, scroll the list, and tap a name or a button.',
    'Creating a game keeps the name you gave it, and whether it is public or code only.'
  ]},
  {id: '2026-12-31g', date: '2026-12-31', title: 'Lives, and left for dead', items: [
    'Lives: one, two, three, five or unlimited in any game, under Advanced options, Rules. The Hunt has one life unless you change it.',
    'The monster no longer knows who is dead. Lie still and it may check on you, wait near you, or walk away.',
    'It does not always finish what it started. Left for dead, you can crawl away, tie off the wound, or hope somebody comes.',
    'The map at the end shows every life you had, with an X where each one ended. Press the button next to a name to go through them.',
    'The public game asks what you want to be: Person, Monster or Either. Players take turns as the monster.',
    'In the Hunt, the monster is careful around several guns. It circles, and comes for whoever is alone or looks away.',
    'A body now lies in the same place on everybody\'s screen, also after it was dragged.'
  ]},
  {id: '2026-12-31f', date: '2026-12-31', title: 'What the dead leave behind', items: [
    'When somebody dies, everything they had lies around them, with what was really left in it. Take what you need.',
    'Voice chat also works when your network blocks direct calls: it then goes through the game\'s server, and is never kept.',
    'If your microphone is blocked or missing, the button tells you what to do, and you still hear everybody.',
    'Fire kits can be found in houses and camps now. Before, they were there but nobody could see them. A fire kit and a stick also light a cold campfire.',
    'The more you carry, the slower you are: about a quarter slower with everything. Strong people feel it less.',
    'Deer and other animals let you come closer. Creep up slowly on a deer and it stays longer.',
    'You no longer walk or crouch by yourself after a menu, a new night or a new body, and your first press always counts.',
    'Things on the ground no longer vanish for some players after somebody comes back to life or the host changes.'
  ]},
  {id: '2026-12-31e', date: '2026-12-31', title: 'The Pale One', items: [
    'A second monster: white, starved and fast. The host picks it when setting up the night: Monsters, Which monster. Or pick Random, or One of each.',
    'It hunts by sound. With its sight on, everything goes white, and only what moves or makes a noise shows. It is faster then, too.',
    'Its eyes shine white while it listens. Stand still and keep quiet, and you are not there.',
    'It has less life than the Beast, and its blows are lighter.',
    'It has a voice of its own: clicks, wheezes and a shriek.'
  ]},
  {id: '2026-12-31d', date: '2026-12-31', title: 'What you see is what happens', items: [
    'In a game with others, an arm or leg that is torn off, or a bandage or flare that is used, shows for everyone at once.',
    'Everyone sees a creature crouch low when it stalks. Before, only the host did.',
    'People who are hit show the pain in their faces, for everyone.',
    'Leaving a winter night and coming back to it keeps the footprints coming.',
    'On a touch screen, the bar that fills while you hold a button at somebody fills the whole button again.'
  ]},
  {id: '2026-12-31c', date: '2026-12-31', title: 'Everybody round the fire', items: [
    'The lobby is one big ring of everybody round a real fire, from 1 to 12 people, with faces you can see.',
    'Everybody stands in a pose of their own. Press Pose for the next one, or hold it to pick from all of them.',
    'Friends who join walk in out of the dark, and those who leave walk off. A full lobby cheers.',
    'Names stand over people. Tap somebody to see who they are.'
  ]},
  {id: '2026-12-31b', date: '2026-12-31', title: 'Play with whatever you like', items: [
    'Settings, Controls starts with Control type: Automatic, Touch, Keyboard and mouse, or Controller. Automatic follows whatever you use.',
    'Every menu works with touch, keyboard, mouse or controller, whatever you chose. Pick up something else in a night and one line offers Automatic.',
    'Moving through menus feels right: tabs open as you reach them, up and down keep to their column, and holding goes faster. W A S D works too.',
    'A worn stick no longer skips past buttons, and a bumped mouse no longer stops you while you run with a controller.',
    'If your controller disconnects in a night, the menu opens so you can go on with something else.'
  ]},
  {id: '2026-12-31a', date: '2026-12-31', title: 'A real paper map', items: [
    'The paper map is clear and easy to read, by day, at night and by torch or flashlight. You hold it by its edges like real paper.',
    'The wind tugs at its corners, harder in a storm. Under a roof it lies still.',
    'Rain leaves wet spots that grow the longer you have it out. Fold it away or get under a roof to keep it dry. It dries again, but the stains stay.',
    'A flashlight can be held low, at your side or up by your head, just like a torch and with the same buttons.',
    'A map on your belt no longer makes you run faster.'
  ]},
  {id: '2026-12-30e', date: '2026-12-30', title: 'Talk with a controller', items: [
    'Hold View (Share on a PlayStation controller) to talk. Tap it for your phone, as before.',
    'It works in a night, in the lobby, in the menu of a game and on the results. Pick another button in Settings, Controls.'
  ]},
  {id: '2026-12-30d', date: '2026-12-30', title: 'The end map works on phones', items: [
    'On a phone the end of the night has the whole phone to itself now: the list scrolls and the buttons answer at once.',
    'A finger still down when the night ends no longer picks somebody by accident.',
    'Say you are 18 or older, and chat, voice and private messages with your friends are on from the start. Private messages are only ever with friends.'
  ]},
  {id: '2026-12-30c', date: '2026-12-30', title: 'Nobody burns from the cold', items: [
    'On winter nights people caught fire just by breathing. That is fixed: only real fire burns you now.'
  ]},
  {id: '2026-12-30b', date: '2026-12-30', title: 'See what everyone is doing', items: [
    'Everything you do with your hands is now shown, step by step: setting up the heat decoy, building and lighting a fire, tying a wound, helping somebody up, putting up a tent, searching, fixing and calling for help.',
    'Through your own eyes you see your hands do the work, and the view goes down with you when you pick something up.',
    'Picking up, handing over, loading and changing what you carry have real movements, and stopping halfway no longer snaps.',
    'Every task has something real to work on: a radio, a generator, a gas valve, a telephone line, a beacon, a buried box and crates to search.',
    'A tourniquet, belt or bandage stays where it was tied, and everybody can see it.',
    'The monster bends down for what it picks up.'
  ]},
  {id: '2026-12-30a', date: '2026-12-30', title: 'New sounds, and menus that fit together', items: [
    'Better sounds for nearly everything: real screams, steps, shots, wind, rain, water, fires and animals. The monster sounds more real, and its roar echoes through the woods.',
    'Quiet, eerie music under the night. Turn it up, down or off in Settings, Audio.',
    'Every page and pop-up now shares one clean look, on computers, tablets and phones, and the tab you are in lights up.',
    'Create a game asks for its name, and public or code only. That stays until you leave. Friends can join at once, even while you are still setting it up.',
    'Customize shows your person much bigger, from hat to toes, on every screen. On a phone your stats open from a small button.',
    'Friends and Find players show who played last first. Each person has one main button, and the rest is behind the three dots.',
    'How to play is a full page now: what to do, then every control for the way you play.',
    'In the lobby, dragging up and down looks the same way as it does in a night.',
    'Back and Esc in a chat take you back to where you were, and small news stays out of the way of titles and buttons.'
  ]},
  {id: '2026-12-28a', date: '2026-12-28', title: 'A clearer character screen, an open lobby, and many small fixes', items: [
    'The monster now wakes at once, after 30 seconds, or after 1, 3, 4 or 5 minutes. The odd one-to-three-minute choice is gone.',
    'In a Hunt, everyone starts with their gun full, and the host can turn that off if they want an empty-handed hunt.',
    'The monster can be killed for a win in Survive the Night, and it stays gone unless the host turns on the come-back option.',
    'A flare stays unlit in your hands until you use it, and you can also throw it while it is unlit.',
    'Your phone now lights what is in front of its screen, instead of glowing all around you. It always works and has no setting.',
    'The loadout window now stays in the side part of the character screen, and the character has much more room. Close-up views no longer let you see through the head.',
    'A loadout name does nothing until you press Set name. It checks the name, refuses empty or repeated names, and only offers an icon while you change it.',
    'The main menu loadout switch now sits under your person, and leaving a lobby goes back to that game\'s settings. A game can be joined as soon as it is set up, and loadouts are picked only in the lobby.',
    'How to play now lists every control. B closes your phone and chat windows, and clicking the right stick changes capitals on the on-screen keyboard.',
    'Cleaner countdown, settings and player prompts, and fixed invisible parts, stretched hands, floating bodies and ground clipping.'
  ]},
  {id: '2026-12-27a', date: '2026-12-27', title: 'A sleepy monster, a map you can see, and a calmer lobby', items: [
    'The monster can start the night asleep on the map. Pick how long it sleeps, from 30 seconds to 3 minutes. It wakes on time, or early if someone walks too close. While it sleeps it has only its normal sight and cannot use its powers.',
    'Night vision and heat vision start switched off now, for you and for the monster. Turn them on when you want them.',
    'Pulling out your map now shows your hands holding it, and you can read the sheet day or night.',
    'When you look at a helmet or goggles you already have, the game says so before you try to pick up another.',
    'Holding a button to do something now shows a clear bar that fills as you hold. The red X only shows when you slide your thumb up to cancel.',
    'The character tabs are split into your person, which stays the same, and each loadout. In a lobby the people who joined are the main view, the settings lock, and a settings button opens a read-only panel. Leaving the lobby unlocks them again.',
    'The countdown uses the same lettering as the rest of the game.'
  ]},
  {id: '2026-12-26a', date: '2026-12-26', title: 'Loadouts, a lobby, and a better phone', items: [
    'Your person and your gear are separate now. Keep up to four named loadouts, make a new one for winter or for a hunt, and pick which one to wear before the night starts.',
    'Changes on the character screen are yours to try on until you press Save. Leaving with unsaved changes asks first, and replacing your person or loadout asks before it happens.',
    'Setting up a game is private until you press Create lobby. In the lobby everyone picks a loadout, and Start the night counts down 5, 4, 3, 2, 1 so nobody is caught out.',
    'Weather is set right in the main game setup, not hidden away in Advanced options. Quick build is in the three-dot menu.',
    'The phone shows a simple compass direction and your zone number. The chat button is now a phone handset.',
    'Every ladder on the water tower and hunting stands can be climbed: press Use at the foot or top, go up or down, and step off at the end. It no longer pulls you back down or drops you mid-climb.',
    'The end-of-night map can be zoomed, moved and tapped on phones, and its X marks stay the size of real ink and blood on the paper. Walking around a tree no longer drags you back into it, and loose ends of bridges sit flush with the bank.',
    'Heat vision shows people more clearly, bare feet leave warm footprints for a short time, and rain in night vision looks like rain instead of snow.'
  ]},
  {id: '2026-12-25d', date: '2026-12-25', title: 'The map in your hands', items: [
    'Picking up a map now puts it in your empty hands, ready to open with Use. With your hands full it goes on your belt; Belt takes it out.',
    'A map left open in rain or snow gets wet and the ink runs until you can hardly read it. Step inside or by a fire and it dries again.'
  ]},
  {id: '2026-12-25c', date: '2026-12-25', title: 'What you start with, and winter', items: [
    'The host no longer chooses whether you get your gun or not. Only "No guns" is a rule; otherwise you start with what you picked.',
    'The host can also give everybody one basic thing instead: a torch, a flashlight, a flare gun, or nothing.',
    'The end of the night is dark like the rest of the game now. Only the map has the old paper look.',
    'Winter: fire keeps you warm, running and jumping warm you up, and standing still is what makes you cold. A torch you start with is already lit. Quick build now lives in the three-dot menu of the character screen.',
    'Freezing shows frost coming in at the edges of your sight, not blood. Cold and small hurts like a twisted ankle no longer put red in your view.',
    'People who freeze sink down quietly: no wound, no blood, no scream. Someone getting cold shivers instead of crying out.'
  ]},
  {id: '2026-12-25b', date: '2026-12-25', title: 'What you pick and carry', items: [
    'Your clothes are in one place: pick your shirt, scroll down, and pick what you put over it.',
    'Only guns are power items. Pick a gun and something else for your hands, and which of the two you would rather start with. Where guns are not allowed you start with the other one; a hunt starts with your gun.',
    'The map and the heat decoy ride on the belt and never take a hand.',
    'Warmth points are gone: how warm you are comes from your clothes. There is a new giant coat that keeps you very warm in winter and holds some of your heat in.',
    'Pick what sits on your belt: something for when you need it, and something to pull out.',
    'The Gatling gun has its own row: off, very rare, rare, often or always.'
  ]},
  {id: '2026-12-25zr', date: '2026-12-25', title: 'You can hear each other', items: [
    'Voices are much louder and clearer, and everybody is about equally loud, whatever microphone they have.',
    'While somebody near you talks, the wind and the music step back a little.',
    'Settings, Audio: sliders for everything, voices, game sounds, the woods and the music. 100% is normal, and one button puts them all back.',
  ]},
  {id: '2026-12-24zs', date: '2026-12-24', title: 'Summer or winter', items: [
    'Choose summer or winter when you set up a game. Winter has snow, bare trees and frozen ponds.',
    'Everyone leaves tracks in the snow. So do you.',
    'In winter the cold gets into you. In summer you are always warm.',
    'Nothing tells you how cold you are: watch your breath, your hands and the frost.',
    'Inside, out of the wind, you stop getting colder. Any fire warms you up, even a torch. A bigger one does it faster.',
    'Moving keeps the cold off, and jumping on the spot wins a little back.',
    'New: Warmth. Warm clothes, a heavier body and points in it keep you going longer. Enough of all three and you need no fire.'
  ]},
  {id: '2026-12-24zt', date: '2026-12-24', title: 'Make your own fire', items: [
    'New on the belt: a fire kit, good for three fires. You choose when to use it: take it off your belt (Belt) with a stick in your other hand, and hold Pick up. The stick is broken in half and laid, the flint is struck on the steel, and the fire catches. More sticks keep it burning.',
    'The monster sees a new fire from far away and comes to look. Light one and be somewhere else.',
    'Step into a fire and you burn. Lie down and roll to put it out.',
    'Making a fire can have a key, a controller button or a touch button of its own: Settings, Controls.'
  ]},
  {id: '2026-12-24zm', date: '2026-12-24', title: 'The map', items: [
    'A map of the area to carry: set out with one (Customize), or find one in a house, a cabin, a car or a camp. Use opens it and folds it again.',
    'It has everything of the night that stays in its place: the tasks, the ways out, the fires, where you set out. What is done is struck through. It never shows where you are: find that out from what stands around you.',
    'Your phone says which square you are in, like H7. Every map has the same squares: letters along the top, numbers down the side. Alone in the woods you can take it out too.',
    'The end of a night is the same sheet: black ink on worn old paper, the way everybody went, and an X on a blood stain where somebody died.'
  ]},
  {id: '2026-12-24zg', date: '2026-12-24', title: 'Your controls, your way', items: [
    'On a controller, one button goes from standing to crouching to crawling and back up. One press, one step.',
    'Settings, Controls: put anything on any key, mouse button, wheel turn or controller button. Everything takes two. Keys you had changed before are still yours.',
    'Pick a key that is taken and the game asks: trade places, or use it for both. One arrow puts a row back, one button puts everything back.',
    'Mouse, controller and touch each have their own look speed now, with up and down, aiming, flip, and hold or tap for run, crouch and aim.',
    'One key does many jobs, like picking up, helping and climbing. Open "Jobs" to see them all, and give any of them a key of its own.',
    'You can always stop aiming: press Run or Cancel. Opening a menu, falling or being grabbed stops it too, and nothing goes off.',
    'New to set: lie down at once, ask a teammate, torch lower, talk on a controller, which stick walks, dead zones, trigger point and vibration.',
    'On a touch screen, tap one button in the editor to change only its size. New extra buttons: lie down, ask, drop your light, and the monster\'s map.',
    'When a new touch button comes up, or somebody asks you for something, it finds a free place and covers nothing.',
    'The first window with the controls is short now, and its buttons are always in view.',
    'The keys for your phone and for talking are in Controls now, with all the others. With an open microphone, the talk key mutes you.'
  ]},
  {id: '2026-12-24zk', date: '2026-12-24', title: 'Your phone, your way', items: [
    'Play sideways and it stays sideways: through the sunset, dying, the results, the lobby and the next night, and next time too. Turn your phone upright and it remembers that instead. Settings, Display has the choice.',
    'Touch buttons no longer land on each other: whatever you switch on finds its own free place, at every size, upright and sideways, left- and right-handed. The words on the screen keep clear of them too.',
    'The pick up button no longer jumps onto its neighbour when there is something to take.',
    'Move your buttons: upright and sideways each keep their own places, for people and for the monster, and one never lands on another.',
    'New, if you want it: the More button. Pick up to four calm buttons (goggles, view, drop, chat...) and tap once to see them. Settings, Controls, Touch.',
    'Every key and controller button is picked in Settings, Controls, the talk and phone keys too, and every controller button can be changed now. A taken one trades places and tells you.',
    'No chat or voice button over the opening film or the end of a night.'
  ]},
  {id: '2026-12-24zj', date: '2026-12-24', title: 'Play it with anything', items: [
    'Every screen works with a controller, or with only a keyboard. A frame shows where you are, and the buttons you need stand at the bottom of the screen.',
    'Write names, game codes and messages with a controller: a small keyboard comes up.',
    'With a controller you write messages on the keys of your phone in the night, and you can walk and look around while it is out. The ready-made messages are gone.',
    'No mouse? The arrow keys look around, / uses what is in your hands and the right Shift aims.',
    'One account plays one night at a time: start on another device and this one tells you, with a button to take the night back.'
  ]},
  {id: '2026-12-24zh', date: '2026-12-24', title: 'Armed at last', items: [
    'A Gatling gun lies somewhere in the woods on some nights. Six spinning barrels, a hundred rounds, and the monster is terrified of it.',
    'New weapons to find or to start with: a hunting knife, a bat, a machete and a spear. The spear flies best.',
    'Flare guns: three shots, very bright, high over the trees. The monster sees them too.',
    'Hand flares burn red for a minute: carry one, drop it or throw it.',
    'Men and women now have different stats. A woman is slower and less strong, but gives off far less body heat, so a monster that sees heat finds her much later.',
    'Every building has something in it now, on tables, shelves, beds and floors. Set to A lot, houses are full of things and there is more out in the forest.',
    'Heat goggles, an old helmet, gloves and boots, and a heat decoy: three legs and a tall column of foil you pull up yourself.',
    'It matters where you hit. A shot in the head does far more, to people and to the monster. Legs and arms hardly take any life, but they bleed.',
    'While a gun is loaded, one trigger aims and the other one shoots. Only when it is empty do you throw it or hit with it.',
    'A rifle is carried across the body and no longer cuts through arms or legs.'
  ]},
  {id: '2026-12-24zi', date: '2026-12-24', title: 'Watch your step', items: [
    'The difficulties mean something now. On Brutal it comes straight for you as soon as it knows where you are, and goes from one of you to the next. On Easy it takes its time.',
    'Running downhill you get faster and faster. When your arms fly out and the view rocks, slow down, or you go head over heels.',
    'Running along the side of a hill is where you can turn an ankle, but only with poor footing. Uphill is just slower.',
    'People trip much less often, and with points in footing almost never. Whoever does trip falls flat on their face instead of flying through the air.',
    'Rain stays out of rooms, cars and silos. Where the monster broke a roof open, it pours in.',
    'Voices are louder close by, fade with distance and carry twice as far.',
    'The map at the end can be moved, and brought closer with two fingers or the wheel.',
    'With bots filling the empty places, nobody can join in the middle of a game. The public game stays open.',
    'Nobody walks on the spot in the cutscenes any more.',
    'Deer and other animals no longer glow or shimmer, and let you come much closer before they run.'
  ]},
  {id: '2026-12-24ze', date: '2026-12-24', title: 'The fallen', items: [
    'Bodies are real things now: you step up on them and over them, one that is struck moves and bleeds, and if you run into one you can trip.',
    'Name tags on the chest are much bigger, so you can read them from a few steps away.',
    'To read a tag you go down on one knee and take it in your hand. Move, or do anything else, and you get up and let go of it.',
    'You can look at the tag of anybody dead, however they lie. If the body was torn apart, the steel tag lies near by: look for a glint in the grass.'
  ]},
  {id: '2026-12-24zf', date: '2026-12-24', title: 'Nowhere to hide', items: [
    'No place is out of the monster\'s reach any more: it climbs barns, cabins and silos to get you, and when one way fails it tries another.',
    'If it gets up on a silo, the roof caves in and everybody on it goes down with it.',
    'It no longer hangs about at the edge of the trees when it can see you. Guns and pain still keep it off for a while.'
  ]},
  {id: '2026-12-24zd', date: '2026-12-24', title: 'Dressed to be seen', items: [
    'The map after a night is simpler: the ways people went and an X where somebody died. No monster, nobody who lived, nothing to press. Pick a name in the list to light up their way.',
    'Your person looks as good on the main menu, the character screen and profiles as in the woods: no hands or legs through coats and cloaks, however you turn them.',
    'The page with more games looks like the other pages now.'
  ]},
  {id: '2026-12-24zo', date: '2026-12-24', title: 'Seen again', items: [
    'The public game never keeps you dead: in every mode you are back after a few seconds, for as long as it goes on. You can come in almost until the end.',
    'Two people who join at the same moment no longer share one body, where one of them moved the other.',
    'Whoever left the public game can go straight back in.',
    'On the monster\'s radar, circles that overlap are one shape with one outline. Somebody running inside it does not show until they come out.',
    'The chat box is empty again as soon as you send or close it.',
    'Nobody sits on a bench the wrong way round any more, or sits down through its backrest. Benches by a trail face the trail.',
    'What is on your belt and your back is no longer written in the corner of the screen. Settings can bring it back: Show what is on your belt.',
    'The circle that shows where a shotgun scatters is there only while you aim.',
    'The monster no longer leaps aside the moment you aim or shoot at it. It can still run.',
    'Water moves the way water does: small waves and rings round whoever walks or swims in it, instead of deep holes and waves taller than a house.',
    'Playing with others, nobody turns invisible any more when they carry a gun on their back.',
    'You no longer lie down by yourself after a jump or when the next night starts.',
    'Coming back after you died, you no longer walk off by yourself, and a worn controller stick does not walk you.',
    'Nobody freezes to death any more. The cold comes back with a real winter.',
    'The map at the end of the night shows the ground again instead of black.'
  ]},
  {id: '2026-12-24za', date: '2026-12-24', title: 'Down on the floor', items: [
    'Beside a teammate it now simply says Follow or Unfollow. On a phone the button lights up, and you can touch the word too. On a controller or keyboard you hold the button.',
    'If they carry a light you want, a short press asks for it.',
    'Crawling: knees and hands stay on top of the ground, and you crawl out over a doorstep without getting stuck.',
    'The loose boards in barns lie flat on the floor and no longer stick out of the walls.'
  ]},
  {id: '2026-12-24w', date: '2026-12-24', title: 'Just you and the woods', items: [
    'While you play, nothing about the game stands on your screen any more. Forgot what to do? Pause: it says what this night is about.',
    'The monster keeps all its tools, and a red arrow shows it where a hit came from.',
    'If the monster outlives the hunt, you see it get away.'
  ]},
  {id: '2026-12-24v', date: '2026-12-24', title: 'Who is who', items: [
    'Names show by themselves over people close to you, on a line of their own. What you can do with them stands under the name, not at the bottom of the screen.',
    'A name never lies over a face or another name, and never gives away somebody who hides, or who stands in the dark or behind a wall. Settings, Game: When close, When you look, Always or Off.',
    'Everybody wears a name tag on the chest and a steel tag round the neck.',
    'Nobody is told who died any more. Hold Use at a body to read the tag, then press once to tell the others.',
    'Somebody was knocked down? Hold Use beside them to help them up.'
  ]},
  {id: '2026-12-24t', date: '2026-12-24', title: 'Over the fence', items: [
    'Fences follow the ground, and you can climb over them with Jump. Leap over one at a sprint and it can go wrong.',
    'A roof caves in under the monster when it stands on it, and only then.',
    'Lying down, crawling or crouched, people turn hand by hand instead of spinning on the spot.',
    'Fixed: now and then a friend\'s game stopped right at the start of an online night.'
  ]},
  {id: '2026-12-24u', date: '2026-12-24', title: 'Mind your feet', items: [
    'Running along or down a steep slope can twist your ankle, send you sliding or throw you flat on your face. Walk it, or put points in footing. Uphill you are just slower.',
    'Every point in stamina shows now: with the most you run about twice as long as with the least.',
    'The monster breaks a wall or a chair only when it really hits it, not before it gets there.',
    'It no longer swings to and fro in front of doors and holes. It comes straight through.'
  ]},
  {id: '2026-12-24x', date: '2026-12-24', title: 'Look up', items: [
    'Nothing on the screen points the way any more. Flares burn bright red on the ground under a tall column of smoke.',
    'Every task has a lamp and a column of blue smoke over it. Deep among the trees you see little of it: find open ground, or climb.',
    'What you are after is said for a few seconds, then the screen is yours.'
  ]},
  {id: '2026-12-24q', date: '2026-12-24', title: 'Set it up your way', items: [
    'Setting up a game is easier to read: every part is its own card that says what you chose. On a phone, tap one to open it.',
    'Custom amounts of things: always there as the last choice, set in a pop-up, and never forgotten when you pick another one.',
    'No monster, one, two or three of them. And it never sleeps longer than half the night.'
  ]},
  {id: '2026-12-24s', date: '2026-12-24', title: 'For every age', items: [
    'When you first open the game it asks one thing: are you 18 or older?',
    'Under 18 there is no chat, no voice and no messages, rude words stay hidden, and there is less blood and gore.',
    'Parents can set the game up for their child, with a code of their own: at the start, or in Settings, Account.',
    'Prefer less blood yourself? There is a switch in Settings, Accessibility.'
  ]},
  {id: '2026-12-24p', date: '2026-12-24', title: 'Watch who you hit', items: [
    'Fixed: on many phones the map at the end of a night froze the whole page. Play again and Leave answer at once now, while the map is still being drawn.',
    'Keep hurting your own people when it clearly is no accident, and they turn on you and beat you down. One stray blow or shot is forgiven, and so is a lot more while the monster is close.',
    'Hitting with a gun is a real strike with the butt, both hands on it. Nothing you swing goes through your own head any more.',
    'Click LanTHANZero on the main menu to see more games: Ballpit.Party and VisualSuffering.Party.'
  ]},
  {id: '2026-12-24o', date: '2026-12-24', title: 'Hits land right', items: [
    'Fixed: a teammate you hit could freeze, warp around or vanish. Now they back off, away from you.',
    'Night vision has no bright spot at all: you see everything evenly, and your own lamp only shows to a monster that sees heat and light.',
    'Fixed: the view could creep up into a black sky after you were away for a moment.'
  ]},
  {id: '2026-12-24n', date: '2026-12-24', title: 'Pick your night', items: [
    'Escape: choose how far away the flares are, from near to the very edge of the woods.',
    'Storm and rain are two different nights now: rain falls soft and steady, a storm has close lightning, thunder and gusts that drive the rain sideways.',
    'Rain looks like water: fine drops that catch your light and vanish in the dark, splashes on the ground, on heads and shoulders, drips off leaves, roofs and people. No more white lines.',
    'Settings, Accessibility: soft lightning, a slow glow in place of the flash.'
  ]},
  {id: '2026-12-24m', date: '2026-12-24', title: 'Chairs fly', items: [
    'The monster knocks the bottom of a silo\'s stairs down, and you come down with them if you stand there. No way up any more, for people.',
    'It leaps for what is left and comes up after you.',
    'It picks up chairs, tables, benches and hay bales, clubs with them and throws them. They come apart on whatever they hit.'
  ]},
  {id: '2026-12-24l', date: '2026-12-24', title: 'Aim for the dot', items: [
    'The dot stays in the middle of the screen, for people and for the monster. Attack while you walk toward the camera and you turn around and hit what is under the dot.',
    'Throws and loaded leaps come down on the dot too. If the dot goes faint, that spot is too far or something is in the way.',
    'Changed your mind while holding a throw, a leap or a smash? Slide your thumb up and let go, press Tab, or press B on a controller, and nothing happens.'
  ]},
  {id: '2026-12-24k', date: '2026-12-24', title: 'Nobody vanishes', items: [
    'Fixed: people the monster grabbed or killed could disappear on other players\' screens, and watching them showed only black.',
    'Night vision has no white spot in the middle any more.',
    'Goggles go on and off: Q, their own button on a touch screen, or a tap of the head button on a controller. They are off once you are dead.'
  ]},
  {id: '2026-12-24j', date: '2026-12-24', title: 'Nothing on wheels is safe', items: [
    'The monster takes old pickups apart: the tailgate, the bumper, the front wings, and the cab caves in.',
    'Tractors lose their exhaust and their mudguards.'
  ]},
  {id: '2026-12-24i', date: '2026-12-24', title: 'Cars take a beating', items: [
    'The monster tears the doors off old cars, and they land where they fly.',
    'Both fists, a thrown boulder or its own weight cave the roof in. If you were standing on it, you go down with it.'
  ]},
  {id: '2026-12-24h', date: '2026-12-24', title: 'Through the wall', items: [
    'The monster comes through walls. A run takes it through the boards of a barn or a farmhouse; the logs of a cabin take a real beating. The hole stays, for everybody.',
    'It gets into every building now. It stoops through a barn door and tears the frame out of a cabin.',
    'Tables and beds in barns and cabins break as well.'
  ]},
  {id: '2026-12-24g', date: '2026-12-24', title: 'It breaks things', items: [
    'The monster breaks what is in its way: tables, beds, chairs, fences, benches, outhouses, lampposts, wagons. They come apart into real pieces and stay where they fall.',
    'It runs straight through a fence. Bigger things take a few blows, both fists, or a boulder.',
    'Up on a hunting stand or an outhouse roof? It brings the whole thing down with you on it.'
  ]},
  {id: '2026-12-24f', date: '2026-12-24', title: 'The farmhouse', items: [
    'Old farmhouses stand in the woods: a porch, a front room with a fireplace, a bedroom and a kitchen, with real furniture in them.',
    'Go in by the front or the back, or climb through a window with no glass in it. Sit down, look on the tables, crawl under the bed.',
    'The monster fits through the doors. It bends down to do it.'
  ]},
  {id: '2026-12-24e', date: '2026-12-24', title: 'Old farms', items: [
    'Tall grain silos stand by the barns. Climb the stairs that wind round the outside, or get in through the rusted hole.',
    'There may be something worth having at the top. The monster takes the stairs too.',
    'A broken-down tractor you can sit on, old pickups and hay wagons. Hide under the pickups and wagons.',
    'Straw bales look like straw.'
  ]},
  {id: '2026-12-24d', date: '2026-12-24', title: 'Better guns and tools', items: [
    'The shotgun, revolver, axe, crowbar, pitchfork, flashlight and torch all have new, detailed models.',
    'Worn steel, oiled walnut, rust and scratches. Look at them up close by firelight.'
  ]},
  {id: '2026-12-24c', date: '2026-12-24', title: 'Sticks and stones', items: [
    'No two sticks are alike: pine, oak and birch, thick and thin, straight and crooked.',
    'Every small stone and every stick you see on the ground can be picked up: look at it and press Use.',
    'Breaking off a branch: take hold where you stand, pull, and it bends, springs back and snaps. A stump stays on the tree.',
    'The monster can pick up and throw anything lying about, not only the heavy things.',
    'Rocks no longer lie across a bridge.'
  ]},
  {id: '2026-12-24b', date: '2026-12-24', title: 'A real car, a real tent, and places to hide', items: [
    'The old cars are cars now: rust over old paint, seats, a wheel, a door hanging open. Shoot or throw through the windows.',
    'The tent is cloth on poles. Run into it and it caves in and takes you down with it. The monster walks it flat.',
    'Crawl into a tent at the front and lie low. A tent that only caved in can be put up again: hold Use.',
    'Hide under more: beds, tables, benches and picnic tables. You need to lie down, and there has to be room.',
    'Cabins have an outhouse and a wood pile, and some a well; barns have hay and a paddock. The outhouse is open: go in, sit down.',
    'Lying down, your head and feet no longer go through walls and things, and you no longer see the inside of your own coat.',
    'What covers you really hides you: the monster cannot see through boards, walls or a tent. It can still hear you.'
  ]},
  {id: '2026-12-24', date: '2026-12-24', title: 'Setting up a game, and Quick build', items: [
    'Setting up a game is all buttons with pictures now: lands, modes, weather, things to find. No more arrows.',
    'Customize shows your person and the sliders first. One button, Quick build, makes a whole person at once.',
    'Build a simple one: six short questions with pictures, and there is your person. Fast is really fast, quiet is really quiet.',
    'The dice are in there too. Ready-made people are gone, so nobody looks and plays just like somebody else.',
    'Your friends\' names are gold now, wherever you meet other people. To add somebody, tap their name: it is in their profile.',
    'Hair goes with the body: no buzz cuts for women, nothing really long for men.',
    'Fixed: friends could not join a Last man standing game of two people.'
  ]},
  {id: '2026-12-23r', date: '2026-12-23', title: 'Moving and carrying feel real', items: [
    'Guns are carried low and loose, walking and running, and only come up when you aim. What you carry has weight: it swings, lags and settles.',
    'What hangs at your side is no longer held up for you to see, and the screen does not count your bullets. Remember them.',
    'Ammunition only fills a gun you have. Nobody carries spare bullets.',
    'Arms, legs, hands and necks no longer snap or flip between movements, for people and for the monster.',
    'Run into a tree and you hit your head: you reel, everything swims and blurs for a few seconds. Do it again while dizzy and you go down.',
    'Run into a low branch and it puts you on your back. Duck, or walk.',
    'A new shotgun, held the way one is held, with the butt in the shoulder when you aim.',
    'The posts that hold up a barn, and beds, tables, stoves and hay are solid now.',
    'Someone the monster throws goes where it looks.'
  ]},
  {id: '2026-12-23q', date: '2026-12-23', title: 'Aiming the monster, and more life in the woods', items: [
    'Walk the monster toward the screen or off to a side and its blows land in front of it. The dot goes there too.',
    'Deer and foxes come nearer now and then, to hunters and to the monster.'
  ]},
  {id: '2026-12-23p', date: '2026-12-23', title: 'Rejoining, bodies and ammunition', items: [
    'Coming back to a night leaves everyone who has fallen lying exactly where they were, and cut limbs where they dropped.',
    'A body torn in two no longer grows a spare hand.',
    'A revolver takes 6 rounds and a shotgun 2, and you carry no more than that. Found ammunition goes into your gun.',
    'While you watch others you see their name and nothing else. Someone lying still could be anyone, alive or not: the monster\'s map no longer tells.',
    'Watching the others, you no longer see through tents, walls, trunks or bushes to them.'
  ]},
  {id: '2026-12-23o', date: '2026-12-23', title: 'The big furry monster is back', items: [
    'The monster looks the way it used to again: huge, with thick fur.'
  ]},
  {id: '2026-12-23n', date: '2026-12-23', title: 'Real faces, your own hands, and the end of the night', items: [
    'People have real faces now. Everyone has their own, and it shows fear and pain, blinks, looks at you and moves when they talk.',
    'Hair and beards grow strand by strand.',
    'You see your own hands. Fingers close round your axe, your torch or a rock, and a big tool is held with both.',
    'When the night is over, a map shows where everyone ended up.',
    'Tap a name to fly down there, look around, and see how it went for them.',
    'You can do that with your past nights too, from your history.',
    'Look down and you see your own body, not the inside of your collar.'
  ]},
  {id: '2026-12-23m', date: '2026-12-23', title: 'Weather you can count on', items: [
    'Pick rain, a storm or fog and it is there from the first second to the last.',
    'Changing weather starts as anything and may turn half way through. Most nights bring rain, fog or a storm.',
    'Fog is real fog now: past a few trees there is nothing. The monster sees less in it too.',
    'After you die you see your own body clearly, without the blur and the swaying.',
    'With its sight on, only the eyes of the monster glow now, not its claws.',
    'Fixed: in Hunt the monster, a teammate who had followed you could stand still for the rest of the night.',
    'You stand somewhere else in the line every night.',
    'The same chat message again and again stays unsent.'
  ]},
  {id: '2026-12-23l', date: '2026-12-23', title: 'Your phone and your computer, each their own way', items: [
    'Fixed: signing in on a phone after playing with a controller left the phone with nothing that worked. Touch always works now.',
    'Each device keeps its own controls, screen, sound and pick-up notes. Your name, your person and how you play come along.',
    'Your stats always count from an average person, so you can see at a glance which choice is better.',
    'Only your own stats are shown, without numbers for guns, lights and bandages.',
    'Jumping takes energy. Tired legs jump low, and nobody jumps while panting.',
    'At the end of a night the monster walks off past the camera, not through it.'
  ]},
  {id: '2026-12-23j', date: '2026-12-23', title: 'Every mode has its own rules', items: [
    'Each mode asks for what fits it: how many objectives, how long the hunt is, or nothing at all. No more time limit everywhere.',
    'The monster has its own part of game setup: who plays it, how strong it is, when it wakes and if it sees heat.',
    'Choose how many buildings, weapons, bullets, medical things and lights are in the woods.',
    'The public game always goes on: a new mode, land and weather about every 15 minutes.',
    'Tap an open game and you are straight in. The code screen only shows when a code is needed.',
    'Farmland is real farmland, with corn, orchards, pasture and barns.',
    'Ammo that does not fit in your pouch stays on the ground.'
  ]},
  {id: '2026-12-23i', date: '2026-12-23', title: 'Setting up a game sideways', items: [
    'On a phone held sideways, every choice for your game is in reach. Nothing covers anything.',
    'Start, Advanced options and Saved setups stay in view while you scroll through the choices.',
    'Short people reach the rope over the rapids, and the view stays steady when you fall off a log.'
  ]},
  {id: '2026-12-23h', date: '2026-12-23', title: 'If it looks open, it is open', items: [
    'Walk through the holes in the barn walls. The monster is too big for them, so they are a good way out.',
    'Doorways no longer catch you at the sides. You can use the whole doorway of a cabin or a barn.'
  ]},
  {id: '2026-12-23g', date: '2026-12-23', title: 'Bridges, logs and ways across', items: [
    'Bridges fit their river and hold you. Some are old or broken, and you can see it before you step on.',
    'Cross a river on a fallen log. Walk and you keep your balance. Run and you may fall in.',
    'Ropes over rapids, dry gullies, and dead trees two people can push over to make a bridge.',
    'Heavy monsters break thin logs and old bridges.',
    'If the host leaves, the game goes on with a new host, and you always see who hosts.',
    'At a campfire you can fill your torch even when a friend stands closer to it.',
    'Teammates no longer get held up at things on the ground, fires and river banks.'
  ]},
  {id: '2026-12-23e', date: '2026-12-23', title: 'Rain, storms and darker nights', items: [
    'The night has weather now: rain, storms, fog, wind and clouds that come and go. Everyone in a game has the same sky.',
    'Rain stays outside. Get under a roof to keep dry, but some old roofs leak.',
    'Use it. Rain and wind cover your steps, fog hides you, and a storm slowly puts out a torch.',
    'Nights are darker. A torch or flashlight is your little circle of safety, until the moon breaks through.',
    'Sometimes the whole forest goes still. Every sound carries further then.',
    'The monster sees the night in red, and warm things glow in it. Bright lights blind it.',
    'Pick the weather in the Advanced options when you set up a game.'
  ]},
  {id: '2026-12-23d', date: '2026-12-23', title: 'Make a person who is really yours', items: [
    'Height now runs over two feet, from very short to very tall. Tall people see over the grass, short people hide in it.',
    'New: Build and Wits. Together with height they change how strong, fast, quiet and sharp your person is.',
    'Points keep it fair: being great at one thing costs you something else.',
    'Ready-made people to start from, or roll the dice.',
    'Clothes fit every body, from the thinnest to the heaviest.',
    'No notifications while you play. Invites wait until you pause or the night ends.'
  ]},
  {id: '2026-12-23c', date: '2026-12-23', title: 'Faster voice chat', items: [
    'Voices arrive sooner, close to a phone call. No more long wait after somebody speaks.',
    'Your microphone is only on when you talk, and for a few seconds after.',
    'Changed voices work from your very first word.',
    'Wild animals are easier on phones.'
  ]},
  {id: '2026-12-23b', date: '2026-12-23', title: 'The woods are alive', items: [
    'Wild animals: deer, foxes, rabbits, a raccoon, an owl, birds, bats, fish, frogs and fireflies.',
    'They hear you coming and run. If you see animals bolt, something scared them.',
    'The monster can mistake an animal for a person. It sees their heat and hears them move.',
    'The woods go quiet when the monster is close.'
  ]},
  {id: '2026-12-23', date: '2026-12-23', title: 'New ways to play, and gear that matters', items: [
    'Game modes: Classic, Survive the night, Hunt, Escape and Objectives. Open woods is always on, so you can drop in any time.',
    'What you wear counts. Coats, ponchos, cloaks, vests, scarves and helmets change how warm, quiet, safe and easy to spot you are.',
    'Things to find and carry: first-aid kits, tourniquets, ammunition and a decoy that gives off heat like a person.',
    'Watch your numbers change as you change your person. Nothing on the Customize page jumps around any more.',
    'New clothes: real boots, coats that hang and scarves that wrap.',
    'AI hunters cross rivers, logs and footbridges without getting stuck.'
  ]},
  {id: '2026-12-22f', date: '2026-12-22', title: 'Tap to talk', items: [
    'You can now tap once to start talking and tap again to stop. Choose Hold, Tap or Open mic in Settings, Voice and chat.',
    'The mic button shows when you are talking. Nothing else pops up on your screen.',
    'Open your phone and you see your character take it out, in third person too. With both hands full, your axe hangs at your belt meanwhile.',
    'The dead do not chat, and the chat never says who is dead. You find that out in the woods.'
  ]},
  {id: '2026-12-22e', date: '2026-12-22', title: 'Messages wait on your phone', items: [
    'A new message shows as a number on your chat button. Open the phone to read it.',
    'Want to see messages as they come in? Turn on "Show new messages during a night" in Settings, Voice and chat.',
    'The phone goes to your free hand, so what you carry stays put.',
    'You now see when something can be picked up. You can turn it off in Settings.',
    'No more names popping up when people talk at night. If you can hear them, you can hear them.',
    'The night is live: nothing pauses it, not even the menu or playing alone.',
    'The back button asks before you leave.'
  ]},
  {id: '2026-12-22d', date: '2026-12-22', title: 'A clearer start', items: [
    'The night now opens with what you have to do, and who the monster is right under it.',
    'The lobby, pause screen and results say who the monster is in a word or two.'
  ]},
  {id: '2026-12-22c', date: '2026-12-22', title: 'An old phone in your hand', items: [
    'Text chat in a night is now a worn old phone your character holds up. Walk with it, run with it: the game never stops, and it shakes when you do.',
    'A new message lifts the phone into view for a moment. On a phone or tablet it stays clear of your buttons.',
    'Careful: its screen is a small light, and the monster can see it. Your friends can see you holding it too.',
    'Messages from friends come in on the same phone during a night.',
    'The monster never chats or talks, and it cannot read or hear the hunters. It roars, and that is all.',
    'Everyone is told who the monster is.'
  ]},
  {id: '2026-12-22b', date: '2026-12-22', title: 'Talk in the woods, and no more freezes', items: [
    'Voice chat that sounds like the woods: people fade with distance, sound muffled through walls and echo inside. Keep your own voice, or use a default male or female one.',
    'Text chat in every game, gone when the game ends. Message your friends privately; only the two of you can read it.',
    'Phone numbers, emails and addresses are blocked automatically. Mute, block or report anyone with one tap on their name.',
    'Under 18? You still play with everyone and message friends; voice and chat with strangers stay off.',
    'No more random freezes: a hiccup in one part of the game can no longer stop the whole screen, and the end of the night never gets stuck.',
    'The monster heals slowly now, so a team that keeps up the pressure can finish it. Dodge sideways at the right moment and its claw only grazes you.',
    'Keys, mouse and controller no longer go dead after typing a game code or leaving the pause screen.',
    'If the host\'s phone locks, someone else takes over the night instead of everyone freezing.',
    'Lose your connection and your character simply stands still until you are back: no AI plays for you. Leave the game and it drops where it stands.'
  ]},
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
