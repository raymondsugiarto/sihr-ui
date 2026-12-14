# syntax=docker/dockerfile:1.7
# ----------------------------------------------------------------------------
# siHR web images - ONE Dockerfile for the three Next.js apps in this workspace.
#   docker build --build-arg APP=merchant --build-arg BASE_PATH=/merchant -t sihr-merchant .
#   docker build --build-arg APP=admin    --build-arg BASE_PATH=/admin    -t sihr-admin    .
#   docker build --build-arg APP=web      -t sihr-web      .
# Published to ghcr.io/<owner>/sihr-<app> by .github/workflows/publish.yml and deployed
# as a Portainer stack from docker-compose.yml.
#
# One domain (sihr.b8space.com): website at /, portals under /merchant and /admin (BASE_PATH,
# fixed at build time), API at /api. The portals are NOT given NEXT_PUBLIC_API_BASE_URL: they
# call same-origin /api/v1 and the reverse proxy forwards /api to the API container.
# ----------------------------------------------------------------------------
ARG NODE_VERSION=22-alpine

FROM node:${NODE_VERSION} AS builder
ARG APP
ARG BASE_PATH=
RUN test -n "$APP" || (echo "build-arg APP is required: merchant | admin | web" && exit 1)
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.33.2 --activate

# Public website settings are inlined at build time (apps/web only reads these).
ARG NEXT_PUBLIC_SITE_URL=https://sihr.b8space.com
ARG NEXT_PUBLIC_MERCHANT_URL=https://sihr.b8space.com/merchant
ARG NEXT_PUBLIC_CONTACT_EMAIL=hi.b8space@gmail.com
ARG NEXT_PUBLIC_PLAY_STORE_URL=
ENV NEXT_TELEMETRY_DISABLED=1 \
    NEXT_BASE_PATH=$BASE_PATH \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_MERCHANT_URL=$NEXT_PUBLIC_MERCHANT_URL \
    NEXT_PUBLIC_CONTACT_EMAIL=$NEXT_PUBLIC_CONTACT_EMAIL \
    NEXT_PUBLIC_PLAY_STORE_URL=$NEXT_PUBLIC_PLAY_STORE_URL

COPY . .
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile
RUN pnpm --filter "@hr/${APP}" build \
 && mkdir -p "apps/${APP}/public"

FROM node:${NODE_VERSION} AS runner
ARG APP
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    APP=${APP}
RUN addgroup --system --gid 1001 nodejs \
 && adduser  --system --uid 1001 --ingroup nodejs nextjs

# `output: "standalone"` with outputFileTracingRoot at the workspace root puts the server at
# apps/<app>/server.js inside apps/<app>/.next/standalone, plus two asset folders to copy in.
COPY --from=builder --chown=nextjs:nodejs /app/apps/${APP}/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/${APP}/.next/static ./apps/${APP}/.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/${APP}/public ./apps/${APP}/public

USER nextjs
EXPOSE 3000
CMD ["sh", "-c", "exec node apps/${APP}/server.js"]

LABEL org.opencontainers.image.source="https://github.com/raymondsugiarto/sihr-ui" \
      org.opencontainers.image.licenses="Proprietary"
