# DMA tool: Digital Maturity Assessment

A web application for assessing the **digital maturity of agrifood organisations** (farms, growers, research locations and other businesses). An assessor works through a structured interview with the organisation, ticks the statements that apply, and the tool calculates a maturity level per criterion and dimension. The result is a short report with radar charts, in PDF and Word, that the assessor can edit and hand over.

The tool was developed by Wageningen University & Research (WALABI) for NXTGEN Hightech Agrifood. This repository lets you run your own installation with Docker.

---

## What it does

- **Guided maturity assessment.** Six dimensions in two groups:
  - **Organisational maturity:** Business process, People and culture, Strategy.
  - **Technical maturity:** Digital governance, Technology, Data and analysis.

  Each dimension has two to four criteria. Every criterion describes five levels (1 Ad hoc, 2 Managed, 3 Integrated, 4 Predictable, 5 Innovative) as concrete statements.
- **Transparent scoring.** Each statement is a *capability* (something the organisation has or does) or a *barrier* (a limitation typical of that level). A level counts as achieved when at least half of its statements apply **and** every capability of all lower levels is present. A dimension scores the level of its weakest criterion. The rule lives in [src/legacy/level-status.js](src/legacy/level-status.js).
- **Resumable drafts.** Every assessment that has been started is saved per user and can be resumed later.
- **Versioned assessment models.** Questions and statements come from an *assessment model*. New assessments start with the newest built-in model; another one can be chosen under **Settings**. An assessment keeps the model it was started with.
- **Reports in PDF and Word**, with a score table, radar charts, a text per dimension, a comparison with an earlier assessment of the same organisation, and recommendations.
- **AI-written report text (optional).** "Generate report" sends the scores, statements and the assessor's notes to an AI model of your choice, which drafts the texts. The text stays editable before download. Without AI, the report uses generated factual text.
- **Self-assessment (DMA light).** Unguessable links let an organisation fill in a self-scan without an account. The answers appear in the assessor's workspace.
- **Invitation-only access.** Only invited email addresses can create an account. Administrators manage invitations, models and an overview of all assessments.
- **Dutch and English** user interface.

## How it works

```mermaid
flowchart LR
  B["Browser<br/>(assessor or respondent)"] -->|HTTPS| P["Reverse proxy<br/>(optional, for HTTPS)"]
  P --> A["DMA app container<br/>Node server, port 3000"]
  B -->|"sign-in, own data<br/>(row-level security)"| S[("Supabase<br/>Postgres + Auth")]
  A -->|"server functions<br/>(user token or service role key)"| S
  A -->|"report text only<br/>(optional)"| L["AI provider<br/>OpenAI-compatible API"]
```

The app consists of two parts:

