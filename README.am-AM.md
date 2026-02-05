# NOS - ማስታወሻዎች ተጨማሪ ኃይል 📚🧠

**🌐 ቋንቋዎች:** [English](README.md) | [አማርኛ](README.am-AM.md) | [日本語](README.ja-JP.md) | [中文](README.zh-CN.md) | [Русский](README.ru-RU.md)

> የድምጽ ቅጂዎችን ወደ ብልጥ የጥናት ቁሳቁሶች የሚቀይር በAI የሚሰራ የጥናት ረዳት

[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare)](https://workers.cloudflare.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Hono](https://img.shields.io/badge/Hono-Fast-E36002)](https://hono.dev/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle-ORM-C5F74F)](https://orm.drizzle.team/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)

## 📖 ማውጫ

- [አጠቃላይ እይታ](#-አጠቃላይ-እይታ)
- [ባህሪያት](#-ባህሪያት)
- [አርክቴክቸር](#-አርክቴክቸር)
- [መጀመር](#-መጀመር)
- [API ማጣቀሻ](#-api-ማጣቀሻ)
- [የፕሮጀክት መዋቅር](#-የፕሮጀክት-መዋቅር)
- [የዳታቤዝ ስኪማ](#-የዳታቤዝ-ስኪማ)
- [ሙከራ](#-ሙከራ)
- [DevOps & CI/CD](#-devops--cicd)
- [ደህንነት](#-ደህንነት)
- [ማሰማራት](#-ማሰማራት)
- [አስተዋፅኦ](#-አስተዋፅኦ)
- [ፈቃድ](#-ፈቃድ)

---

## 🌟 አጠቃላይ እይታ

**NOS (ማስታወሻዎች ተጨማሪ ኃይል)** ተማሪዎች የጥናት ቁሳቁሶቻቸውን በብቃት እንዲይዙ፣ እንዲያደራጁ እና እንዲማሩ ለመርዳት የተነደፈ ዘመናዊ የጥናት መተግበሪያ ነው። መተግበሪያው የሚከተሉትን ይጠቀማል:

- **ድምጽ-ወደ-ጽሑፍ ቅጂ**: የWeb Speech API በመጠቀም ንግግሮችን ወይም የጥናት ክፍለ ጊዜዎችን ይቅዱ
- **በAI የሚሰራ ትንተና**: Google Gemini 3 Flash ቅጂዎችን ይመረምራል ቁልፍ ፅንሰ ሀሳቦችን ለመለየት
- **ብልጥ ፍላሽ ካርዶች**: በጥናት ይዘትዎ ላይ በመመስረት በራስ-ሰር ፍላሽ ካርድ ዴኮች ይፍጠሩ
- **ከመስመር ውጭ ድጋፍ**: አካባቢያዊ SQLite ዳታቤዝ (በsql.js በኩል) ዳታዎ ሁልጊዜ ተደራሽ መሆኑን ያረጋግጣል
- **Edge Computing**: ለዓለም አቀፍ ዝቅተኛ-መዘግየት አፈፃፀም በCloudflare Workers ላይ ይሰማራል

---

## ✨ ባህሪያት

### 🎙️ በቀጥታ መቅዳት
- በቅጽበት ንግግር-ወደ-ጽሑፍ ቅጂ
- በሚቀዱበት ጊዜ የሚታይ waveform ማሳያ
- ከጊዜ ማህተሞች ጋር በራስ-ሰር ማስቀመጥ
- ለተከታታይ የመቅዳት ክፍለ ጊዜዎች ድጋፍ

### 📝 ብልጥ ማስታወሻዎች
- የጥናት ማስታወሻዎችን ይፍጠሩ እና ያደራጁ
- ማስታወሻዎችን ከቅጂዎች ጋር ያገናኙ
- በመለያ ላይ የተመሰረተ አደረጃጀት (በቅርብ ቀን)
- Markdown ድጋፍ (በቅርብ ቀን)

### 🃏 በAI የተፈጠሩ ፍላሽ ካርዶች
- ከቅጂዎች በራስ-ሰር ፍላሽ ካርድ መፍጠር
- የመድገም ክትትል
- የእምነት ነጥብ (1-5 ልኬት)
- በእያንዳንዱ ዴክ የእድገት ክትትል

### 📊 የጥናት ትንተና
- የጥናት ክፍለ ጊዜዎችን ይከታተሉ
- የፍላሽ ካርድ ችሎታን ይከታተሉ
- በጊዜ ሂደት የመማር እድገትን ይመልከቱ

### 🌙 ዘመናዊ UI
- ጨለማ/ብርሃን ገጽታ መቀያየር
- ምላሽ ሰጪ ንድፍ (ሞባይል-በመጀመሪያ)
- በታብ ላይ የተመሰረተ አሰሳ
- ተደራሽ (ARIA-ተስማሚ)

---

## 🏗️ አርክቴክቸር

```
┌─────────────────────────────────────────────────────────────────┐
│                      ደንበኛ (ብራውዘር)                              │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐   │
│  │config.js│ │ api.js  │ │state.js │ │speech.js│ │storage.js│  │
│  └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘   │
│       └───────────┴───────────┴───────────┴───────────┘         │
│                              ▼                                   │
│                    ┌─────────────────┐                           │
│                    │   sql.js (WASM) │ ◄── ከመስመር ውጭ ማከማቻ      │
│                    └─────────────────┘                           │
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼ HTTPS API ጥሪዎች
┌─────────────────────────────────────────────────────────────────┐
│                   Cloudflare Workers (Edge)                      │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                      Hono Framework                          ││
│  │  ┌───────────┐  ┌────────────────┐  ┌───────────────────┐   ││
│  │  │ routes/   │  │   services/    │  │    middleware     │   ││
│  │  │  api.ts   │  │  database.ts   │  │  CORS, ደህንነት    │   ││
│  │  │           │  │  gemini.ts     │  │                   │   ││
│  │  └─────┬─────┘  └───────┬────────┘  └───────────────────┘   ││
│  │        └────────────────┴────────────────────┐               ││
│  └─────────────────────────────────────────────────────────────┘│
│                              │                                   │
│                              ▼                                   │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │              Cloudflare D1 (በEdge ላይ SQLite)               ││
│  │  ┌────────────┐ ┌────────┐ ┌────────────────┐ ┌──────────┐  ││
│  │  │transcription│ │ note  │ │ flashcard_deck │ │ flashcard│  ││
│  │  └────────────┘ └────────┘ └────────────────┘ └──────────┘  ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼ API ጥሪ
┌─────────────────────────────────────────────────────────────────┐
│                    Google Gemini 3 Flash                         │
│                 (AI ትንተና እና ፍላሽ ካርድ መፍጠር)                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🚀 መጀመር

### ቅድመ ሁኔታዎች

- [Node.js](https://nodejs.org/) (v18 ወይም ከዚያ በኋላ)
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/) (Cloudflare Workers)
- [Google AI API ቁልፍ](https://ai.google.dev/) (ለGemini)

### መጫን

1. **repository ይቅዱ**
   ```bash
   git clone https://github.com/ElrohiFilmon/NOS.git
   cd NOS
   ```

2. **dependencies ይጫኑ**
   ```bash
   npm install
   ```

3. **የአካባቢ ተለዋዋጮችን ያዋቅሩ**
   
   በፕሮጀክት ስር `.dev.vars` ፋይል ይፍጠሩ:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

4. **ዳታቤዙን ያዋቅሩ**
   ```bash
   # D1 ዳታቤዝ ይፍጠሩ
   npx wrangler d1 create nos-db
   
   # migrations ይተግብሩ
   npx wrangler d1 migrations apply nos-db --local
   ```

5. **development server ይጀምሩ**
   ```bash
   npm run dev
   ```

6. **በብራውዘር ይክፈቱ**
   ```
   http://localhost:8787
   ```

### Build Commands

| Command | መግለጫ |
|---------|-------------|
| `npm run dev` | የአካባቢ development server ይጀምሩ |
| `npm run deploy` | ወደ Cloudflare Workers ያሰማሩ |
| `npm run db:generate` | የዳታቤዝ migrations ይፍጠሩ |
| `npm run db:migrate` | migrations በአካባቢ ይተግብሩ |
| `npm run db:studio` | Drizzle Studio ይክፈቱ |
| `npm run test` | Playwright ሙከራዎችን ያሂዱ |
| `npm run test:ui` | ሙከራዎችን ከUI ጋር ያሂዱ |

---

## 📡 API ማጣቀሻ

### መሰረታዊ URL
- **Development**: `http://localhost:8787/api`
- **Production**: `https://your-worker.workers.dev/api`

### Endpoints

#### ጤና ምርመራ
```http
GET /api/health
```
የአገልጋይ ጤና ሁኔታን ይመልሳል።

**ምላሽ:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

---

#### የመሣሪያ መገለጫ ያግኙ
```http
GET /api/me
X-Device-ID: <device-uuid>
```
የተጠቃሚ የጥናት ስታቲስቲክስ እና መገለጫ ይመልሳል።

**ምላሽ:**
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

#### ቅጂዎች

**ቅጂዎችን ዝርዝር**
```http
GET /api/transcriptions
X-Device-ID: <device-uuid>
```

**ቅጂ ይፍጠሩ**
```http
POST /api/transcriptions
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "title": "ፊዚክስ ትምህርት 3",
  "content": "ዛሬ የኒውተን የእንቅስቃሴ ህጎችን ተወያይተናል..."
}
```

**ቅጂ ያዘምኑ**
```http
PUT /api/transcriptions/:id
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "title": "የተዘመነ ርዕስ",
  "content": "የተዘመነ ይዘት..."
}
```

**ቅጂ ይሰርዙ**
```http
DELETE /api/transcriptions/:id
X-Device-ID: <device-uuid>
```

---

## 📁 የፕሮጀክት መዋቅር

```
NOS/
├── src/                          # Backend ምንጭ ኮድ
│   ├── index.ts                  # ዋና መተግበሪያ መግቢያ ነጥብ
│   ├── types/
│   │   └── index.ts              # TypeScript ዓይነት ትርጉሞች
│   ├── db/
│   │   └── schema.ts             # Drizzle ORM ዳታቤዝ ስኪማ
│   ├── services/
│   │   ├── database.ts           # የተመቻቸ የዳታቤዝ ጥያቄዎች
│   │   └── gemini.ts             # AI ትንተና አገልግሎት
│   └── routes/
│       └── api.ts                # API route handlers
│
├── public/                       # Frontend static ፋይሎች
│   ├── index.html                # ዋና HTML ፋይል
│   ├── js/
│   │   ├── config.js             # ውቅር እና ቋሚዎች
│   │   ├── api.js                # API አገልግሎት ንብርብር
│   │   ├── state.js              # የመተግበሪያ ሁኔታ አስተዳደር
│   │   ├── utils.js              # DOM መገልገያዎች
│   │   ├── speech.js             # ንግግር ማወቂያ አገልግሎት
│   │   └── storage.js            # ከመስመር ውጭ SQLite ማከማቻ
│   └── styles/
│       ├── input.css             # Tailwind CSS ግብዓት
│       └── output.css            # የተጠናቀረ CSS
│
├── migrations/                   # የዳታቤዝ migrations
├── tests/                        # የሙከራ ስብስቦች
├── drizzle.config.ts             # Drizzle ORM ውቅር
├── playwright.config.ts          # Playwright ሙከራ ውቅር
├── tailwind.config.js            # Tailwind CSS ውቅር
├── tsconfig.json                 # TypeScript ውቅር
├── wrangler.toml                 # Cloudflare Workers ውቅር
└── package.json                  # Dependencies እና scripts
```

---

## 🗄️ የዳታቤዝ ስኪማ

### ሠንጠረዦች

| ሠንጠረዥ | መግለጫ |
|-------|-------------|
| `transcription` | የድምጽ ቅጂዎች ከdeviceId ኢንዴክስ ጋር |
| `note` | የጥናት ማስታወሻዎች ከdeviceId ኢንዴክስ ጋር |
| `flashcard_deck` | የካርድ ስብስቦች ከdeviceId ኢንዴክስ ጋር |
| `flashcard` | ግለሰብ ካርዶች ከdeckId ኢንዴክስ ጋር |

---

## 🧪 ሙከራ

### የሙከራ ስብስቦች

#### E2E ሙከራዎች
UI end-to-end ሙከራዎች የተጠቃሚ workflow ይሸፍናሉ:
- በtabs መካከል አሰሳ
- የመቅዳት በይነገጽ
- ማስታወሻ መፍጠር እና ማርትዕ
- ፍላሽ ካርድ ዴክ አስተዳደር

#### Chaos ሙከራዎች
የመቋቋም እና የጭንቀት ሙከራ:
- የአውታረ መረብ ውድቀት ማገገም
- ከፍተኛ ተመሳሳይ ጭነት
- ግብዓት fuzzing (XSS, SQL injection)

#### የመሰረተ ልማት ሙከራዎች
የአካባቢ እና ጥገኛ ማረጋገጥ:
- TailwindCSS ጫና እና ማጠናቀር
- የዳታቤዝ ግንኙነት እና migrations
- Gemini API ውቅር
- አስፈላጊ ጥገኞች ማረጋገጥ

### ሙከራዎችን ማሂድ

```bash
# ሁሉንም ሙከራዎች ያሂዱ
npm run test

# ከUI ጋር ያሂዱ
npm run test:ui

# የመሰረተ ልማት ሙከራዎች ያሂዱ
npx playwright test tests/infrastructure/

# Chaos ሙከራዎች ብቻ
npx playwright test tests/chaos/
```

---

## 🔧 DevOps & CI/CD

### GitHub Actions Workflows

ፕሮጀክቱ DevOps ምርጥ ልማዶችን የሚከተሉ ጥልቅ CI/CD pipelines ያካትታል።

#### ዋና CI/CD Pipeline
```yaml
# በmain/develop push እና Pull Request ላይ ይሰራል
ስራዎች:
  - lint        # TypeScript type checking, TailwindCSS build
  - security    # npm audit, Gitleaks, Semgrep SAST
  - test        # Playwright E2E እና infrastructure ሙከራዎች
  - build       # Build verification
  - deploy-staging    # ወደ staging ማሰማራት (develop branch)
  - deploy-production # ወደ production ማሰማራት (main branch)
```

### የአካባቢ ልማት scripts

```bash
# ለአዳዲስ developers አንድ ትእዛዝ setup
./scripts/setup.sh

# ከማሰማራት በፊት አካባቢ ማረጋገጥ
./scripts/pre-deploy.sh
```

### የአካባቢ ውቅር

| አካባቢ | ቅርንጫፍ | URL |
|--------|--------|-----|
| Development | local | `http://localhost:8787` |
| Staging | `develop` | `https://nos-staging.workers.dev` |
| Production | `main` | `https://nos.workers.dev` |

---

## 🔒 ደህንነት

### የደህንነት ማረጋገጫ ስብስብ

ከwhiptail በይነገጽ ጋር በይነተገናኝ የደህንነት audit መሳሪያ።

#### የደህንነት ፍተሻዎችን ማሂድ
```bash
# በይነተገናኝ ሁነታ (whiptail menu)
./scripts/security-check.sh

# CLI ሁነታ (ለCI/CD)
./scripts/security-check.sh --cli
```

#### የሚከናወኑ የደህንነት ፍተሻዎች

| ፍተሻ | መግለጫ | ክብደት |
|------|--------|--------|
| Hardcoded Secrets | API keys, passwords, tokens ፍለጋ | ወሳኝ |
| Environment Files | .env ፋይሎች gitignore መሆናቸውን ማረጋገጥ | ከፍተኛ |
| Dependencies | npm audit ለአደጋዎች | ከፍተኛ |
| CORS Configuration | ሰፊ CORS ማረጋገጥ | መካከለኛ |
| Input Validation | SQL injection, eval() ማረጋገጥ | ከፍተኛ |
| Error Handling | Stack trace ማጋለጥ | መካከለኛ |
| HTTPS Enforcement | Non-HTTPS URL ማግኘት | መካከለኛ |
| Security Headers | X-Content-Type-Options ወዘተ | መካከለኛ |
| Rate Limiting | DoS protection ማረጋገጥ | መካከለኛ |
| Logging Practices | በlogs ውስጥ ስሱ ዳታ | ከፍተኛ |

### የተጋላጭነት ሪፖርት

የደህንነት ችግር አገኙ? ይፋዊ issue ከመክፈት ይልቅ ወደ security@example.com ኢሜይል ያድርጉ።

---

## 🚢 ማሰማራት

### Cloudflare Workers ማሰማራት

1. **ወደ Cloudflare ይግቡ**
   ```bash
   npx wrangler login
   ```

2. **D1 ዳታቤዝ ይፍጠሩ (production)**
   ```bash
   npx wrangler d1 create nos-db
   ```

3. **ሚስጥሮችን ያስቀምጡ**
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```

4. **ያሰማሩ**
   ```bash
   npm run deploy
   ```

---

## 🤝 አስተዋፅኦ

1. repository ይቅዱ (Fork)
2. የባህሪ ቅርንጫፍ ይፍጠሩ (`git checkout -b feature/amazing-feature`)
3. ለውጦችን ያስቀምጡ (`git commit -m 'Add amazing feature'`)
4. ወደ ቅርንጫፍ ይግፉ (`git push origin feature/amazing-feature`)
5. Pull Request ይክፈቱ

---

## 📄 ፈቃድ

ይህ ፕሮጀክት በMIT ፈቃድ ስር ነው - ዝርዝሮችን ለማየት [LICENSE](LICENSE) ፋይልን ይመልከቱ።

---

## 🌐 ትርጉሞች

- [English](README.md)
- [日本語 (Japanese)](README.ja-JP.md)
- [中文 (Mandarin)](README.zh-CN.md)
- [Русский (Russian)](README.ru-RU.md)

---

<div align="center">
  <p>በሁሉም ቦታ ላሉ ተማሪዎች በ❤️ የተገነባ</p>
  <p>
    <a href="https://github.com/ElrohiFilmon/NOS/issues">ስህተት ሪፖርት</a>
    ·
    <a href="https://github.com/ElrohiFilmon/NOS/issues">ባህሪ ጥያቄ</a>
  </p>
</div>
