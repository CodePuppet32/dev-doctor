FROM node:22-alpine AS base
WORKDIR /app
COPY package.json pnpm-workspace.yaml turbo.json ./
COPY packages ./packages
COPY apps/webhook ./apps/webhook
RUN corepack enable && pnpm install --frozen-lockfile
RUN pnpm --filter @devdoctor/webhook build
CMD ["node", "apps/webhook/dist/src/main.js"]
