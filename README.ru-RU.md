# NOS - Заметки На Стероидах 📚🧠

**🌐 Языки:** [English](README.md) | [አማርኛ](README.am-AM.md) | [日本語](README.ja-JP.md) | [中文](README.zh-CN.md) | [Русский](README.ru-RU.md)

> AI-помощник для учёбы, превращающий голосовые записи в интеллектуальные учебные материалы

[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare)](https://workers.cloudflare.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Hono](https://img.shields.io/badge/Hono-Fast-E36002)](https://hono.dev/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle-ORM-C5F74F)](https://orm.drizzle.team/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)

## 📖 Содержание

- [Обзор](#-обзор)
- [Функции](#-функции)
- [Архитектура](#-архитектура)
- [Начало работы](#-начало-работы)
- [Справочник API](#-справочник-api)
- [Структура проекта](#-структура-проекта)
- [Схема базы данных](#-схема-базы-данных)
- [Тестирование](#-тестирование)
- [DevOps и CI/CD](#-devops-и-cicd)
- [Безопасность](#-безопасность)
- [Развёртывание](#-развёртывание)
- [Вклад в проект](#-вклад-в-проект)
- [Лицензия](#-лицензия)

---

## 🌟 Обзор

**NOS (Заметки На Стероидах)** — это современное приложение для учёбы, разработанное для помощи студентам в более эффективном захвате, организации и изучении учебных материалов. Приложение использует:

- **Преобразование речи в текст**: Запись лекций или учебных сессий с помощью Web Speech API
- **AI-анализ**: Google Gemini 3 Flash анализирует транскрипции для определения ключевых концепций
- **Умные карточки**: Автоматическое создание колод карточек на основе учебного контента
- **Офлайн-поддержка**: Локальная база данных SQLite (через sql.js) обеспечивает постоянный доступ к данным
- **Edge-вычисления**: Развёртывание на Cloudflare Workers для глобальной низкой задержки

---

## ✨ Функции

### 🎙️ Живая запись
- Преобразование речи в текст в реальном времени
- Визуальное отображение волновой формы во время записи
- Автоматическое сохранение с временными метками
- Поддержка непрерывных сессий записи

### 📝 Умные заметки
- Создание и организация учебных заметок
- Связывание заметок с транскрипциями
- Организация по тегам (скоро)
- Поддержка Markdown (скоро)

### 🃏 AI-генерируемые карточки
- Автоматическое создание карточек из транскрипций
- Отслеживание интервального повторения
- Оценка уверенности (шкала 1-5)
- Отслеживание прогресса по колодам

### 📊 Аналитика обучения
- Отслеживание учебных сессий
- Мониторинг освоения карточек
- Просмотр прогресса обучения с течением времени

### 🌙 Современный UI
- Переключение тёмной/светлой темы
- Адаптивный дизайн (mobile-first)
- Навигация по вкладкам
- Доступность (ARIA-совместимый)

---

## 🏗️ Архитектура

```
┌─────────────────────────────────────────────────────────────────┐
│                       Клиент (Браузер)                          │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐   │
│  │config.js│ │ api.js  │ │state.js │ │speech.js│ │storage.js│  │
│  └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘   │
│       └───────────┴───────────┴───────────┴───────────┘         │
│                              ▼                                   │
│                    ┌─────────────────┐                           │
│                    │   sql.js (WASM) │ ◄── Офлайн-хранилище     │
│                    └─────────────────┘                           │
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼ HTTPS API вызовы
┌─────────────────────────────────────────────────────────────────┐
│                   Cloudflare Workers (Edge)                      │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                      Hono Framework                          ││
│  │  ┌───────────┐  ┌────────────────┐  ┌───────────────────┐   ││
│  │  │ routes/   │  │   services/    │  │   middleware      │   ││
│  │  │  api.ts   │  │  database.ts   │  │  CORS, Безопасность│  ││
│  │  │           │  │  gemini.ts     │  │                   │   ││
│  │  └─────┬─────┘  └───────┬────────┘  └───────────────────┘   ││
│  │        └────────────────┴────────────────────┐               ││
│  └─────────────────────────────────────────────────────────────┘│
│                              │                                   │
│                              ▼                                   │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │              Cloudflare D1 (SQLite на Edge)                  ││
│  │  ┌────────────┐ ┌────────┐ ┌────────────────┐ ┌──────────┐  ││
│  │  │transcription│ │ note  │ │ flashcard_deck │ │ flashcard│  ││
│  │  └────────────┘ └────────┘ └────────────────┘ └──────────┘  ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼ API вызов
┌─────────────────────────────────────────────────────────────────┐
│                    Google Gemini 3 Flash                         │
│                 (AI-анализ и генерация карточек)                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🚀 Начало работы

### Предварительные требования

- [Node.js](https://nodejs.org/) (v18 или новее)
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/) (Cloudflare Workers)
- [Google AI API ключ](https://ai.google.dev/) (для Gemini)

### Установка

1. **Клонируйте репозиторий**
   ```bash
   git clone https://github.com/ElrohiFilmon/NOS.git
   cd NOS
   ```

2. **Установите зависимости**
   ```bash
   npm install
   ```

3. **Настройте переменные окружения**
   
   Создайте файл `.dev.vars` в корне проекта:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

4. **Настройте базу данных**
   ```bash
   # Создайте базу данных D1
   npx wrangler d1 create nos-db
   
   # Примените миграции
   npx wrangler d1 migrations apply nos-db --local
   ```

5. **Запустите сервер разработки**
   ```bash
   npm run dev
   ```

6. **Откройте в браузере**
   ```
   http://localhost:8787
   ```

### Команды сборки

| Команда | Описание |
|---------|-------------|
| `npm run dev` | Запуск локального сервера разработки |
| `npm run deploy` | Развёртывание на Cloudflare Workers |
| `npm run db:generate` | Генерация миграций базы данных |
| `npm run db:migrate` | Применение миграций локально |
| `npm run db:studio` | Открытие Drizzle Studio |
| `npm run test` | Запуск тестов Playwright |
| `npm run test:ui` | Запуск тестов с UI |

---

## 📡 Справочник API

### Базовый URL
- **Разработка**: `http://localhost:8787/api`
- **Продакшен**: `https://your-worker.workers.dev/api`

### Эндпоинты

#### Проверка здоровья
```http
GET /api/health
```
Возвращает статус здоровья сервера.

**Ответ:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

---

#### Получение профиля устройства
```http
GET /api/me
X-Device-ID: <device-uuid>
```
Возвращает статистику обучения и профиль пользователя.

**Ответ:**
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

#### Транскрипции

**Список транскрипций**
```http
GET /api/transcriptions
X-Device-ID: <device-uuid>
```

**Создание транскрипции**
```http
POST /api/transcriptions
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "title": "Лекция по физике 3",
  "content": "Сегодня мы обсудили законы движения Ньютона..."
}
```

**Обновление транскрипции**
```http
PUT /api/transcriptions/:id
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "title": "Обновлённый заголовок",
  "content": "Обновлённое содержание..."
}
```

**Удаление транскрипции**
```http
DELETE /api/transcriptions/:id
X-Device-ID: <device-uuid>
```

---

#### AI-анализ

**Анализ транскрипции**
```http
POST /api/analyze
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "transcriptionId": 1
}
```

**Ответ:**
```json
{
  "deck": {
    "id": 5,
    "title": "Лекция по физике 3 - Карточки",
    "description": "Автоматически сгенерированные карточки"
  },
  "flashcards": [
    {
      "id": 1,
      "question": "Что такое первый закон Ньютона?",
      "answer": "Тело в состоянии покоя остаётся в покое...",
      "confidence": 3
    }
  ],
  "analysis": {
    "mainTopics": ["Законы Ньютона", "Классическая механика"],
    "keyConcepts": ["Сила", "Масса", "Ускорение"],
    "difficulty": "intermediate"
  }
}
```

---

## 📁 Структура проекта

```
NOS/
├── src/                          # Исходный код бэкенда
│   ├── index.ts                  # Главная точка входа приложения
│   ├── types/
│   │   └── index.ts              # Определения типов TypeScript
│   ├── db/
│   │   └── schema.ts             # Схема базы данных Drizzle ORM
│   ├── services/
│   │   ├── database.ts           # Оптимизированные запросы к БД
│   │   └── gemini.ts             # Сервис AI-анализа
│   └── routes/
│       └── api.ts                # Обработчики API-маршрутов
│
├── public/                       # Статические файлы фронтенда
│   ├── index.html                # Главный HTML-файл
│   ├── js/
│   │   ├── config.js             # Конфигурация и константы
│   │   ├── api.js                # Слой API-сервиса
│   │   ├── state.js              # Управление состоянием
│   │   ├── utils.js              # DOM-утилиты и помощники
│   │   ├── speech.js             # Сервис распознавания речи
│   │   └── storage.js            # Офлайн SQLite-хранилище
│   └── styles/
│       ├── input.css             # Входной CSS Tailwind
│       └── output.css            # Скомпилированный CSS
│
├── migrations/                   # Миграции базы данных
├── tests/                        # Тестовые наборы
│   ├── e2e/                      # E2E-тесты
│   └── chaos/                    # Хаос-инженерные тесты
│
├── drizzle.config.ts             # Конфигурация Drizzle ORM
├── playwright.config.ts          # Конфигурация тестов Playwright
├── tailwind.config.js            # Конфигурация Tailwind CSS
├── tsconfig.json                 # Конфигурация TypeScript
├── wrangler.toml                 # Конфигурация Cloudflare Workers
└── package.json                  # Зависимости и скрипты
```

---

## 🗄️ Схема базы данных

### Таблицы

| Таблица | Описание |
|-------|-------------|
| `transcription` | Голосовые записи с индексом deviceId |
| `note` | Учебные заметки с индексом deviceId |
| `flashcard_deck` | Коллекции карточек с индексом deviceId |
| `flashcard` | Отдельные карточки с индексом deckId |

### Индексы базы данных

| Таблица | Имя индекса | Колонки | Назначение |
|-------|-----------|---------|---------|
| transcription | `transcription_device_id_idx` | deviceId | Быстрый поиск по устройству |
| transcription | `transcription_device_created_idx` | deviceId, createdAt | Сортированные запросы |
| note | `note_device_id_idx` | deviceId | Быстрый поиск по устройству |
| flashcard_deck | `flashcard_deck_device_id_idx` | deviceId | Быстрый поиск по устройству |
| flashcard | `flashcard_deck_id_idx` | deckId | Поиск карточек по колоде |

---

## 🧪 Тестирование

### Тестовые наборы

#### E2E-тесты
UI end-to-end тесты, покрывающие пользовательские сценарии:
- Навигация между вкладками
- Интерфейс записи
- Создание и редактирование заметок
- Управление колодами карточек
- Переключение темы

#### Хаос-тесты
Тесты устойчивости и нагрузочные тесты:
- Восстановление после сетевых сбоев
- Высокая параллельная нагрузка
- Фаззинг ввода (XSS, SQL-инъекции)
- Целостность базы данных

#### Инфраструктурные тесты
Проверка окружения и зависимостей:
- Установка и компиляция TailwindCSS
- Подключение к базе данных и миграции
- Конфигурация Gemini API
- Проверка обязательных зависимостей

### Запуск тестов

```bash
# Запуск всех тестов
npm run test

# Запуск с UI
npm run test:ui

# Запуск конкретного файла тестов
npx playwright test tests/e2e/app.spec.ts

# Запуск инфраструктурных тестов
npx playwright test tests/infrastructure/

# Только хаос-тесты
npx playwright test tests/chaos/
```

---

## 🔧 DevOps и CI/CD

### GitHub Actions рабочие процессы

Проект включает комплексные CI/CD пайплайны, следующие лучшим практикам DevOps.

#### Основной CI/CD пайплайн
```yaml
# Срабатывает при push в main/develop и Pull Request
Задачи:
  - lint        # Проверка типов TypeScript, сборка TailwindCSS
  - security    # npm audit, Gitleaks, Semgrep SAST
  - test        # Playwright E2E и инфраструктурные тесты
  - build       # Верификация сборки
  - deploy-staging    # Деплой в staging (ветка develop)
  - deploy-production # Деплой в production (ветка main)
```

### Локальные скрипты разработки

```bash
# Одна команда для настройки новых разработчиков
./scripts/setup.sh

# Валидация окружения перед деплоем
./scripts/pre-deploy.sh
```

### Конфигурация окружений

| Окружение | Ветка | URL |
|-----------|-------|-----|
| Разработка | local | `http://localhost:8787` |
| Staging | `develop` | `https://nos-staging.workers.dev` |
| Production | `main` | `https://nos.workers.dev` |

---

## 🔒 Безопасность

### Набор проверок безопасности

Интерактивный инструмент аудита безопасности с интерфейсом whiptail.

#### Запуск проверок безопасности
```bash
# Интерактивный режим (меню whiptail)
./scripts/security-check.sh

# CLI режим (неинтерактивный, для CI/CD)
./scripts/security-check.sh --cli
```

#### Выполняемые проверки безопасности

| Проверка | Описание | Серьёзность |
|----------|----------|-------------|
| Хардкодные секреты | Сканирование API-ключей, паролей, токенов | Критическая |
| Файлы окружения | Проверка, что .env в .gitignore | Высокая |
| Зависимости | npm audit на уязвимости | Высокая |
| Конфигурация CORS | Проверка на слишком разрешительный CORS | Средняя |
| Валидация ввода | SQL-инъекции, использование eval() | Высокая |
| Обработка ошибок | Утечка стектрейсов | Средняя |
| Принуждение HTTPS | Обнаружение не-HTTPS URL | Средняя |
| Заголовки безопасности | X-Content-Type-Options и др. | Средняя |
| Ограничение запросов | Проверка защиты от DoS | Средняя |
| Практики логирования | Чувствительные данные в логах | Высокая |

### Сообщение об уязвимостях

Нашли проблему безопасности? Отправьте письмо на security@example.com вместо создания публичного issue.

---

## 🚢 Развёртывание

### Развёртывание на Cloudflare Workers

1. **Войдите в Cloudflare**
   ```bash
   npx wrangler login
   ```

2. **Создайте базу данных D1 (продакшен)**
   ```bash
   npx wrangler d1 create nos-db
   ```

3. **Установите секреты**
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```

4. **Разверните**
   ```bash
   npm run deploy
   ```

5. **Примените миграции (продакшен)**
   ```bash
   npx wrangler d1 migrations apply nos-db --remote
   ```

---

## 🤝 Вклад в проект

1. Форкните репозиторий
2. Создайте ветку фичи (`git checkout -b feature/amazing-feature`)
3. Закоммитьте изменения (`git commit -m 'Add amazing feature'`)
4. Запушьте в ветку (`git push origin feature/amazing-feature`)
5. Откройте Pull Request

### Стиль кода

- TypeScript strict mode включён
- ESLint + Prettier для форматирования
- JSDoc-комментарии для публичных API
- Осмысленные сообщения коммитов

---

## 📄 Лицензия

Этот проект лицензирован под MIT License — см. файл [LICENSE](LICENSE) для деталей.

---

## 🌐 Переводы

- [English](README.md)
- [አማርኛ (Amharic)](README.am-AM.md)
- [日本語 (Japanese)](README.ja-JP.md)
- [中文 (Mandarin)](README.zh-CN.md)

---

<div align="center">
  <p>Создано с ❤️ для студентов по всему миру</p>
  <p>
    <a href="https://github.com/ElrohiFilmon/NOS/issues">Сообщить об ошибке</a>
    ·
    <a href="https://github.com/ElrohiFilmon/NOS/issues">Предложить функцию</a>
  </p>
</div>
