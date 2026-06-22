# Deployment Guide

## Architecture Overview

| Component | Platform | Recommendation |
|-----------|----------|----------------|
| Frontend (Web) | Vercel / Netlify / Expo EAS | Static export from Expo |
| Frontend (Mobile) | Expo EAS Build | iOS + Android binaries |
| Backend API | Railway / Render / AWS ECS | Node.js container |
| Database | Supabase | Managed PostgreSQL |
| Storage | Supabase Storage | CDN-enabled bucket |
| Realtime | Supabase Realtime | Built-in |

## 1. Supabase Setup

1. Create project at [supabase.com](https://supabase.com)
2. Run SQL migrations from `supabase/migrations/`
3. Create storage bucket `arae-assets`:
   - Public access for generated assets
   - Max file size: 50MB
4. Enable Realtime for `generated_images`, `generated_videos`, `user_sessions`
5. Copy URL and keys to environment variables

## 2. Backend Deployment

### Docker (recommended)

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
COPY packages/shared ./packages/shared
COPY backend ./backend
RUN npm install && npm run build -w packages/shared && npm run build -w backend
EXPOSE 4000
CMD ["npm", "start", "-w", "backend"]
```

### Environment Variables (Production)

```env
NODE_ENV=production
PORT=4000
API_BASE_URL=https://api.yourdomain.com
FRONTEND_URL=https://app.yourdomain.com
CORS_ORIGINS=https://app.yourdomain.com
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=xxx
JWT_SECRET=<generate-64-char-random-string>
OPENAI_API_KEY=sk-xxx
AI_IMAGE_PROVIDER=openai
QR_BASE_URL=https://app.yourdomain.com/share
```

### Seed Admin

```bash
npm run seed -w backend
```

## 3. Frontend Deployment

### Web (Static Export)

```bash
cd apps/mobile
npx expo export --platform web
```

Deploy `dist/` folder to Vercel/Netlify with:

```env
EXPO_PUBLIC_API_URL=https://api.yourdomain.com
EXPO_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=xxx
```

### Mobile (EAS Build)

```bash
npm install -g eas-cli
eas build --platform all
```

Configure `app.json` with production bundle identifiers.

## 4. DNS & Routing

| Route | Target |
|-------|--------|
| `app.yourdomain.com` | Frontend |
| `api.yourdomain.com` | Backend |
| `app.yourdomain.com/event/:slug` | Event activation |
| `app.yourdomain.com/share/:code` | QR destination |
| `app.yourdomain.com/admin` | Admin panel |

## 5. CDN & Caching

- Supabase Storage serves assets via CDN automatically
- Set cache headers on static frontend assets (1 year)
- API responses: no-cache for generation, 5min cache for event config

## 6. SSL/TLS

All endpoints must use HTTPS in production. Supabase and major hosts provide this automatically.

## 7. Monitoring

Recommended:
- **Sentry** for error tracking
- **Supabase Dashboard** for database metrics
- **Uptime monitoring** on `/api/health`

## 8. Event-Day Checklist

- [ ] Verify Supabase connection
- [ ] Test generation end-to-end
- [ ] Upload event frames and logos
- [ ] Test QR codes on mobile devices
- [ ] Verify kiosk display (landscape mode)
- [ ] Check rate limits for expected traffic
- [ ] Backup event configuration

## 9. Scaling

For high-traffic events:
- Increase backend instances (horizontal scaling)
- Use Supabase connection pooling (PgBouncer)
- Consider Redis for rate limiting
- Pre-warm AI provider connections
- Use CDN for gallery thumbnails
