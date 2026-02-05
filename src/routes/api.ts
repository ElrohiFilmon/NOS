/**
 * @fileoverview API route handlers for Notes-On-Steroids
 * @module routes/api
 * 
 * API Design Principles:
 * - RESTful resource naming (/notes, /transcriptions, /flashcards)
 * - Consistent response format with success/error patterns
 * - Device-based authentication via X-Device-ID header
 * - Comprehensive error handling with meaningful messages
 */

import { Hono } from "hono";
import type { Bindings, AppContext } from "../types";
import { APP_LIMITS, HTTP_STATUS } from "../types";
import * as db from "../services/database";
import { analyzeWithGemini, fallbackAnalysis, ensureFlashcardCount } from "../services/gemini";

// ============================================================================
// API Router Setup
// ============================================================================

const api = new Hono<{ Bindings: Bindings }>();

// ============================================================================
// Middleware: Device ID Extraction
// ============================================================================

/**
 * Extracts device ID from request header
 * Returns null if not present (caller should handle 400 response)
 */
function getDeviceId(c: any): string | null {
    return c.req.header("X-Device-ID") || null;
}

/**
 * Creates error response with consistent format
 */
function errorResponse(c: any, status: number, error: string, message?: string) {
    return c.json({ error, message }, status);
}

// ============================================================================
// Device Info Endpoint
// ============================================================================

/**
 * GET /me - Returns device information and registration status
 * @tag Device
 */
api.get("/me", async (c) => {
    const deviceId = getDeviceId(c);
    if (!deviceId) {
        return errorResponse(c, HTTP_STATUS.BAD_REQUEST, "Device ID required");
    }

    const database = db.createDatabase(c.env.DB);
    const stats = await db.getDeviceStats(database, deviceId);

    return c.json({
        deviceId,
        name: "Study User",
        message: "Device registered",
        stats: {
            transcriptionSeconds: stats.totalDurationSeconds,
            transcriptionLimit: APP_LIMITS.MAX_TRANSCRIPTION_SECONDS,
            noteCount: stats.noteCount,
            noteLimit: APP_LIMITS.MAX_NOTES_PER_DEVICE,
            deckCount: stats.deckCount,
        },
    });
});

// ============================================================================
// Transcriptions API
// ============================================================================

/**
 * GET /transcriptions - List transcriptions for device
 * @tag Transcriptions
 */
api.get("/transcriptions", async (c) => {
    const deviceId = getDeviceId(c);
    if (!deviceId) {
        return errorResponse(c, HTTP_STATUS.BAD_REQUEST, "Device ID required");
    }

    const database = db.createDatabase(c.env.DB);
    const result = await db.getTranscriptionsWithStats(database, deviceId);

    return c.json(result);
});

/**
 * POST /transcriptions - Create new transcription entry
 * @tag Transcriptions
 */
api.post("/transcriptions", async (c) => {
    const deviceId = getDeviceId(c);
    if (!deviceId) {
        return errorResponse(c, HTTP_STATUS.BAD_REQUEST, "Device ID required");
    }

    const body = await c.req.json<{
        text: string;
        isFinal?: boolean;
        durationSeconds?: number;
    }>();

    const { text, isFinal = true, durationSeconds = 0 } = body;

    if (!text || text.trim().length === 0) {
        return errorResponse(c, HTTP_STATUS.BAD_REQUEST, "Text is required");
    }

    const database = db.createDatabase(c.env.DB);
    
    // Check current usage
    const currentTotal = await db.getTranscriptionDuration(database, deviceId);

    if (currentTotal >= APP_LIMITS.MAX_TRANSCRIPTION_SECONDS) {
        return errorResponse(
            c,
            HTTP_STATUS.FORBIDDEN,
            "Transcription limit reached",
            "You have used your 20 minutes of transcription time."
        );
    }

    // Cap duration to remaining time
    const cappedDuration = Math.min(
        durationSeconds,
        APP_LIMITS.MAX_TRANSCRIPTION_SECONDS - currentTotal
    );

    const transcription = await db.createTranscription(
        database,
        deviceId,
        text,
        cappedDuration,
        isFinal
    );

    const newTotal = currentTotal + cappedDuration;

    return c.json({
        transcription,
        totalDurationSeconds: newTotal,
        remainingSeconds: Math.max(0, APP_LIMITS.MAX_TRANSCRIPTION_SECONDS - newTotal),
    });
});

// ============================================================================
// Notes API
// ============================================================================

/**
 * GET /notes - List all notes for device
 * @tag Notes
 */
api.get("/notes", async (c) => {
    const deviceId = getDeviceId(c);
    if (!deviceId) {
        return errorResponse(c, HTTP_STATUS.BAD_REQUEST, "Device ID required");
    }

    const database = db.createDatabase(c.env.DB);
    const result = await db.getNotesWithCount(database, deviceId);

    return c.json(result);
});

