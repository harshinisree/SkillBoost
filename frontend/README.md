# SkillBoost frontend

A React single-page app for the SkillBoost API: students browse courses and enroll, staff manage their own courses, and admins approve new accounts.

Built with Vite, React 19, React Router 8, and Tailwind CSS 4, in plain JavaScript. Headings use Bricolage Grotesque, self-hosted through Fontsource; the colors, type scale, and spacing scale are defined in `src/index.css`.

The React frontend was built with AI assistance (Claude Code) against the tested API contract. The backend is my own work.

## Run it locally

You need **Node 24** (pinned in `.nvmrc`) and the API running.

1. Start the API and add demo data, from the repository root:

   ```
   docker compose up --build
   docker compose exec app flask --app app seed
   ```

   The API is now on http://localhost:8000.

2. Install and start the frontend:

   ```
   cd frontend
   npm install
   npm run dev
   ```

3. Open http://localhost:5173 and log in with one of the demo accounts listed in the [main README](../README.md). They all use the password `DemoPass123!`.

If you run the API with `flask --app app run` instead of Docker, it listens on port 5000. Copy `.env.example` to `.env` and set `API_PROXY_TARGET=http://localhost:5000` before step 2.

## How it reaches the API

In development the browser only ever talks to the Vite dev server. Requests to `/api/...` are forwarded to the API with the `/api` prefix removed. Because the browser sees a single origin, CORS never comes into play.

```
browser --/api/courses?page=2--> Vite dev server --/courses?page=2--> Flask API (:8000)
```

| Variable | Read by | Default | Purpose |
|---|---|---|---|
| `VITE_API_URL` | the app, at build time | `/api` | Base URL of every API call |
| `API_PROXY_TARGET` | the dev server only | `http://localhost:8000` | Where `/api` requests are forwarded |

For a production build, set `VITE_API_URL` to the API's full URL before `npm run build`. It is built into the JavaScript bundle, so changing it means building again. The API's `CORS_ORIGINS` setting must also include the address the frontend is served from. The host must serve `index.html` for any unknown path, so that addresses like `/courses` still work after a page reload.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with instant reload on http://localhost:5173 |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serves the production build on http://localhost:4173, with the same `/api` proxy |
| `npm run lint` | ESLint; fails on any warning |
| `npm test` | Runs every test once (Vitest) |
| `npm run test:watch` | Re-runs the affected tests on every save |

## Tests

The tests use Vitest and React Testing Library. They run in Node, with jsdom standing in for the browser, and need neither the API nor a browser: each test replaces `fetch` with scripted API answers (`mockApi` in `src/test/api.js`). Test files sit next to the code they test (`LoginPage.test.jsx` beside `LoginPage.jsx`).

| File | What it proves |
|---|---|
| `api/client.test.js` | Every kind of failed response becomes an `ApiError` with a message to show; a `401` logs you out only for the current token |
| `pages/LoginPage.test.jsx` | Logging in saves the token and leaves the page; while waiting the form is locked; errors show the API's message and return the cursor to Password |
| `pages/CoursesPage.test.jsx` | A full course (`409 COURSE_FULL`) shows the message in its own row; staff get Edit and Delete only on their own courses |
| `auth/RequireRole.test.jsx` | Protected pages send logged-out visitors to the login page and back afterwards, but never to a page the new account can't open |

Each rule was also checked the other way: breaking it on purpose makes its test fail.

The CI workflow's `frontend` job runs `npm ci`, lint, the tests, and the build on Node 24, for every push to `main` and every pull request.

On Windows, if every test file fails with "Vitest failed to find the current suite", the terminal's folder starts with a lowercase drive letter (`c:\...`). This is a Vitest bug ([#11872](https://github.com/vitest-dev/vitest/issues/11872)). `cd` into the folder again with a capital drive letter (`cd C:\...`), then run the tests again.

## Sessions

Logging in stores the API's token (a JWT) in `localStorage`. The app reads the user id and role from the token's payload, without verifying the signature, since only the API holds the secret. Every request sends the token as `Authorization: Bearer <token>`. If the API answers `401` to a request that carried the token, the app logs you out and shows the login page. Tokens last one hour.

All tabs share the saved token, so a browser holds one account at a time. To use a second account at once, open a private window.

## Folder layout

```
src/
├── api/          client.js: the fetch wrapper; endpoints.js: one function per API route
├── auth/         who is logged in (context and provider), JWT decoding, role-based route guard
├── components/   the page layout, shared pieces (buttons, fields, alerts, dialog, pagination) and the course form
├── hooks/        useFocusAfterRender: moves keyboard focus once React has re-rendered
├── pages/        one component per route
├── test/         test setup and helpers: a fake API, fake tokens, rendering the whole app
└── format.js     dates and plurals for display
```
