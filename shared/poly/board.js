// The 40 spaces, with the classic price and rent table.
// rents: [base, 1 house, 2, 3, 4, hotel]
const street = (name, color, price, houseCost, rents) => ({ type: 'street', name, color, price, houseCost, rents })
const rail = (name) => ({ type: 'rail', name, price: 200 })
const utility = (name) => ({ type: 'utility', name, price: 150 })
const chance = { type: 'chance', name: 'Chance' }
const chest = { type: 'chest', name: 'Community Chest' }

const BOARD = [
  { type: 'go', name: 'GO' },
  street('Mediterranean Ave', 'brown', 60, 50, [2, 10, 30, 90, 160, 250]),
  chest,
  street('Baltic Ave', 'brown', 60, 50, [4, 20, 60, 180, 320, 450]),
  { type: 'tax', name: 'Income Tax', amount: 200 },
  rail('Reading Railroad'),
  street('Oriental Ave', 'lightblue', 100, 50, [6, 30, 90, 270, 400, 550]),
  chance,
  street('Vermont Ave', 'lightblue', 100, 50, [6, 30, 90, 270, 400, 550]),
  street('Connecticut Ave', 'lightblue', 120, 50, [8, 40, 100, 300, 450, 600]),
  { type: 'jail', name: 'Jail' },
  street('St. Charles Place', 'pink', 140, 100, [10, 50, 150, 450, 625, 750]),
  utility('Electric Company'),
  street('States Ave', 'pink', 140, 100, [10, 50, 150, 450, 625, 750]),
  street('Virginia Ave', 'pink', 160, 100, [12, 60, 180, 500, 700, 900]),
  rail('Pennsylvania Railroad'),
  street('St. James Place', 'orange', 180, 100, [14, 70, 200, 550, 750, 950]),
  chest,
  street('Tennessee Ave', 'orange', 180, 100, [14, 70, 200, 550, 750, 950]),
  street('New York Ave', 'orange', 200, 100, [16, 80, 220, 600, 800, 1000]),
  { type: 'parking', name: 'Free Parking' },
  street('Kentucky Ave', 'red', 220, 150, [18, 90, 250, 700, 875, 1050]),
  chance,
  street('Indiana Ave', 'red', 220, 150, [18, 90, 250, 700, 875, 1050]),
  street('Illinois Ave', 'red', 240, 150, [20, 100, 300, 750, 925, 1100]),
  rail('B&O Railroad'),
  street('Atlantic Ave', 'yellow', 260, 150, [22, 110, 330, 800, 975, 1150]),
  street('Ventnor Ave', 'yellow', 260, 150, [22, 110, 330, 800, 975, 1150]),
  utility('Water Works'),
  street('Marvin Gardens', 'yellow', 280, 150, [24, 120, 360, 850, 1025, 1200]),
  { type: 'gotojail', name: 'Go To Jail' },
  street('Pacific Ave', 'green', 300, 200, [26, 130, 390, 900, 1100, 1275]),
  street('N. Carolina Ave', 'green', 300, 200, [26, 130, 390, 900, 1100, 1275]),
  chest,
  street('Pennsylvania Ave', 'green', 320, 200, [28, 150, 450, 1000, 1200, 1400]),
  rail('Short Line'),
  chance,
  street('Park Place', 'darkblue', 350, 200, [35, 175, 500, 1100, 1300, 1500]),
  { type: 'tax', name: 'Luxury Tax', amount: 100 },
  street('Boardwalk', 'darkblue', 400, 200, [50, 200, 600, 1400, 1700, 2000])
]

const COLORS = {
  brown: '#a0673c', lightblue: '#7fd3f7', pink: '#e858a8', orange: '#ff9838',
  red: '#f0443e', yellow: '#ffe14a', green: '#2fb457', darkblue: '#3f6bff'
}
const SEAT_COLORS = ['#2196f3', '#f44336', '#4caf50', '#ff9800']

// position -> all positions in the same set
const GROUPS = {}
BOARD.forEach((tile, pos) => {
  if (!tile.price) return
  const key = tile.color || tile.type
  GROUPS[key] = GROUPS[key] || []
  GROUPS[key].push(pos)
})
const groupOf = (pos) => GROUPS[BOARD[pos].color || BOARD[pos].type]

const CHANCE = [
  { text: 'Advance to GO. Collect $200.', to: 0 },
  { text: 'Advance to Illinois Ave.', to: 24 },
  { text: 'Advance to St. Charles Place.', to: 11 },
  { text: 'Advance to the nearest utility. If owned, pay 10x the dice.', nearest: 'utility' },
  { text: 'Advance to the nearest railroad. If owned, pay double rent.', nearest: 'rail' },
  { text: 'Advance to the nearest railroad. If owned, pay double rent.', nearest: 'rail' },
  { text: 'The bank pays you a dividend of $50.', cash: 50 },
  { text: 'Get Out of Jail Free.', jailCard: true },
  { text: 'Go back 3 spaces.', back: 3 },
  { text: 'Go to jail. Do not pass GO.', jail: true },
  { text: 'General repairs: pay $25 per house and $100 per hotel.', repairs: [25, 100] },
  { text: 'Speeding fine. Pay $15.', cash: -15 },
  { text: 'Take a trip to Reading Railroad.', to: 5 },
  { text: 'Take a walk on the Boardwalk.', to: 39 },
  { text: 'You are elected chairman of the board. Pay each player $50.', each: -50 },
  { text: 'Your building loan matures. Collect $150.', cash: 150 }
]
const CHEST = [
  { text: 'Advance to GO. Collect $200.', to: 0 },
  { text: 'Bank error in your favor. Collect $200.', cash: 200 },
  { text: "Doctor's fees. Pay $50.", cash: -50 },
  { text: 'You sell some stock. Collect $50.', cash: 50 },
  { text: 'Get Out of Jail Free.', jailCard: true },
  { text: 'Go to jail. Do not pass GO.', jail: true },
  { text: 'Holiday fund matures. Collect $100.', cash: 100 },
  { text: 'Income tax refund. Collect $20.', cash: 20 },
  { text: 'It is your birthday. Collect $10 from every player.', each: 10 },
  { text: 'Life insurance matures. Collect $100.', cash: 100 },
  { text: 'Hospital fees. Pay $100.', cash: -100 },
  { text: 'School fees. Pay $50.', cash: -50 },
  { text: 'Consultancy fee. Collect $25.', cash: 25 },
  { text: 'Street repairs: pay $40 per house and $115 per hotel.', repairs: [40, 115] },
  { text: 'Second prize in a beauty contest. Collect $10.', cash: 10 },
  { text: 'You inherit $100.', cash: 100 }
]

module.exports = { BOARD, COLORS, SEAT_COLORS, GROUPS, groupOf, CHANCE, CHEST }
