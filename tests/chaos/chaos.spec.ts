/**
 * @fileoverview Chaos Engineering Tests for Notes-On-Steroids
 * @module tests/chaos
 * 
 * Implements chaos engineering experiments to test system resilience:
 * - Network failure simulation
 * - High load testing
 * - Concurrent operations
 * - Edge case inputs
 * - Error recovery
 * 
 * Based on principles from:
 * - Netflix Chaos Monkey
 * - AWS Fault Injection Simulator
 */

import { test, expect, Page, APIRequestContext } from '@playwright/test';

// ============================================================================
// Test Configuration
// ============================================================================

const API_BASE_URL = 'http://localhost:8787/api/v1';
const CONCURRENT_REQUESTS = 10;
const STRESS_ITERATIONS = 50;

/**
 * Generates unique device ID for test isolation
 */
function generateDeviceId(prefix: string): string {
  return `chaos_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

// ============================================================================
// Network Resilience Tests
// ============================================================================

test.describe('Network Resilience', () => {
  test('should handle slow network gracefully', async ({ page }) => {
    // Simulate slow 3G network
    const client = await page.context().newCDPSession(page);
    await client.send('Network.emulateNetworkConditions', {
      offline: false,
      downloadThroughput: 50 * 1024 / 8, // 50kb/s
      uploadThroughput: 50 * 1024 / 8,
      latency: 2000, // 2s latency
    });

    await page.goto('/');
    
    // Page should still load
    await expect(page.locator('#app-container')).toBeVisible({ timeout: 30000 });
    
    // Navigation should still work
    await page.click('#btn-notes');
    await expect(page.locator('#tab-content-notes')).toHaveClass(/opacity-100/, { timeout: 30000 });
  });

  test('should handle network interruption', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Go offline
    await page.context().setOffline(true);
    
    // UI should still respond
    await page.click('#btn-notes');
    await expect(page.locator('#tab-content-notes')).toHaveClass(/opacity-100/);
    
    // Restore network
    await page.context().setOffline(false);
    
    // Should recover
    await page.reload();
    await expect(page.locator('#app-container')).toBeVisible();
  });

  test('should handle request timeout', async ({ request }) => {
    const deviceId = generateDeviceId('timeout');
    
    // Make request with short timeout
    try {
      const response = await request.get(`${API_BASE_URL}/notes`, {
        headers: { 'X-Device-ID': deviceId },
        timeout: 100, // Very short timeout
      });
      // If it succeeds quickly, that's fine
      expect(response.ok()).toBeTruthy();
    } catch (error: any) {
      // Timeout errors are expected
      expect(error.message).toContain('timeout');
    }
  });
});

// ============================================================================
// High Load / Stress Tests
// ============================================================================

test.describe('High Load Testing', () => {
  test('should handle concurrent read requests', async ({ request }) => {
    const deviceId = generateDeviceId('concurrent_read');
    
    // Create multiple concurrent requests
    const requests = Array(CONCURRENT_REQUESTS).fill(null).map(() =>
      request.get(`${API_BASE_URL}/notes`, {
        headers: { 'X-Device-ID': deviceId },
      })
    );
    
    const responses = await Promise.all(requests);
    
    // All requests should succeed
    for (const response of responses) {
      expect(response.ok()).toBeTruthy();
    }
  });

  test('should handle concurrent write requests', async ({ request }) => {
    const deviceId = generateDeviceId('concurrent_write');
    
    // Create multiple concurrent transcription writes
    const requests = Array(5).fill(null).map((_, i) =>
      request.post(`${API_BASE_URL}/transcriptions`, {
        headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
        data: {
          text: `Concurrent transcription ${i}`,
          isFinal: true,
          durationSeconds: 1,
        },
      })
    );
    
    const responses = await Promise.all(requests);
    
    // All requests should succeed
    for (const response of responses) {
      expect(response.ok()).toBeTruthy();
    }
  });

  test('should handle rapid sequential requests', async ({ request }) => {
    const deviceId = generateDeviceId('rapid');
    
    for (let i = 0; i < STRESS_ITERATIONS; i++) {
      const response = await request.get(`${API_BASE_URL}/me`, {
        headers: { 'X-Device-ID': deviceId },
      });
      expect(response.ok()).toBeTruthy();
    }
  });

  test('should handle mixed read/write load', async ({ request }) => {
    const deviceId = generateDeviceId('mixed');
    
    const operations = [];
    
    for (let i = 0; i < 20; i++) {
      if (i % 2 === 0) {
        // Read operation
        operations.push(
          request.get(`${API_BASE_URL}/transcriptions`, {
            headers: { 'X-Device-ID': deviceId },
          })
        );
      } else {
        // Write operation
        operations.push(
          request.post(`${API_BASE_URL}/transcriptions`, {
            headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
            data: {
              text: `Mixed load test ${i}`,
              isFinal: true,
              durationSeconds: 1,
            },
          })
        );
      }
    }
    
    const responses = await Promise.all(operations);
    
    // All should succeed
    for (const response of responses) {
      expect(response.ok()).toBeTruthy();
    }
  });
});

// ============================================================================
// Input Chaos Tests (Fuzzing)
// ============================================================================

test.describe('Input Chaos / Fuzzing', () => {
  test('should handle empty strings', async ({ request }) => {
    const deviceId = generateDeviceId('empty');
    
    const response = await request.post(`${API_BASE_URL}/transcriptions`, {
      headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
      data: {
        text: '',
        isFinal: true,
      },
    });
    
    // Should return 400, not crash
    expect(response.status()).toBe(400);
  });

  test('should handle very long strings', async ({ request }) => {
    const deviceId = generateDeviceId('long');
    const longText = 'A'.repeat(100000); // 100KB of text
    
    const response = await request.post(`${API_BASE_URL}/transcriptions`, {
      headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
      data: {
        text: longText,
        isFinal: true,
        durationSeconds: 10,
      },
    });
    
    // Should handle gracefully (either accept or return error, not crash)
    expect([200, 400, 413]).toContain(response.status());
  });

  test('should handle special characters', async ({ request }) => {
    const deviceId = generateDeviceId('special');
    const specialText = '!@#$%^&*()_+-=[]{}|;\':",./<>?`~\\n\\t\\r🎉🚀💡';
    
    const response = await request.post(`${API_BASE_URL}/transcriptions`, {
      headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
      data: {
        text: specialText,
        isFinal: true,
        durationSeconds: 5,
      },
    });
    
    expect(response.ok()).toBeTruthy();
    
    const body = await response.json();
    expect(body.transcription.text).toBe(specialText);
  });

  test('should handle unicode and emojis', async ({ request }) => {
    const deviceId = generateDeviceId('unicode');
    const unicodeText = '日本語テスト 中文测试 العربية தமிழ் 🎓📚✨';
    
    const response = await request.post(`${API_BASE_URL}/transcriptions`, {
      headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
      data: {
        text: unicodeText,
        isFinal: true,
        durationSeconds: 5,
      },
    });
    
    expect(response.ok()).toBeTruthy();
    
    const body = await response.json();
    expect(body.transcription.text).toBe(unicodeText);
  });

  test('should handle HTML injection attempts', async ({ request }) => {
    const deviceId = generateDeviceId('xss');
    const xssText = '<script>alert("xss")</script><img onerror="alert(1)" src="x">';
    
    const response = await request.post(`${API_BASE_URL}/notes`, {
      headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
      data: {
        title: 'XSS Test',
        content: xssText,
      },
    });
    
    expect(response.ok()).toBeTruthy();
    // Content should be stored (sanitization happens at display)
  });

  test('should handle SQL injection attempts', async ({ request }) => {
    const deviceId = generateDeviceId('sql');
    const sqlText = "'; DROP TABLE notes; --";
    
    const response = await request.post(`${API_BASE_URL}/transcriptions`, {
      headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
      data: {
        text: sqlText,
        isFinal: true,
        durationSeconds: 5,
      },
    });
    
    expect(response.ok()).toBeTruthy();
    
    // Verify database is not corrupted
    const verifyResponse = await request.get(`${API_BASE_URL}/transcriptions`, {
      headers: { 'X-Device-ID': deviceId },
    });
    expect(verifyResponse.ok()).toBeTruthy();
  });

  test('should handle negative numbers', async ({ request }) => {
    const deviceId = generateDeviceId('negative');
    
    const response = await request.post(`${API_BASE_URL}/transcriptions`, {
      headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
      data: {
        text: 'Test with negative duration',
        isFinal: true,
        durationSeconds: -100,
      },
    });
    
    // Should handle gracefully (either normalize or reject)
    expect([200, 400]).toContain(response.status());
  });

  test('should handle malformed JSON', async ({ request }) => {
    const deviceId = generateDeviceId('malformed');
    
    const response = await request.post(`${API_BASE_URL}/transcriptions`, {
      headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
      data: '{invalid json}',
    });
    
    // Should return error, not crash
    expect([400, 500]).toContain(response.status());
  });
});

