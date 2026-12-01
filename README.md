# HabitFlow

HabitFlow is a responsive MERN habit streak tracker. It includes a React/Vite client and an Express/Mongoose API, cookie-based JWT sessions, timezone-aware streak calculations, analytics, badges, CSV export, and optional email reminders.

## Project structure

```text
client/       React 18, Vite, Tailwind CSS, React Router, Recharts
server/       Express API, Mongoose models, auth, stats, reminder job
  config/     MongoDB connection
  controllers/
  jobs/       Daily reminder scheduler (runs every minute)
  middleware/
  models/
  routes/
  tests/      Streak calculator unit tests
  utils/
```

## Requirements

- Node.js 20 or newer
- MongoDB locally or a MongoDB Atlas connection string
- SMTP credentials to send password reset and habit reminder emails (optional until those features are used)

## Local setup

1. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`, a random `JWT_SECRET` of at least 32 characters, and `CLIENT_URL` to the frontend origin(s) you will use.
2. Copy `client/.env.example` to `client/.env`. It uses the deployed API by default. To use a locally running API instead, set `VITE_API_URL` to its `/api` URL.
3. In `server/`, install dependencies and start the API:

   ```sh
   npm install
   npm run dev
   ```

4. In a second terminal, start the client:

   ```sh
   cd client
   npm install
   npm run dev
   ```

5. Open `http://localhost:5173`. On the first visit, HabitFlow automatically signs in to the seeded demo account (`demo@habitflow.app`). To load its data, run `npm run seed` from `server/`; the demo password is `HabitFlowDemo1`. After signing out, the login form stays available for personal accounts.

The deployed API health check is `https://habit-tracker-backend-yvp3.onrender.com/api/health`. Password reset and reminder emails require SMTP settings in `server/.env` (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`). The reminder job checks each user's local timezone once per minute and emails only habits not already checked in that day.

## Environment variables

### Server (`server/.env`)

See [`server/.env.example`](server/.env.example). `JWT_SECRET` must be a long random secret. `CLIENT_URL` may be a comma-separated allowlist of frontend origins. In production, set `NODE_ENV=production`; the auth cookie is then Secure and SameSite=None, suitable for a separately hosted client/API. Set `COOKIE_DOMAIN` only when your deployment requires a shared cookie domain. Use HTTPS.

### Client (`client/.env`)

See [`client/.env.example`](client/.env.example). Set `VITE_API_URL` to the public API origin plus `/api`.

## Tests and production build

```sh
cd server
npm test
```

```sh
cd client
npm run build
```

## Deployment

### MongoDB Atlas

Create a cluster and database user, allow connections from your backend host, and use the Atlas connection string as `MONGODB_URI`. Do not commit `.env` files.

### Backend (Render or Railway)

- Create a Node service rooted at `server/`.
- Build command: `npm install`
- Start command: `npm start`
- Configure `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL=https://habit-tracker-frontend-8znl.onrender.com`, and SMTP variables.
- Ensure the host provides HTTPS and configure `COOKIE_DOMAIN` only if required by the frontend/API domain setup.

### Frontend (Vercel or Netlify)

- Set the project/root directory to `client/`.
- Build command: `npm run build`; publish directory: `dist`.
- Set `VITE_API_URL` to the backend URL ending in `/api`.
- Configure SPA rewrites to serve `index.html` for client-side routes, and add the deployed frontend origin to the server's `CLIENT_URL`.

Cross-origin authentication requires credentials enabled on both sides and HTTPS in production. For the most reliable cookie behavior, use frontend and API hostnames under the same site where possible.

## API summary

- Auth: `/api/auth` (`register`, `login`, `logout`, `me`, `forgot-password`, `reset-password/:token`)
- Profile: `/api/users` (`profile`, `password`, account deletion)
- Habits and check-ins: `/api/habits`
- Analytics: `/api/stats/overview`, `/api/stats/habit/:id`
- CSV export: `/api/export/csv`

All JSON responses use `{ success, data, message }`. The session token is held in an httpOnly cookie; JavaScript cannot read it.
