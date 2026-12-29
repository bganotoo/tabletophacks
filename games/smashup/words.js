/** The words pair names are built from. names.js holds the templates.
 *
 *  Every entry is a space-separated list of single words:
 *    pre    front of a blend: "Ninja" + "saurs"
 *    suf    back of a blend; lower case, plural, starts with a consonant
 *    adj    before another faction's noun: "Stealthy Raptors"
 *    noun   plural; who or what the faction is
 *    thing  singular; something it uses: "Shuriken Raptors"
 *    verb   what it does: "Sneak & Stomp"
 *
 *  Any word can meet any other faction, teens and real cultures included, so
 *  keep them free of double meanings and insults. */
export const WORDS = {
  // ── Base game ──────────────────────────────────────────────────────────
  'aliens': { pre: 'Astro Cosmo Xeno', suf: 'martians saucers', adj: 'Cosmic Orbital Unidentified', noun: 'Aliens Martians Invaders', thing: 'Saucer Space Raygun', verb: 'Beam Invade' },
  'dinosaurs': { pre: 'Dino Jura Rex', suf: 'saurs raptors dactyls', adj: 'Jurassic Prehistoric Extinct', noun: 'Dinosaurs Raptors Fossils', thing: 'Fossil Raptor Dino', verb: 'Stomp Chomp Roar' },
  'ninjas': { pre: 'Ninja Shadow Stealth', suf: 'ninjas shinobi', adj: 'Stealthy Silent Hidden', noun: 'Ninjas Shadows Shinobi', thing: 'Shuriken Shadow Smoke', verb: 'Sneak Vanish' },
  'pirates': { pre: 'Pirate Bucca Corsa', suf: 'pirates beards neers', adj: 'Swashbuckling Seafaring Salty', noun: 'Pirates Buccaneers Corsairs', thing: 'Cannon Cutlass Treasure', verb: 'Plunder Sail' },
  'robots': { pre: 'Robo Mecha Auto', suf: 'bots droids', adj: 'Robotic Automated Steel', noun: 'Robots Droids Machines', thing: 'Robot Circuit Laser', verb: 'Compute Zap' },
  'tricksters': { pre: 'Trick Lepre Gremlin', suf: 'gremlins gnomes', adj: 'Tricky Mischievous Lucky', noun: 'Tricksters Gremlins Leprechauns', thing: 'Prank Clover Trap', verb: 'Trick Prank' },
  'wizards': { pre: 'Wizard Spell Hexa', suf: 'wizards mancers', adj: 'Arcane Enchanted Mystic', noun: 'Wizards Sorcerers Spells', thing: 'Wand Spell Potion', verb: 'Conjure Hex' },
  'zombies': { pre: 'Zombie Zom Necro', suf: 'zombies ghouls', adj: 'Undead Shambling Rotten', noun: 'Zombies Ghouls Corpses', thing: 'Zombie Brain Grave', verb: 'Shamble Moan' },

  // ── Awesome Level 9000 ─────────────────────────────────────────────────
  'bear-cavalry': { pre: 'Bear Grizzly Ursa', suf: 'bears grizzlies', adj: 'Grizzly Mounted Growling', noun: 'Bears Grizzlies Cavalry', thing: 'Bear Paw Honey', verb: 'Maul Charge' },
  'ghosts': { pre: 'Ghost Wisp Phanto', suf: 'ghosts phantoms', adj: 'Ghostly Haunted Spectral', noun: 'Ghosts Phantoms Spirits', thing: 'Ghost Phantom Seance', verb: 'Haunt Fade' },
  'killer-plants': { pre: 'Flora Venus Thorn', suf: 'vines sprouts weeds', adj: 'Leafy Carnivorous Overgrown', noun: 'Vines Weeds Sprouts', thing: 'Vine Thorn Jungle', verb: 'Sprout Strangle' },
  'steampunks': { pre: 'Steam Clocko Gear', suf: 'punks gears', adj: 'Clockwork Brass Steaming', noun: 'Steampunks Gears Tinkerers', thing: 'Steam Gear Zeppelin', verb: 'Tinker Crank' },

  // ── Cthulhu ────────────────────────────────────────────────────────────
  'elder-things': { pre: 'Elder Eldri Void', suf: 'things tentacles', adj: 'Eldritch Ancient Unspeakable', noun: 'Elders Horrors Tentacles', thing: 'Tentacle Void Abyss', verb: 'Loom Writhe' },
  'innsmouth': { pre: 'Fish Murk Deep', suf: 'fish gills', adj: 'Fishy Scaly Murky', noun: 'Fishfolk Locals Gills', thing: 'Fish Harbor Swamp', verb: 'Lurk Gurgle' },
  'minions-of-cthulhu': { pre: 'Cthulhu Cult Doom', suf: 'cultists thulhus', adj: 'Maddening Cultish Doomed', noun: 'Cultists Minions Fanatics', thing: 'Cult Doom Ritual', verb: 'Chant Summon' },
  'miskatonic': { pre: 'Prof Schola Biblio', suf: 'scholars profs', adj: 'Scholarly Tenured Studious', noun: 'Scholars Professors Librarians', thing: 'Library Campus Textbook', verb: 'Study Research' },

  // ── Science Fiction Double Feature ─────────────────────────────────────
  'cyborg-apes': { pre: 'Cyber Kong Gorilla', suf: 'kongs gorillas', adj: 'Bionic Cybernetic Bananas', noun: 'Gorillas Cyborgs Kongs', thing: 'Banana Cyborg Turbo', verb: 'Swing Pound' },
  'shapeshifters': { pre: 'Morph Shifty Mimic', suf: 'morphs shifters mimics', adj: 'Shifty Counterfeit Borrowed', noun: 'Shapeshifters Mimics Copycats', thing: 'Clone Disguise Copycat', verb: 'Morph Copy' },
  'super-spies': { pre: 'Spy Crypto Agent', suf: 'spies moles', adj: 'Covert Classified Undercover', noun: 'Spies Agents Moles', thing: 'Spy Gadget Martini', verb: 'Spy Decode' },
  'time-travelers': { pre: 'Chrono Tempo Retro', suf: 'travelers timers', adj: 'Timeless Futuristic Overdue', noun: 'Travelers Paradoxes Eons', thing: 'Time Paradox Future', verb: 'Rewind Warp' },

  'geeks': { pre: 'Geek Nerdy Dice', suf: 'geeks nerds', adj: 'Geeky Nerdy Pedantic', noun: 'Geeks Nerds Gamers', thing: 'Dice Rulebook Basement', verb: 'Quibble Nerd' },
  'all-stars': { pre: 'Star Mega Ultra', suf: 'stars champs', adj: 'Stellar Legendary Famous', noun: 'Stars Legends Favorites', thing: 'Star Trophy Encore', verb: 'Shine Dazzle' },

  // ── Monster Smash ──────────────────────────────────────────────────────
  'giant-ants': { pre: 'Formi Hive Bug', suf: 'bugs crawlers', adj: 'Swarming Six-Legged Crawling', noun: 'Ants Drones Bugs', thing: 'Ant Hive Picnic', verb: 'Swarm March' },
  'mad-scientists': { pre: 'Franken Mad Techno', suf: 'steins scientists', adj: 'Mad Electrified Experimental', noun: 'Scientists Experiments Monsters', thing: 'Lab Lightning Beaker', verb: 'Cackle Experiment' },
  'vampires': { pre: 'Vampi Drac Fang', suf: 'vamps fangs draculas', adj: 'Nocturnal Pale Fanged', noun: 'Vampires Fangs Counts', thing: 'Coffin Vampire Midnight', verb: 'Brood Drain' },
  'werewolves': { pre: 'Were Wolf Lupo', suf: 'wolves howlers', adj: 'Moonlit Howling Feral', noun: 'Werewolves Wolves Howlers', thing: 'Moon Wolf Claw', verb: 'Howl Prowl' },

  // ── Pretty Pretty Smash Up ─────────────────────────────────────────────
  'fairies': { pre: 'Fairy Pixie Glitter', suf: 'fairies pixies sprites', adj: 'Glittery Fluttering Sparkling', noun: 'Fairies Pixies Sprites', thing: 'Pixie Glitter Fairy', verb: 'Flutter Glitter' },
  'kitty-cats': { pre: 'Kitty Meow Whisker', suf: 'cats kitties', adj: 'Purring Fluffy Aloof', noun: 'Cats Kittens Whiskers', thing: 'Kitty Yarn Catnip', verb: 'Purr Pounce' },
  'mythic-horses': { pre: 'Unico Pega Pony', suf: 'corns ponies', adj: 'Galloping Winged Prancing', noun: 'Unicorns Ponies Pegasi', thing: 'Unicorn Rainbow Pony', verb: 'Gallop Prance' },
  'princesses': { pre: 'Princess Tiara Royal', suf: 'princesses queens', adj: 'Royal Regal Charming', noun: 'Princesses Royals Tiaras', thing: 'Castle Tiara Slipper', verb: 'Curtsy Reign' },

  // ── Munchkin ───────────────────────────────────────────────────────────
  'clerics': { pre: 'Holy Pious Bless', suf: 'clerics priests', adj: 'Holy Blessed Righteous', noun: 'Clerics Priests Healers', thing: 'Prayer Halo Miracle', verb: 'Bless Smite' },
  'dwarves': { pre: 'Dwarf Beard Axe', suf: 'dwarves delvers', adj: 'Bearded Stout Greedy', noun: 'Dwarves Miners Delvers', thing: 'Beard Axe Anvil', verb: 'Dig Hoard' },
  'elves': { pre: 'Elf Sylva Wood', suf: 'bows leaves', adj: 'Elven Graceful Haughty', noun: 'Elves Archers Bows', thing: 'Elf Arrow Forest', verb: 'Aim Frolic' },
  'halflings': { pre: 'Half Hobble Snack', suf: 'halflings feet', adj: 'Hungry Barefoot Pint-Sized', noun: 'Halflings Snackers Burglars', thing: 'Snack Pie Burrow', verb: 'Snack Nap' },
  'mages': { pre: 'Mage Mysti Rune', suf: 'mages runes', adj: 'Magical Runic Fizzling', noun: 'Mages Runes Familiars', thing: 'Mana Rune Fireball', verb: 'Cast Fizzle' },
  'orcs': { pre: 'Orc Grunt Brute', suf: 'brutes grunts', adj: 'Brutish Angry Shouting', noun: 'Orcs Brutes Grunts', thing: 'Orc Club Warpaint', verb: 'Smash Grunt' },
  'thieves': { pre: 'Thief Klepto Loot', suf: 'thieves bandits', adj: 'Thieving Sneaky Crooked', noun: 'Thieves Bandits Crooks', thing: 'Heist Loot Lockpick', verb: 'Steal Swindle' },
  'warriors': { pre: 'War Battle Blade', suf: 'warriors blades', adj: 'Battle-Ready Armored Fearless', noun: 'Warriors Fighters Blades', thing: 'Sword Battle Shield', verb: 'Fight Slay' },

  // ── It's Your Fault! ───────────────────────────────────────────────────
  'dragons': { pre: 'Draco Dragon Wyrm', suf: 'dragons drakes', adj: 'Fiery Scorched Fire-Breathing', noun: 'Dragons Drakes Wyrms', thing: 'Dragon Flame Hoard', verb: 'Scorch Soar' },
  'mythic-greeks': { pre: 'Olympi Hero Zeus', suf: 'titans spartans', adj: 'Mythic Olympian Heroic', noun: 'Olympians Titans Spartans', thing: 'Olympus Toga Oracle', verb: 'Feast Quest' },
  'sharks': { pre: 'Shark Mega Jaw', suf: 'sharks jaws fins', adj: 'Toothy Circling Hungry', noun: 'Sharks Jaws Fins', thing: 'Shark Fin Chum', verb: 'Circle Chomp' },
  'superheroes': { pre: 'Super Hero Cape', suf: 'heroes capes', adj: 'Super Caped Heroic', noun: 'Superheroes Capes Sidekicks', thing: 'Cape Hero Spandex', verb: 'Rescue Pose' },
  'tornados': { pre: 'Nado Cyclo Storm', suf: 'nados cyclones storms', adj: 'Stormy Whirling Windswept', noun: 'Tornados Cyclones Twisters', thing: 'Storm Tornado Thunder', verb: 'Whirl Spin' },

  // ── Cease and Desist ───────────────────────────────────────────────────
  'astroknights': { pre: 'Astro Plasma Saber', suf: 'knights sabers', adj: 'Galactic Glowing Interstellar', noun: 'Astroknights Sabers Padawans', thing: 'Saber Galaxy Plasma', verb: 'Duel Meditate' },
  'changerbots': { pre: 'Convert Changer Truck', suf: 'changers mechs', adj: 'Convertible Transforming Folding', noun: 'Changerbots Mechs Converters', thing: 'Engine Truck Chrome', verb: 'Transform Convert' },
  'ignobles': { pre: 'Throne Raven Winter', suf: 'nobles lords', adj: 'Treacherous Scheming Ignoble', noun: 'Nobles Schemers Traitors', thing: 'Throne Dagger Betrayal', verb: 'Scheme Betray' },
  'star-roamers': { pre: 'Star Warp Quasar', suf: 'roamers treks', adj: 'Starbound Bold Expendable', noun: 'Roamers Starships Redshirts', thing: 'Starship Warp Phaser', verb: 'Roam Explore' },

  // ── What Were We Thinking? ─────────────────────────────────────────────
  'explorers': { pre: 'Explor Jungle Relic', suf: 'seekers raiders', adj: 'Lost Uncharted Intrepid', noun: 'Explorers Raiders Seekers', thing: 'Temple Compass Relic', verb: 'Explore Discover' },
  'grannies': { pre: 'Granny Gramma Knit', suf: 'grannies nanas', adj: 'Knitted Cozy Elderly', noun: 'Grannies Nanas Knitters', thing: 'Knitting Bingo Cookie', verb: 'Knit Scold' },
  'rock-stars': { pre: 'Rock Metal Amp', suf: 'rockers rockstars', adj: 'Amplified Rocking Loud', noun: 'Rockers Headbangers Roadies', thing: 'Guitar Rock Encore', verb: 'Rock Shred' },
  'teddy-bears': { pre: 'Teddy Cuddle Plush', suf: 'teddies cuddlers', adj: 'Cuddly Stuffed Plush', noun: 'Teddies Cuddlers Plushies', thing: 'Teddy Pillow Nap', verb: 'Snuggle Hug' },

  // ── Big in Japan ───────────────────────────────────────────────────────
  'itty-critters': { pre: 'Pocket Critter Itty', suf: 'critters mons', adj: 'Itty-Bitty Collectible Tiny', noun: 'Critters Pets Collectibles', thing: 'Pocket Critter Capsule', verb: 'Catch Evolve' },
  'kaiju': { pre: 'Kaiju Zilla Giga', suf: 'zillas kaiju', adj: 'Colossal City-Crushing Radioactive', noun: 'Kaiju Colossi Behemoths', thing: 'Kaiju Skyscraper Atomic', verb: 'Trample Crush' },
  'magical-girls': { pre: 'Magi Sparkle Ribbon', suf: 'sparkles charms', adj: 'Sparkly Magical Twinkling', noun: 'Sparkles Guardians Charms', thing: 'Ribbon Sparkle Moonbeam', verb: 'Twirl Sparkle' },
  'mega-troopers': { pre: 'Mega Zordo Trooper', suf: 'troopers rangers', adj: 'Mega Color-Coded Morphing', noun: 'Troopers Rangers Megabots', thing: 'Zord Helmet Mega', verb: 'Assemble Morph' },

  // ── That '70s Expansion ────────────────────────────────────────────────
  'disco-dancers': { pre: 'Disco Boogie Funk', suf: 'dancers groovers', adj: 'Groovy Funky Boogying', noun: 'Dancers Groovers Boogiers', thing: 'Disco Boogie Funk', verb: 'Boogie Groove' },
  'kung-fu-fighters': { pre: 'Karate Fist Dojo', suf: 'fighters fists kickers', adj: 'High-Kicking Disciplined Lightning', noun: 'Fighters Fists Masters', thing: 'Dojo Nunchuck Karate', verb: 'Kick Chop' },
  'truckers': { pre: 'Trucker Diesel Convoy', suf: 'truckers haulers', adj: 'Long-Haul Honking Diesel', noun: 'Truckers Haulers Convoys', thing: 'Diesel Highway Convoy', verb: 'Haul Honk' },
  'vigilantes': { pre: 'Vigil Justice Noir', suf: 'vigilantes brooders', adj: 'Gritty Lawless Vengeful', noun: 'Vigilantes Avengers Loners', thing: 'Alley Justice Rooftop', verb: 'Avenge Patrol' },

  // ── Oops, You Did It Again ─────────────────────────────────────────────
  'ancient-egyptians': { pre: 'Pharaoh Pyra Sphinx', suf: 'pharaohs mummies', adj: 'Mummified Entombed Golden', noun: 'Pharaohs Mummies Sphinxes', thing: 'Pyramid Mummy Scarab', verb: 'Embalm Bury' },
  'cowboys': { pre: 'Cow Yeehaw Rodeo', suf: 'cowboys slingers', adj: 'Rootin’-Tootin’ Western Dusty', noun: 'Cowboys Gunslingers Outlaws', thing: 'Rodeo Lasso Saloon', verb: 'Lasso Yeehaw' },
  'samurai': { pre: 'Samurai Kata Ronin', suf: 'samurai ronin', adj: 'Honorable Masterless Noble', noun: 'Samurai Ronin Katanas', thing: 'Katana Honor Shogun', verb: 'Bow Slice' },
  'vikings': { pre: 'Viking Norse Thor', suf: 'vikings berserkers', adj: 'Norse Horned Raiding', noun: 'Vikings Berserkers Raiders', thing: 'Longship Viking Valhalla', verb: 'Pillage Raid' },

  // ── World Tour ─────────────────────────────────────────────────────────
  'luchadors': { pre: 'Lucha Masko Slam', suf: 'luchadors slammers', adj: 'Masked High-Flying Flamboyant', noun: 'Luchadors Wrestlers Masks', thing: 'Mask Lucha Piledriver', verb: 'Slam Grapple' },
  'mounties': { pre: 'Mountie Maple Moose', suf: 'mounties moose', adj: 'Polite Canadian Frosty', noun: 'Mounties Moose Lumberjacks', thing: 'Maple Moose Hockey', verb: 'Apologize Patrol' },
  'musketeers': { pre: 'Musket Rapier Plume', suf: 'musketeers fencers', adj: 'Dashing Gallant Feathered', noun: 'Musketeers Fencers Swordsmen', thing: 'Musket Rapier Feather', verb: 'Fence Parry' },
  'sumo-wrestlers': { pre: 'Sumo Dohyo Rumble', suf: 'sumos wrestlers', adj: 'Heavyweight Immovable Mighty', noun: 'Sumos Wrestlers Heavyweights', thing: 'Sumo Dohyo Heavyweight', verb: 'Shove Wrestle' },
  'penguins': { pre: 'Pengu Waddle Tux', suf: 'penguins waddlers', adj: 'Waddling Antarctic Tuxedoed', noun: 'Penguins Waddlers Tuxedos', thing: 'Penguin Iceberg Tuxedo', verb: 'Waddle Slide' },
  'anansi-tales': { pre: 'Spider Web Story', suf: 'spiders weavers', adj: 'Clever Woven Eight-Legged', noun: 'Spiders Weavers Webs', thing: 'Web Story Spider', verb: 'Weave Outwit' },
  'ancient-incas': { pre: 'Inca Llama Condor', suf: 'llamas condors', adj: 'Andean Mountaintop Sunlit', noun: 'Condors Llamas Mountains', thing: 'Condor Summit Llama', verb: 'Climb Build' },
  'grimms-fairy-tales': { pre: 'Grimm Fable Bramble', suf: 'tales fables', adj: 'Grim Cautionary Storybook', noun: 'Fables Woodcutters Stepsisters', thing: 'Gingerbread Fable Bramble', verb: 'Huff Puff' },
  'polynesian-voyagers': { pre: 'Wave Tide Voyage', suf: 'waves voyagers', adj: 'Voyaging Wayfinding Oceanic', noun: 'Voyagers Navigators Canoes', thing: 'Ocean Canoe Island', verb: 'Voyage Navigate' },
  'russian-fairy-tales': { pre: 'Baba Fire Frost', suf: 'yagas firebirds', adj: 'Wintry Chicken-Legged Snowbound', noun: 'Firebirds Witches Huntsmen', thing: 'Firebird Samovar Winter', verb: 'Bargain Bewitch' },

  // ── Marvel ─────────────────────────────────────────────────────────────
  'avengers': { pre: 'Thunder Iron Mighty', suf: 'vengers hulks', adj: 'Mighty Assembled Invincible', noun: 'Avengers Hulks Thunderers', thing: 'Hammer Gamma Iron', verb: 'Assemble Hammer' },
  'hydra': { pre: 'Hydra Serpent Viper', suf: 'hydras vipers', adj: 'Many-Headed Sinister Regrowing', noun: 'Hydras Vipers Henchmen', thing: 'Hydra Viper Bunker', verb: 'Infiltrate Regrow' },
  'kree': { pre: 'Kree Impera Nova', suf: 'novas captains', adj: 'Imperial Galactic Blue', noun: 'Conquerors Captains Accusers', thing: 'Empire Nova Galaxy', verb: 'Conquer Accuse' },
  'masters-of-evil': { pre: 'Evil Malevo Villain', suf: 'villains masters', adj: 'Evil Wicked Diabolical', noun: 'Villains Masterminds Baddies', thing: 'Villain Lair Monologue', verb: 'Plot Gloat' },
  'shield': { pre: 'Shield Heli Secret', suf: 'shields badges', adj: 'Shielded Top-Secret Redacted', noun: 'Agents Shields Operatives', thing: 'Shield Helicarrier Badge', verb: 'Defend Redact' },
  'sinister-six': { pre: 'Sinister Goblin Octo', suf: 'fiends villains', adj: 'Sinister Nefarious Six-Armed', noun: 'Fiends Rogues Foes', thing: 'Vulture Goblin Sinister', verb: 'Menace Scheme' },
  'spider-verse': { pre: 'Spidey Arachno Web', suf: 'spideys webs', adj: 'Web-Slinging Amazing Neighborly', noun: 'Spideys Webslingers Wallcrawlers', thing: 'Web Spidey Multiverse', verb: 'Swing Quip' },
  'ultimates': { pre: 'Ultima Panther Ultra', suf: 'panthers marvels', adj: 'Ultimate Unstoppable Cosmic', noun: 'Ultimates Marvels Panthers', thing: 'Marvel Panther Cosmos', verb: 'Soar Ascend' },

  'goblins': { pre: 'Goblin Gob Hob', suf: 'goblins gobs', adj: 'Reckless Grubby Giggling', noun: 'Goblins Hobgoblins Gamblers', thing: 'Goblin Coin Dynamite', verb: 'Gamble Giggle' },
  'knights': { pre: 'Knight Camelot Grail', suf: 'knights lancers', adj: 'Chivalrous Valiant Shining', noun: 'Knights Squires Lancers', thing: 'Grail Lance Camelot', verb: 'Joust Quest' },

  // ── Disney ─────────────────────────────────────────────────────────────
  'aladdin': { pre: 'Genie Carpet Wish', suf: 'genies djinns', adj: 'Wishful Street-Smart Desert', noun: 'Genies Sultans Wishes', thing: 'Lamp Genie Carpet', verb: 'Wish Soar' },
  'beauty-and-the-beast': { pre: 'Beast Rose Belle', suf: 'beasts roses', adj: 'Beastly Enchanted Cursed', noun: 'Beasts Teapots Candlesticks', thing: 'Rose Teapot Ballroom', verb: 'Waltz Brood' },
  'big-hero-6': { pre: 'Micro Hero Balloon', suf: 'heroes medics', adj: 'Inflatable Huggable Inventive', noun: 'Inventors Microbots Heroes', thing: 'Balloon Microbot Gadget', verb: 'Invent Inflate' },
  'frozen': { pre: 'Frost Snow Ice', suf: 'snowmen flakes', adj: 'Frozen Icy Chilly', noun: 'Snowmen Snowflakes Icicles', thing: 'Snow Ice Blizzard', verb: 'Freeze Chill' },
  'mulan': { pre: 'Legion Honor Cricket', suf: 'crickets recruits', adj: 'Disguised Dutiful Brave', noun: 'Recruits Ancestors Crickets', thing: 'Cricket Rocket Avalanche', verb: 'March Train' },
  'the-lion-king': { pre: 'Lion Safari Mane', suf: 'lions manes', adj: 'Roaring Proud Carefree', noun: 'Lions Hyenas Warthogs', thing: 'Lion Pride Safari', verb: 'Roar Reign' },
  'nightmare-before-christmas': { pre: 'Pumpkin Night Hallow', suf: 'pumpkins mares', adj: 'Nightmarish Festive Ghoulish', noun: 'Nightmares Pumpkins Carolers', thing: 'Pumpkin Halloween Sleigh', verb: 'Scare Carol' },
  'wreck-it-ralph': { pre: 'Wreck Arcade Pixel', suf: 'wreckers racers', adj: 'Pixelated Glitchy Wrecked', noun: 'Wreckers Glitches Racers', thing: 'Arcade Pixel Joystick', verb: 'Wreck Glitch' },

  // ── 10th Anniversary and Sheep ─────────────────────────────────────────
  'mermaids': { pre: 'Mermaid Aqua Siren', suf: 'mermaids sirens', adj: 'Aquatic Singing Sunken', noun: 'Mermaids Sirens Pearls', thing: 'Coral Siren Seashell', verb: 'Sing Splash' },
  'sheep': { pre: 'Sheep Woolly Lamb', suf: 'sheep lambs', adj: 'Woolly Sheepish Grazing', noun: 'Sheep Lambs Flocks', thing: 'Wool Sheep Pasture', verb: 'Graze Bleat' },
  'skeletons': { pre: 'Skele Bone Skull', suf: 'skeletons skulls', adj: 'Bony Skeletal Rattling', noun: 'Skeletons Skulls Bones', thing: 'Bone Skull Crypt', verb: 'Rattle Clatter' },
  'world-champs': { pre: 'Champ Victo Trophy', suf: 'champs winners', adj: 'Victorious Undefeated Gold-Medal', noun: 'Champs Winners Medalists', thing: 'Trophy Medal Podium', verb: 'Win Train' },

  // ── Excellent Movies, Dudes! ───────────────────────────────────────────
  'action-heroes': { pre: 'Action Ammo Turbo', suf: 'commandos mavericks', adj: 'Explosive Action-Packed Grizzled', noun: 'Commandos Stuntmen Mavericks', thing: 'Action Bazooka Explosion', verb: 'Explode Quip' },
  'backtimers': { pre: 'Retro Flux Back', suf: 'timers skaters', adj: 'Retro Time-Warped Outdated', noun: 'Backtimers Skaters Inventors', thing: 'Hoverboard Plutonium Clocktower', verb: 'Rewind Skate' },
  'extramorphs': { pre: 'Xeno Extra Acid', suf: 'morphs hatchlings', adj: 'Slimy Hatching Acidic', noun: 'Extramorphs Hatchlings Stalkers', thing: 'Egg Acid Airlock', verb: 'Hatch Hiss' },
  'wraithrustlers': { pre: 'Wraith Ecto Slime', suf: 'rustlers busters', adj: 'Slimed Paranormal Ectoplasmic', noun: 'Wraithrustlers Wraiths Trappers', thing: 'Slime Proton Wraith', verb: 'Zap Trap' },

  'teens': { pre: 'Teen Angsty Emo', suf: 'teens slackers', adj: 'Teenage Moody Grounded', noun: 'Teens Slackers Skaters', thing: 'Homework Locker Detention', verb: 'Slouch Sulk' },

  // ── Half the Battle and after ──────────────────────────────────────────
  'geckos': { pre: 'Gecko Pizza Sewer', suf: 'geckos lizards', adj: 'Adolescent Pizza-Loving Radical', noun: 'Geckos Lizards Skateboards', thing: 'Pizza Sewer Gecko', verb: 'Skate Cowabunga' },
  'gi-gerald': { pre: 'Camo Tank Gerald', suf: 'soldiers geralds', adj: 'Camouflaged Enlisted Tactical', noun: 'Soldiers Geralds Sergeants', thing: 'Camo Tank Bootcamp', verb: 'Salute March' },
  'pearl': { pre: 'Glam Pearl Neon', suf: 'glams popstars', adj: 'Glamorous Outrageous Neon', noun: 'Popstars Idols Holograms', thing: 'Glam Neon Hologram', verb: 'Glam Jam' },
  'rulers-of-the-cosmos': { pre: 'Barbar Cosmo Muscle', suf: 'barbarians rulers', adj: 'Muscular Cosmic Powerful', noun: 'Barbarians Rulers Muscles', thing: 'Muscle Cosmos Powersword', verb: 'Flex Rule' },
  'slashers': { pre: 'Slash Chainsaw Scream', suf: 'slashers screams', adj: 'Masked Menacing Unkillable', noun: 'Slashers Stalkers Screams', thing: 'Chainsaw Slasher Machete', verb: 'Slash Lurk' },
  'clowns': { pre: 'Clown Circus Honk', suf: 'clowns jesters', adj: 'Clownish Juggling Red-Nosed', noun: 'Clowns Jesters Jugglers', thing: 'Clown Circus Balloon', verb: 'Juggle Honk' },
};

