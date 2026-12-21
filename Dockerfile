# syntax=docker/dockerfile:1
# DMA tool as a Node server. Build and run with `docker compose up -d --build`
# (see README.md).

# 1. Install dependencies exactly as locked in bun.lock.
FROM oven/bun:1 AS deps
WORKDIR /app
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile

# 2. Build the app.
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# The public Supabase URL and publishable key are compiled into the browser code.
ARG SUPABASE_URL
ARG SUPABASE_PUBLISHABLE_KEY
RUN test -n "$SUPABASE_URL" && test -n "$SUPABASE_PUBLISHABLE_KEY" \
    || (echo "SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY must be set in .env" >&2; exit 1)
ENV SUPABASE_URL=$SUPABASE_URL \
    SUPABASE_PUBLISHABLE_KEY=$SUPABASE_PUBLISHABLE_KEY
RUN node node_modules/vite/bin/vite.js build

# 3. Small runtime image: only the built server and assets.
FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000
COPY --from=build --chown=node:node /app/.output ./.output
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/auth').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# Server settings (SUPABASE_*, AI_*) are read at runtime from the environment.
CMD ["node", ".output/server/index.mjs"]
