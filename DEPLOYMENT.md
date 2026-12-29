# Deployment

There are two parts: the Next.js site (for example on Vercel) and the socket server (for example on Render or Railway).

**Release both together.** Version 2 changed the messages between the site and the server. A new site with an old server cannot open HyperPoly, HyperMafia or HyperNames rooms.

## 1. Socket server

Deploy this repository with the start command `node server.js`. The health check path is `/health`.

To deploy only the server, copy these:

```bash
mkdir server-deploy
cp -r server.js server shared railway.json Procfile server-deploy/
cp server-package.json server-deploy/package.json
```

`server.js` does not start without the `server/` and `shared/` folders.

| Variable | Meaning |
| --- | --- |
| `PORT` | Usually set by the host. Defaults to 3001. |
| `ALLOWED_ORIGINS` | Comma-separated site addresses that may connect, such as `https://example.com`. |

Rooms are kept in memory, so run a single instance. A restart ends the games in progress.

## 2. Site

| Variable | Meaning |
| --- | --- |
| `NEXT_PUBLIC_SOCKET_URL` | Address of the socket server. |
| `NEXT_PUBLIC_SITE_URL` | Public address of the site, such as `https://example.com`. Used for canonical links, the sitemap and share images. |

Both are read at build time, so rebuild after changing them.

## 3. Check it

1. Open `/health` on the socket server.
2. Create a HyperPoly room and join it from a second browser.
3. Open `/sitemap.xml` and check that the addresses use your domain.
4. Submit the sitemap in Google Search Console.
