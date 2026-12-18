FROM node:20-slim AS dependencies

WORKDIR /app

COPY package*.json ./
RUN npm ci --ignore-scripts

COPY prisma ./prisma
RUN npx prisma generate
RUN npm prune --omit=dev --ignore-scripts

FROM node:20-slim AS runtime

ENV NODE_ENV=production

WORKDIR /app

COPY --from=dependencies /app/node_modules ./node_modules
COPY . .

USER node

EXPOSE 5000

CMD ["node", "server.js"]
