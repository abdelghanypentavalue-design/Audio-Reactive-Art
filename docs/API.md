# API Documentation

Base URL: `http://localhost:4000` (development)

All responses follow the format:

```json
{
  "success": true,
  "data": { ... },
  "error": "message if failed"
}
```

## Public Endpoints

### Health Check

```
GET /api/health
```

### Get Event

```
GET /api/events/:slug
```

Returns event branding, colors, and settings for the activation screen.

### Create Session

```
POST /api/events/:slug/session
```

Creates a new user session. Returns `sessionToken` and `sessionId`.

### Generate Content

```
POST /api/events/:slug/generate
```

Rate limited. Request body:

```json
{
  "sessionToken": "abc123",
  "inputType": "text",
  "prompt": "A cosmic neon landscape"
}
```

For voice input:

```json
{
  "sessionToken": "abc123",
  "inputType": "voice",
  "audioBase64": "<base64-encoded audio>",
  "audioMimeType": "audio/webm"
}
```

Response includes `image`, `video`, `qrCode`, `shareUrl`, and `qrDataUrl`.

### Gallery

```
GET /api/events/:slug/gallery?page=1&pageSize=20
```

Paginated gallery of generated images and videos.

### Share Page Data

```
GET /api/share/:code
```

Returns image, video, and event branding for QR destination page. Increments scan count.

### Track Download

```
POST /api/downloads
```

```json
{
  "eventId": "uuid",
  "sessionId": "uuid",
  "assetType": "image",
  "assetId": "uuid"
}
```

## Admin Endpoints

All admin endpoints require `Authorization: Bearer <token>` header.

### Login

```
POST /api/admin/login
```

```json
{
  "email": "abdelghany@admin.com",
  "password": "shutterstudio"
}
```

### Events CRUD

```
GET    /api/admin/events
POST   /api/admin/events
PUT    /api/admin/events/:id
DELETE /api/admin/events/:id
```

Create event body:

```json
{
  "slug": "cocacola2026",
  "name": "Coca-Cola 2026 Activation",
  "primary_color": "#E61A27",
  "secondary_color": "#FFFFFF",
  "accent_color": "#000000",
  "settings": {
    "welcome_title": "Create Your Coke Art",
    "enable_voice": true,
    "enable_text": true
  }
}
```

### Upload Frame

```
POST /api/admin/events/:eventId/frames
Content-Type: multipart/form-data

frame: <image file>
name: "Main Frame"
version: 1
```

### Upload Logo / Background

```
POST /api/admin/events/:eventId/logo
POST /api/admin/events/:eventId/background
```

### Gallery Management

```
GET /api/admin/events/:eventId/gallery
DELETE /api/admin/assets/:type/:id
```

### Analytics

```
GET /api/admin/events/:eventId/analytics
```

Returns: `total_sessions`, `total_images`, `total_videos`, `total_downloads`, `total_qr_scans`, `average_session_time`, `storage_used_bytes`.

### Moderation

```
GET    /api/admin/moderation/blocked-words
POST   /api/admin/moderation/blocked-words
DELETE /api/admin/moderation/blocked-words/:id
```

### Storage

```
GET /api/admin/storage
```

### Audit Logs

```
GET /api/admin/audit-logs
```

Requires `super_admin` role.

## Error Codes

| Status | Meaning |
|--------|---------|
| 400 | Validation error, blocked content |
| 401 | Authentication required |
| 403 | Insufficient permissions |
| 404 | Resource not found |
| 429 | Rate limit exceeded |
| 500 | Server error |
