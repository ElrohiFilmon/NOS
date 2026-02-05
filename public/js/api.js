/**
 * @fileoverview API service layer for Notes-On-Steroids
 * @module services/api
 * 
 * Provides a clean abstraction over HTTP requests with:
 * - Automatic device ID injection
 * - Consistent error handling
 * - Request/response transformation
 */

import { CONFIG, getDeviceId } from './config.js';

// ============================================================================
// HTTP Client
// ============================================================================

/**
 * Base fetch wrapper with device authentication
 * @param {string} path - API endpoint path
 * @param {RequestInit} options - Fetch options
 * @returns {Promise<any>} Parsed JSON response or null on error
 */
export async function apiFetch(path, options = {}) {
    try {
        const response = await fetch(`${CONFIG.API_URL}${CONFIG.API_VERSION}${path}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                'X-Device-ID': getDeviceId(),
                ...options.headers,
            },
        });

        const data = await response.json().catch(() => null);

        if (!response.ok) {
            console.error(`API Error [${response.status}]:`, data);
            return { error: data?.error || 'Request failed', status: response.status, ...data };
        }

        return data;
    } catch (error) {
        console.error('API Fetch Error:', error);
        return { error: 'Network error', message: error.message };
    }
}

// ============================================================================
// Transcriptions API
// ============================================================================

/**
 * @typedef {Object} Transcription
 * @property {number} id
 * @property {string} deviceId
 * @property {string} text
 * @property {number} durationSeconds
 * @property {boolean} isFinal
 * @property {string} createdAt
 */

/**
 * @typedef {Object} TranscriptionResponse
 * @property {Transcription[]} transcriptions
 * @property {number} totalDurationSeconds
 * @property {number} limitSeconds
 * @property {number} remainingSeconds
 */

/**
 * Fetches all transcriptions for the current device
 * @returns {Promise<TranscriptionResponse|null>}
 */
export async function getTranscriptions() {
    return apiFetch('/transcriptions');
}

/**
 * Creates a new transcription entry
 * @param {string} text - Transcribed text
 * @param {boolean} isFinal - Whether this is a final transcript
 * @param {number} durationSeconds - Duration of this segment
 * @returns {Promise<Object|null>}
 */
export async function createTranscription(text, isFinal = true, durationSeconds = 0) {
    return apiFetch('/transcriptions', {
        method: 'POST',
        body: JSON.stringify({ text, isFinal, durationSeconds }),
    });
}

// ============================================================================
// Notes API
// ============================================================================

/**
 * @typedef {Object} Note
 * @property {number} id
 * @property {string} deviceId
 * @property {string} title
 * @property {string} content
 * @property {string} createdAt
 * @property {string} updatedAt
 */

/**
 * @typedef {Object} NotesResponse
 * @property {Note[]} notes
 * @property {number} count
 * @property {number} limit
 */

/**
 * Fetches all notes for the current device
 * @returns {Promise<NotesResponse|null>}
 */
export async function getNotes() {
    return apiFetch('/notes');
}

/**
 * Creates a new note
 * @param {string} title - Note title
 * @param {string} content - HTML content
 * @returns {Promise<Object|null>}
 */
export async function createNote(title, content) {
    return apiFetch('/notes', {
        method: 'POST',
        body: JSON.stringify({ title, content }),
    });
}

/**
 * Updates an existing note
 * @param {number} noteId - Note ID
 * @param {string} title - Updated title
 * @param {string} content - Updated content
 * @returns {Promise<Note|null>}
 */
export async function updateNote(noteId, title, content) {
    return apiFetch(`/notes/${noteId}`, {
        method: 'PUT',
        body: JSON.stringify({ title, content }),
    });
}

/**
 * Deletes a note
 * @param {number} noteId - Note ID
 * @returns {Promise<Object|null>}
 */
export async function deleteNote(noteId) {
    return apiFetch(`/notes/${noteId}`, {
        method: 'DELETE',
    });
}

// ============================================================================
// Flashcards API
// ============================================================================

/**
 * @typedef {Object} Flashcard
 * @property {number} id
 * @property {number} deckId
 * @property {string} question
 * @property {string} answer
 * @property {string} createdAt
 */

/**
 * @typedef {Object} FlashcardDeck
 * @property {number} id
 * @property {string} deviceId
 * @property {string} name
 * @property {string} createdAt
 * @property {Flashcard[]} flashcards
 */

/**
 * Fetches all flashcard decks with cards
 * @returns {Promise<FlashcardDeck[]|null>}
 */
export async function getFlashcardDecks() {
    return apiFetch('/flashcards/decks');
}

/**
 * Deletes a flashcard deck
 * @param {number} deckId - Deck ID
 * @returns {Promise<Object|null>}
 */
export async function deleteFlashcardDeck(deckId) {
    return apiFetch(`/flashcards/decks/${deckId}`, {
        method: 'DELETE',
    });
}

// ============================================================================
// Analysis API
// ============================================================================

/**
 * @typedef {Object} AnalysisResponse
 * @property {Note} note
 * @property {FlashcardDeck|null} deck
 * @property {number} flashcardCount
 * @property {string} summary
 * @property {string[]} keyPoints
 * @property {number} noteCount
 * @property {number} noteLimit
 * @property {number} analysisCount
 * @property {number} analysisLimit
 */

/**
 * Analyzes transcript text and generates study materials
 * @param {string} text - Combined transcript text
 * @returns {Promise<AnalysisResponse|null>}
 */
export async function analyzeTranscript(text) {
    return apiFetch('/analyze', {
        method: 'POST',
        body: JSON.stringify({ text }),
    });
}

// ============================================================================
// Device API
// ============================================================================

/**
 * Gets device info and stats
 * @returns {Promise<Object|null>}
 */
export async function getDeviceInfo() {
    return apiFetch('/me');
}
