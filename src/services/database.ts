/**
 * @fileoverview Database service with optimized queries
 * @module services/database
 * 
 * Database Optimization Strategies:
 * - Single query aggregations instead of multiple fetches
 * - Batch inserts for flashcards
 * - Prepared statements via Drizzle ORM
 * - Indexed queries for device-specific data
 */

import { DrizzleD1Database, drizzle } from "drizzle-orm/d1";
import { eq, desc, and, sql } from "drizzle-orm";
import * as schema from "../db/schema";
import { APP_LIMITS } from "../types";

// ============================================================================
// Type Definitions
// ============================================================================

type Database = DrizzleD1Database<typeof schema>;

export interface DeviceStats {
    transcriptionCount: number;
    totalDurationSeconds: number;
    noteCount: number;
    analysisNoteCount: number;
    deckCount: number;
}

// ============================================================================
// Database Factory
// ============================================================================

/**
 * Creates a Drizzle database instance from D1 binding
 */
export function createDatabase(d1: D1Database): Database {
    return drizzle(d1, { schema });
}

// ============================================================================
// Transcription Queries (Optimized)
// ============================================================================

/**
 * Fetches transcriptions with aggregated duration in a single query
 * Uses indexed deviceId column for fast lookups
 */
export async function getTranscriptionsWithStats(db: Database, deviceId: string) {
    // Single query with aggregation
    const [transcriptions, statsResult] = await Promise.all([
        db.query.transcriptions.findMany({
            where: eq(schema.transcriptions.deviceId, deviceId),
            orderBy: [desc(schema.transcriptions.createdAt)],
            limit: APP_LIMITS.TRANSCRIPTION_FETCH_LIMIT,
        }),
        db.select({
            totalDuration: sql<number>`COALESCE(SUM(${schema.transcriptions.durationSeconds}), 0)`,
        })
        .from(schema.transcriptions)
        .where(eq(schema.transcriptions.deviceId, deviceId)),
    ]);

    const totalDurationSeconds = statsResult[0]?.totalDuration ?? 0;

    return {
        transcriptions,
        totalDurationSeconds,
        limitSeconds: APP_LIMITS.MAX_TRANSCRIPTION_SECONDS,
        remainingSeconds: Math.max(0, APP_LIMITS.MAX_TRANSCRIPTION_SECONDS - totalDurationSeconds),
    };
}

/**
 * Gets total transcription duration for a device (optimized single aggregation)
 */
export async function getTranscriptionDuration(db: Database, deviceId: string): Promise<number> {
    const result = await db.select({
        total: sql<number>`COALESCE(SUM(${schema.transcriptions.durationSeconds}), 0)`,
    })
    .from(schema.transcriptions)
    .where(eq(schema.transcriptions.deviceId, deviceId));

    return result[0]?.total ?? 0;
}

/**
 * Creates a new transcription entry
 */
export async function createTranscription(
    db: Database,
    deviceId: string,
    text: string,
    durationSeconds: number,
    isFinal: boolean
) {
    const result = await db.insert(schema.transcriptions).values({
        deviceId,
        text,
        durationSeconds,
        isFinal,
        createdAt: new Date(),
    }).returning();

    return result[0];
}

// ============================================================================
// Notes Queries (Optimized)
// ============================================================================

/**
 * Fetches notes with count in parallel queries
 */
export async function getNotesWithCount(db: Database, deviceId: string) {
    const notes = await db.query.notes.findMany({
        where: eq(schema.notes.deviceId, deviceId),
        orderBy: [desc(schema.notes.updatedAt)],
    });

    return {
        notes,
        count: notes.length,
        limit: APP_LIMITS.MAX_NOTES_PER_DEVICE,
    };
}

/**
 * Gets note count for limit checking (fast indexed query)
 */
export async function getNoteCount(db: Database, deviceId: string): Promise<number> {
    const result = await db.select({
        count: sql<number>`COUNT(*)`,
    })
    .from(schema.notes)
    .where(eq(schema.notes.deviceId, deviceId));

    return result[0]?.count ?? 0;
}

/**
 * Gets count of analysis-generated notes (for analysis limit)
 */
export async function getAnalysisNoteCount(db: Database, deviceId: string): Promise<number> {
    const result = await db.select({
        count: sql<number>`COUNT(*)`,
    })
    .from(schema.notes)
    .where(and(
        eq(schema.notes.deviceId, deviceId),
        sql`${schema.notes.title} LIKE 'Study Notes - %'`
    ));

    return result[0]?.count ?? 0;
}

/**
 * Finds a note by ID with ownership verification
 */
