# Architecture

## System Diagram

```mermaid
flowchart TB
    subgraph Clients
        Web[Web Browser]
        iOS[iOS App]
        Android[Android App]
        Kiosk[Touch Kiosk / LED Screen]
    end

    subgraph Frontend["Expo React Native"]
        Router[Expo Router]
        Screens[User + Admin Screens]
        Offline[Offline Queue]
        Store[Zustand State]
    end

    subgraph Backend["Express API"]
        Auth[JWT Auth]
        RateLimit[Rate Limiter]
        Gen[Generation Service]
        Frame[Frame Service]
        Mod[Moderation]
        QR[QR Service]
        Analytics[Analytics]
    end

    subgraph AI["AI Provider Layer"]
        Registry[Provider Registry]
        OpenAI[OpenAI]
        Mock[Mock Provider]
        Future[Flux / SD / Gemini]
    end

    subgraph Supabase
        PG[(PostgreSQL)]
        Storage[(Storage Bucket)]
        RT[Realtime]
    end

    Clients --> Frontend
    Frontend --> Backend
    Backend --> AI
    Backend --> Supabase
    Frontend --> RT
    Registry --> OpenAI
    Registry --> Mock
    Registry -.-> Future
```

## Data Flow: User Generation

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant B as Backend
    participant AI as AI Providers
    participant S as Supabase

    U->>F: Start Event
    F->>B: POST /session
    B->>S: Create user_session
    B-->>F: sessionToken

    U->>F: Speak or Type Prompt
    F->>B: POST /generate

    alt Voice Input
        B->>AI: Speech-to-Text
        AI-->>B: Transcript
    end

    B->>B: Moderate + Enhance Prompt
    B->>AI: Generate Image
    AI-->>B: Image Buffer
    B->>B: Apply Event Frame Overlay
    B->>S: Upload Image
    B->>AI: Generate Video
    AI-->>B: Video Buffer
    B->>S: Upload Video
    B->>B: Create QR Code
    B->>S: Save Records + Analytics
    B-->>F: Result + QR
    F-->>U: Display + Share
```

## Folder Structure

```
audio-reactive-ai-experience/
├── apps/mobile/                 # Expo app
│   ├── app/                     # File-based routing
│   │   ├── event/[slug]/        # User flow screens
│   │   ├── share/[code]/        # QR destination
│   │   └── admin/               # Admin panel
│   └── src/
│       ├── components/          # Reusable UI
│       ├── services/            # API + offline
│       ├── stores/              # Zustand state
│       └── constants/
├── backend/
│   └── src/
│       ├── config/
│       ├── middleware/          # Auth, rate limit, validation
│       ├── routes/              # Public + admin routes
│       └── services/
│           ├── ai/              # Provider abstraction
│           ├── frame/           # Frame overlay
│           ├── generation/      # Orchestration
│           ├── moderation/
│           ├── qr/
│           ├── storage/
│           └── analytics/
├── packages/shared/             # Shared types
└── supabase/migrations/         # Database schema
```

## Design Principles

1. **Clean Architecture**: Services separated from routes; AI providers behind abstraction
2. **Feature-Based**: Each domain (generation, frames, QR) is self-contained
3. **Type Safety**: Shared types between frontend and backend
4. **Offline-First Queue**: Failed requests queued in AsyncStorage
5. **Security**: JWT admin auth, rate limiting, input sanitization, moderation

## Database Relationships

```
events 1──* event_frames
events 1──* user_sessions
events 1──* generated_images
events 1──* generated_videos
events 1──* qr_codes
events 1──* downloads
events 1──* analytics

user_sessions 1──* generated_images
user_sessions 1──* generated_videos

generated_images 1──1 generated_videos
generated_images 1──1 qr_codes
event_frames 1──* generated_images
```

## AI Provider Abstraction

The `AIProviderRegistry` allows swapping providers via environment variables:

```typescript
aiRegistry.getImageProvider('openai')  // or 'mock', 'flux', etc.
aiRegistry.getVideoProvider('mock')
aiRegistry.getSpeechProvider('openai')
aiRegistry.getPromptProvider('openai')
```

New providers implement interfaces in `backend/src/services/ai/types.ts` and register in `registry.ts`.
