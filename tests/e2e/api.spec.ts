/**
 * @fileoverview API integration tests using Playwright
 * @module tests/e2e/api
 * 
 * Tests API endpoints for:
 * - Transcriptions CRUD
 * - Notes CRUD
 * - Flashcards operations
 * - Analysis endpoint
 */

import { test, expect, APIRequestContext } from '@playwright/test';

// ============================================================================
// Test Configuration
// ============================================================================

const API_BASE_URL = 'http://localhost:8787/api/v1';
const TEST_DEVICE_ID = `test_api_${Date.now()}`;

/**
 * Creates API request context with device header
 */
async function createApiContext(request: APIRequestContext) {
  return {
    get: (path: string) => request.get(`${API_BASE_URL}${path}`, {
      headers: { 'X-Device-ID': TEST_DEVICE_ID },
    }),
    post: (path: string, data: any) => request.post(`${API_BASE_URL}${path}`, {
      headers: { 'X-Device-ID': TEST_DEVICE_ID, 'Content-Type': 'application/json' },
      data,
    }),
    put: (path: string, data: any) => request.put(`${API_BASE_URL}${path}`, {
      headers: { 'X-Device-ID': TEST_DEVICE_ID, 'Content-Type': 'application/json' },
      data,
    }),
    delete: (path: string) => request.delete(`${API_BASE_URL}${path}`, {
      headers: { 'X-Device-ID': TEST_DEVICE_ID },
    }),
  };
}

// ============================================================================
// Health Check Tests
// ============================================================================

test.describe('Health Check', () => {
  test('GET /health should return healthy status', async ({ request }) => {
    const response = await request.get('http://localhost:8787/health');
    
    expect(response.ok()).toBeTruthy();
    
    const body = await response.json();
    expect(body.status).toBe('healthy');
    expect(body.service).toBe('notes-on-steroids');
    expect(body.timestamp).toBeDefined();
  });
});

// ============================================================================
// Device Info Tests
// ============================================================================

test.describe('Device API', () => {
  test('GET /me should return device info', async ({ request }) => {
    const api = await createApiContext(request);
    const response = await api.get('/me');
    
    expect(response.ok()).toBeTruthy();
    
    const body = await response.json();
    expect(body.deviceId).toBe(TEST_DEVICE_ID);
    expect(body.name).toBe('Study User');
    expect(body.message).toBe('Device registered');
  });

  test('GET /me without device ID should return 400', async ({ request }) => {
    const response = await request.get(`${API_BASE_URL}/me`);
    
    expect(response.status()).toBe(400);
    
    const body = await response.json();
    expect(body.error).toBe('Device ID required');
  });
});

// ============================================================================
// Transcriptions API Tests
// ============================================================================

test.describe('Transcriptions API', () => {
  test('GET /transcriptions should return empty array initially', async ({ request }) => {
    const deviceId = `trans_test_${Date.now()}`;
    const response = await request.get(`${API_BASE_URL}/transcriptions`, {
      headers: { 'X-Device-ID': deviceId },
    });
    
    expect(response.ok()).toBeTruthy();
    
    const body = await response.json();
    expect(body.transcriptions).toEqual([]);
    expect(body.totalDurationSeconds).toBe(0);
    expect(body.limitSeconds).toBe(1200); // 20 minutes
    expect(body.remainingSeconds).toBe(1200);
  });

  test('POST /transcriptions should create new transcription', async ({ request }) => {
    const deviceId = `trans_create_${Date.now()}`;
    const response = await request.post(`${API_BASE_URL}/transcriptions`, {
      headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
      data: {
        text: 'Test transcription text',
        isFinal: true,
        durationSeconds: 10,
      },
    });
    
    expect(response.ok()).toBeTruthy();
    
    const body = await response.json();
    expect(body.transcription).toBeDefined();
    expect(body.transcription.text).toBe('Test transcription text');
    expect(body.transcription.durationSeconds).toBe(10);
    expect(body.totalDurationSeconds).toBe(10);
    expect(body.remainingSeconds).toBe(1190);
  });

  test('POST /transcriptions with empty text should return 400', async ({ request }) => {
    const api = await createApiContext(request);
    const response = await api.post('/transcriptions', {
      text: '',
      isFinal: true,
    });
    
    expect(response.status()).toBe(400);
  });
});

// ============================================================================
// Notes API Tests
// ============================================================================

