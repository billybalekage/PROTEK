FROM node:24-alpine AS base

WORKDIR /app
RUN apk add --no-cache openssl

FROM base AS build

COPY package*.json ./
RUN npm ci --ignore-scripts

COPY prisma ./prisma
RUN npx prisma generate
COPY . .

FROM base AS production-deps

ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY --from=build /app/node_modules/.prisma/client ./node_modules/.prisma/client

FROM base AS runtime

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=5000

COPY --from=production-deps /app/node_modules ./node_modules
COPY --chown=node:node package.json server.js ./
COPY --chown=node:node src ./src
COPY --chown=node:node prisma ./prisma
RUN mkdir -p /app/storage/kyc && chown -R node:node /app/storage

USER node

EXPOSE 5000

CMD ["node", "server.js"]
