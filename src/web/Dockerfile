# Build context: repository root (the build bundles docs/api/openapi.yaml).
# docker build -f src/web/Dockerfile .

FROM oven/bun:1-alpine AS deps
WORKDIR /repo/src/web
COPY src/web/package.json src/web/bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts

# Also used as the one-off migration job (`bun run db:migrate`).
FROM deps AS build
COPY docs/api /repo/docs/api
COPY src/web ./
RUN bun --bun run postinstall && bun --bun run build

FROM node:24-alpine AS runtime
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /repo/src/web/.output ./.output
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:3000/health || exit 1
CMD ["node", ".output/server/index.mjs"]
