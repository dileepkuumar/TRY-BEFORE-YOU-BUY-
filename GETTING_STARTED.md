# Getting Started — run the website on your computer

This is the simplest possible walkthrough to get **Try Before You Buy** running
locally. The site is a React app + a Node/Express API + a MongoDB database, so
you start two small programs and use a free cloud database. Total time: ~15 min.

> ⚠️ You **cannot** just open `frontend/index.html` in a browser — it will show a
> blank page. React apps must be *run* by the Vite dev server (steps below).

---

## What you need first

- **Node.js 18+** — check with `node -v` in a terminal. (You already have v24 ✔)
- A free **MongoDB Atlas** account (created in Step 1).

---

## Step 1 — Create a free cloud database (MongoDB Atlas)

1. Sign up at https://www.mongodb.com/cloud/atlas/register
2. Create a cluster → choose the **M0 FREE** tier (any region; pick Mumbai if
   available for India).
3. Create a **database user**: choose a username + password and **save the
   password**. Avoid the symbols `@ : / ?` in the password — they break the
   connection string.
4. **Network Access** → Add IP Address → **Allow Access from Anywhere**
   (`0.0.0.0/0`). Fine for development.
5. Click **Connect → Drivers** and copy the connection string. It looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

---

## Step 2 — Configure the backend

In a terminal:

```bash
cd backend
npm install
cp .env.example .env
```

Open `backend/.env` and set these two lines:

```env
# paste your string; replace <username> and <password>, and add /tbyb before the ?
MONGO_URI=mongodb+srv://dileep:YourPassword@cluster0.xxxxx.mongodb.net/tbyb?retryWrites=true&w=majority
JWT_SECRET=any_long_random_text_you_make_up_here_change_me
```

Leave the rest as-is. Save the file.

> The `/tbyb` just before the `?` names the database. If your password has special
> characters, "URL-encode" them (e.g. `@` → `%40`) — or just set a simpler password
> in Atlas.

---

## Step 3 — Seed data and start the API

```bash
npm run seed     # creates 1000 products, 20 Bengaluru stores, demo logins
npm run dev      # starts the API on http://localhost:5000
```

Leave this terminal running. You should see **"✓ Server running on
http://localhost:5000"**. If you see `MONGO_URI is not set` again, the `.env` file
isn't saved in the `backend` folder.

---

## Step 4 — Start the website (frontend)

Open a **second** terminal (keep the first one running):

```bash
cd frontend
npm install
npm run dev
```

It prints a line like **`Local: http://localhost:5173`**.
Open that link in your browser — **that is the website.** 🎉

---

## Demo logins (created by the seed)

| Role        | Email             | Password    |
| ----------- | ----------------- | ----------- |
| Customer    | customer@tbyb.com | customer123 |
| Admin       | admin@tbyb.com    | admin123    |
| Store owner | owner1@tbyb.com   | owner123    |

---

## Optional — live Google Map

The "nearby stores" page works without it (it shows a styled placeholder instead
of a map). To enable the real map:

1. Get a key from Google Cloud → enable **Maps JavaScript API**.
2. In `frontend/.env`, set `VITE_GOOGLE_MAPS_KEY=your_key`.
3. Restart `npm run dev`.

---

## Common problems

| Symptom | Fix |
| ------- | --- |
| Blank page when opening `index.html` directly | Don't open the file — run `npm run dev` in `frontend` and use the `localhost:5173` link. |
| `MONGO_URI is not set` | The `.env` file is missing or not in the `backend` folder. Re-do Step 2. |
| `bad auth` / authentication failed | Wrong DB username/password, or a special character in the password. Reset it in Atlas → Database Access. |
| Server connects but site shows no products | You skipped `npm run seed`. Run it. |
| Frontend loads but actions fail | The backend isn't running. Start it (Step 3) in its own terminal. |
| Port already in use | Something else is on 5000/5173. Stop it, or change `PORT` in `backend/.env`. |

---

## Want a public link instead of localhost?

`localhost` only works on your own machine. To get a shareable URL you deploy the
two halves: frontend → Vercel/Netlify, backend → Render/Railway/Fly, database →
the same Atlas cluster. See the "Production deployment" section in `README.md`.