/**
 * POST /notes - Create a new note
 * @tag Notes
 */
api.post("/notes", async (c) => {
    const deviceId = getDeviceId(c);
    if (!deviceId) {
        return errorResponse(c, HTTP_STATUS.BAD_REQUEST, "Device ID required");
    }

    const database = db.createDatabase(c.env.DB);

    // Check note limit
    const noteCount = await db.getNoteCount(database, deviceId);
    if (noteCount >= APP_LIMITS.MAX_NOTES_PER_DEVICE) {
        return errorResponse(
            c,
            HTTP_STATUS.FORBIDDEN,
            "Note limit reached",
            `You can only have ${APP_LIMITS.MAX_NOTES_PER_DEVICE} notes. Delete an existing note to create a new one.`
        );
    }

    const body = await c.req.json<{ title: string; content: string }>();
    const { title, content } = body;

    if (!title || !content) {
        return errorResponse(c, HTTP_STATUS.BAD_REQUEST, "Title and content are required");
    }

    const note = await db.createNote(database, deviceId, title, content);

    return c.json({
        note,
        count: noteCount + 1,
        limit: APP_LIMITS.MAX_NOTES_PER_DEVICE,
    });
});

/**
 * PUT /notes/:id - Update an existing note
 * @tag Notes
 */
api.put("/notes/:id", async (c) => {
    const deviceId = getDeviceId(c);
    if (!deviceId) {
        return errorResponse(c, HTTP_STATUS.BAD_REQUEST, "Device ID required");
    }

    const noteId = parseInt(c.req.param("id"), 10);
    if (isNaN(noteId)) {
        return errorResponse(c, HTTP_STATUS.BAD_REQUEST, "Invalid note ID");
    }

    const database = db.createDatabase(c.env.DB);

    // Verify ownership
    const existingNote = await db.findNoteByIdAndDevice(database, noteId, deviceId);
    if (!existingNote) {
        return errorResponse(c, HTTP_STATUS.NOT_FOUND, "Note not found");
    }

    const body = await c.req.json<{ title?: string; content?: string }>();
    const title = body.title || existingNote.title;
    const content = body.content || existingNote.content;

    const updatedNote = await db.updateNote(database, noteId, title, content);

    return c.json(updatedNote);
});

/**
 * DELETE /notes/:id - Delete a note
 * @tag Notes
 */
api.delete("/notes/:id", async (c) => {
    const deviceId = getDeviceId(c);
    if (!deviceId) {
        return errorResponse(c, HTTP_STATUS.BAD_REQUEST, "Device ID required");
    }

    const noteId = parseInt(c.req.param("id"), 10);
    if (isNaN(noteId)) {
        return errorResponse(c, HTTP_STATUS.BAD_REQUEST, "Invalid note ID");
    }

    const database = db.createDatabase(c.env.DB);

    // Verify ownership
    const existingNote = await db.findNoteByIdAndDevice(database, noteId, deviceId);
    if (!existingNote) {
        return errorResponse(c, HTTP_STATUS.NOT_FOUND, "Note not found");
    }

    await db.deleteNote(database, noteId);

    const remainingCount = await db.getNoteCount(database, deviceId);

    return c.json({
        success: true,
        count: remainingCount,
        limit: APP_LIMITS.MAX_NOTES_PER_DEVICE,
    });
});

// ============================================================================
// Flashcards API
// ============================================================================

/**
 * GET /flashcards/decks - List all flashcard decks with cards
 * @tag Flashcards
 */
api.get("/flashcards/decks", async (c) => {
    const deviceId = getDeviceId(c);
    if (!deviceId) {
        return errorResponse(c, HTTP_STATUS.BAD_REQUEST, "Device ID required");
    }

    const database = db.createDatabase(c.env.DB);
    const decks = await db.getDecksWithFlashcards(database, deviceId);

    return c.json(decks);
});

/**
 * DELETE /flashcards/decks/:id - Delete a flashcard deck
 * @tag Flashcards
 */
api.delete("/flashcards/decks/:id", async (c) => {
    const deviceId = getDeviceId(c);
    if (!deviceId) {
        return errorResponse(c, HTTP_STATUS.BAD_REQUEST, "Device ID required");
    }

    const deckId = parseInt(c.req.param("id"), 10);
    if (isNaN(deckId)) {
        return errorResponse(c, HTTP_STATUS.BAD_REQUEST, "Invalid deck ID");
    }

    const database = db.createDatabase(c.env.DB);

    // Verify ownership
    const deck = await db.findDeckByIdAndDevice(database, deckId, deviceId);
    if (!deck) {
        return errorResponse(c, HTTP_STATUS.NOT_FOUND, "Deck not found");
    }

    await db.deleteDeck(database, deckId);

    return c.json({ success: true });
});

