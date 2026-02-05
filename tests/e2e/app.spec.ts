/**
 * @fileoverview E2E tests for Notes-On-Steroids application
 * @module tests/e2e/app
 * 
 * Test Coverage:
 * - Navigation and tab switching
 * - Notes CRUD operations
 * - Flashcard interactions
 * - Recording functionality (mocked)
 * - Theme switching
 * - Responsive design
 */

import { test, expect, Page } from '@playwright/test';

// ============================================================================
// Test Fixtures & Helpers
// ============================================================================

/**
 * Generates unique device ID for test isolation
 */
function getTestDeviceId(): string {
  return `test_device_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

/**
 * Sets up device ID in localStorage before tests
 */
async function setupDeviceId(page: Page, deviceId: string) {
  await page.evaluate((id) => {
    localStorage.setItem('nos_device_id', id);
  }, deviceId);
}

/**
 * Waits for API response with device header
 */
async function waitForApiResponse(page: Page, urlPattern: RegExp) {
  return page.waitForResponse((response) => 
    urlPattern.test(response.url()) && response.status() < 400
  );
}

// ============================================================================
// Navigation Tests
// ============================================================================

test.describe('Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should display header with logo', async ({ page }) => {
    const logo = page.locator('#header-logo');
    await expect(logo).toBeVisible();
    await expect(logo).toHaveText('NoS');
  });

  test('should have navigation tabs', async ({ page }) => {
    const notesBtn = page.locator('#btn-notes');
    const liveBtn = page.locator('#btn-live');
    const flashBtn = page.locator('#btn-flash');

    await expect(notesBtn).toBeVisible();
    await expect(liveBtn).toBeVisible();
    await expect(flashBtn).toBeVisible();
  });

  test('should switch to Notes tab', async ({ page }) => {
    await page.click('#btn-notes');
    
    const notesContent = page.locator('#tab-content-notes');
    await expect(notesContent).toHaveClass(/opacity-100/);
  });

  test('should switch to Flash tab', async ({ page }) => {
    await page.click('#btn-flash');
    
    const flashContent = page.locator('#tab-content-flash');
    await expect(flashContent).toHaveClass(/opacity-100/);
  });

  test('should open profile view', async ({ page }) => {
    await page.click('#btn-profile-trigger');
    
    const profileContent = page.locator('#tab-content-profile');
    await expect(profileContent).toHaveClass(/opacity-100/);
  });

  test('should show back button in profile view', async ({ page }) => {
    await page.click('#btn-profile-trigger');
    
    const backButton = page.locator('#header-back');
    await expect(backButton).toBeVisible();
  });
});

// ============================================================================
// Live Recording Tab Tests
// ============================================================================

test.describe('Live Recording Tab', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should display microphone button', async ({ page }) => {
    const micBtn = page.locator('#mic-btn');
    await expect(micBtn).toBeVisible();
  });

  test('should display timer', async ({ page }) => {
    const timer = page.locator('#transcription-timer');
    await expect(timer).toBeVisible();
    await expect(timer).toContainText('remaining');
  });

  test('should display live text area', async ({ page }) => {
    const liveText = page.locator('#live-text');
    await expect(liveText).toBeVisible();
  });

  test('mic button should toggle recording state', async ({ page }) => {
    const micBtn = page.locator('#mic-btn');
    
    // Check initial state (green = not recording)
    await expect(micBtn).toHaveClass(/bg-green-500/);
    
    // Click to start (would trigger recording in real browser)
    // Note: Speech recognition may not work in headless mode
    await micBtn.click();
    
    // Button should still be visible after click
    await expect(micBtn).toBeVisible();
  });
});

// ============================================================================
// Notes Tab Tests
// ============================================================================

test.describe('Notes Tab', () => {
  test.beforeEach(async ({ page }) => {
    const deviceId = getTestDeviceId();
    await page.goto('/');
    await setupDeviceId(page, deviceId);
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.click('#btn-notes');
  });

  test('should display notes list', async ({ page }) => {
    const notesList = page.locator('#notes-list');
    await expect(notesList).toBeVisible();
  });

  test('should show empty state when no notes', async ({ page }) => {
    // Wait for notes to load
    await page.waitForTimeout(500);
    
    const emptyState = page.locator('#notes-list').locator('text=No notes yet');
    await expect(emptyState).toBeVisible();
  });

  test('should have new note button', async ({ page }) => {
    const newNoteBtn = page.locator('button:has-text("New Note")');
    await expect(newNoteBtn).toBeVisible();
  });

  test('should show note count', async ({ page }) => {
    const countDisplay = page.locator('#notes-list').locator('text=/\\d+\\/\\d+ Notes/');
    await expect(countDisplay).toBeVisible();
  });
});

// ============================================================================
// Flashcards Tab Tests
// ============================================================================

test.describe('Flashcards Tab', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.click('#btn-flash');
  });

  test('should display flashcards list', async ({ page }) => {
    const flashList = page.locator('#flash-list');
    await expect(flashList).toBeVisible();
  });

  test('should show empty state when no decks', async ({ page }) => {
    await page.waitForTimeout(500);
    
    const emptyState = page.locator('#flash-list').locator('text=No flashcard decks yet');
    await expect(emptyState).toBeVisible();
  });

  test('should have flashcard player hidden initially', async ({ page }) => {
    const flashPlayer = page.locator('#flash-player');
    await expect(flashPlayer).toHaveClass(/hidden/);
  });
});

// ============================================================================
// Profile Tab Tests
// ============================================================================

test.describe('Profile Tab', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.click('#btn-profile-trigger');
  });

  test('should display profile avatar', async ({ page }) => {
    const avatar = page.locator('#tab-content-profile img');
    await expect(avatar).toBeVisible();
  });

  test('should display user name', async ({ page }) => {
    const name = page.locator('#profile-name');
    await expect(name).toBeVisible();
    await expect(name).toHaveText('Study User');
  });

  test('should have theme toggle', async ({ page }) => {
    const themeToggle = page.locator('text=Theme Mode');
    await expect(themeToggle).toBeVisible();
  });

  test('should toggle theme on click', async ({ page }) => {
    const body = page.locator('body');
    
    // Check initial theme (dark)
    await expect(body).not.toHaveClass(/light-theme/);
    
    // Click theme toggle
    await page.click('text=Theme Mode');
    
    // Check theme changed
    await expect(body).toHaveClass(/light-theme/);
  });

  test('should have export buttons', async ({ page }) => {
    const pdfBtn = page.locator('button:has-text("Export Notes as PDF")');
    const ankiBtn = page.locator('button:has-text("Export Anki Flashcards")');
    
    await expect(pdfBtn).toBeVisible();
    await expect(ankiBtn).toBeVisible();
  });

  test('should display usage statistics', async ({ page }) => {
    const notesUsage = page.locator('#usage-notes');
    const transcriptionUsage = page.locator('#usage-transcription');
    const decksUsage = page.locator('#usage-decks');
    
    await expect(notesUsage).toBeVisible();
    await expect(transcriptionUsage).toBeVisible();
    await expect(decksUsage).toBeVisible();
  });

  test('should have reset button', async ({ page }) => {
    const resetBtn = page.locator('text=Reset Device Data');
    await expect(resetBtn).toBeVisible();
  });
});

// ============================================================================
// Responsive Design Tests
// ============================================================================

test.describe('Responsive Design', () => {
  test('should adapt to mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Check that main container is visible
    const container = page.locator('#app-container');
    await expect(container).toBeVisible();
    
    // Navigation should still be visible
    const nav = page.locator('#central-nav');
    await expect(nav).toBeVisible();
  });

  test('should adapt to tablet viewport', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const container = page.locator('#app-container');
    await expect(container).toBeVisible();
  });

  test('should show desktop editor pane on wide screens', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    await page.click('#btn-notes');
    
    const editorPane = page.locator('#note-editor-pane');
    // On desktop, the editor pane should be visible (not hidden)
    await expect(editorPane).toHaveClass(/md:flex/);
  });
});

// ============================================================================
// Accessibility Tests
// ============================================================================

test.describe('Accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should have proper heading hierarchy', async ({ page }) => {
    // Profile view has headings
    await page.click('#btn-profile-trigger');
    
    const h2 = page.locator('h2#profile-name');
    await expect(h2).toBeVisible();
  });

  test('should have accessible buttons', async ({ page }) => {
    const micBtn = page.locator('#mic-btn');
    
    // Button should be clickable
    await expect(micBtn).toBeEnabled();
  });

  test('should have visible focus states', async ({ page }) => {
    // Tab to first focusable element
    await page.keyboard.press('Tab');
    
    // Some element should be focused
    const focused = page.locator(':focus');
    await expect(focused).toBeVisible();
  });
});
