// One entry per game: drives the home page, landing pages, sitemap and structured data.
export const GAMES = [
  {
    slug: 'hypergrid', name: 'HYPERGRID', kind: 'multiplayer', badge: 'MULTIPLAYER', color: '#ffffff', number: '001',
    tag: 'ULTIMATE TIC TAC TOE', heading: ['ULTIMATE', 'TIC TAC TOE'], players: '2 players',
    card: 'Ultimate Tic Tac Toe • 9 boards • Strategic gameplay',
    blurb: '9 boards • Strategic gameplay • Real-time multiplayer',
    title: 'Ultimate Tic Tac Toe Online - Play With Friends | HyperGrid',
    description: 'Play Ultimate Tic Tac Toe online with a friend. Nine boards, one winner, and every move decides where your opponent plays next. Free, no sign-up.',
    genre: ['Strategy', 'Board game'],
    how: [
      'Create a room and send the six-character code to a friend.',
      'Win a small board by getting three in a row on it.',
      'The cell you pick decides which small board your opponent must play on next.',
      'Win three small boards in a row to win the game.'
    ],
    faq: [
      ['What happens if I am sent to a finished board?', 'If that board was won, its winner chooses where the next move goes. If it was tied, the next player picks any open board.'],
      ['Can other people watch?', 'Yes. Up to six people can join as players, and anyone after that joins as a spectator.']
    ]
  },
  {
    slug: 'hyperpoly', name: 'HYPERPOLY', kind: 'multiplayer', badge: 'NEW', color: '#4caf50', number: '002',
    tag: 'PROPERTY TRADING', heading: ['PROPERTY', 'TRADING GAME'], players: '1-4 players',
    card: 'Property trading • Auctions and trades • 1-4 players • Smart bots',
    blurb: '40 spaces • Auctions • Trades • Houses and hotels • 2-4 seats, bots welcome',
    title: 'HyperPoly - Property Trading Board Game Online, Free',
    description: 'Buy streets, run auctions, trade and build hotels in a free online property trading board game. Play friends in a private room or take on smart bots.',
    genre: ['Board game', 'Strategy'],
    how: [
      'Roll the dice and move around the 40-space board. Passing GO pays $200.',
      'Buy the property you land on, or let it go to auction where everyone can bid.',
      'Own every street of one color to double the rent, then build houses and a hotel.',
      'Offer trades, mortgage in a pinch, and be the last player standing or the richest when the rounds run out.'
    ],
    faq: [
      ['Can I play HyperPoly alone?', 'Yes. Pick VS BOTS and play against one to three bots right in your browser. They buy, bid, trade and build on their own.'],
      ['How long does a game take?', 'Quick games last 20 rounds. The host can choose 40 rounds, or play until only one player is left.'],
      ['What if somebody leaves?', 'A bot takes over that seat so the game can go on. The player gets the seat back by reopening the room in the same tab.']
    ]
  },
  {
    slug: 'hypermafia', name: 'HYPERMAFIA', kind: 'multiplayer', badge: 'MULTIPLAYER', color: '#e74c3c', number: '003',
    tag: 'SOCIAL DEDUCTION', heading: ['SOCIAL', 'DEDUCTION GAME'], players: '1-12 players',
    card: 'Social Deduction • 4-12 players • Bots that reason • Night & Day phases',
    blurb: '4–12 players • Mafia vs Villagers • Bots that remember votes • Night & Day phases',
    title: 'Play Mafia Online With Friends or Bots | HyperMafia',
    description: 'Free online Mafia for 4 to 12 players. Detective, Doctor and Villagers against the Mafia, with live chat, voting and bots that argue back. No download.',
    genre: ['Social deduction', 'Party game'],
    how: [
      'Everyone gets a secret role: Mafia, Detective, Doctor or Villager.',
      'At night the Mafia picks a victim, the Doctor protects someone and the Detective checks one player.',
      'By day, talk it over in chat. Bots remember who voted for whom and will call it out.',
      'Vote out a suspect. The village wins when all Mafia are gone; the Mafia wins when they match the rest.'
    ],
    faq: [
      ['How many people do I need?', 'Four seats must be filled, and bots can take any of them, so you can even play alone.'],
      ['Do the bots cheat?', 'No. Each bot only uses the public chat, votes and revealed roles, plus the information its own role is allowed to have.']
    ]
  },
  {
    slug: 'hypernames', name: 'HYPERNAMES', kind: 'multiplayer', badge: 'MULTIPLAYER', color: '#3498db', number: '004',
    tag: 'WORD DEDUCTION', heading: ['SECRET WORDS', 'CLUE GAME'], players: '1-8 players',
    card: 'Word clues • AI Spymaster • Two teams • 1-8 players',
    blurb: '5×5 grid • AI Spymaster • One-word clues • 1-8 players',
    title: 'HyperNames - Word Clue Party Game With AI Spymaster',
    description: 'A free word clue game for two teams. One-word clues link secret words on a 5x5 grid. Play online with friends, or alone with an AI spymaster.',
    genre: ['Word game', 'Party game'],
    how: [
      'Two teams race to find their own secret words on a 5×5 grid.',
      'The spymaster sees the key and gives a one-word clue plus a number.',
      'Guessers pick words that fit the clue, with one extra guess allowed.',
      'Hit a wrong word and your turn ends. Hit the assassin and your team loses.'
    ],
    faq: [
      ['Can I play on my own?', 'Yes. Guess from AI clues, give the clues yourself to an AI guesser, or watch two AI teams play.'],
      ['Which jobs does the AI fill?', 'Any that nobody took. If your team has no spymaster, the AI gives the clues.']
    ]
  },
  {
    slug: 'hyperblocks', name: 'HYPERBLOCKS', kind: 'puzzle', badge: 'TRENDING', color: '#ffb020', number: '005',
    tag: 'BLOCK PUZZLE', heading: ['BLOCK', 'PUZZLE'], players: '1 player',
    card: 'Block puzzle • 8×8 grid • Combos • Endless',
    title: 'HyperBlocks - Free Block Puzzle Game Online',
    description: 'Drag blocks onto an 8x8 grid, fill rows and columns, and chain combos for a high score. A free block puzzle that runs in your browser.',
    genre: ['Puzzle', 'Casual'],
    how: ['Drag any of the three pieces onto the 8×8 grid.', 'Fill a whole row or column to clear it.', 'Clear lines on consecutive turns to build a combo multiplier.', 'The game ends when none of your pieces fit.'],
    faq: [['Is there a time limit?', 'No. Take as long as you like over every piece.'], ['Is my best score saved?', 'Yes, on this device. The board is saved too, so you can close the tab and carry on later.']]
  },
  {
    slug: 'hyperarrows', name: 'HYPERARROWS', kind: 'puzzle', badge: 'TRENDING', color: '#b388ff', number: '006',
    tag: 'ARROW ESCAPE', heading: ['ARROW', 'ESCAPE'], players: '1 player',
    card: 'Arrow escape • Endless levels • One wrong tap costs a life',
    title: 'HyperArrows - Arrow Escape Puzzle, Play Free Online',
    description: 'Tap arrows in the right order so each one slides off the board without hitting another. Endless solvable levels, free in your browser.',
    genre: ['Puzzle', 'Logic'],
    how: ['Tap an arrow to send it off the board in the direction it points.', 'It only escapes if nothing is in its way.', 'A blocked arrow costs you one of three lives.', 'Clear every arrow to reach the next, bigger level.'],
    faq: [['Can a level be impossible?', 'No. Levels are built backwards from an empty board, so there is always an order that works.'], ['Is my level saved?', 'Yes, your progress stays on this device.']]
  },
  {
    slug: 'hypersort', name: 'HYPERSORT', kind: 'puzzle', badge: 'TRENDING', color: '#26c6da', number: '007',
    tag: 'LIQUID SORT', heading: ['LIQUID', 'SORT PUZZLE'], players: '1 player',
    card: 'Color sort • Pour and match • Endless levels • Undo and hints',
    title: 'HyperSort - Water Color Sort Puzzle, Free Online',
    description: 'Pour colored liquid between tubes until every tube holds a single color. Free color sort puzzle with undo, hints and endless solvable levels.',
    genre: ['Puzzle', 'Casual'],
    how: ['Tap a tube to pick it up, then tap another to pour.', 'You can only pour onto the same color or into an empty tube.', 'Each tube holds four units.', 'Finish when every tube is a single color.'],
    faq: [['What if I get stuck?', 'Undo as many moves as you like, or ask for a hint to see the next good pour.'], ['Are all levels solvable?', 'Yes. Every level is solved by the computer before you see it.']]
  },
  {
    slug: 'hypermahjong', name: 'HYPERMAHJONG', kind: 'puzzle', badge: 'TRENDING', color: '#66e08a', number: '008',
    tag: 'TILE MATCHING', heading: ['MAHJONG', 'SOLITAIRE'], players: '1 player',
    card: 'Mahjong solitaire • 3 layouts • Always solvable deals',
    title: 'HyperMahjong - Free Mahjong Solitaire Online',
    description: 'Classic mahjong solitaire with large readable tiles. Match free pairs to clear three layouts, with hints, undo and shuffle. Free, no download.',
    genre: ['Puzzle', 'Solitaire'],
    how: ['Match two identical tiles to remove them.', 'A tile is free when nothing lies on top of it and its left or right side is open.', 'Use a hint, undo or shuffle when you run out of pairs.', 'Clear every tile to win.'],
    faq: [['Can every deal be won?', 'Yes. Tiles are dealt by playing the board backwards, so at least one full solution exists.'], ['Which layouts are there?', 'Gate with 60 tiles, Pyramid with 88 and the classic Turtle with 144.']]
  }
]
export const gameBySlug = (slug) => GAMES.find((g) => g.slug === slug)
