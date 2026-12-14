# The onemana.dev site as one container. Three stages: install the locked
# dependencies, build (next build), and run the standalone server
# (next.config: output "standalone") as the unprivileged `node` user on port
# 3000.
#
# The NEXT_PUBLIC_* values are baked in at build time. Unset, they take the
# defaults in lib/site.ts, which are the live site's. Pass --build-arg to
# override one. Run-time secrets (GITHUB_TOKEN, RELEASES_WEBHOOK_SECRET) are
# given to `docker run`, never to the build.
#
#   docker build -t onemana-web:<sha12> --build-arg GIT_SHA=<sha> .
#   docker run -p 3000:3000 onemana-web:<sha12>
#
# Node 22: Node 20 reached end of life on 30 Apr 2026.
# No "# syntax=" line: BuildKit's built-in frontend (Docker 23+) has RUN --mount,
# and a syntax line asks Docker Hub for docker/dockerfile on every build.
ARG NODE_IMAGE=node:22-alpine

FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,id=onemana-web-npm,target=/root/.npm \
    npm ci --no-audit --no-fund

FROM ${NODE_IMAGE} AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_BACKEND_URL
ARG NEXT_PUBLIC_DEMO_URL
ARG NEXT_PUBLIC_GITHUB_URL
ARG NEXT_PUBLIC_GITHUB_REPO
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ARG GIT_SHA=unknown
LABEL org.opencontainers.image.title="onemana-web" \
      org.opencontainers.image.revision="${GIT_SHA}"
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
# .next stays writable: pages that revalidate (pricing, blog, docs,
# changelog) write their new copies under .next at run time.
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
USER node
EXPOSE 3000
# Healthy when / answers below 400 without following a redirect.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3000/',{redirect:'manual'}).then(r=>process.exit(r.status<400?0:1),()=>process.exit(1))"
CMD ["node", "server.js"]
