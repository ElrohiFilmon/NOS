# NOS - Notes On Steroids 📚🧠

**🌐 Languages:** [English](README.md) | [አማርኛ](README.am-AM.md) | [日本語](README.ja-JP.md) | [中文](README.zh-CN.md) | [Русский](README.ru-RU.md)

> An AI-powered study companion that transforms your voice recordings into intelligent study materials

[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare)](https://workers.cloudflare.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Hono](https://img.shields.io/badge/Hono-Fast-E36002)](https://hono.dev/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle-ORM-C5F74F)](https://orm.drizzle.team/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)

## 📖 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Architecture](#-architecture)
- [Getting Started](#-getting-started)
- [API Reference](#-api-reference)
- [Project Structure](#-project-structure)
- [Database Schema](#-database-schema)
- [Testing](#-testing)
- [DevOps & CI/CD](#-devops--cicd)
- [Security](#-security)
- [Deployment](#-deployment)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🌟 Overview

**NOS (Notes On Steroids)** is a modern study application designed to help students capture, organize, and learn from their study materials more effectively. The application leverages:

- **Voice-to-Text Transcription**: Record lectures or study sessions using the Web Speech API
- **AI-Powered Analysis**: Google Gemini 3 Flash analyzes transcriptions to identify key concepts
- **Smart Flashcards**: Automatically generate flashcard decks based on your study content
- **Offline Support**: Local SQLite database (via sql.js) ensures your data is always accessible
- **Edge Computing**: Deployed on Cloudflare Workers for global low-latency performance

---

## ✨ Features

### 🎙️ Live Recording
- Real-time speech-to-text transcription
- Visual waveform display during recording
- Automatic save with timestamps
- Support for continuous recording sessions

### 📝 Smart Notes
- Create and organize study notes
- Link notes to transcriptions
- Tag-based organization (coming soon)
- Markdown support (coming soon)

### 🃏 AI-Generated Flashcards
- Automatic flashcard generation from transcriptions
- Spaced repetition tracking
- Confidence scoring (1-5 scale)
- Progress tracking per deck

### 📊 Study Analytics
- Track study sessions
- Monitor flashcard mastery
- View learning progress over time

### 🌙 Modern UI
- Dark/Light theme toggle
- Responsive design (mobile-first)
- Tab-based navigation
- Accessible (ARIA-compliant)

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Client (Browser)                        │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐   │
│  │config.js│ │ api.js  │ │state.js │ │speech.js│ │storage.js│  │
│  └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘   │
│       └───────────┴───────────┴───────────┴───────────┘         │
│                              ▼                                   │
│                    ┌─────────────────┐                           │
│                    │   sql.js (WASM) │ ◄── Offline Storage       │
│                    └─────────────────┘                           │
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼ HTTPS API Calls
┌─────────────────────────────────────────────────────────────────┐
│                   Cloudflare Workers (Edge)                      │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                      Hono Framework                          ││
│  │  ┌───────────┐  ┌────────────────┐  ┌───────────────────┐   ││
│  │  │ routes/   │  │   services/    │  │    middleware     │   ││
│  │  │  api.ts   │  │  database.ts   │  │  CORS, Security   │   ││
│  │  │           │  │  gemini.ts     │  │                   │   ││
│  │  └─────┬─────┘  └───────┬────────┘  └───────────────────┘   ││
│  │        └────────────────┴────────────────────┐               ││
│  └─────────────────────────────────────────────────────────────┘│
│                              │                                   │
│                              ▼                                   │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │              Cloudflare D1 (SQLite at Edge)                  ││
│  │  ┌────────────┐ ┌────────┐ ┌────────────────┐ ┌──────────┐  ││
│  │  │transcription│ │ note  │ │ flashcard_deck │ │ flashcard│  ││
│  │  └────────────┘ └────────┘ └────────────────┘ └──────────┘  ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼ API Call
┌─────────────────────────────────────────────────────────────────┐
│                    Google Gemini 3 Flash                         │
│                 (AI Analysis & Flashcard Generation)             │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later)
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/) (Cloudflare Workers)
- [Google AI API Key](https://ai.google.dev/) (for Gemini)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/ElrohiFilmon/NOS.git
   cd NOS
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   Create a `.dev.vars` file in the project root:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

4. **Set up the database**
   ```bash
   # Create the D1 database
   npx wrangler d1 create nos-db
   
   # Apply migrations
   npx wrangler d1 migrations apply nos-db --local
   ```

5. **Start development server**
   ```bash
   npm run dev
   ```

6. **Open in browser**
   ```
   http://localhost:8787
   ```

### Build Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start local development server |
| `npm run deploy` | Deploy to Cloudflare Workers |
| `npm run db:generate` | Generate database migrations |
| `npm run db:migrate` | Apply migrations locally |
| `npm run db:studio` | Open Drizzle Studio |
| `npm run test` | Run Playwright tests |
| `npm run test:ui` | Run tests with UI |

---

## 📡 API Reference

### Base URL
- **Development**: `http://localhost:8787/api`
- **Production**: `https://your-worker.workers.dev/api`

### Endpoints

#### Health Check
```http
GET /api/health
```
Returns server health status.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

---

#### Get Device Profile
```http
GET /api/me
X-Device-ID: <device-uuid>
```
Returns user's study statistics and profile.

**Response:**
```json
{
  "deviceId": "uuid-string",
  "stats": {
    "totalTranscriptions": 15,
    "totalNotes": 8,
    "totalFlashcardDecks": 5,
    "totalFlashcards": 120,
    "masteredFlashcards": 45
  }
}
```

---

#### Transcriptions

**List Transcriptions**
```http
GET /api/transcriptions
X-Device-ID: <device-uuid>
```

**Create Transcription**
```http
POST /api/transcriptions
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "title": "Physics Lecture 3",
  "content": "Today we discussed Newton's laws of motion..."
}
```

**Update Transcription**
```http
PUT /api/transcriptions/:id
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "title": "Updated Title",
  "content": "Updated content..."
}
```

**Delete Transcription**
```http
DELETE /api/transcriptions/:id
X-Device-ID: <device-uuid>
```

---

#### Notes

**List Notes**
```http
GET /api/notes
X-Device-ID: <device-uuid>
```

**Create Note**
```http
POST /api/notes
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "title": "Chapter Summary",
  "content": "Key points from the chapter..."
}
```

**Update/Delete** - Same pattern as Transcriptions

---

#### Flashcard Decks

**List Decks**
```http
GET /api/flashcards/decks
X-Device-ID: <device-uuid>
```

**Create Deck**
```http
POST /api/flashcards/decks
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "title": "Physics Formulas",
  "description": "Key formulas for final exam"
}
```

**Get Deck with Flashcards**
```http
GET /api/flashcards/decks/:id
X-Device-ID: <device-uuid>
```

---

#### Flashcards

**Create Flashcard**
```http
POST /api/flashcards
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "deckId": 1,
  "question": "What is F=ma?",
  "answer": "Newton's Second Law: Force equals mass times acceleration"
}
```

**Update Flashcard (after study)**
```http
PUT /api/flashcards/:id
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "confidence": 4
}
```

---

#### AI Analysis

**Analyze Transcription**
```http
POST /api/analyze
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "transcriptionId": 1
}
```

**Response:**
```json
{
  "deck": {
    "id": 5,
    "title": "Physics Lecture 3 - Study Cards",
    "description": "Auto-generated flashcards"
  },
  "flashcards": [
    {
      "id": 1,
      "question": "What is Newton's First Law?",
      "answer": "An object at rest stays at rest...",
      "confidence": 3
    }
  ],
  "analysis": {
    "mainTopics": ["Newton's Laws", "Classical Mechanics"],
    "keyConcepts": ["Force", "Mass", "Acceleration"],
    "difficulty": "intermediate"
  }
}
```

---

## 📁 Project Structure

```
NOS/
├── src/                          # Backend source code
│   ├── index.ts                  # Main application entry point
│   ├── types/
│   │   └── index.ts              # TypeScript type definitions
│   ├── db/
│   │   └── schema.ts             # Drizzle ORM database schema
│   ├── services/
│   │   ├── database.ts           # Optimized database queries
│   │   └── gemini.ts             # AI analysis service
│   └── routes/
│       └── api.ts                # API route handlers
│
├── public/                       # Frontend static files
│   ├── index.html                # Main HTML file
│   ├── js/
│   │   ├── config.js             # Configuration & constants
│   │   ├── api.js                # API service layer
│   │   ├── state.js              # Application state management
│   │   ├── utils.js              # DOM utilities & helpers
│   │   ├── speech.js             # Speech recognition service
│   │   └── storage.js            # Offline SQLite storage
│   └── styles/
│       ├── input.css             # Tailwind CSS input
│       └── output.css            # Compiled CSS
│
├── migrations/                   # Database migrations
│   ├── 0000_*.sql
│   └── meta/
│       └── _journal.json
│
├── tests/                        # Test suites
│   ├── e2e/
│   │   ├── app.spec.ts           # UI end-to-end tests
│   │   └── api.spec.ts           # API integration tests
│   └── chaos/
│       └── chaos.spec.ts         # Chaos engineering tests
│
├── scripts/
│   └── test-connection.ts        # Database connection tester
│
├── drizzle.config.ts             # Drizzle ORM configuration
├── playwright.config.ts          # Playwright test configuration
├── tailwind.config.js            # Tailwind CSS configuration
├── tsconfig.json                 # TypeScript configuration
├── wrangler.toml                 # Cloudflare Workers configuration
└── package.json                  # Dependencies & scripts
```

### Key Files Documentation

#### [src/index.ts](src/index.ts)
Main application entry point. Sets up the Hono framework, middleware (CORS, security headers), and mounts API routes.

```typescript
// Key responsibilities:
// - Initialize Hono app with Cloudflare Workers bindings
// - Configure CORS for cross-origin requests
// - Set security headers (XSS, CSRF protection)
// - Mount API routes from routes/api.ts
// - Serve static files from /public
```

#### [src/types/index.ts](src/types/index.ts)
Centralized TypeScript type definitions ensuring type safety across the application.

```typescript
// Exports:
// - Transcription, Note, FlashcardDeck, Flashcard interfaces
// - APP_LIMITS: Maximum items per device (50 each)
// - HTTP_STATUS: Standard HTTP status codes
// - Request/Response DTOs for API endpoints
```

#### [src/db/schema.ts](src/db/schema.ts)
Drizzle ORM schema definitions with optimized indexes for query performance.

```typescript
// Tables:
// - transcription: Voice recordings with deviceId index
// - note: Study notes with deviceId index
// - flashcardDeck: Card collections with deviceId index
// - flashcard: Individual cards with deckId index
//
// Indexes optimize queries by deviceId (most common access pattern)
```

#### [src/services/database.ts](src/services/database.ts)
Optimized database query layer designed for Cloudflare Workers.

```typescript
// Optimizations:
// - Single query aggregations (avoid N+1)
// - Parallel query execution where possible
// - Batch inserts for flashcard creation
// - Index-aware query patterns
```

#### [src/services/gemini.ts](src/services/gemini.ts)
Google Gemini AI integration with prompt engineering for educational content.

```typescript
// Features:
// - Expert-level system prompt for educational analysis
// - Chain-of-thought reasoning for better outputs
// - Structured JSON schema enforcement
// - Fallback analysis on API failure
// - Temperature: 0.4 for consistent results
```

#### [src/routes/api.ts](src/routes/api.ts)
RESTful API route handlers with input validation and error handling.

```typescript
// Endpoints:
// - GET/POST /transcriptions - CRUD for transcriptions
// - GET/POST /notes - CRUD for notes  
// - GET/POST /flashcards/decks - Deck management
// - POST /analyze - AI-powered analysis
// - GET /me - Device profile & stats
```

#### [public/js/config.js](public/js/config.js)
Frontend configuration module with device identification.

```javascript
// Exports:
// - API_BASE: Backend API URL
// - getDeviceId(): Persistent device UUID
// - TAB_IDS: Navigation tab identifiers
// - STORAGE_KEYS: LocalStorage key names
```

#### [public/js/api.js](public/js/api.js)
Frontend API service layer with typed JSDoc annotations.

```javascript
// Provides:
// - Typed API methods for all endpoints
// - Automatic deviceId header injection
// - Error handling and response parsing
// - Request/response type definitions via JSDoc
```

#### [public/js/state.js](public/js/state.js)
Centralized state management following the observer pattern.

```javascript
// State includes:
// - transcriptions: Array of voice recordings
// - notes: Array of study notes
// - flashcardDecks: Array of card decks
// - activeTab: Current navigation tab
// - isRecording: Recording state flag
```

#### [public/js/speech.js](public/js/speech.js)
Web Speech API wrapper for voice recognition.

```javascript
// Features:
// - Cross-browser compatibility (webkit prefix handling)
// - Continuous recognition mode
// - Interim results for real-time display
// - Event callbacks for start/stop/result/error
```

#### [public/js/storage.js](public/js/storage.js)
Offline-first storage using sql.js (SQLite compiled to WASM).

```javascript
// Capabilities:
// - Full SQLite database in browser
// - Schema mirroring backend tables
// - Sync queue for offline changes
// - Persistence via IndexedDB/LocalStorage
```

---

## 🗄️ Database Schema

```
┌─────────────────────────────────────────────────────────────────┐
│                         transcription                            │
├─────────────────────────────────────────────────────────────────┤
│ id          │ INTEGER    │ PRIMARY KEY, AUTOINCREMENT           │
│ deviceId    │ TEXT       │ NOT NULL, INDEXED                    │
│ title       │ TEXT       │ NOT NULL                             │
│ content     │ TEXT       │ NOT NULL                             │
│ createdAt   │ TEXT       │ NOT NULL (ISO timestamp)             │
│ updatedAt   │ TEXT       │ NOT NULL (ISO timestamp)             │
└─────────────────────────────────────────────────────────────────┘
                                │
                                │ 1:N reference
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                         flashcard_deck                           │
├─────────────────────────────────────────────────────────────────┤
│ id          │ INTEGER    │ PRIMARY KEY, AUTOINCREMENT           │
│ deviceId    │ TEXT       │ NOT NULL, INDEXED                    │
│ title       │ TEXT       │ NOT NULL                             │
│ description │ TEXT       │                                       │
│ createdAt   │ TEXT       │ NOT NULL (ISO timestamp)             │
│ updatedAt   │ TEXT       │ NOT NULL (ISO timestamp)             │
└─────────────────────────────────────────────────────────────────┘
                                │
                                │ 1:N
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                           flashcard                              │
├─────────────────────────────────────────────────────────────────┤
│ id          │ INTEGER    │ PRIMARY KEY, AUTOINCREMENT           │
│ deckId      │ INTEGER    │ NOT NULL, INDEXED                    │
│ question    │ TEXT       │ NOT NULL                             │
│ answer      │ TEXT       │ NOT NULL                             │
│ confidence  │ INTEGER    │ DEFAULT 3 (1-5 scale)                │
│ lastReviewedAt │ TEXT    │                                       │
│ createdAt   │ TEXT       │ NOT NULL (ISO timestamp)             │
│ updatedAt   │ TEXT       │ NOT NULL (ISO timestamp)             │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                            note                                  │
├─────────────────────────────────────────────────────────────────┤
│ id          │ INTEGER    │ PRIMARY KEY, AUTOINCREMENT           │
│ deviceId    │ TEXT       │ NOT NULL, INDEXED                    │
│ title       │ TEXT       │ NOT NULL                             │
│ content     │ TEXT       │ NOT NULL                             │
│ createdAt   │ TEXT       │ NOT NULL (ISO timestamp)             │
│ updatedAt   │ TEXT       │ NOT NULL (ISO timestamp)             │
└─────────────────────────────────────────────────────────────────┘
```

### Database Indexes

| Table | Index Name | Columns | Purpose |
|-------|-----------|---------|---------|
| transcription | `transcription_device_id_idx` | deviceId | Fast device lookup |
| transcription | `transcription_device_created_idx` | deviceId, createdAt | Sorted device queries |
| note | `note_device_id_idx` | deviceId | Fast device lookup |
| note | `note_device_updated_idx` | deviceId, updatedAt | Recent notes query |
| flashcard_deck | `flashcard_deck_device_id_idx` | deviceId | Fast device lookup |
| flashcard | `flashcard_deck_id_idx` | deckId | Cards by deck lookup |

---

## 🧪 Testing

### Test Suites

#### E2E Tests ([tests/e2e/app.spec.ts](tests/e2e/app.spec.ts))
UI end-to-end tests covering user workflows:
- Navigation between tabs
- Recording interface
- Note creation and editing
- Flashcard deck management
- Theme toggling
- Responsive design

#### API Tests ([tests/e2e/api.spec.ts](tests/e2e/api.spec.ts))
Backend API integration tests:
- Health check endpoint
- CRUD operations for all resources
- Error handling (404, 400, 500)
- Device isolation
- Rate limiting

#### Chaos Tests ([tests/chaos/chaos.spec.ts](tests/chaos/chaos.spec.ts))
Resilience and stress testing:
- Network failure recovery
- High concurrent load
- Input fuzzing (XSS, SQL injection)
- Database consistency
- UI rapid interactions

#### Infrastructure Tests ([tests/infrastructure/infra.spec.ts](tests/infrastructure/infra.spec.ts))
Environment and dependency verification:
- TailwindCSS installation and compilation
- Database connectivity and migrations
- Gemini API configuration
- Required dependencies check

### Running Tests

```bash
# Run all tests
npm run test

# Run with UI (visual debugging)
npm run test:ui

# Run specific test file
npx playwright test tests/e2e/app.spec.ts

# Run infrastructure tests
npx playwright test tests/infrastructure/

# Run chaos tests only
npx playwright test tests/chaos/

# Generate HTML report
npx playwright test --reporter=html
```

### Test Configuration

Tests run against multiple browsers:
- Chromium (Desktop)
- Firefox (Desktop)
- WebKit/Safari (Desktop)
- Mobile Chrome (Pixel 5)
- Mobile Safari (iPhone 12)

---

## 🔧 DevOps & CI/CD

### GitHub Actions Workflows

The project includes comprehensive CI/CD pipelines following DevOps best practices.

#### Main CI/CD Pipeline ([.github/workflows/ci-cd.yml](.github/workflows/ci-cd.yml))
```yaml
# Triggered on push to main/develop and pull requests
Jobs:
  - lint        # TypeScript type checking, TailwindCSS build
  - security    # npm audit, Gitleaks, Semgrep SAST
  - test        # Playwright E2E and infrastructure tests
  - build       # Build verification
  - deploy-staging    # Deploy to staging (develop branch)
  - deploy-production # Deploy to production (main branch)
```

#### Security Audit Workflow ([.github/workflows/security-audit.yml](.github/workflows/security-audit.yml))
```yaml
# Runs weekly and on package changes
Jobs:
  - dependency-audit  # npm audit with JSON report
  - secret-scan       # Gitleaks secret detection
  - sast              # Semgrep static analysis
  - code-quality      # Custom code quality checks
  - infra-security    # Infrastructure configuration review
```

### Local Development Scripts

#### Quick Setup
```bash
# One-command setup for new developers
./scripts/setup.sh
```

#### Pre-deployment Validation
```bash
# Validate environment before deploying
./scripts/pre-deploy.sh
```

### Environment Configuration

| Environment | Branch | URL |
|-------------|--------|-----|
| Development | local | `http://localhost:8787` |
| Staging | `develop` | `https://nos-staging.workers.dev` |
| Production | `main` | `https://nos.workers.dev` |

### Required Secrets (GitHub)

| Secret | Description |
|--------|-------------|
| `CLOUDFLARE_API_TOKEN` | Cloudflare API token for deployments |
| `GEMINI_API_KEY` | Google AI API key for Gemini |

---

## 🔒 Security

### Security Check Suite

Interactive security auditing tool with whiptail interface.

#### Running Security Checks
```bash
# Interactive mode (with whiptail menu)
./scripts/security-check.sh

# CLI mode (non-interactive, for CI/CD)
./scripts/security-check.sh --cli
```

#### Security Checks Performed

| Check | Description | Severity |
|-------|-------------|----------|
| Hardcoded Secrets | Scans for API keys, passwords, tokens | Critical |
| Environment Files | Verifies .env files are gitignored | High |
| Dependencies | npm audit for vulnerabilities | High |
| CORS Configuration | Checks for permissive CORS | Medium |
| Input Validation | SQL injection, eval() usage | High |
| Error Handling | Stack trace exposure | Medium |
| HTTPS Enforcement | Non-HTTPS URL detection | Medium |
| Security Headers | X-Content-Type-Options, etc. | Medium |
| Rate Limiting | DoS protection check | Medium |
| Logging Practices | Sensitive data in logs | High |

### Security Best Practices

1. **Secrets Management**
   - Never commit `.dev.vars` or `.env` files
   - Use Cloudflare Secrets for production
   - Rotate API keys regularly

2. **Input Validation**
   - All user input is sanitized
   - Parameterized queries via Drizzle ORM
   - XSS protection in frontend

3. **CORS Configuration**
   - Restricted origins in production
   - No credentials with wildcard origin

4. **Security Headers**
   ```typescript
   // Applied in src/index.ts
   'X-Content-Type-Options': 'nosniff'
   'X-Frame-Options': 'DENY'
   'X-XSS-Protection': '1; mode=block'
   ```

### Vulnerability Reporting

Found a security issue? Please email security@example.com instead of opening a public issue.

---

## 🚢 Deployment

### Cloudflare Workers Deployment

1. **Login to Cloudflare**
   ```bash
   npx wrangler login
   ```

2. **Create D1 database (production)**
   ```bash
   npx wrangler d1 create nos-db
   ```

3. **Update wrangler.toml**
   ```toml
   [[d1_databases]]
   binding = "DB"
   database_name = "nos-db"
   database_id = "your-database-id"
   ```

4. **Set secrets**
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```

5. **Deploy**
   ```bash
   npm run deploy
   ```

6. **Apply migrations (production)**
   ```bash
   npx wrangler d1 migrations apply nos-db --remote
   ```

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `GEMINI_API_KEY` | Google AI API key | Yes |
| `DB` | D1 database binding (auto) | Yes |

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Style

- TypeScript strict mode enabled
- ESLint + Prettier for formatting
- JSDoc comments for public APIs
- Meaningful commit messages

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🌐 Translations

- [አማርኛ (Amharic)](README.am-AM.md)
- [日本語 (Japanese)](README.ja-JP.md)
- [中文 (Mandarin)](README.zh-CN.md)
- [Русский (Russian)](README.ru-RU.md)

---

<div align="center">
  <p>Built with ❤️ for students everywhere</p>
  <p>
    <a href="https://github.com/ElrohiFilmon/NOS/issues">Report Bug</a>
    ·
    <a href="https://github.com/ElrohiFilmon/NOS/issues">Request Feature</a>
  </p>
</div>
