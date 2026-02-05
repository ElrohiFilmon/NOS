/**
 * @fileoverview Local storage service using sql.js for offline support
 * @module services/storage
 */

// ============================================================================
// SQL.js Database
// ============================================================================

let db = null;

/**
 * Initializes the local SQL.js database
 * @returns {Promise<boolean>} Success status
 */
export async function initLocalDatabase() {
    try {
        const SQL = await initSqlJs({
            locateFile: (file) => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.6.2/${file}`,
        });
        
        db = new SQL.Database();
        
        // Create tables for offline storage
        db.run(`
            CREATE TABLE IF NOT EXISTS local_transcriptions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                text TEXT NOT NULL,
                duration_seconds INTEGER DEFAULT 0,
                is_final INTEGER DEFAULT 1,
                created_at TEXT NOT NULL,
                synced INTEGER DEFAULT 0
            )
        `);
        
        db.run(`
            CREATE TABLE IF NOT EXISTS local_notes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                server_id INTEGER,
                title TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                synced INTEGER DEFAULT 0
            )
        `);
        
        console.log('Local SQL.js database initialized');
        return true;
    } catch (error) {
        console.error('Failed to initialize local database:', error);
        return false;
    }
}

/**
 * Saves a transcription locally
 * @param {string} text - Transcription text
 * @param {number} durationSeconds - Duration
 * @param {boolean} isFinal - Is final transcript
 */
export function saveLocalTranscription(text, durationSeconds = 0, isFinal = true) {
    if (!db) return;
    
    db.run(
        'INSERT INTO local_transcriptions (text, duration_seconds, is_final, created_at) VALUES (?, ?, ?, ?)',
        [text, durationSeconds, isFinal ? 1 : 0, new Date().toISOString()]
    );
}

/**
 * Gets all unsynced transcriptions
 * @returns {Array}
 */
export function getUnsyncedTranscriptions() {
    if (!db) return [];
    
    const result = db.exec('SELECT * FROM local_transcriptions WHERE synced = 0');
    if (result.length === 0) return [];
    
    return result[0].values.map((row) => ({
        id: row[0],
        text: row[1],
        durationSeconds: row[2],
        isFinal: row[3] === 1,
        createdAt: row[4],
    }));
}

/**
 * Marks transcriptions as synced
 * @param {number[]} ids - IDs to mark as synced
 */
export function markTranscriptionsSynced(ids) {
    if (!db || ids.length === 0) return;
    
    const placeholders = ids.map(() => '?').join(',');
    db.run(`UPDATE local_transcriptions SET synced = 1 WHERE id IN (${placeholders})`, ids);
}

/**
 * Saves a note locally
 * @param {string} title - Note title
 * @param {string} content - Note content
 * @param {number|null} serverId - Server ID if synced
 */
export function saveLocalNote(title, content, serverId = null) {
    if (!db) return;
    
    const now = new Date().toISOString();
    db.run(
        'INSERT INTO local_notes (server_id, title, content, created_at, updated_at, synced) VALUES (?, ?, ?, ?, ?, ?)',
        [serverId, title, content, now, now, serverId ? 1 : 0]
    );
}

/**
 * Gets all local notes
 * @returns {Array}
 */
export function getLocalNotes() {
    if (!db) return [];
    
    const result = db.exec('SELECT * FROM local_notes ORDER BY updated_at DESC');
    if (result.length === 0) return [];
    
    return result[0].values.map((row) => ({
        id: row[0],
        serverId: row[1],
        title: row[2],
        content: row[3],
        createdAt: row[4],
        updatedAt: row[5],
        synced: row[6] === 1,
    }));
}

/**
 * Clears all local data
 */
export function clearLocalData() {
    if (!db) return;
    
    db.run('DELETE FROM local_transcriptions');
    db.run('DELETE FROM local_notes');
}

/**
 * Exports database as binary blob
 * @returns {Uint8Array|null}
 */
export function exportDatabase() {
    if (!db) return null;
    return db.export();
}

/**
 * Gets database statistics
 * @returns {Object}
 */
export function getLocalStats() {
    if (!db) return { transcriptions: 0, notes: 0 };
    
    const transResult = db.exec('SELECT COUNT(*) FROM local_transcriptions');
    const notesResult = db.exec('SELECT COUNT(*) FROM local_notes');
    
    return {
        transcriptions: transResult[0]?.values[0][0] || 0,
        notes: notesResult[0]?.values[0][0] || 0,
    };
}
