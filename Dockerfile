FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
COPY packages/shared ./packages/shared
COPY backend ./backend
COPY apps/mobile/package.json ./apps/mobile/
RUN npm install
RUN npm run build -w packages/shared
RUN npm run build -w backend

FROM node:20-alpine
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared ./packages/shared
COPY --from=builder /app/backend ./backend
COPY package.json ./
ENV NODE_ENV=production
EXPOSE 4000
CMD ["npm", "start", "-w", "backend"]
