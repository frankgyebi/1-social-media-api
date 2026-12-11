# Social Media API

A production-oriented social media backend built with Node.js, Express, PostgreSQL, Prisma, Redis, and Socket.IO.

**Author:** Frank Gyebi

## Overview

This service provides the core backend for a social platform: authentication, profiles, follows, posts/media, likes, threaded comments, a personalized feed, notifications (real-time + stored), content reporting, and moderation controls.

## Features

- User registration/login with JWT access + refresh token rotation
- User profiles and privacy settings
- Follow/unfollow + follower/following lists
- Posts with text and media attachments
- Likes and comments (nested replies)
- Personalized feed (fan-out-on-read, Redis-cached first page)
- Stored notifications + real-time delivery via Socket.IO
- User search with pagination/filtering
- Content reporting and moderation workflow (admin/moderator)
- Secure media uploads (local dev, S3-compatible adapter path)
- Rate limiting, Helmet, validation, centralized error handling

## Tech stack

- Node.js 20+, Express.js (ES Modules)
- PostgreSQL + Prisma ORM
- Redis (cache)
- JWT (access/refresh rotation)
- Zod validation
- Socket.IO (real-time notifications)
- Pino logging
- Vitest + Supertest
- Docker / Docker Compose

## Architecture

```text
src/
├── config/          # env, logger, redis, swagger
├── database/        # prisma client
├── middleware/      # auth, validation, errors, rate limit, upload
├── modules/
│   ├── auth/        # register/login/refresh/logout
│   ├── users/       # profiles, privacy, follow graph, search
│   ├── posts/       # posts, likes, media
│   ├── comments/    # comments + replies
│   ├── feed/        # personalized feed
│   ├── notifications/
│   ├── moderation/  # reports + admin review
│   └── uploads/
├── routes/          # API route aggregator
├── sockets/         # Socket.IO setup
├── jobs/            # async notification job helper
├── utils/           # errors, tokens, password, responses
├── app.js
└── server.js
```

## Database schema

Prisma models (PostgreSQL):

- `User`, `Profile`, `PrivacySetting`, `RefreshToken`
- `Follow` (unique follower/following pair)
- `Post`, `Comment` (self-relation for replies), `Like` (unique user/post)
- `Notification`
- `Report` (moderation workflow)

See [`prisma/schema.prisma`](./prisma/schema.prisma) and [`prisma/migrations/`](./prisma/migrations/).

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Set at least `DATABASE_URL`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`.

### 3. Run migrations

```bash
npm run prisma:generate
npm run prisma:migrate
```

### 4. Start the server

```bash
npm run dev
```

- API: `http://localhost:3001/api/v1`
- Swagger: `http://localhost:3001/api-docs`
- Health: `http://localhost:3001/health`

## Docker

```bash
cp .env.example .env
docker compose up --build
```

This starts the API, PostgreSQL, and Redis.

## API overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/auth/register` | Register |
| POST | `/api/v1/auth/login` | Login |
| POST | `/api/v1/auth/refresh` | Rotate refresh token |
| POST | `/api/v1/auth/logout` | Logout current session |
| POST | `/api/v1/auth/logout-all` | Revoke all sessions |
| GET | `/api/v1/auth/me` | Current user |
| GET | `/api/v1/users/search` | Search users |
| GET | `/api/v1/users/:username/profile` | Public profile |
| PATCH | `/api/v1/users/me/profile` | Update profile |
| PATCH | `/api/v1/users/me/privacy` | Update privacy |
| POST/DELETE | `/api/v1/users/:id/follow` | Follow/unfollow |
| GET | `/api/v1/users/:id/followers` | Followers |
| GET | `/api/v1/users/:id/following` | Following |
| POST | `/api/v1/posts` | Create post (JSON or multipart media) |
| GET | `/api/v1/posts` | List/search posts |
| GET/PATCH/DELETE | `/api/v1/posts/:id` | Post detail/update/delete |
| POST/DELETE | `/api/v1/posts/:id/like` | Like/unlike |
| GET | `/api/v1/posts/:id/likes` | Likes |
| GET/POST | `/api/v1/posts/:postId/comments` | List/create comments |
| GET | `/api/v1/comments/:id/replies` | List replies |
| DELETE | `/api/v1/comments/:id` | Delete comment |
| GET | `/api/v1/feed` | Personalized feed |
| GET | `/api/v1/notifications` | List notifications |
| PATCH | `/api/v1/notifications/:id/read` | Mark read |
| POST | `/api/v1/notifications/read-all` | Mark all read |
| POST | `/api/v1/moderation/reports` | Create report |
| GET/PATCH | `/api/v1/moderation/reports` | List/review reports (admin/moderator) |
| POST | `/api/v1/uploads/media` | Upload media |

Full request/response details: Swagger UI at `/api-docs`.

## Authentication

- `Authorization: Bearer <access_token>`
- Refresh tokens are rotated on use and stored hashed in the database.
- Reuse of a revoked refresh token revokes the token family.

## Testing

```bash
npm test
```

The default suite runs with Vitest + Supertest and uses mocked Prisma/Redis for fast, deterministic execution in any environment (covers auth, validation, RBAC, posts/comments/feed, moderation, error handling).

For real database integration tests:

```bash
# point DATABASE_URL to a test Postgres DB, then:
npm run test:integration
```

## Notes

- Feed uses fan-out-on-read with Redis caching for the first page.
- Socket.IO authenticates via JWT and pushes `notification:new` events to `user:<id>` rooms.
- Uploads default to local disk in dev; the upload layer is structured for S3-compatible storage.
- The async notification job (`src/jobs/notification.job.js`) is an explicit swap point for BullMQ/Redis queues.
