# Bihari Kisan

One Express server serves both the EJS pages and the API. Open the project folder containing package.json. Use Node.js 24.

1. Copy your existing .env beside package.json, or copy .env.example to .env and fill in all eight values.
2. Run `npm ci` from this folder.
3. Run `npm start` or `npm run dev` for watch mode.
4. Open http://localhost:3000 and check http://localhost:3000/health.

Keep .env private. Never put it inside frontend/public.

- frontend/views contains EJS templates.
- frontend/public contains CSS, browser JavaScript and photos.
- frontend/routes contains server-side Express page routers. Only public assets are served directly.
- backend/server.js starts HTTP, MongoDB and Socket.IO.
- backend/src/app.js connects the page routers, API routers and middleware.
- backend/src/routes contains API routes.

For the optional admin creation script, set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD privately before running `node backend/src/admin/createAdmin.js` from the root.