/** Names the templates would never find, for particular pairs. Keys as pairKey. */
export const SPECIALS = {
  'aliens+pirates': 'Space Oddsea',
  'aliens+zombies': 'Plan Nine',
  'dinosaurs+pirates': 'Pieces of Ate',
  'dinosaurs+robots': 'Rex Machina',
  'dinosaurs+tricksters': 'Leprechaunosaurs',
  'dinosaurs+wizards': 'Tyrannosaurus Hex',
  'pirates+robots': 'Arrrduinos',
  'pirates+wizards': 'Sea Spell',
  'tricksters+wizards': 'Hocus Bogus',
  'tricksters+zombies': 'Trick or Eat',
  'bear-cavalry+pirates': 'Buccanbears',
  'bear-cavalry+ninjas': 'Pawshadows',
  'mad-scientists+zombies': 'Reanimators',
  'cyborg-apes+robots': 'Apebots',
  'elder-things+kitty-cats': 'Cathulhu',
  'kitty-cats+minions-of-cthulhu': 'Cathulhu',
  'kitty-cats+pirates': 'Purrates',
  'kitty-cats+werewolves': 'Cats & Dogs',
  'kitty-cats+the-lion-king': 'Mane Characters',
  'knights+mythic-horses': 'Knightmares',
  'mages+wizards': 'Staff Meeting',
  'pirates+thieves': 'Yo Ho Heist',
  'sharks+tornados': 'Finstorm',
  'pirates+sharks': 'Sharrrks',
  'rock-stars+zombies': 'Undead Heads',
  'grannies+rock-stars': 'Hip Replacement',
  'disco-dancers+zombies': 'Stayin’ Undead',
  'ancient-egyptians+zombies': 'Yummy Mummies',
  'luchadors+sumo-wrestlers': 'Bodyslammers',
  'penguins+super-spies': 'License to Chill',
  'frozen+penguins': 'Cold Feet',
  'sheep+werewolves': 'Baa Moon',
  'ninjas+sheep': 'Ramjutsu',
  'pirates+vikings': 'Longbeards',
  'samurai+sheep': 'Lamburai',
};
