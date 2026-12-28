FROM node:24-bookworm-slim AS base
WORKDIR /app
RUN chown node:node /app
USER node
COPY --chown=node:node package.json package-lock.json ./
COPY --chown=node:node scripts ./scripts
EXPOSE 3000

FROM base AS development
RUN npm ci --no-audit --no-fund
COPY --chown=node:node nest-cli.json tsconfig*.json ./
COPY --chown=node:node src ./src
COPY --chown=node:node test ./test
# Let Nest stop the API process directly on reload, even without ps in the slim image.
CMD ["./node_modules/.bin/nest", "start", "--watch", "--no-shell"]

FROM development AS build
RUN npm run build

FROM base AS production
ENV NODE_ENV=production
RUN npm ci --omit=dev --no-audit --no-fund
COPY --from=build --chown=node:node /app/dist ./dist
CMD ["node", "dist/main.js"]
