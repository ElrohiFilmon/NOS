/**
 * @fileoverview Application state management
 * @module state
 * 
 * Centralized state store with reactive updates
 */

// ============================================================================
// Application State
// ============================================================================

export const state = {
    // Data
    notes: [],
    transcriptions: [],
    flashcardDecks: [],
    
    // Limits & Usage
    notesCount: 0,
    notesLimit: 3,
    transcriptionTotalSeconds: 0,
    transcriptionLimitSeconds: 20 * 60,
    
    // UI State
    currentTab: 'live',
    activeNoteIndex: -1,
    activeDeck: null,
    activeDeckIndex: -1,
    currentCardIndex: 0,
    
    // Recording State
    isRecording: false,
    inSession: false,
    recordingStartTime: null,
    
    // Local Database
    localDb: null,
};

// ============================================================================
// State Updaters
// ============================================================================

/**
 * Updates notes data
 * @param {Object} data - Notes response from API
 */
export function updateNotes(data) {
    if (data?.notes) {
        state.notes = data.notes;
        state.notesCount = data.count || data.notes.length;
        state.notesLimit = data.limit || 3;
    }
}

/**
 * Updates transcriptions data
 * @param {Object} data - Transcriptions response from API
 */
export function updateTranscriptions(data) {
    if (data?.transcriptions) {
        state.transcriptions = data.transcriptions;
        state.transcriptionTotalSeconds = data.totalDurationSeconds || 0;
        state.transcriptionLimitSeconds = data.limitSeconds || 20 * 60;
    }
}

/**
 * Updates flashcard decks data
 * @param {Array} data - Flashcard decks from API
 */
export function updateFlashcardDecks(data) {
    if (Array.isArray(data)) {
        state.flashcardDecks = data;
    }
}

/**
 * Adds a new transcription to state
 * @param {Object} transcription - New transcription entry
 * @param {number} newTotal - New total duration
 */
export function addTranscription(transcription, newTotal) {
    state.transcriptions.unshift(transcription);
    state.transcriptionTotalSeconds = newTotal;
}

/**
 * Sets the active note for editing
 * @param {number} index - Note index (-1 for none)
 */
export function setActiveNote(index) {
    state.activeNoteIndex = index;
}

/**
 * Sets the active flashcard deck
 * @param {number} index - Deck index
 */
export function setActiveDeck(index) {
    if (index >= 0 && index < state.flashcardDecks.length) {
        state.activeDeckIndex = index;
        state.activeDeck = state.flashcardDecks[index];
        state.currentCardIndex = 0;
    }
}

/**
 * Navigates to next flashcard
 */
export function nextCard() {
    if (state.activeDeck && state.currentCardIndex < state.activeDeck.flashcards.length - 1) {
        state.currentCardIndex++;
    }
}

/**
 * Navigates to previous flashcard
 */
export function prevCard() {
    if (state.currentCardIndex > 0) {
        state.currentCardIndex--;
    }
}

/**
 * Resets flashcard deck to beginning
 */
export function resetDeck() {
    state.currentCardIndex = 0;
}

/**
 * Updates recording state
 * @param {boolean} isRecording - Recording status
 */
export function setRecording(isRecording) {
    state.isRecording = isRecording;
    if (isRecording) {
        state.inSession = true;
        state.recordingStartTime = Date.now();
    }
}

/**
 * Ends the current session
 */
export function endSession() {
    state.inSession = false;
    state.isRecording = false;
    state.recordingStartTime = null;
}

/**
 * Gets remaining transcription time in seconds
 * @returns {number}
 */
export function getRemainingSeconds() {
    return Math.max(0, state.transcriptionLimitSeconds - state.transcriptionTotalSeconds);
}

/**
 * Formats remaining time as MM:SS
 * @returns {string}
 */
export function formatRemainingTime() {
    const remaining = getRemainingSeconds();
    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}
