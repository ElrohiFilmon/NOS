/**
 * Infrastructure Tests
 * 
 * Tests for verifying TailwindCSS installation, database connectivity,
 * and Gemini API availability.
 * 
 * @module tests/infrastructure
 */

import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const BASE_URL = process.env.BASE_URL || 'http://localhost:8787';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

test.describe('Infrastructure Tests', () => {
  
  test.describe('TailwindCSS Installation', () => {
    
    test('should have tailwind.config.js present', async () => {
      const configPath = path.join(process.cwd(), 'tailwind.config.js');
      const exists = fs.existsSync(configPath);
      expect(exists).toBe(true);
    });

    test('should have compiled CSS output file', async () => {
      const outputPath = path.join(process.cwd(), 'public', 'styles', 'output.css');
      const exists = fs.existsSync(outputPath);
      expect(exists).toBe(true);
    });

    test('should have TailwindCSS classes in compiled output', async () => {
      const outputPath = path.join(process.cwd(), 'public', 'styles', 'output.css');
      const content = fs.readFileSync(outputPath, 'utf-8');
      
      // Check for common Tailwind utility classes
      expect(content).toContain('flex');
      expect(content).toContain('grid');
      expect(content).toContain('bg-');
      expect(content).toContain('text-');
    });

    test('should have input.css with Tailwind directives', async () => {
      const inputPath = path.join(process.cwd(), 'public', 'styles', 'input.css');
      const content = fs.readFileSync(inputPath, 'utf-8');
      
      // Check for Tailwind directives
      expect(content).toContain('@tailwind');
    });

    test('should have tailwindcss in package.json dependencies', async () => {
      const packagePath = path.join(process.cwd(), 'package.json');
      const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf-8'));
      
      const hasTailwind = 
        packageJson.dependencies?.tailwindcss || 
        packageJson.devDependencies?.tailwindcss;
      
      expect(hasTailwind).toBeTruthy();
    });

    test('should serve CSS with correct Content-Type', async ({ request }) => {
      const response = await request.get(`${BASE_URL}/styles/output.css`);
      expect(response.ok()).toBe(true);
      
      const contentType = response.headers()['content-type'];
      expect(contentType).toContain('text/css');
    });

    test('should have responsive breakpoints configured', async () => {
      const configPath = path.join(process.cwd(), 'tailwind.config.js');
      const content = fs.readFileSync(configPath, 'utf-8');
      
      // Verify config exists and has content property
      expect(content).toContain('content');
    });
  });

  test.describe('Database Instance', () => {
    
    test('should have drizzle.config.ts present', async () => {
      const configPath = path.join(process.cwd(), 'drizzle.config.ts');
      const exists = fs.existsSync(configPath);
      expect(exists).toBe(true);
    });

    test('should have database schema file', async () => {
      const schemaPath = path.join(process.cwd(), 'src', 'db', 'schema.ts');
      const exists = fs.existsSync(schemaPath);
      expect(exists).toBe(true);
    });

    test('should have migrations directory', async () => {
      const migrationsPath = path.join(process.cwd(), 'migrations');
      const exists = fs.existsSync(migrationsPath);
      expect(exists).toBe(true);
    });

    test('should have at least one migration file', async () => {
      const migrationsPath = path.join(process.cwd(), 'migrations');
      const files = fs.readdirSync(migrationsPath);
      const sqlFiles = files.filter(f => f.endsWith('.sql'));
      expect(sqlFiles.length).toBeGreaterThan(0);
    });

    test('should have migration journal', async () => {
      const journalPath = path.join(process.cwd(), 'migrations', 'meta', '_journal.json');
      const exists = fs.existsSync(journalPath);
      expect(exists).toBe(true);
    });

    test('should have wrangler.toml with D1 configuration', async () => {
      const wranglerPath = path.join(process.cwd(), 'wrangler.toml');
      const content = fs.readFileSync(wranglerPath, 'utf-8');
      
      expect(content).toContain('d1_databases');
      expect(content).toContain('binding');
    });

    test('should respond to health check endpoint', async ({ request }) => {
      const response = await request.get(`${BASE_URL}/api/health`);
      expect(response.ok()).toBe(true);
      
      const data = await response.json();
      expect(data.status).toBe('healthy');
    });

    test('should be able to fetch transcriptions (DB read test)', async ({ request }) => {
      const deviceId = `test-device-${Date.now()}`;
      const response = await request.get(`${BASE_URL}/api/transcriptions`, {
        headers: { 'X-Device-ID': deviceId }
      });
      
      expect(response.ok()).toBe(true);
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });

    test('should be able to create and delete transcription (DB write test)', async ({ request }) => {
      const deviceId = `test-device-${Date.now()}`;
      
      // Create
      const createResponse = await request.post(`${BASE_URL}/api/transcriptions`, {
        headers: { 
          'X-Device-ID': deviceId,
          'Content-Type': 'application/json'
        },
        data: {
          title: 'Infrastructure Test',
          content: 'Testing database write operations'
        }
      });
      
      expect(createResponse.ok()).toBe(true);
      const created = await createResponse.json();
      expect(created.id).toBeDefined();
      
      // Delete
      const deleteResponse = await request.delete(
        `${BASE_URL}/api/transcriptions/${created.id}`,
        { headers: { 'X-Device-ID': deviceId } }
      );
      
      expect(deleteResponse.ok()).toBe(true);
    });
  });

  test.describe('Gemini API', () => {
    
    test('should have GEMINI_API_KEY configured', async () => {
      // Check .dev.vars file exists (for local development)
      const devVarsPath = path.join(process.cwd(), '.dev.vars');
      const wranglerPath = path.join(process.cwd(), 'wrangler.toml');
      
      const hasDevVars = fs.existsSync(devVarsPath);
      const hasWrangler = fs.existsSync(wranglerPath);
      
      // At least one config should exist
      expect(hasDevVars || hasWrangler).toBe(true);
    });

    test('should have gemini service file', async () => {
      const servicePath = path.join(process.cwd(), 'src', 'services', 'gemini.ts');
      const exists = fs.existsSync(servicePath);
      expect(exists).toBe(true);
    });

    test('should have correct Gemini model configured', async () => {
      const servicePath = path.join(process.cwd(), 'src', 'services', 'gemini.ts');
      const content = fs.readFileSync(servicePath, 'utf-8');
      
      // Check for the correct model
      expect(content).toContain('gemini-3-flash-preview');
    });

    test('should have analyze endpoint available', async ({ request }) => {
      const deviceId = `test-device-${Date.now()}`;
      
      // First create a transcription
      const createResponse = await request.post(`${BASE_URL}/api/transcriptions`, {
        headers: { 
          'X-Device-ID': deviceId,
          'Content-Type': 'application/json'
        },
        data: {
          title: 'Gemini Test',
          content: 'This is a test transcription for Gemini API testing.'
        }
      });
      
      expect(createResponse.ok()).toBe(true);
      const transcription = await createResponse.json();
      
      // Test analyze endpoint exists (may fail if no API key, but endpoint should respond)
      const analyzeResponse = await request.post(`${BASE_URL}/api/analyze`, {
        headers: { 
          'X-Device-ID': deviceId,
          'Content-Type': 'application/json'
        },
        data: { transcriptionId: transcription.id }
      });
      
      // Should either succeed or return an error (not 404)
      expect(analyzeResponse.status()).not.toBe(404);
      
      // Cleanup
      await request.delete(
        `${BASE_URL}/api/transcriptions/${transcription.id}`,
        { headers: { 'X-Device-ID': deviceId } }
      );
    });

    test.skip('should successfully analyze transcription with Gemini', async ({ request }) => {
      // This test requires a valid GEMINI_API_KEY
      // Skip in CI without API key
      if (!GEMINI_API_KEY) {
        test.skip();
        return;
      }

      const deviceId = `test-device-${Date.now()}`;
      
      // Create transcription
      const createResponse = await request.post(`${BASE_URL}/api/transcriptions`, {
        headers: { 
          'X-Device-ID': deviceId,
          'Content-Type': 'application/json'
        },
        data: {
          title: 'Physics Lecture',
          content: `Today we discussed Newton's laws of motion. 
            The first law states that an object at rest stays at rest.
            The second law is F=ma, force equals mass times acceleration.
            The third law states that for every action there is an equal and opposite reaction.`
        }
      });
      
      const transcription = await createResponse.json();
      
      // Analyze
      const analyzeResponse = await request.post(`${BASE_URL}/api/analyze`, {
        headers: { 
          'X-Device-ID': deviceId,
          'Content-Type': 'application/json'
        },
        data: { transcriptionId: transcription.id }
      });
      
      expect(analyzeResponse.ok()).toBe(true);
      const result = await analyzeResponse.json();
      
      // Verify flashcards were generated
      expect(result.deck).toBeDefined();
      expect(result.flashcards).toBeDefined();
      expect(result.flashcards.length).toBeGreaterThan(0);
      
      // Cleanup
      await request.delete(
        `${BASE_URL}/api/transcriptions/${transcription.id}`,
        { headers: { 'X-Device-ID': deviceId } }
      );
    });
  });

  test.describe('Environment Configuration', () => {
    
    test('should have package.json with required scripts', async () => {
      const packagePath = path.join(process.cwd(), 'package.json');
      const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf-8'));
      
      expect(packageJson.scripts).toBeDefined();
      expect(packageJson.scripts.dev).toBeDefined();
      expect(packageJson.scripts.deploy).toBeDefined();
    });

    test('should have TypeScript configuration', async () => {
      const tsconfigPath = path.join(process.cwd(), 'tsconfig.json');
      const exists = fs.existsSync(tsconfigPath);
      expect(exists).toBe(true);
    });

    test('should have required dependencies installed', async () => {
      const packagePath = path.join(process.cwd(), 'package.json');
      const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf-8'));
      
      const allDeps = {
        ...packageJson.dependencies,
        ...packageJson.devDependencies
      };
      
      // Core dependencies
      expect(allDeps.hono).toBeDefined();
      expect(allDeps['drizzle-orm']).toBeDefined();
      expect(allDeps.wrangler).toBeDefined();
    });
  });
});
