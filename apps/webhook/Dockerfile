FROM node:22-alpine AS base
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY packages ./packages
COPY apps/webhook ./apps/webhook
RUN corepack enable && pnpm install --frozen-lockfile
RUN pnpm --filter @devdoctor/webhook build
CMD ["pnpm", "--filter", "@devdoctor/webhook", "start"]
