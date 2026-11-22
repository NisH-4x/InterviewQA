# Intervexa

An AI-powered mock interview platform. Upload your resume, pick a role, and sit through a timed voice interview with an AI interviewer that asks role-specific questions, scores every answer on confidence, communication and correctness, and hands you a downloadable performance report.

Built with React 19, Express 5, MongoDB and GPT-4o-mini via OpenRouter.

---

## Live Demo

| | |
|---|---|
| **App** | https://interview-qa-sciq.vercel.app |
| **API** | https://interviewqa-backend.onrender.com |

> **Heads up:** the voice interview uses the Web Speech API — **use Chrome or Edge**. Speech recognition is not available in Firefox or Safari.

The API runs on Render's free tier, which sleeps after ~15 minutes of inactivity and then takes ~30 seconds to cold-start. A [GitHub Actions workflow](.github/workflows/keep-alive.yml) pings `/api/health` every 10 minutes to keep it awake, and if a cold start does happen the app shows a "waking up the server" notice instead of silently hanging.

---

## Screenshots

| Landing | Interview Setup |
|---|---|
| ![Landing page](docs/screenshots/01-landing.png) | ![Interview setup with resume upload](docs/screenshots/02-setup.png) |

| Live Interview | Performance Report |
|---|---|
| ![AI interviewer asking a question with timer](docs/screenshots/03-interview.png) | ![Analytics dashboard with scores and charts](docs/screenshots/04-report.png) |

---

## Features

**Resume-aware interviews** — Upload a PDF and the server extracts the text, then asks the model to pull out your role, years of experience, projects and skills. Those fields auto-fill the setup form and feed into question generation, so the questions reference your actual projects.

**Adaptive question set** — Five questions per session on a fixed difficulty ramp (easy → easy → medium → medium → hard), with time limits that scale accordingly (60s, 60s, 90s, 90s, 120s). Choose between **Technical** and **HR** mode.

**Voice-driven experience** — The AI interviewer greets you by name and speaks each question aloud through the browser's speech synthesis, with an animated avatar that plays while it talks and subtitles underneath. Your answer is captured by speech-to-text into an editable textarea, so you can talk or type.

**Timed pressure** — A circular countdown runs per question and auto-submits at zero. Answers submitted past the limit score zero, the way a real interview cuts you off.

**Per-answer AI scoring** — Every answer is graded 0–10 on three axes (confidence, communication, correctness) with a one-line piece of feedback, which is also read aloud before you move on.

**Analytics dashboard** — Overall score dial, per-skill bars, a per-question performance trend chart, and a question-by-question breakdown with the AI's feedback on each.

**PDF export** — Download the full report as a formatted PDF (score summary, skill breakdown, tailored advice, and a question/score/feedback table).

**Interview history** — Every session is saved with role, mode, score and completion status; click any entry to reopen its full report.

**Credits system** — New accounts start with 100 credits. Each interview costs 50. Top up via Razorpay.

---

## Tech Stack

**Frontend**
- React 19 + Vite 7
- React Router 7 for routing
- Redux Toolkit for session state
- Tailwind CSS 4 (via `@tailwindcss/vite`)
- `motion` for animation, `recharts` + `react-circular-progressbar` for the dashboard
- `jspdf` + `jspdf-autotable` for client-side PDF generation
- Firebase Auth (Google sign-in popup)
- Web Speech API for text-to-speech and speech-to-text

**Backend**
- Node.js + Express 5 (ESM)
- MongoDB + Mongoose 9
- `firebase-admin` to verify Google sign-in ID tokens server-side
- JWT session issued as an `httpOnly` cookie, and also accepted as an `Authorization: Bearer` header
- `multer` for resume uploads, `pdfjs-dist` for server-side PDF text extraction
- Razorpay SDK for payments

**AI**
- OpenRouter as the gateway, model `openai/gpt-4o-mini`
- Three prompt flows: resume field extraction, question generation, answer scoring

---

## How It Works

```
Sign in with Google
        │
        ▼
Step 1 · Setup ──── upload resume (optional) ──► POST /api/interview/resume
        │                                        server extracts text → LLM → role/experience/projects/skills
        │
        └── pick role, experience, Technical | HR
                │
                ▼
        POST /api/interview/generate-questions   (−50 credits)
        LLM returns 5 questions → saved as an Interview document
                │
                ▼
Step 2 · Interview ── per question:
        AI speaks it (TTS) ──► mic starts (STT) ──► countdown ──► submit
                │
                ▼
        POST /api/interview/submit-answer
        LLM scores confidence / communication / correctness + feedback
                │
                ▼
        POST /api/interview/finish   → averages scores, marks completed
                │
                ▼
Step 3 · Report ── dial, skill bars, trend chart, breakdown, PDF download
```

