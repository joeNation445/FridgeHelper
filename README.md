# Fridge Helper — Recipe Finding Web App

**INST377 Final Project | Jobe Fatoyinbo | Solo project**

## Project description

Fridge Helper helps people decide what to cook with ingredients they already have. It is designed for students and young adults on a budget, beginner cooks, and households that want to use more of their groceries.

Search for recipes by name, category, cuisine, or up to four ingredients; open a recipe to view its measured ingredients and instructions; or select Surprise me to discover a random meal. Save meals to a personal collection using the heart button. The project uses TheMealDB for recipe data and Supabase to store favorites and cache recipe details.

### Pages

- **Home:** Recipe search, a featured meal carousel, and category browsing.
- **Recipe Finder:** Search, filters, recipe cards, and a category chart.
- **Recipe Details:** Ingredients, interactive checklist, instructions, and favorite button.
- **Favorites:** Saved recipes, removal, and category breakdown.
- **About:** Project purpose, audience, and technical approach.
- **Help:** How to use the app and frequently asked questions.

### Target browsers

Fridge Helper targets current versions of Chrome, Microsoft Edge, Firefox, and Safari on desktop, Safari on iOS, and Chrome on Android. Its responsive layout adjusts to phone, tablet, and desktop widths. JavaScript and browser storage are needed for all features. Older Internet Explorer versions are not supported.

### Developer manual

[Jump to the Developer Manual](#developer-manual) · [Full technical setup and API guide](docs/developer-manual.md) · [Database schema](docs/schema.sql)

> Deployment: This repository contains the application and deployment configuration. The project owner must create the public GitHub repository, connect Supabase, and deploy through Vercel. After successful deployment, add the live Vercel URL here.

---

## Developer Manual

### Technologies and architecture

| Layer | Technology | Rationale |
| --- | --- | --- |
| Frontend | React 18, modern CSS, Fetch API | Reusable components and dynamic recipe results. |
| Frontend interaction | Swiper.js | Browsable, responsive featured-recipe carousel. |
| Frontend visualization | Chart.js | Shows recipe category distributions. |
| Backend | Node.js 20+, Express | Handles and validates HTTP requests and normalizes provider data. |
| External API | TheMealDB V1 | Provides recipe search, photos, filters, and instructions. |
| Database | Supabase PostgreSQL, REST Data API | Persists favorites and recipe detail cache. |
| Build | esbuild | Bundles React, libraries, and CSS into locally served static assets. |
| Deployment | Vercel | Hosts the static frontend and Node.js app. |

The browser uses Fetch API to request data from our Express endpoints. Express requests external recipe data from TheMealDB and calls Supabase using the server-only service key. The browser never receives Supabase credentials. Recipe image URLs are provided by TheMealDB and the browser displays them.

### Installation

1. Install Node.js 20 or later, npm, and Git.
2. Clone/download this repository and open a terminal in the root project directory.
3. Run:

```bash
npm ci
npm run build
npm start
```

Open [http://localhost:3000](http://localhost:3000). If Supabase has not yet been configured, local preview uses explicitly labeled temporary in-memory favorites. This is not a substitute for the database required in the final submission.

### Database setup

1. Create a Supabase project.
2. Open SQL Editor and execute [docs/schema.sql](docs/schema.sql).
3. Copy `.env.example` to `.env` and fill in the Supabase project URL and a server-only secret or service-role key. Set `DEMO_MODE=false`.
4. Restart the server. Confirm that `GET /api/status` reports `"database": "supabase"`.
5. Save a recipe, then confirm a row is added to the `favorites` table in Supabase. Refresh the Favorites page and confirm it remains saved.

Never put the Supabase secret/service role key into the frontend, README, public repository, or screenshots.

### Running and testing

```bash
npm run dev   # builds frontend and starts the Express server
npm test      # Node's built-in test runner
```

The tests use mocked external dependencies and/or a local demo data store. They cover normalization, search matching, favorite persistence behavior, request validation, user separation, and stale cache fallback. For the live Supabase integration test and deployment steps, follow the [full developer manual](docs/developer-manual.md).

### Server API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/status` | Reports database mode. |
| GET | `/api/search?q=&category=&area=&ingredients=` | Searches external recipes and intersects multiple filters. |
| GET | `/api/meals?category=&area=&ingredient=` | Alternative search/filter endpoint. |
| GET | `/api/meals/:id` | Gets full recipe, consulting detail cache first. |
| GET | `/api/random` | Gets a random meal from TheMealDB. |
| GET | `/api/filters` | Retrieves available category, cuisine, and ingredient options. |
| GET | `/api/favorites` | Retrieves the browser's favorites from Supabase. |
| POST | `/api/favorites` | Saves a meal; JSON body: `{"id":"52771"}`. |
| DELETE | `/api/favorites/:id` | Removes a saved recipe. |

Favorite endpoints use an `x-user-key` UUID header. The key is randomly generated on the browser and stored locally. See the [full API documentation](docs/developer-manual.md#api-reference) for input and response formats.

### Deployment

1. Create your own public GitHub repository and push the project files (including docs, lockfile, and source; excluding `.env` and `node_modules`).
2. Import that repository in Vercel.
3. Add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `MEALDB_API_KEY=1`, and `DEMO_MODE=false` as server environment variables.
4. Deploy, then test recipe search, favorites, and the database mode on the public URL.
5. Add the verified Vercel URL to this README and submit both the public GitHub link and the deployed application URL.

### Known limitations and roadmap

- The free TheMealDB endpoint returns limited search results. Multi-ingredient searches intersect up to four individual filters and do not guarantee a recipe needs only the selected ingredients.
- Recipe details can fall back to a previously cached copy when the recipe provider fails. Search and filter lists are not cached persistently.
- Favorites are tied to a randomly generated browser key rather than a signed-in account. Clearing storage or changing browsers can lose access. This is a class-project design, not suitable for private or sensitive data.
- Recipe images and videos depend on availability from the external provider.
- Demo favorites are temporary and are only for local testing.
- Future improvements include Supabase Auth, cross-device favorites, richer pantry matching, accessibility audits, rate limiting, paginated search, and automated deployed integration tests.

### Credits

Recipe information, instructions and photos: [TheMealDB](https://www.themealdb.com/). See [TheMealDB API documentation](https://www.themealdb.com/api.php), [Supabase Data API](https://supabase.com/docs/guides/api), and [Vercel Express documentation](https://vercel.com/docs/frameworks/backend/express).