// ============================================================================
// Analysis API (AI-Powered)
// ============================================================================

/**
 * POST /analyze - Analyze transcript and generate study materials
 * @tag Analysis
 * 
 * Creates:
 * - Summary note with key points
 * - Flashcard deck with AI-generated cards
 */
api.post("/analyze", async (c) => {
    const deviceId = getDeviceId(c);
    if (!deviceId) {
        return errorResponse(c, HTTP_STATUS.BAD_REQUEST, "Device ID required");
    }

    const body = await c.req.json<{ text: string }>();
    const { text } = body;

    if (!text || text.trim().length === 0) {
        return errorResponse(c, HTTP_STATUS.BAD_REQUEST, "No text provided for analysis");
    }

    const database = db.createDatabase(c.env.DB);

    // Check limits in parallel
    const [noteCount, analysisCount, totalDuration] = await Promise.all([
        db.getNoteCount(database, deviceId),
        db.getAnalysisNoteCount(database, deviceId),
        db.getTranscriptionDuration(database, deviceId),
    ]);

    if (noteCount >= APP_LIMITS.MAX_NOTES_PER_DEVICE) {
        return errorResponse(
            c,
            HTTP_STATUS.FORBIDDEN,
            "Note limit reached",
            `Cannot create analysis note. You already have ${APP_LIMITS.MAX_NOTES_PER_DEVICE} notes. Delete one first.`
        );
    }

    if (analysisCount >= APP_LIMITS.MAX_ANALYSES_PER_DEVICE) {
        return errorResponse(
            c,
            HTTP_STATUS.FORBIDDEN,
            "Analysis limit reached",
            `You can only analyze ${APP_LIMITS.MAX_ANALYSES_PER_DEVICE} times. Delete an analysis note to analyze again.`
        );
    }

    // Calculate target flashcard count based on session duration
    const totalMinutes = Math.floor(totalDuration / 60);
    const targetFlashcards = calculateFlashcardTarget(totalMinutes);

    // Perform AI analysis
    let analysisResult;
    const geminiApiKey = c.env.GEMINI_API_KEY;

    if (geminiApiKey) {
        try {
            analysisResult = await analyzeWithGemini({
                apiKey: geminiApiKey,
                text,
                targetFlashcards,
            });
        } catch (e) {
            console.error("Gemini analysis error:", e);
            // Fallback to simple analysis
            analysisResult = fallbackAnalysis(text, targetFlashcards);
        }
    } else {
        analysisResult = fallbackAnalysis(text, targetFlashcards);
    }

    // Ensure we have enough flashcards
    analysisResult.flashcards = ensureFlashcardCount(
        analysisResult.flashcards,
        targetFlashcards,
        text
    );

    // Create note with formatted content
    const title = `Study Notes - ${new Date().toLocaleDateString()}`;
    const content = formatAnalysisAsHtml(title, analysisResult);

    const note = await db.createNote(database, deviceId, title, content);

    // Create flashcard deck
    let deck = null;
    if (analysisResult.flashcards.length > 0) {
        deck = await db.createDeckWithFlashcards(
            database,
            deviceId,
            `${title} - Flashcards`,
            analysisResult.flashcards
        );
    }

    return c.json({
        note,
        deck,
        flashcardCount: analysisResult.flashcards.length,
        summary: analysisResult.summary,
        keyPoints: analysisResult.keyPoints,
        noteCount: noteCount + 1,
        noteLimit: APP_LIMITS.MAX_NOTES_PER_DEVICE,
        analysisCount: analysisCount + 1,
        analysisLimit: APP_LIMITS.MAX_ANALYSES_PER_DEVICE,
        targetFlashcards,
    });
});

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Calculates target flashcard count based on session duration
 * Longer sessions = more flashcards for comprehensive review
 */
function calculateFlashcardTarget(totalMinutes: number): number {
    if (totalMinutes >= 20) return 40;
    if (totalMinutes >= 15) return 30;
    if (totalMinutes >= 5) return 10;
    if (totalMinutes >= 1) return 5;
    return 3;
}

/**
 * Formats analysis result as HTML for note content
 */
function formatAnalysisAsHtml(
    title: string,
    analysis: { summary: string; keyPoints: string[] }
): string {
    const keyPointsHtml = analysis.keyPoints
        .map((point) => `<li>${escapeHtml(point)}</li>`)
        .join("");

    return `<h1>${escapeHtml(title)}</h1>
<h2>Summary</h2>
<p>${escapeHtml(analysis.summary)}</p>
<h2>Key Points</h2>
<ul>${keyPointsHtml}</ul>`;
}

/**
 * Escapes HTML special characters to prevent XSS
 */
function escapeHtml(str: string): string {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

export default api;
