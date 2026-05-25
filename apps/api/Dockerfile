FROM node:22-alpine AS base
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY prisma ./prisma
COPY packages ./packages
COPY scripts ./scripts
COPY apps/api ./apps/api
RUN corepack enable && pnpm install --frozen-lockfile
RUN pnpm db:generate
RUN pnpm --filter @devdoctor/api build
CMD ["pnpm", "--filter", "@devdoctor/api", "start"]
