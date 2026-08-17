# TeamGraph

An internal expert-finder and collaboration explorer, backed by [CognoDB](https://console.cognodb.com), a
managed graph database. Search for a colleague, see their skills and projects, get recommended
collaborators, and trace the shortest chain of collaboration between any two people in the company.

## Why a graph database?

TeamGraph's core questions are all about *relationships between people, skills, and projects* —
exactly the case where a graph model earns its place over a relational one:

- **"Who should I loop in?"** — recommending a collaborator means walking a 2–3 hop pattern:
  *shares a skill with me* **and** *has already collaborated (via a project) with someone I've
  worked with*. In Cypher this is a single `MATCH` pattern (see `RECOMMEND_COLLABORATORS` in
  `backend/src/queries.js`). In SQL it's a multi-way self-join across `person_skills`,
  `project_members` (twice), with de-duplication logic layered on top — the query gets harder to
  write and slower to run as the hop count grows.
- **"How am I connected to them?"** — finding the shortest chain of collaboration between two
  people is `shortestPath()` in one line of Cypher. In SQL this needs a recursive CTE with a
  visited-set to avoid cycles, and performance degrades badly as the graph grows because each hop
  is a new join rather than a pointer traversal.
- **The interesting queries are inherently variable-depth.** We don't know in advance how many
  hops separate two employees, or how many shared projects link two candidates. A graph database
  stores relationships as first-class, indexed pointers, so traversing "however many hops it
  takes" costs roughly the same regardless of table size. A relational schema would need you to
  guess a maximum join depth up front, or maintain a separate closure table.
- **The schema itself is naturally a graph**, not a set of foreign-keyed tables: people *have*
  skills, people *work on* projects, and the interesting insight is never a single row — it's the
  path between rows.

## Data model

```mermaid
graph LR
  P1((Person)) -- HAS_SKILL --> S1((Skill))
  P1 -- WORKED_ON --> PR1((Project))
  P2((Person)) -- HAS_SKILL --> S1
  P2 -- WORKED_ON --> PR1
  P3((Person)) -- HAS_SKILL --> S2((Skill))
  P3 -- WORKED_ON --> PR2((Project))
  P2 -- WORKED_ON --> PR2
```

| Node     | Properties                          |
|----------|--------------------------------------|
| `Person` | `id`, `name`, `title`, `team`         |
| `Skill`  | `id`, `name`                          |
| `Project`| `id`, `name`, `status`                |

| Relationship          | Direction         | Meaning                                  |
|------------------------|-------------------|-------------------------------------------|
| `(:Person)-[:HAS_SKILL]->(:Skill)` | Person → Skill | This person has this skill |
| `(:Person)-[:WORKED_ON]->(:Project)` | Person → Project | This person worked on this project |

Two people are "collaborators" if they share an incoming `WORKED_ON` edge to the same `Project`
node — that shared project is what the shortest-path and recommendation queries traverse through.

## Project structure

```
teamgraph/
├── backend/                 Express API + CognoDB access layer
│   ├── src/
│   │   ├── db.js            Neo4j driver connection, parameterised query runner
│   │   ├── queries.js        Every Cypher query used by the app, in one place
│   │   ├── seed.js           Loads realistic demo data (people, skills, projects)
│   │   ├── routes/api.js     REST endpoints, each wrapped with DB-error handling
│   │   └── server.js         Express app entrypoint
│   ├── .env.example
│   └── package.json
├── frontend/                 React (Vite) single-page app
│   └── src/
│       ├── api.js            Fetch client with typed error states
│       ├── pages/Home.jsx    Search + graph stats
│       ├── pages/Person.jsx  Profile, recommendations, path finder
│       └── components/       Cards, loading/empty/error states, path visualizer
└── README.md
```

## Setup

### 1. Create your CognoDB instance

1. Go to [console.cognodb.com/signup](https://console.cognodb.com/signup) and create a free
   account (no credit card required).
2. From the console, create a free **c0** instance and pick a region — it provisions in under a
   minute.
3. Copy the connection URI (`bolt+s://<instance-id>.databases.cognodb.cloud`) and the generated
   password for user `cognodb`. **The password is shown once** — save it now.

### 2. Configure and seed the backend

```bash
cd backend
cp .env.example .env
# edit .env and paste in your COGNODB_URI and COGNODB_PASSWORD
npm install
npm run seed     # loads ~80 people, 16 skills, 12 projects
npm run dev       # starts the API on http://localhost:4000
```

### 3. Run the frontend

```bash
cd frontend
cp .env.example .env   # defaults to http://localhost:4000/api, edit if deployed elsewhere
npm install
npm run dev             # starts the app on http://localhost:5173
```

Open `http://localhost:5173` — search for any seeded name (e.g. try a first name like "Amara" or
"Kenji") to get started.

## The core queries, explained

All queries live in `backend/src/queries.js` and are run through the parameterised `runQuery()`
helper in `backend/src/db.js` — no string-concatenated Cypher anywhere in the codebase.

- **`SEARCH_PEOPLE`** — case-insensitive name search, the entry point into the graph.
- **`PERSON_PROFILE`** — one person plus their skills and projects, via two `OPTIONAL MATCH`
  clauses fanning out from a single node.
- **`RECOMMEND_COLLABORATORS`** *(multi-hop, the "awkward in SQL" query)* — for a given person,
  finds candidates who share a skill **and** are reachable through a mutual project collaborator,
  excluding people already worked with directly. A single graph pattern; the SQL equivalent is a
  multi-way self-join with manual de-duplication.
- **`SHORTEST_COLLAB_PATH`** *(multi-hop traversal, 2+ hops)* — `shortestPath()` over the
  `WORKED_ON` relationship (undirected, up to 6 hops) between any two people, used by the "How am
  I connected to…" feature.
- **`EXPERTS_BY_SKILL`** — ranks people with a given skill by how many projects they've applied it
  on.
- **`GRAPH_STATS`** — counts nodes and relationships for the homepage stat bar.

## Engineering notes

- **Secrets**: `COGNODB_URI` and `COGNODB_PASSWORD` are read from environment variables via
  `dotenv` and are never committed — see `backend/.env.example`. `.env` is git-ignored at the repo
  root.
- **Error handling**: every route in `backend/src/routes/api.js` is wrapped in `safeRoute()`,
  which catches driver/connection failures and returns a clean `503` with a user-facing message
  instead of crashing the process or leaking a stack trace. The frontend's `api.js` client
  distinguishes `unreachable` / `not_found` / `unknown` errors and each page renders a dedicated
  loading, empty, or error state rather than a blank screen.
- **Parameterised queries**: every Cypher query takes a `params` object; no query string is ever
  built by concatenating user input.

## Screenshots

*(Add screenshots of the search page, a person profile, and the collaboration-path visualizer
here before submitting.)*

## Demo

*(Add your hosted demo link and a short screen recording link here before submitting — both are
mandatory deliverables per the assignment.)*