---

## Project Structure

```
.
├─ client/                    React SPA (deployed to Vercel)
│  └─ src/
│     ├─ pages/               Home, Auth, InterviewPage, InterviewHistory,
│     │                       InterviewReport, Pricing
│     ├─ components/          Navbar, Footer, AuthModel, Timer,
│     │                       Step1SetUp, Step2Interview, Step3Report
│     ├─ redux/               store + user slice
│     ├─ utils/firebase.js    Firebase app init and Google provider
│     └─ assets/              illustrations and AI avatar videos
│
└─ server/                    Express API (deployed to Render)
   ├─ config/                 DB connection, JWT signing
   ├─ controllers/            auth, user, interview, payment
   ├─ routes/                 routers mounted under /api/*
   ├─ models/                 User, Interview, Payment
   ├─ middlewares/            isAuth (JWT cookie), multer (upload)
   └─ services/               openRouter.service.js, razorpay.service.js
```

The interview is a three-step wizard: `InterviewPage` holds the step and session data in state and swaps between `Step1SetUp` → `Step2Interview` → `Step3Report`.

---

## Setup

### Prerequisites

- Node.js 18 or newer
- A MongoDB database (local, or a free MongoDB Atlas cluster)
- An [OpenRouter](https://openrouter.ai/keys) API key
- A Firebase project with **Google** enabled under Authentication → Sign-in method
- Razorpay test keys (only needed if you want to exercise the payment flow)

### 1. Clone

```bash
git clone <your-repo-url>
cd 3.interviewIQ
```

### 2. Server

```bash
cd server
npm install
cp .env.example .env      # then fill in the values
npm run dev               # http://localhost:8000
```

### 3. Client

In a second terminal:

```bash
cd client
npm install
cp .env.example .env      # then fill in the values
npm run dev               # http://localhost:5173
```

Open http://localhost:5173. Make sure `VITE_SERVER_URL` in `client/.env` points at `http://localhost:8000` and that `CLIENT_URL` in `server/.env` includes `http://localhost:5173`, or the browser will block the cross-origin cookie.

### 4. Firebase

Sign-in requires credentials on **both** sides — the browser opens the Google popup, and the server verifies the resulting ID token before it will issue a session.

1. **Client** — copy the Web API key from **Project settings → General** into `VITE_FIREBASE_APIKEY`.
2. **Server** — go to **Project settings → Service accounts → Generate new private key**. From the downloaded JSON, copy `project_id`, `client_email` and `private_key` into `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY`.

The private key is multi-line. Wrap it in double quotes and keep the `\n` sequences literal — the server converts them back:

```
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEv...\n-----END PRIVATE KEY-----\n"
```

Never commit that key. `localhost` is an authorized domain by default, so no extra config is needed locally; when you deploy, add your production domain under **Authentication → Settings → Authorized domains**.

---

## Environment Variables

### `server/.env`

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | no | Set to `production` when deployed. Controls the session cookie: `SameSite=None; Secure` in production (the app and API are on different domains), `SameSite=Lax` locally. |
| `PORT` | no | Port the API listens on. Defaults to `8000`. Avoid `6000` — Chrome blocks it as an unsafe port. |
| `CLIENT_URL` | yes | Comma-separated list of allowed frontend origins for CORS. Defaults to `http://localhost:5173`. Example: `http://localhost:5173,https://your-app.vercel.app` |
| `MONGODB_URL` | yes | MongoDB connection string. |
| `JWT_SECRET` | yes | Secret for signing session JWTs. Use a long random string. |
| `OPENROUTER_API_KEY` | yes | Powers resume parsing, question generation and answer scoring. |
| `FIREBASE_PROJECT_ID` | yes | From the Firebase service account JSON. Used to verify Google sign-in ID tokens. |
| `FIREBASE_CLIENT_EMAIL` | yes | From the Firebase service account JSON. |
| `FIREBASE_PRIVATE_KEY` | yes | From the Firebase service account JSON. Quoted, with literal `\n` escapes. **Secret.** |
| `RAZORPAY_KEY_ID` | for payments | Razorpay key id. |
| `RAZORPAY_KEY_SECRET` | for payments | Razorpay secret — also used to verify payment signatures. |

### `client/.env`

Only `VITE_`-prefixed variables reach the browser, and everything here ships in the bundle. Never put a secret in this file.

| Variable | Required | Description |
|---|---|---|
| `VITE_SERVER_URL` | yes | Base URL of the API. Defaults to `http://localhost:8000`. |
| `VITE_FIREBASE_APIKEY` | yes | Firebase Web API key for the Google sign-in popup. |
| `VITE_RAZORPAY_KEY_ID` | for payments | Razorpay **public** key id. |

### Deploying

Set the same variables in your host's dashboard — they are not read from the committed `.env.example`:

- **Vercel** (client) → `VITE_SERVER_URL` pointing at your deployed API, plus the Firebase and Razorpay keys. Rebuild after changing them; Vite inlines env vars at build time.
- **Render** (server) → `NODE_ENV=production`, `CLIENT_URL` set to your Vercel domain, plus the database, JWT, OpenRouter, Firebase service account and Razorpay values.

`NODE_ENV=production` matters: without it the session cookie is issued as `SameSite=Lax`, which browsers will not send from your Vercel domain to your Render API.

---

## API Reference

Authenticated routes accept the session JWT from either an `Authorization: Bearer <token>` header or the `token` cookie, whichever is present. The header takes precedence, so auth keeps working in browsers that block cross-site cookies.

Every interview route is scoped to the caller — an interview that belongs to another account returns `404`, not its contents.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/google` | – | Body: `{ idToken }` — a Firebase ID token. Verified server-side, then returns `{ user, token }` and sets the session cookie. `201` when this sign-in created the account, `200` for a returning user |
| `GET` | `/api/health` | – | Liveness probe. No auth, no database query — used by the keep-alive ping |
| `GET` | `/api/auth/logout` | – | Clears the session cookie |
| `GET` | `/api/user/current-user` | ✓ | Returns the signed-in user |
| `POST` | `/api/interview/resume` | ✓ | `multipart/form-data`, field `resume` (PDF, max 5 MB). Extracts role, experience, projects, skills |
| `POST` | `/api/interview/generate-questions` | ✓ | Creates an interview and returns 5 questions. Costs 50 credits |
| `POST` | `/api/interview/submit-answer` | ✓ | Scores one answer, returns feedback |
| `POST` | `/api/interview/finish` | ✓ | Aggregates scores, marks the interview completed |
| `GET` | `/api/interview/get-interview` | ✓ | Lists the signed-in user's interviews |
| `GET` | `/api/interview/report/:id` | ✓ | Full report for one of the caller's interviews |
| `GET` | `/api/payment/plans` | – | The credit plans, with authoritative prices |
| `POST` | `/api/payment/order` | ✓ | Body: `{ planId }` only. Price and credits are read from the server plan table |
| `POST` | `/api/payment/verify` | ✓ | Verifies the Razorpay signature and credits the account |

---

## Known Limitations

Being upfront about what this does and doesn't do:

- **Chrome / Edge only for voice.** Speech recognition relies on `webkitSpeechRecognition`, which Firefox and Safari don't implement. The mic button does nothing there — you can still type your answers.
- **The interviewer's voice depends on your OS.** Available system voices are matched by name, so the avatar's gender and accent vary by machine.
- **Questions are generated up front**, all five at once, before you answer anything. There are no follow-up questions based on your responses.
- **Confidence is scored from your words, not your voice.** No audio is recorded, uploaded or analysed — the model infers confidence from the answer text alone.
- **Paid plans only add credits.** Every account has the same feature set regardless of plan; the packs differ in price per interview.
- **The keep-alive ping is best-effort.** GitHub's scheduled workflows are queued, not guaranteed — a run can be delayed under load, and scheduled workflows are disabled automatically after 60 days without repo activity. An external monitor (UptimeRobot, cron-job.org) is more reliable if uptime matters.
- **Refreshing mid-interview loses the session.** Interview state lives in React state, not the URL, and a half-finished interview stays marked `Incompleted`.
- **Credits are not refunded** if question generation fails after they've been deducted.
- **Payments have no webhook.** Credits are granted by the browser callback after checkout, so closing the tab mid-payment can take payment without crediting the account.

---

## Scripts

| Location | Command | Description |
|---|---|---|
| `client` | `npm run dev` | Vite dev server on port 5173 |
| `client` | `npm run build` | Production build to `dist/` |
| `client` | `npm run preview` | Serve the production build locally |
| `client` | `npm run lint` | ESLint |
| `server` | `npm run dev` | Start the API with nodemon |
