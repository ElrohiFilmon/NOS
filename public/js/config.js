/**
 * @fileoverview Configuration constants for Notes-On-Steroids frontend
 * @module config
 */

export const CONFIG = {
    /** API base URL (empty for same-origin) */
    API_URL: '',
    
    /** API version prefix */
    API_VERSION: '/api/v1',
    
    /** Local storage keys */
    STORAGE_KEYS: {
        DEVICE_ID: 'nos_device_id',
        THEME: 'nos_theme',
        LOCAL_TRANSCRIPTS: 'nos_local_transcripts',
    },
    
    /** Usage limits */
    LIMITS: {
        MAX_TRANSCRIPTION_SECONDS: 20 * 60,
        MAX_NOTES: 3,
        MAX_ANALYSES: 3,
        MAX_SEGMENT_SECONDS: 30,
    },
    
    /** UI timing constants */
    UI: {
        DEBOUNCE_MS: 300,
        ANIMATION_MS: 300,
        AUTO_SAVE_MS: 5000,
    },
    
    /** Speech recognition config */
    SPEECH: {
        LANGUAGE: 'en-US',
        CONTINUOUS: true,
        INTERIM_RESULTS: true,
    },
};

/**
 * Generates or retrieves persistent device ID
 * @returns {string} Unique device identifier
 */
export function getDeviceId() {
    let deviceId = localStorage.getItem(CONFIG.STORAGE_KEYS.DEVICE_ID);
    if (!deviceId) {
        deviceId = `device_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
        localStorage.setItem(CONFIG.STORAGE_KEYS.DEVICE_ID, deviceId);
    }
    return deviceId;
}

/**
 * Resets device ID (for data reset functionality)
 */
export function resetDeviceId() {
    localStorage.removeItem(CONFIG.STORAGE_KEYS.DEVICE_ID);
}
