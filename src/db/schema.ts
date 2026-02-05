/**
 * @fileoverview Database schema with optimized indexes for Cloudflare D1
 * @module db/schema
 * 
 * Schema Design Decisions:
 * - Using deviceId for anonymous device-based identification
 * - Timestamps stored as integers for D1 compatibility
 * - Indexes on frequently queried columns (deviceId, deckId)
 */

import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
import { relations } from "drizzle-orm";

// ============================================================================
// Transcriptions Table
// ============================================================================

/**
 * Stores audio transcription segments from study sessions
 * @property {number} id - Auto-increment primary key
 * @property {string} deviceId - Device identifier for data isolation
 * @property {string} text - Transcribed text content
 * @property {number} durationSeconds - Duration of this transcription segment
 * @property {boolean} isFinal - Whether this is a final (vs interim) transcript
 * @property {Date} createdAt - Creation timestamp
 */
export const transcriptions = sqliteTable("transcriptions", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    deviceId: text("deviceId").notNull(),
    text: text("text").notNull(),
    durationSeconds: integer("durationSeconds").notNull().default(0),
    isFinal: integer("isFinal", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
}, (table) => ({
    // Index for device-specific queries (most common access pattern)
    deviceIdIdx: index("transcriptions_device_id_idx").on(table.deviceId),
    // Composite index for ordered device queries
    deviceCreatedIdx: index("transcriptions_device_created_idx").on(table.deviceId, table.createdAt),
}));

// ============================================================================
// Notes Table
// ============================================================================

/**
 * Stores user-created and AI-generated study notes
 * @property {number} id - Auto-increment primary key
 * @property {string} deviceId - Device identifier for data isolation
 * @property {string} title - Note title
 * @property {string} content - HTML content of the note
 * @property {Date} createdAt - Creation timestamp
 * @property {Date} updatedAt - Last update timestamp
 */
export const notes = sqliteTable("notes", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    deviceId: text("deviceId").notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
}, (table) => ({
    // Index for device-specific queries
    deviceIdIdx: index("notes_device_id_idx").on(table.deviceId),
    // Composite index for ordered queries
    deviceUpdatedIdx: index("notes_device_updated_idx").on(table.deviceId, table.updatedAt),
}));

// ============================================================================
// Flashcard Decks Table
// ============================================================================

/**
 * Stores collections of flashcards for spaced repetition
 * @property {number} id - Auto-increment primary key
 * @property {string} deviceId - Device identifier for data isolation
 * @property {string} name - Deck name
 * @property {Date} createdAt - Creation timestamp
 */
export const flashcardDecks = sqliteTable("flashcard_decks", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    deviceId: text("deviceId").notNull(),
    name: text("name").notNull(),
    createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
}, (table) => ({
    // Index for device-specific queries
    deviceIdIdx: index("flashcard_decks_device_id_idx").on(table.deviceId),
}));

// ============================================================================
// Flashcards Table
// ============================================================================

/**
 * Stores individual flashcards within decks
 * @property {number} id - Auto-increment primary key
 * @property {number} deckId - Foreign key to flashcard_decks
 * @property {string} question - Question side of the flashcard
 * @property {string} answer - Answer side of the flashcard
 * @property {Date} createdAt - Creation timestamp
 */
export const flashcards = sqliteTable("flashcards", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    deckId: integer("deckId")
        .notNull()
        .references(() => flashcardDecks.id, { onDelete: "cascade" }),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
}, (table) => ({
    // Index for deck-specific queries (loading all cards in a deck)
    deckIdIdx: index("flashcards_deck_id_idx").on(table.deckId),
}));

// ============================================================================
// Relations Configuration
// ============================================================================

/**
 * Defines the one-to-many relationship between decks and flashcards
 */
export const flashcardDeckRelations = relations(flashcardDecks, ({ many }) => ({
    flashcards: many(flashcards),
}));

/**
 * Defines the many-to-one relationship from flashcards to decks
 */
export const flashcardRelations = relations(flashcards, ({ one }) => ({
    deck: one(flashcardDecks, {
        fields: [flashcards.deckId],
        references: [flashcardDecks.id],
    }),
}));

// ============================================================================
// Type Exports for TypeScript
// ============================================================================

export type TranscriptionInsert = typeof transcriptions.$inferInsert;
export type TranscriptionSelect = typeof transcriptions.$inferSelect;

export type NoteInsert = typeof notes.$inferInsert;
export type NoteSelect = typeof notes.$inferSelect;

export type FlashcardDeckInsert = typeof flashcardDecks.$inferInsert;
export type FlashcardDeckSelect = typeof flashcardDecks.$inferSelect;

export type FlashcardInsert = typeof flashcards.$inferInsert;
export type FlashcardSelect = typeof flashcards.$inferSelect;