// ============================================================================
// Database Consistency Tests
// ============================================================================

test.describe('Database Consistency', () => {
  test('should maintain data after rapid CRUD operations', async ({ request }) => {
    const deviceId = generateDeviceId('crud');
    
    // Create notes rapidly
    const noteIds: number[] = [];
    for (let i = 0; i < 3; i++) {
      const createRes = await request.post(`${API_BASE_URL}/notes`, {
        headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
        data: {
          title: `Rapid Note ${i}`,
          content: `<p>Content ${i}</p>`,
        },
      });
      
      if (createRes.ok()) {
        const body = await createRes.json();
        noteIds.push(body.note.id);
      }
    }
    
    // Update all notes
    for (const id of noteIds) {
      await request.put(`${API_BASE_URL}/notes/${id}`, {
        headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
        data: {
          title: `Updated Note ${id}`,
          content: `<p>Updated Content ${id}</p>`,
        },
      });
    }
    
    // Verify consistency
    const getResponse = await request.get(`${API_BASE_URL}/notes`, {
      headers: { 'X-Device-ID': deviceId },
    });
    
    expect(getResponse.ok()).toBeTruthy();
    
    const body = await getResponse.json();
    expect(body.notes.length).toBe(noteIds.length);
    
    // All notes should have "Updated" in title
    for (const note of body.notes) {
      expect(note.title).toContain('Updated');
    }
  });

  test('should not allow exceeding note limit under concurrent requests', async ({ request }) => {
    const deviceId = generateDeviceId('limit_race');
    
    // Try to create 10 notes concurrently (limit is 3)
    const requests = Array(10).fill(null).map((_, i) =>
      request.post(`${API_BASE_URL}/notes`, {
        headers: { 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
        data: {
          title: `Race Note ${i}`,
          content: `<p>Content ${i}</p>`,
        },
      })
    );
    
    const responses = await Promise.all(requests);
    
    // Count successful creates
    const successCount = responses.filter((r) => r.ok()).length;
    
    // Should not exceed 3
    expect(successCount).toBeLessThanOrEqual(3);
    
    // Verify final count
    const verifyResponse = await request.get(`${API_BASE_URL}/notes`, {
      headers: { 'X-Device-ID': deviceId },
    });
    
    const body = await verifyResponse.json();
    expect(body.count).toBeLessThanOrEqual(3);
  });
});

// ============================================================================
// UI Chaos Tests
// ============================================================================

test.describe('UI Chaos', () => {
  test('should handle rapid tab switching', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Rapidly switch tabs
    for (let i = 0; i < 20; i++) {
      await page.click('#btn-notes');
      await page.click('#btn-live');
      await page.click('#btn-flash');
    }
    
    // UI should still be responsive
    await expect(page.locator('#app-container')).toBeVisible();
  });

  test('should handle rapid button clicks', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const micBtn = page.locator('#mic-btn');
    
    // Rapidly click mic button
    for (let i = 0; i < 10; i++) {
      await micBtn.click({ force: true });
    }
    
    // Button should still be functional
    await expect(micBtn).toBeVisible();
  });

  test('should handle theme toggle spam', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    await page.click('#btn-profile-trigger');
    
    const themeToggle = page.locator('text=Theme Mode');
    
    // Spam theme toggle
    for (let i = 0; i < 20; i++) {
      await themeToggle.click();
    }
    
    // Page should not crash
    await expect(page.locator('body')).toBeVisible();
  });

  test('should handle multiple page reloads', async ({ page }) => {
    for (let i = 0; i < 5; i++) {
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      await expect(page.locator('#app-container')).toBeVisible();
    }
  });
});

// ============================================================================
// Recovery Tests
// ============================================================================

test.describe('Error Recovery', () => {
  test('should recover from temporary API errors', async ({ page, request }) => {
    const deviceId = generateDeviceId('recovery');
    
    await page.goto('/');
    
    // Set device ID
    await page.evaluate((id) => {
      localStorage.setItem('nos_device_id', id);
    }, deviceId);
    
    await page.reload();
    await page.waitForLoadState('networkidle');
    
    // Navigate to notes
    await page.click('#btn-notes');
    
    // Page should function even if API was slow/errored initially
    await expect(page.locator('#notes-list')).toBeVisible();
  });

  test('should handle localStorage corruption', async ({ page }) => {
    await page.goto('/');
    
    // Corrupt localStorage
    await page.evaluate(() => {
      localStorage.setItem('nos_device_id', '');
      localStorage.setItem('nos_theme', 'invalid');
    });
    
    await page.reload();
    
    // App should recover with new device ID
    await page.waitForLoadState('networkidle');
    await expect(page.locator('#app-container')).toBeVisible();
    
    // Should generate new device ID
    const deviceId = await page.evaluate(() => localStorage.getItem('nos_device_id'));
    expect(deviceId).not.toBe('');
  });
});
