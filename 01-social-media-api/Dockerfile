# Author: Frank Gyebi
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev=false

COPY prisma ./prisma
RUN npx prisma generate

COPY src ./src

ENV NODE_ENV=production
EXPOSE 3001

CMD ["sh", "-c", "npx prisma migrate deploy && node src/server.js"]
