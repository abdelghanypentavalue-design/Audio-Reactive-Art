# Testing Strategy

## Overview

Testing is organized in three layers: unit, integration, and end-to-end.

## Unit Tests

### Backend Services

| Service | Test Focus |
|---------|-----------|
| `moderation.service` | Blocked word detection, prompt sanitization |
| `frame.service` | Image validation, resize, overlay compositing |
| `validation` (shared) | Slug, prompt, voice duration validation |
| `ai/providers/mock` | Deterministic generation output |

### Frontend Components

| Component | Test Focus |
|-----------|-----------|
| `Button` | Variants, disabled/loading states |
| `ScreenContainer` | Responsive layout breakpoints |
| Offline queue | Enqueue, dequeue, retry logic |

**Framework**: Jest + React Native Testing Library

## Integration Tests

### API Routes

```bash
# Example test cases
POST /api/events/demo-event/session → 200 + sessionToken
POST /api/events/demo-event/generate → 200 + image + video + qr
POST /api/admin/login → 200 + JWT token
GET  /api/admin/events → 401 without token
POST /api/events/invalid/generate → 404
```

**Framework**: Supertest against Express app

### Database

- Migration applies cleanly on fresh Supabase instance
- Foreign key constraints enforced
- RLS policies allow public read on active events

## End-to-End Tests

### User Flow

1. Navigate to `/event/demo-event`
2. Click Start
3. Type prompt → Generate
4. Verify result screen with image, video, QR
5. Scan QR → share page loads with downloads

### Admin Flow

1. Login at `/admin`
2. View events list
3. View analytics for event
4. Add/remove blocked word

**Framework**: Playwright (web) or Detox (mobile)

## Manual Testing Checklist

### Event Day

- [ ] Welcome screen loads with branding
- [ ] Voice recording works (30s max)
- [ ] Text prompt with character counter
- [ ] Generation completes in < 60s (mock) / < 120s (OpenAI)
- [ ] Frame overlay applied correctly
- [ ] Video plays with controls
- [ ] QR code scannable on phone
- [ ] Share page downloads work
- [ ] Gallery updates in realtime
- [ ] Portrait and landscape layouts
- [ ] Kiosk touch targets (min 64px)

### Security

- [ ] Rate limiting triggers after threshold
- [ ] Blocked words rejected
- [ ] Admin routes require JWT
- [ ] XSS in prompt sanitized
- [ ] File upload validates MIME type

### Offline

- [ ] Disconnect network during generation
- [ ] Item queued in AsyncStorage
- [ ] Reconnect → auto-retry

## Performance Targets

| Metric | Target |
|--------|--------|
| Welcome screen load | < 2s |
| API health response | < 100ms |
| Image generation (mock) | < 5s |
| Image generation (OpenAI) | < 30s |
| Gallery scroll FPS | 60fps |
| Memory (mobile) | < 200MB |

## CI Pipeline (Recommended)

```yaml
# .github/workflows/ci.yml
- npm install
- npm run typecheck
- npm run build -w packages/shared
- npm run build -w backend
- npm test (when tests added)
- npm run build -w @arae/mobile
```

## Load Testing

For high-traffic events, use k6 or Artillery:

```javascript
// 100 concurrent users generating content
export default function () {
  http.post('/api/events/demo-event/generate', payload);
}
```

Target: 50 concurrent generations without 5xx errors.