test.describe('Notes API', () => {
  const testDeviceId = `notes_test_${Date.now()}`;

  test('GET /notes should return empty array initially', async ({ request }) => {
    const response = await request.get(`${API_BASE_URL}/notes`, {
      headers: { 'X-Device-ID': testDeviceId },
    });
    
    expect(response.ok()).toBeTruthy();
    
    const body = await response.json();
    expect(body.notes).toEqual([]);
    expect(body.count).toBe(0);
    expect(body.limit).toBe(3);
  });

  test('POST /notes should create new note', async ({ request }) => {
    const deviceId = `notes_create_${Date.now()}`;
    const response = await request.post(`${API_BASE_URL}/notes`, {
      headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
      data: {
        title: 'Test Note',
        content: '<h1>Test Note</h1><p>Content here</p>',
      },
    });
    
    expect(response.ok()).toBeTruthy();
    
    const body = await response.json();
    expect(body.note).toBeDefined();
    expect(body.note.title).toBe('Test Note');
    expect(body.note.content).toContain('Content here');
    expect(body.count).toBe(1);
  });

  test('PUT /notes/:id should update note', async ({ request }) => {
    const deviceId = `notes_update_${Date.now()}`;
    
    // Create note first
    const createResponse = await request.post(`${API_BASE_URL}/notes`, {
      headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
      data: {
        title: 'Original Title',
        content: '<p>Original content</p>',
      },
    });
    
    const createBody = await createResponse.json();
    const noteId = createBody.note.id;
    
    // Update the note
    const updateResponse = await request.put(`${API_BASE_URL}/notes/${noteId}`, {
      headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
      data: {
        title: 'Updated Title',
        content: '<p>Updated content</p>',
      },
    });
    
    expect(updateResponse.ok()).toBeTruthy();
    
    const updateBody = await updateResponse.json();
    expect(updateBody.title).toBe('Updated Title');
    expect(updateBody.content).toContain('Updated content');
  });

  test('DELETE /notes/:id should delete note', async ({ request }) => {
    const deviceId = `notes_delete_${Date.now()}`;
    
    // Create note first
    const createResponse = await request.post(`${API_BASE_URL}/notes`, {
      headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
      data: {
        title: 'To Delete',
        content: '<p>Will be deleted</p>',
      },
    });
    
    const createBody = await createResponse.json();
    const noteId = createBody.note.id;
    
    // Delete the note
    const deleteResponse = await request.delete(`${API_BASE_URL}/notes/${noteId}`, {
      headers: { 'X-Device-ID': deviceId },
    });
    
    expect(deleteResponse.ok()).toBeTruthy();
    
    const deleteBody = await deleteResponse.json();
    expect(deleteBody.success).toBe(true);
    expect(deleteBody.count).toBe(0);
  });

  test('should enforce note limit', async ({ request }) => {
    const deviceId = `notes_limit_${Date.now()}`;
    
    // Create 3 notes
    for (let i = 0; i < 3; i++) {
      await request.post(`${API_BASE_URL}/notes`, {
        headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
        data: {
          title: `Note ${i + 1}`,
          content: `<p>Content ${i + 1}</p>`,
        },
      });
    }
    
    // Try to create 4th note
    const response = await request.post(`${API_BASE_URL}/notes`, {
      headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
      data: {
        title: 'Note 4',
        content: '<p>Should fail</p>',
      },
    });
    
    expect(response.status()).toBe(403);
    
    const body = await response.json();
    expect(body.error).toBe('Note limit reached');
  });
});

// ============================================================================
// Flashcards API Tests
// ============================================================================

test.describe('Flashcards API', () => {
  test('GET /flashcards/decks should return empty array initially', async ({ request }) => {
    const deviceId = `flash_test_${Date.now()}`;
    const response = await request.get(`${API_BASE_URL}/flashcards/decks`, {
      headers: { 'X-Device-ID': deviceId },
    });
    
    expect(response.ok()).toBeTruthy();
    
    const body = await response.json();
    expect(Array.isArray(body)).toBeTruthy();
    expect(body.length).toBe(0);
  });
});

// ============================================================================
// Error Handling Tests
// ============================================================================

test.describe('Error Handling', () => {
  test('should return 404 for unknown routes', async ({ request }) => {
    const response = await request.get('http://localhost:8787/api/v1/unknown-route');
    
    expect(response.status()).toBe(404);
    
    const body = await response.json();
    expect(body.error).toBe('Not Found');
  });

  test('should return 400 for missing device ID', async ({ request }) => {
    const endpoints = ['/notes', '/transcriptions', '/flashcards/decks'];
    
    for (const endpoint of endpoints) {
      const response = await request.get(`${API_BASE_URL}${endpoint}`);
      expect(response.status()).toBe(400);
    }
  });
});
