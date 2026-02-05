/**
 * @fileoverview Main application entry point for Notes-On-Steroids API
 * @module index
 * 
 * Architecture Overview:
 * - Hono web framework for Cloudflare Workers
 * - Drizzle ORM with D1 database
 * - Device-based authentication (no user accounts required)
 * - RESTful API design with consistent error handling
 * 
 * @see {@link ./routes/api.ts} for API route handlers
 * @see {@link ./services/database.ts} for database operations
 * @see {@link ./services/gemini.ts} for AI analysis
 */

import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import type { Bindings } from "./types";
import apiRoutes from "./routes/api";

// ============================================================================
// Application Setup
// ============================================================================

const app = new Hono<{ Bindings: Bindings }>();

// ============================================================================
// Global Middleware
// ============================================================================

/**
 * Request logging middleware
 * Logs: method, path, status, response time
 */
app.use("*", logger());

/**
 * CORS configuration for cross-origin requests
 * Allows requests from local development and production domains
 */
app.use(
    "*",
    cors({
        origin: [
            "http://localhost:5173",
            "http://localhost:3000",
            "http://localhost:8787",
            "https://notes.scalar.codes",
        ],
        allowHeaders: ["Content-Type", "Authorization", "X-Device-ID"],
        allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        credentials: true,
        exposeHeaders: ["Set-Cookie"],
        maxAge: 86400, // Cache preflight for 24 hours
    })
);

// ============================================================================
// Health Check Endpoint
// ============================================================================

/**
 * GET /health - Health check for monitoring
 * Returns service status and timestamp
 */
app.get("/health", (c) => {
    return c.json({
        status: "healthy",
        service: "notes-on-steroids",
        timestamp: new Date().toISOString(),
    });
});

// ============================================================================
// API Routes (v1)
// ============================================================================

/**
 * Mount API routes under /api/v1 prefix
 * @see {@link ./routes/api.ts}
 */
app.route("/api/v1", apiRoutes);

// ============================================================================
// Error Handling
// ============================================================================

/**
 * 404 handler for undefined routes
 */
app.notFound((c) => {
    return c.json(
        {
            error: "Not Found",
            message: `Route ${c.req.method} ${c.req.path} not found`,
        },
        404
    );
});

/**
 * Global error handler
 * Catches unhandled exceptions and returns consistent error response
 */
app.onError((err, c) => {
    console.error("Unhandled error:", err);
    
    // Don't expose internal errors in production
    const isDev = c.env.DB ? false : true; // Rough check for dev environment
    
    return c.json(
        {
            error: "Internal Server Error",
            message: isDev ? err.message : "An unexpected error occurred",
        },
        500
    );
});

// ============================================================================
// Export for Cloudflare Workers
// ============================================================================

export default app;