- **The DMA app** (this repository, in one Docker container). It is a [TanStack Start](https://tanstack.com/start) application: a Node server that renders the pages (React) and runs *server functions*. The browser loads the pages from this server.
- **Supabase** (outside the container). It holds the database (Postgres) and the user accounts (Supabase Auth). You use a project on [supabase.com](https://supabase.com) (the free tier is enough to start) or [your own Supabase installation](https://supabase.com/docs/guides/self-hosting).

What happens where:

| What | Where it runs |
| --- | --- |
| Signing in, saving and loading your own assessments, creating self-assessment links | Browser → Supabase directly, with the signed-in user's token. Row-level security in the database makes sure every user only sees their own data. |
| Invitations | Server functions in the app container, with the user's token; the database only accepts them from administrators. |
| Admin overview of all assessments | A server function that checks the admin role and then uses the secret service role key, which never leaves the server. |
| Self-assessment for respondents without an account | Server functions that only accept a valid, unguessable link token and use the service role key. Respondents never get direct database access. |
| AI-written report text | A server function sends the assessment to the AI provider. The browser never talks to the provider and never sees the API key. |
| Scoring, radar charts, PDF and Word reports | In the browser, from the assessment data. Nothing is sent elsewhere for this. |

### Project layout

```
Dockerfile, docker-compose.yml   how the image is built and run (see "The Docker setup")
.env.example                     all settings, with explanation
scripts/db-setup.sh              database setup: migrations + first administrator
drizzle/migrations/              database schema, security policies and functions (SQL)
src/
  routes/                        pages: sign-in, dashboard, self-assessment link, password reset
  components/                    React components (settings, access, admin overview, self-assessment)
  lib/                           server functions (AI, access, admin, models, self-assessment) and helpers
  legacy/                        the assessment workspace (app.jsx) and its logic
    models/                      built-in assessment models (JSON)
    level-status.js              scoring rule
    report-*.js                  report: data, structure, PDF, Word, radar charts
```

---

## Installation

You need [Docker](https://docs.docker.com/get-docker/) with Docker Compose, and a Supabase project.

### 1. Create a Supabase project

1. Create a project at [supabase.com](https://supabase.com/dashboard) (or use your own Supabase installation).
2. Under **Authentication → URL Configuration**, set the **Site URL** to the address where the app will run, for example `http://localhost:3000` or `https://dma.example.org`. Add the same address followed by `/**` under **Redirect URLs**.
3. Under **Authentication → Sign In / Providers → Email**, decide whether new accounts must confirm their email address. Supabase's built-in mail service is only meant for testing and sends very few messages; for real use, set up your own SMTP server under **Authentication → Emails → SMTP Settings**, or turn confirmation off.

### 2. Configure

```sh
git clone https://github.com/TeamWalabi/dma-tool.git
cd dma-tool
cp .env.example .env
```

Open `.env` and fill in:

| Variable | Where to find it | Secret? |
| --- | --- | --- |
| `SUPABASE_URL` | Supabase: **Project Settings → API** (Project URL) | no |
| `SUPABASE_PUBLISHABLE_KEY` | Same page: the publishable key (or the legacy `anon` key) | no |
| `SUPABASE_SERVICE_ROLE_KEY` | Same page: the secret key (or the legacy `service_role` key) | **yes** |
| `DATABASE_URL` | Supabase: **Connect → Session pooler** connection string, with your database password filled in | **yes** |
| `ADMIN_EMAIL` | The email address of the first administrator (you) | no |
| `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` | Your AI provider; leave `AI_API_KEY` empty to run without AI | key: **yes** |
| `PORT` | Port on your machine where the app is published; default `3000` | no |

`.env` is ignored by git and is not copied into the Docker image, so it stays on your machine. The Supabase URL and publishable key are public by design: they are built into the browser code. The service role key and database password are not; keep them out of anything you share.

Use the **Session pooler** connection string rather than the direct one: the direct connection of a hosted Supabase project only works over IPv6, which many Docker installations do not have.

### 3. Prepare the database

```sh
docker compose run --rm db-setup
```

This applies the SQL migrations in [drizzle/migrations/](drizzle/migrations/) (tables, row-level security policies and functions) and puts `ADMIN_EMAIL` on the invitation list. It records which migrations have been applied, so it is safe to run again.

### 4. Start the app

```sh
docker compose up -d --build
```

The app now runs on `http://localhost:3000` (or the `PORT` you chose). The first build takes a few minutes.

### 5. Create the administrator account

1. Open the app, choose to activate an account, and sign up with `ADMIN_EMAIL`. Confirm the email address if your Supabase project asks for it.
2. Run the database setup once more, which now gives that account the admin role:
   ```sh
   docker compose run --rm db-setup
   ```
3. Sign out and in again. You can now invite other people from the admin screen. Invited people get the assessor role.

## Daily operation

| Task | Command |
| --- | --- |
| Start | `docker compose up -d` |
| Stop | `docker compose down` |
| Logs | `docker compose logs -f dma` |
| Update to a new version | `git pull`, then `docker compose run --rm db-setup` and `docker compose up -d --build` |

The container restarts automatically after a reboot of the host (as long as Docker itself starts).

**Changed `.env`?** Changes to `SUPABASE_URL` or `SUPABASE_PUBLISHABLE_KEY` need a rebuild (`docker compose up -d --build`), because they are compiled into the browser code. For all other variables a restart is enough (`docker compose up -d`).

**Running on a server.** Put a reverse proxy with HTTPS in front of the container (for example [Caddy](https://caddyserver.com), Traefik or nginx) and point it at `http://localhost:3000`. Then set the Supabase **Site URL** and **Redirect URLs** to your public `https://` address, otherwise confirmation and password-reset links point to the wrong place.

## The Docker setup

### The files

| File | Role |
| --- | --- |
| [Dockerfile](Dockerfile) | Recipe for the app image: installs the dependencies, builds the app and packs the result into a small runtime image. |
| [docker-compose.yml](docker-compose.yml) | Describes the two services, `dma` (the app) and `db-setup` (a one-off database job), and feeds them the values from `.env`. |
| [.dockerignore](.dockerignore) | Keeps `.env`, `node_modules` and other local files out of the build, so no secrets end up in the image. |
| [.env.example](.env.example) | Template for your own `.env` with all settings. |
| [scripts/db-setup.sh](scripts/db-setup.sh) | The script that the `db-setup` service runs. |

### How the image is built

`docker compose up -d --build` (or `docker compose build`) builds the image `dma-tool:latest` from the Dockerfile in three stages:

1. **Dependencies** (`oven/bun` image): installs exactly the package versions in `bun.lock`. The build fails if `package.json` and `bun.lock` disagree, so every build uses the same, tested versions.
2. **Build** (`node:22` image): copies the source code and runs `vite build`. This compiles the browser code and the Node server into the folder `.output/`. The public `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are passed in as build arguments, because the browser code needs them to talk to Supabase.
3. **Runtime** (`node:22-slim` image): contains only `.output/`, no source code, no development tools and no `.env`. It runs `node .output/server/index.mjs` as the unprivileged `node` user on port 3000, with a health check that requests the sign-in page every 30 seconds.

Settings therefore come in at two moments:

| Moment | Variables | After a change |
| --- | --- | --- |
| Build time (compiled into the browser code; public) | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | rebuild: `docker compose up -d --build` |
| Run time (environment of the container; may be secret) | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` | restart: `docker compose up -d` |

Docker Compose reads `.env` automatically from the project folder; you never need to pass it yourself.

### The services

- **`dma`** is the app. Compose builds the image, publishes container port 3000 on host port `PORT` (default 3000) and restarts the container automatically, also after a reboot of the host.
- **`db-setup`** only runs when you ask for it (`docker compose run --rm db-setup`). It starts a temporary `postgres:17-alpine` container that connects to `DATABASE_URL` with `psql` and:
  1. applies every SQL file in `drizzle/migrations/` that has not been applied yet, in order, each in its own transaction. It keeps track in the table `dma_meta.applied_migrations`, so running it again only applies new files;
  2. puts `ADMIN_EMAIL` on the invitation list, and gives that account the admin role once it exists.

  `--rm` removes the temporary container afterwards.

### Without Docker Compose

The same with plain Docker commands:

```sh
# build (the public Supabase values go into the browser code)
docker build -t dma-tool \
  --build-arg SUPABASE_URL=https://your-project-ref.supabase.co \
  --build-arg SUPABASE_PUBLISHABLE_KEY=sb_publishable_... .

# run (the other settings are read from .env at start-up)
docker run -d --name dma --restart unless-stopped \
  --env-file .env -e PORT=3000 -p 3000:3000 dma-tool
```

`-e PORT=3000` keeps the app inside the container on port 3000, whatever `PORT` says in `.env`. Note that `docker run --env-file` does not remove quotes: write `KEY=value`, not `KEY="value"`.

The image does not depend on a Docker host; to run it on another server, push it to a registry (`docker tag` and `docker push`) or build it there from this repository.

## Troubleshooting

| Problem | Cause and solution |
| --- | --- |
| `required variable SUPABASE_URL is missing a value` | There is no `.env`, or it lacks this value. Run `cp .env.example .env` in the project folder and fill it in. |
| `db-setup` cannot connect, or times out | Use the **Session pooler** connection string from Supabase (the direct one needs IPv6). Special characters in the database password must be URL-encoded in `DATABASE_URL` (for example `@` as `%40`). |
| After signing in: "Dit e-mailadres heeft geen toegang tot de DMA-tool" | The address is not on the invitation list. Set it as `ADMIN_EMAIL` and run `docker compose run --rm db-setup`, or let an administrator invite it. |
| The confirmation or password-reset email does not arrive | Supabase's built-in mail service sends only a few emails per hour. Configure your own SMTP server in Supabase, or turn off email confirmation. |
| Links in emails point to `localhost` or the wrong address | Set **Site URL** and **Redirect URLs** in Supabase (Authentication → URL Configuration) to the address users open. |
| No admin screen after signing up as `ADMIN_EMAIL` | Run `docker compose run --rm db-setup` once more after creating the account, then sign out and in again. |
| Respondents get an error when they open a self-assessment link, or the admin overview stays empty | `SUPABASE_SERVICE_ROLE_KEY` is missing or wrong in `.env`. Fix it and run `docker compose up -d`. |
| "Generate report" fails | Check `AI_API_KEY`, `AI_BASE_URL` and `AI_MODEL`. The reason is in the logs: `docker compose logs dma`. |
| `port is already allocated` | Another program uses that port. Choose another `PORT` in `.env` and run `docker compose up -d`. |
| The app shows old Supabase settings after a change | `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are built into the image: run `docker compose up -d --build`. |

## AI-written report text

The AI feature works with any API that speaks the OpenAI chat completions format. Set these three variables in `.env` and restart:

| Provider | `AI_BASE_URL` | `AI_MODEL` |
| --- | --- | --- |
| OpenAI | `https://api.openai.com/v1` | a model name from your OpenAI account |
| LiteLLM or another gateway | the gateway's address | a model the gateway offers |
| Ollama on the same machine | `http://host.docker.internal:11434/v1` | a model you pulled, for example `llama3.1` (use any non-empty `AI_API_KEY`) |

The scores, statements and assessor notes of an assessment are sent to this provider when someone clicks "Generate report". Choose a provider that fits your organisation's rules for that data. Without `AI_API_KEY`, everything except "Generate report" and the assistant works as usual.

## Assessment models

Built-in models live in [src/legacy/models/](src/legacy/models/) and are listed from oldest to newest in [index.ts](src/legacy/models/index.ts); the last one is the default for new assessments. Current models:

| Model id | Name |
| --- | --- |
| `nxtgen_2026_11` | NXTGEN november 2026 (na review) |
| `nxtgen_2026_12` | NXTGEN december 2026 (question set of 19 December 2026; default) |

Administrators can import their own model as an Excel workbook in the app (**Admin → Assessment definitions**). The workbook has the sheets `Meta`, `Levels`, `Dimensions`, `Criteria` and `Bullets`; in `Bullets`, the `type` column holds `C` for a capability and `B` for a barrier. An imported model can be selected under **Settings**.

## Self-assessment statements

The self-assessment (DMA light) has 36 statements: for each of the 18 criteria one capability and one barrier, which respondents rate on a 5-point scale (barriers are reverse scored). They are version 3.2 of 19 December 2026, aligned with the question set of the built-in model `nxtgen_2026_12`, in Dutch and English. The database setup loads them into the table `public.self_assessment_statements` (migration [0007](drizzle/migrations/0007_self_assessment_statements_v3_2.sql)).

To use other statements, edit that table in the Supabase **Table Editor** or **SQL Editor**, or add a migration that updates statements by their `code`. Keep the codes stable: stored answers and the per-criterion scores depend on them.

## Reports

From the results tab of an assessment (or the companies overview):

- **PDF** and **Word**: download the report directly. It always contains the score table and the radar charts.
- **Generate report**: asks the AI model for the narrative texts. The result appears in an editable text field, where lines starting with `##` (sections) and `###` (recommendations) place each text in the right chapter. Edit the text, then download the PDF or Word file.

When the same organisation (matched on name) has an earlier assessment, the report shows both measurements in the table and the radar charts.

## Contributing

[AGENTS.md](AGENTS.md) lists the rules the code follows, for example that AI stays server-side, that private data stays per user, and how scoring and reports are kept consistent. Database changes go in a new numbered SQL file in `drizzle/migrations/`.

## License and citation

This work is licensed under the [Creative Commons Attribution 4.0 International License (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/); see [LICENSE](LICENSE). You may use, share and adapt it, also commercially, as long as you give appropriate credit, link to the license and indicate what you changed.

Please credit it as:

> Wageningen University & Research (2026). *DMA tool: Digital Maturity Assessment for agrifood organisations*, developed for NXTGEN Hightech Agrifood. https://github.com/TeamWalabi/dma-tool

[CITATION.cff](CITATION.cff) has the same reference in a machine-readable form; GitHub shows it under "Cite this repository".
