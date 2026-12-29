# HyperGrid Game Hub

Free browser games: play friends in a room, or let bots fill the seats. Built with Next.js and Socket.IO.

| Game | Type | Players |
| --- | --- | --- |
| HyperGrid | Ultimate Tic Tac Toe | 2, plus spectators |
| HyperPoly | Property trading, auctions, trades | 1-4 |
| HyperMafia | Social deduction | 4-12 seats, bots fill in |
| HyperNames | Word clues in two teams | 1-8 |
| HyperBlocks | Block puzzle | 1 |
| HyperArrows | Arrow escape | 1 |
| HyperSort | Liquid sort | 1 |
| HyperMahjong | Mahjong solitaire | 1 |

## Run it locally

Needs Node.js 18.17 or newer.

```bash
npm install
npm run dev:full
```

Open http://localhost:3000. The socket server runs on port 3001. Solo games and puzzles run in the browser and do not need the socket server.

```bash
npm test        # game rules, bots and the socket server
npm run lint
npm run build
```

## Project structure

```
shared/       Game rules and bots, used by both the server and the browser
  room.js     Seats, reconnects, timers and bot takeover
  poly/ mafia/ names/ puzzles/
server.js     Socket server entry: health check, rate limit, shutdown
server/       HyperGrid rooms and the shared room handlers
pages/        One page per game, plus sitemap.xml and robots.txt
components/   Page shell, lobby and game screens
lib/games.js  Game catalog: home cards, page text, sitemap and search metadata
tests/
```

To add a game, add an entry to `lib/games.js` and create its page. The home page and sitemap pick it up from the catalog.

## Settings

See `.env.example` for the variables and [DEPLOYMENT.md](DEPLOYMENT.md) for hosting.

## License

MIT
