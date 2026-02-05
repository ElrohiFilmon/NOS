# NOS - ノーツ・オン・ステロイド 📚🧠

**🌐 言語:** [English](README.md) | [አማርኛ](README.am-AM.md) | [日本語](README.ja-JP.md) | [中文](README.zh-CN.md) | [Русский](README.ru-RU.md)

> 音声録音をインテリジェントな学習教材に変換するAI搭載学習コンパニオン

[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare)](https://workers.cloudflare.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Hono](https://img.shields.io/badge/Hono-Fast-E36002)](https://hono.dev/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle-ORM-C5F74F)](https://orm.drizzle.team/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)

## 📖 目次

- [概要](#-概要)
- [機能](#-機能)
- [アーキテクチャ](#-アーキテクチャ)
- [はじめに](#-はじめに)
- [APIリファレンス](#-apiリファレンス)
- [プロジェクト構造](#-プロジェクト構造)
- [データベーススキーマ](#-データベーススキーマ)
- [テスト](#-テスト)
- [DevOps & CI/CD](#-devops--cicd)
- [セキュリティ](#-セキュリティ)
- [デプロイ](#-デプロイ)
- [貢献](#-貢献)
- [ライセンス](#-ライセンス)

---

## 🌟 概要

**NOS（ノーツ・オン・ステロイド）**は、学生が学習教材をより効果的にキャプチャ、整理、学習できるように設計された最新の学習アプリケーションです。このアプリケーションは以下を活用しています：

- **音声テキスト変換**: Web Speech APIを使用して講義や学習セッションを録音
- **AI搭載分析**: Google Gemini 3 Flashが書き起こしを分析して重要な概念を特定
- **スマートフラッシュカード**: 学習内容に基づいてフラッシュカードデッキを自動生成
- **オフラインサポート**: ローカルSQLiteデータベース（sql.js経由）でデータに常にアクセス可能
- **エッジコンピューティング**: Cloudflare Workersにデプロイしてグローバルな低遅延パフォーマンスを実現

---

## ✨ 機能

### 🎙️ ライブ録音
- リアルタイム音声テキスト変換
- 録音中の視覚的な波形表示
- タイムスタンプ付き自動保存
- 連続録音セッションのサポート

### 📝 スマートノート
- 学習ノートの作成と整理
- ノートと書き起こしのリンク
- タグベースの整理（近日公開）
- Markdownサポート（近日公開）

### 🃏 AI生成フラッシュカード
- 書き起こしからフラッシュカードを自動生成
- 間隔反復追跡
- 信頼度スコアリング（1-5段階）
- デッキごとの進捗追跡

### 📊 学習分析
- 学習セッションの追跡
- フラッシュカード習熟度の監視
- 時間経過による学習進捗の表示

### 🌙 モダンUI
- ダーク/ライトテーマ切り替え
- レスポンシブデザイン（モバイルファースト）
- タブベースナビゲーション
- アクセシブル（ARIA準拠）

---

## 🏗️ アーキテクチャ

```
┌─────────────────────────────────────────────────────────────────┐
│                      クライアント（ブラウザ）                      │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐   │
│  │config.js│ │ api.js  │ │state.js │ │speech.js│ │storage.js│  │
│  └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘   │
│       └───────────┴───────────┴───────────┴───────────┘         │
│                              ▼                                   │
│                    ┌─────────────────┐                           │
│                    │   sql.js (WASM) │ ◄── オフラインストレージ    │
│                    └─────────────────┘                           │
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼ HTTPS API呼び出し
┌─────────────────────────────────────────────────────────────────┐
│                   Cloudflare Workers (Edge)                      │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                      Hono Framework                          ││
│  │  ┌───────────┐  ┌────────────────┐  ┌───────────────────┐   ││
│  │  │ routes/   │  │   services/    │  │   middleware      │   ││
│  │  │  api.ts   │  │  database.ts   │  │  CORS, セキュリティ │   ││
│  │  │           │  │  gemini.ts     │  │                   │   ││
│  │  └─────┬─────┘  └───────┬────────┘  └───────────────────┘   ││
│  │        └────────────────┴────────────────────┐               ││
│  └─────────────────────────────────────────────────────────────┘│
│                              │                                   │
│                              ▼                                   │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │              Cloudflare D1 (エッジでのSQLite)                 ││
│  │  ┌────────────┐ ┌────────┐ ┌────────────────┐ ┌──────────┐  ││
│  │  │transcription│ │ note  │ │ flashcard_deck │ │ flashcard│  ││
│  │  └────────────┘ └────────┘ └────────────────┘ └──────────┘  ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼ API呼び出し
┌─────────────────────────────────────────────────────────────────┐
│                    Google Gemini 3 Flash                         │
│                 (AI分析＆フラッシュカード生成)                     │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🚀 はじめに

### 前提条件

- [Node.js](https://nodejs.org/)（v18以降）
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/)（Cloudflare Workers）
- [Google AI APIキー](https://ai.google.dev/)（Gemini用）

### インストール

1. **リポジトリをクローン**
   ```bash
   git clone https://github.com/ElrohiFilmon/NOS.git
   cd NOS
   ```

2. **依存関係をインストール**
   ```bash
   npm install
   ```

3. **環境変数を設定**
   
   プロジェクトルートに`.dev.vars`ファイルを作成：
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

4. **データベースをセットアップ**
   ```bash
   # D1データベースを作成
   npx wrangler d1 create nos-db
   
   # マイグレーションを適用
   npx wrangler d1 migrations apply nos-db --local
   ```

5. **開発サーバーを起動**
   ```bash
   npm run dev
   ```

6. **ブラウザで開く**
   ```
   http://localhost:8787
   ```

### ビルドコマンド

| コマンド | 説明 |
|---------|-------------|
| `npm run dev` | ローカル開発サーバーを起動 |
| `npm run deploy` | Cloudflare Workersにデプロイ |
| `npm run db:generate` | データベースマイグレーションを生成 |
| `npm run db:migrate` | ローカルでマイグレーションを適用 |
| `npm run db:studio` | Drizzle Studioを開く |
| `npm run test` | Playwrightテストを実行 |
| `npm run test:ui` | UIでテストを実行 |

---

## 📡 APIリファレンス

### ベースURL
- **開発環境**: `http://localhost:8787/api`
- **本番環境**: `https://your-worker.workers.dev/api`

### エンドポイント

#### ヘルスチェック
```http
GET /api/health
```
サーバーのヘルス状態を返します。

**レスポンス:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

---

#### デバイスプロファイルを取得
```http
GET /api/me
X-Device-ID: <device-uuid>
```
ユーザーの学習統計とプロファイルを返します。

**レスポンス:**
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

#### 書き起こし

**書き起こし一覧**
```http
GET /api/transcriptions
X-Device-ID: <device-uuid>
```

**書き起こしを作成**
```http
POST /api/transcriptions
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "title": "物理学講義3",
  "content": "今日はニュートンの運動法則について議論しました..."
}
```

**書き起こしを更新**
```http
PUT /api/transcriptions/:id
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "title": "更新されたタイトル",
  "content": "更新された内容..."
}
```

**書き起こしを削除**
```http
DELETE /api/transcriptions/:id
X-Device-ID: <device-uuid>
```

---

#### AI分析

**書き起こしを分析**
```http
POST /api/analyze
X-Device-ID: <device-uuid>
Content-Type: application/json

{
  "transcriptionId": 1
}
```

**レスポンス:**
```json
{
  "deck": {
    "id": 5,
    "title": "物理学講義3 - 学習カード",
    "description": "自動生成フラッシュカード"
  },
  "flashcards": [
    {
      "id": 1,
      "question": "ニュートンの第一法則とは？",
      "answer": "静止している物体は静止し続け...",
      "confidence": 3
    }
  ],
  "analysis": {
    "mainTopics": ["ニュートンの法則", "古典力学"],
    "keyConcepts": ["力", "質量", "加速度"],
    "difficulty": "intermediate"
  }
}
```

---

## 📁 プロジェクト構造

```
NOS/
├── src/                          # バックエンドソースコード
│   ├── index.ts                  # メインアプリケーションエントリーポイント
│   ├── types/
│   │   └── index.ts              # TypeScript型定義
│   ├── db/
│   │   └── schema.ts             # Drizzle ORMデータベーススキーマ
│   ├── services/
│   │   ├── database.ts           # 最適化されたデータベースクエリ
│   │   └── gemini.ts             # AI分析サービス
│   └── routes/
│       └── api.ts                # APIルートハンドラー
│
├── public/                       # フロントエンド静的ファイル
│   ├── index.html                # メインHTMLファイル
│   ├── js/
│   │   ├── config.js             # 設定と定数
│   │   ├── api.js                # APIサービスレイヤー
│   │   ├── state.js              # アプリケーション状態管理
│   │   ├── utils.js              # DOMユーティリティとヘルパー
│   │   ├── speech.js             # 音声認識サービス
│   │   └── storage.js            # オフラインSQLiteストレージ
│   └── styles/
│       ├── input.css             # Tailwind CSS入力
│       └── output.css            # コンパイル済みCSS
│
├── migrations/                   # データベースマイグレーション
├── tests/                        # テストスイート
│   ├── e2e/                      # E2Eテスト
│   └── chaos/                    # カオスエンジニアリングテスト
│
├── drizzle.config.ts             # Drizzle ORM設定
├── playwright.config.ts          # Playwrightテスト設定
├── tailwind.config.js            # Tailwind CSS設定
├── tsconfig.json                 # TypeScript設定
├── wrangler.toml                 # Cloudflare Workers設定
└── package.json                  # 依存関係とスクリプト
```

---

## 🗄️ データベーススキーマ

### テーブル

| テーブル | 説明 |
|-------|-------------|
| `transcription` | deviceIdインデックス付き音声録音 |
| `note` | deviceIdインデックス付き学習ノート |
| `flashcard_deck` | deviceIdインデックス付きカードコレクション |
| `flashcard` | deckIdインデックス付き個別カード |

### データベースインデックス

| テーブル | インデックス名 | カラム | 目的 |
|-------|-----------|---------|---------|
| transcription | `transcription_device_id_idx` | deviceId | 高速デバイス検索 |
| transcription | `transcription_device_created_idx` | deviceId, createdAt | ソートされたデバイスクエリ |
| note | `note_device_id_idx` | deviceId | 高速デバイス検索 |
| flashcard_deck | `flashcard_deck_device_id_idx` | deviceId | 高速デバイス検索 |
| flashcard | `flashcard_deck_id_idx` | deckId | デッキ別カード検索 |

---

## 🧪 テスト

### テストスイート

#### E2Eテスト
ユーザーワークフローをカバーするUI E2Eテスト：
- タブ間のナビゲーション
- 録音インターフェース
- ノートの作成と編集
- フラッシュカードデッキ管理
- テーマ切り替え

#### カオステスト
耐障害性とストレステスト：
- ネットワーク障害回復
- 高同時負荷
- 入力ファジング（XSS、SQLインジェクション）
- データベース整合性

#### インフラテスト
環境と依存関係の検証：
- TailwindCSSのインストールとコンパイル
- データベース接続とマイグレーション
- Gemini API設定
- 必須依存関係のチェック

### テストの実行

```bash
# すべてのテストを実行
npm run test

# UIでテストを実行
npm run test:ui

# 特定のテストファイルを実行
npx playwright test tests/e2e/app.spec.ts

# インフラテストを実行
npx playwright test tests/infrastructure/

# カオステストのみ実行
npx playwright test tests/chaos/
```

---

## 🔧 DevOps & CI/CD

### GitHub Actionsワークフロー

DevOpsベストプラクティスに従った包括的なCI/CDパイプラインを含みます。

#### メインCI/CDパイプライン
```yaml
# main/developへのプッシュとPull Requestでトリガー
ジョブ：
  - lint        # TypeScript型チェック、TailwindCSSビルド
  - security    # npm audit、Gitleaks、Semgrep SAST
  - test        # Playwright E2Eとインフラテスト
  - build       # ビルド検証
  - deploy-staging    # ステージングへデプロイ（developブランチ）
  - deploy-production # 本番へデプロイ（mainブランチ）
```

### ローカル開発スクリプト

```bash
# 新規開発者のワンコマンドセットアップ
./scripts/setup.sh

# デプロイ前の環境検証
./scripts/pre-deploy.sh
```

### 環境設定

| 環境 | ブランチ | URL |
|------|----------|-----|
| 開発 | local | `http://localhost:8787` |
| ステージング | `develop` | `https://nos-staging.workers.dev` |
| 本番 | `main` | `https://nos.workers.dev` |

---

## 🔒 セキュリティ

### セキュリティチェックスイート

whiptailインターフェースを備えたインタラクティブなセキュリティ監査ツール。

#### セキュリティチェックの実行
```bash
# インタラクティブモード（whiptailメニュー付き）
./scripts/security-check.sh

# CLIモード（非インタラクティブ、CI/CD用）
./scripts/security-check.sh --cli
```

#### 実行されるセキュリティチェック

| チェック | 説明 | 重要度 |
|----------|------|--------|
| ハードコードシークレット | APIキー、パスワード、トークンをスキャン | 重大 |
| 環境ファイル | .envファイルがgitignoreされているか確認 | 高 |
| 依存関係 | npm auditで脆弱性チェック | 高 |
| CORS設定 | 許容的すぎるCORSをチェック | 中 |
| 入力検証 | SQLインジェクション、eval()使用 | 高 |
| エラー処理 | スタックトレースの露出 | 中 |
| HTTPS強制 | 非HTTPS URLの検出 | 中 |
| セキュリティヘッダー | X-Content-Type-Optionsなど | 中 |
| レート制限 | DoS保護チェック | 中 |
| ログ慣行 | ログ内の機密データ | 高 |

### 脆弱性報告

セキュリティの問題を発見した場合は、公開issueを作成せずsecurity@example.comにメールしてください。

---

## 🚢 デプロイ

### Cloudflare Workersデプロイ

1. **Cloudflareにログイン**
   ```bash
   npx wrangler login
   ```

2. **D1データベースを作成（本番環境）**
   ```bash
   npx wrangler d1 create nos-db
   ```

3. **シークレットを設定**
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```

4. **デプロイ**
   ```bash
   npm run deploy
   ```

5. **マイグレーションを適用（本番環境）**
   ```bash
   npx wrangler d1 migrations apply nos-db --remote
   ```

---

## 🤝 貢献

1. リポジトリをフォーク
2. 機能ブランチを作成（`git checkout -b feature/amazing-feature`）
3. 変更をコミット（`git commit -m 'Add amazing feature'`）
4. ブランチにプッシュ（`git push origin feature/amazing-feature`）
5. プルリクエストを開く

### コードスタイル

- TypeScript strictモード有効
- ESLint + Prettierでフォーマット
- パブリックAPIにJSDocコメント
- 意味のあるコミットメッセージ

---

## 📄 ライセンス

このプロジェクトはMITライセンスの下でライセンスされています - 詳細は[LICENSE](LICENSE)ファイルを参照してください。

---

## 🌐 翻訳

- [English](README.md)
- [አማርኛ (Amharic)](README.am-AM.md)
- [中文 (Mandarin)](README.zh-CN.md)
- [Русский (Russian)](README.ru-RU.md)

---

<div align="center">
  <p>世界中の学生のために❤️を込めて作られました</p>
  <p>
    <a href="https://github.com/ElrohiFilmon/NOS/issues">バグを報告</a>
    ·
    <a href="https://github.com/ElrohiFilmon/NOS/issues">機能をリクエスト</a>
  </p>
</div>