export async function findNoteByIdAndDevice(
    db: Database,
    noteId: number,
    deviceId: string
) {
    return db.query.notes.findFirst({
        where: and(
            eq(schema.notes.id, noteId),
            eq(schema.notes.deviceId, deviceId)
        ),
    });
}

/**
 * Creates a new note
 */
export async function createNote(
    db: Database,
    deviceId: string,
    title: string,
    content: string
) {
    const now = new Date();
    const result = await db.insert(schema.notes).values({
        deviceId,
        title,
        content,
        createdAt: now,
        updatedAt: now,
    }).returning();

    return result[0];
}

/**
 * Updates an existing note
 */
export async function updateNote(
    db: Database,
    noteId: number,
    title: string,
    content: string
) {
    const result = await db.update(schema.notes)
        .set({ title, content, updatedAt: new Date() })
        .where(eq(schema.notes.id, noteId))
        .returning();

    return result[0];
}

/**
 * Deletes a note
 */
export async function deleteNote(db: Database, noteId: number) {
    await db.delete(schema.notes).where(eq(schema.notes.id, noteId));
}

// ============================================================================
// Flashcard Queries (Optimized)
// ============================================================================

/**
 * Fetches all decks with flashcards for a device
 * Uses eager loading to avoid N+1 queries
 */
export async function getDecksWithFlashcards(db: Database, deviceId: string) {
    return db.query.flashcardDecks.findMany({
        where: eq(schema.flashcardDecks.deviceId, deviceId),
        with: {
            flashcards: true,
        },
    });
}

/**
 * Finds a deck by ID with ownership verification
 */
export async function findDeckByIdAndDevice(
    db: Database,
    deckId: number,
    deviceId: string
) {
    return db.query.flashcardDecks.findFirst({
        where: and(
            eq(schema.flashcardDecks.id, deckId),
            eq(schema.flashcardDecks.deviceId, deviceId)
        ),
    });
}

/**
 * Creates a deck with flashcards in batch
 * Optimized: Single deck insert + batch flashcard insert
 */
export async function createDeckWithFlashcards(
    db: Database,
    deviceId: string,
    deckName: string,
    flashcards: Array<{ question: string; answer: string }>
) {
    // Create deck first
    const deckResult = await db.insert(schema.flashcardDecks).values({
        deviceId,
        name: deckName,
        createdAt: new Date(),
    }).returning();

    const deck = deckResult[0];

    // Batch insert flashcards
    if (flashcards.length > 0) {
        const now = new Date();
        await db.insert(schema.flashcards).values(
            flashcards.map((fc) => ({
                deckId: deck.id,
                question: fc.question,
                answer: fc.answer,
                createdAt: now,
            }))
        );
    }

    return deck;
}

/**
 * Deletes a deck and its flashcards (cascade)
 */
export async function deleteDeck(db: Database, deckId: number) {
    // Delete flashcards first (in case cascade isn't set)
    await db.delete(schema.flashcards).where(eq(schema.flashcards.deckId, deckId));
    // Delete deck
    await db.delete(schema.flashcardDecks).where(eq(schema.flashcardDecks.id, deckId));
}

// ============================================================================
// Aggregated Stats Query (Single Query for All Stats)
// ============================================================================

/**
 * Gets all device statistics in optimized parallel queries
 * Used for profile/dashboard views
 */
export async function getDeviceStats(db: Database, deviceId: string): Promise<DeviceStats> {
    const [transcriptionStats, noteStats, deckStats] = await Promise.all([
        db.select({
            count: sql<number>`COUNT(*)`,
            totalDuration: sql<number>`COALESCE(SUM(${schema.transcriptions.durationSeconds}), 0)`,
        })
        .from(schema.transcriptions)
        .where(eq(schema.transcriptions.deviceId, deviceId)),

        db.select({
            total: sql<number>`COUNT(*)`,
            analysis: sql<number>`SUM(CASE WHEN ${schema.notes.title} LIKE 'Study Notes - %' THEN 1 ELSE 0 END)`,
        })
        .from(schema.notes)
        .where(eq(schema.notes.deviceId, deviceId)),

        db.select({
            count: sql<number>`COUNT(*)`,
        })
        .from(schema.flashcardDecks)
        .where(eq(schema.flashcardDecks.deviceId, deviceId)),
    ]);

    return {
        transcriptionCount: transcriptionStats[0]?.count ?? 0,
        totalDurationSeconds: transcriptionStats[0]?.totalDuration ?? 0,
        noteCount: noteStats[0]?.total ?? 0,
        analysisNoteCount: noteStats[0]?.analysis ?? 0,
        deckCount: deckStats[0]?.count ?? 0,
    };
}
