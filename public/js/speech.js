/**
 * @fileoverview Speech recognition service
 * @module services/speech
 */

import { CONFIG } from './config.js';

// ============================================================================
// Speech Recognition Setup
// ============================================================================

let recognition = null;
let onResultCallback = null;
let onStartCallback = null;
let onEndCallback = null;
let onErrorCallback = null;

/**
 * Checks if Web Speech API is supported
 * @returns {boolean}
 */
export function isSpeechSupported() {
    return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
}

/**
 * Initializes the speech recognition engine
 * @param {Object} callbacks - Event callbacks
 * @param {Function} callbacks.onResult - Called with (finalText, interimText)
 * @param {Function} callbacks.onStart - Called when recognition starts
 * @param {Function} callbacks.onEnd - Called when recognition ends
 * @param {Function} callbacks.onError - Called with error
 * @returns {boolean} Success status
 */
export function initSpeechRecognition({ onResult, onStart, onEnd, onError }) {
    if (!isSpeechSupported()) {
        console.warn('Web Speech API not supported in this browser');
        return false;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();

    // Configure recognition
    recognition.continuous = CONFIG.SPEECH.CONTINUOUS;
    recognition.interimResults = CONFIG.SPEECH.INTERIM_RESULTS;
    recognition.lang = CONFIG.SPEECH.LANGUAGE;

    // Store callbacks
    onResultCallback = onResult;
    onStartCallback = onStart;
    onEndCallback = onEnd;
    onErrorCallback = onError;

    // Event handlers
    recognition.onstart = () => {
        console.log('Speech recognition started');
        if (onStartCallback) onStartCallback();
    };

    recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i];
            if (result.isFinal) {
                finalTranscript += result[0].transcript;
            } else {
                interimTranscript += result[0].transcript;
            }
        }

        if (onResultCallback) {
            onResultCallback(finalTranscript, interimTranscript);
        }
    };

    recognition.onend = () => {
        console.log('Speech recognition ended');
        if (onEndCallback) onEndCallback();
    };

    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        if (onErrorCallback) onErrorCallback(event.error);
    };

    return true;
}

/**
 * Starts speech recognition
 * @returns {boolean} Success status
 */
export function startRecognition() {
    if (!recognition) {
        console.error('Speech recognition not initialized');
        return false;
    }

    try {
        recognition.start();
        return true;
    } catch (e) {
        console.error('Failed to start recognition:', e);
        return false;
    }
}

/**
 * Stops speech recognition
 */
export function stopRecognition() {
    if (recognition) {
        recognition.stop();
    }
}

/**
 * Aborts speech recognition immediately
 */
export function abortRecognition() {
    if (recognition) {
        recognition.abort();
    }
}

/**
 * Checks if recognition is currently active
 * @returns {boolean}
 */
export function isRecognitionActive() {
    // This is a workaround since the API doesn't expose an "isRunning" property
    // We track this in the application state
    return recognition !== null;
}

/**
 * Changes recognition language
 * @param {string} lang - Language code (e.g., 'en-US', 'es-ES')
 */
export function setRecognitionLanguage(lang) {
    if (recognition) {
        recognition.lang = lang;
    }
}

/**
 * Gets available language list (subset of common ones)
 * @returns {Array<{code: string, name: string}>}
 */
export function getAvailableLanguages() {
    return [
        { code: 'en-US', name: 'English (US)' },
        { code: 'en-GB', name: 'English (UK)' },
        { code: 'es-ES', name: 'Spanish' },
        { code: 'fr-FR', name: 'French' },
        { code: 'de-DE', name: 'German' },
        { code: 'ja-JP', name: 'Japanese' },
        { code: 'zh-CN', name: 'Chinese (Simplified)' },
        { code: 'ko-KR', name: 'Korean' },
        { code: 'pt-BR', name: 'Portuguese (Brazil)' },
        { code: 'ru-RU', name: 'Russian' },
        { code: 'am-ET', name: 'Amharic' },
    ];
}
