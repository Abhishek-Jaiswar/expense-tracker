# syntax=docker/dockerfile:1
# =============================================================================
# Multi-stage Dockerfile for the Next.js frontend.
#   deps     -> install node_modules from the lockfile (cached layer)
#   dev      -> `next dev` with source bind-mounted by docker-compose.yml
#   builder  -> `next build` producing .next/standalone
#   runtime  -> minimal image: node + standalone server, non-root
# =============================================================================

ARG NODE_VERSION=24

FROM node:${NODE_VERSION}-alpine AS base
# corepack ships with Node and provides the exact pnpm version pinned in
# package.json's "packageManager" field.
RUN corepack enable
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ---------------------------------------------------------------------------
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# ---------------------------------------------------------------------------
FROM base AS dev
COPY --from=deps /app/node_modules ./node_modules
COPY . .
EXPOSE 3000
CMD ["pnpm", "dev", "--hostname", "0.0.0.0"]

# ---------------------------------------------------------------------------
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

# ---------------------------------------------------------------------------
FROM node:${NODE_VERSION}-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs
# The standalone output includes a minimal server.js and only the node_modules
# files actually used. Static assets must be copied in alongside it.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
