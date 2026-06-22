# Audio Reactive AI Experience

Enterprise-grade AI Interactive Audio-Reactive Brand Activation Platform for events, festivals, and brand activations.

## Features

- **User Experience**: Welcome → Speak/Type → AI Generation → Result + QR Code
- **AI Generation**: Image + 15-second branded video with frame overlay
- **Event Mode**: Unlimited events with unique URLs (`/event/cocacola2026`)
- **Admin Panel**: Events, branding, gallery, analytics, moderation, storage
- **Live Gallery**: Realtime updates via Supabase
- **QR Sharing**: Persistent share pages with download links
- **Offline Mode**: Queue generations locally, sync when reconnected
- **Multi-Platform**: Web, iOS, Android via Expo
- **Provider Abstraction**: OpenAI, Flux, Stable Diffusion, Gemini ready

## Quick Start

### Prerequisites

- Node.js 20+
- npm 10+
- Supabase account (optional for local dev with mock AI)
- FFmpeg (optional, for video encoding)

### Installation

```bash
# Clone and install
cd "Audio-Reactive Art"
npm install

# Copy environment variables
cp .env.example .env

# Build shared package
npm run build -w packages/shared
```

### Run Development

```bash
# Terminal 1: Backend API
npm run dev:backend

# Terminal 2: Frontend (Web)
npm run dev:mobile
```

- API: http://localhost:4000
- Web App: http://localhost:8081
- Demo Event: http://localhost:8081/event/demo-event
- Admin: http://localhost:8081/admin

### Admin Credentials

| Field    | Value                 |
|----------|-----------------------|
| Email    | abdelghany@admin.com  |
| Password | shutterstudio         |

## Project Structure

```
├── apps/mobile/          # Expo React Native (Web + iOS + Android)
├── backend/              # Express.js API server
├── packages/shared/      # Shared TypeScript types & validation
├── supabase/migrations/  # Database schema
└── docs/                 # API, deployment, architecture
```

## Environment Variables

See `.env.example` for full list. Key variables:

| Variable | Description |
|----------|-------------|
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side Supabase key |
| `JWT_SECRET` | Admin auth secret |
| `OPENAI_API_KEY` | OpenAI for images/speech (optional) |
| `AI_IMAGE_PROVIDER` | `mock` or `openai` |

## Database Setup

1. Create a Supabase project
2. Run migrations in `supabase/migrations/`
3. Create storage bucket `arae-assets` (public)
4. Seed admin: `npm run seed -w backend`

## Documentation

- [API Documentation](docs/API.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Testing Strategy](docs/TESTING.md)

## License

Proprietary — Shutter Studio
