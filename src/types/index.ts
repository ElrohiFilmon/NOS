/**
 * @fileoverview Type definitions for Notes-On-Steroids API
 * @module types
 */

// ============================================================================
// Database Entity Types
// ============================================================================

export interface Transcription {
  id: number;
  deviceId: string;
  text: string;
  durationSeconds: number;
  isFinal: boolean;
  createdAt: Date;
}

export interface Note {
  id: number;
  deviceId: string;
  title: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface FlashcardDeck {
  id: number;
  deviceId: string;
  name: string;
  createdAt: Date;
  flashcards?: Flashcard[];
}

export interface Flashcard {
  id: number;
  deckId: number;
  question: string;
  answer: string;
  createdAt: Date;
}

// ============================================================================
// API Request/Response Types
// ============================================================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

// Transcription DTOs
export interface CreateTranscriptionDTO {
  text: string;
  isFinal?: boolean;
  durationSeconds?: number;
}

export interface TranscriptionResponse {
  transcriptions: Transcription[];
  totalDurationSeconds: number;
  limitSeconds: number;
  remainingSeconds: number;
}

// Note DTOs
export interface CreateNoteDTO {
  title: string;
  content: string;
}

export interface UpdateNoteDTO {
  title?: string;
  content?: string;
}

export interface NotesResponse {
  notes: Note[];
  count: number;
  limit: number;
}

// Analysis DTOs
export interface AnalyzeRequestDTO {
  text: string;
}

export interface AnalysisResult {
  summary: string;
  keyPoints: string[];
  flashcards: Array<{ question: string; answer: string }>;
}

export interface AnalyzeResponse {
  note: Note;
  deck: FlashcardDeck | null;
  flashcardCount: number;
  summary: string;
  keyPoints: string[];
  noteCount: number;
  noteLimit: number;
  analysisCount: number;
  analysisLimit: number;
  targetFlashcards: number;
}

// ============================================================================
// Environment & Context Types
// ============================================================================

export interface Bindings {
  DB: D1Database;
  GEMINI_API_KEY: string;
}

export interface AppContext {
  Bindings: Bindings;
}

// ============================================================================
// Constants
// ============================================================================

export const APP_LIMITS = {
  MAX_TRANSCRIPTION_SECONDS: 20 * 60, // 20 minutes
  MAX_NOTES_PER_DEVICE: 3,
  MAX_ANALYSES_PER_DEVICE: 3,
  MAX_TRANSCRIPTION_SEGMENT: 30, // seconds per segment
  TRANSCRIPTION_FETCH_LIMIT: 50,
} as const;

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_ERROR: 500,
} as const;
