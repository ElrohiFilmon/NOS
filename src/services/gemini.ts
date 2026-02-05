/**
 * @fileoverview Gemini AI Service with optimized prompts
 * @module services/gemini
 * 
 * Implements prompt engineering best practices:
 * - Structured system prompts with clear persona
 * - Chain-of-thought reasoning for better outputs
 * - JSON schema enforcement for reliable parsing
 * - Temperature tuning for consistent results
 */

import type { AnalysisResult } from "../types";

// ============================================================================
// Constants & Configuration
// ============================================================================

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const GEMINI_MODEL = "gemini-3-flash-preview";

/**
 * Optimized generation config for study analysis
 * - Lower temperature (0.4) for more consistent, factual outputs
 * - Structured JSON output for reliable parsing
 */
const GENERATION_CONFIG = {
    temperature: 0.4,
    maxOutputTokens: 4096,
    topP: 0.95,
    topK: 40,
} as const;

// ============================================================================
// Prompt Templates (Optimized for Study Analysis)
// ============================================================================

/**
 * System prompt establishing AI persona and behavior
 * Uses clear role definition and constraints
 */
const SYSTEM_PROMPT = `You are an expert educational content analyst and study aid creator. Your role is to:
1. Identify key learning concepts from study session transcripts
2. Create concise, memorable summaries
3. Generate effective flashcards using proven learning science principles

Guidelines for flashcard creation:
- Use the "minimum information principle" - each card tests ONE concept
- Frame questions to require active recall, not recognition
- Include context clues without giving away the answer
- Vary question types: definition, application, comparison, cause-effect
- Answers should be concise (1-2 sentences max)`;

/**
 * Generates the analysis prompt with optimized structure
 * Uses chain-of-thought by requesting analysis before output
 */
function buildAnalysisPrompt(text: string, targetFlashcards: number): string {
    return `${SYSTEM_PROMPT}

## Task
Analyze the following study session transcript and create learning materials.

## Requirements
1. **Summary**: Write a 2-3 sentence overview capturing the main topic and key takeaways
2. **Key Points**: Extract 3-5 most important concepts as bullet points
3. **Flashcards**: Generate exactly ${targetFlashcards} high-quality flashcards

## Output Format
Respond with ONLY valid JSON matching this exact schema:
\`\`\`json
{
    "summary": "string - 2-3 sentence overview",
    "keyPoints": ["string array of 3-5 key concepts"],
    "flashcards": [
        {"question": "Clear question testing one concept", "answer": "Concise 1-2 sentence answer"}
    ]
}
\`\`\`

## Transcript
---
${text}
---

Remember: Output ONLY the JSON object, no additional text or markdown.`;
}

// ============================================================================
// API Functions
// ============================================================================

export interface GeminiAnalysisOptions {
    apiKey: string;
    text: string;
    targetFlashcards: number;
}

/**
 * Analyzes study transcript using Gemini AI
 * 
 * @param options - Analysis configuration
 * @returns Promise<AnalysisResult> - Structured analysis with summary, key points, and flashcards
 * @throws Error if API call fails or response is malformed
 * 
 * @example
 * ```typescript
 * const result = await analyzeWithGemini({
 *   apiKey: "your-api-key",
 *   text: "Today we learned about photosynthesis...",
 *   targetFlashcards: 10
 * });
 * ```
 */
export async function analyzeWithGemini(options: GeminiAnalysisOptions): Promise<AnalysisResult> {
    const { apiKey, text, targetFlashcards } = options;

    const prompt = buildAnalysisPrompt(text, targetFlashcards);

    const response = await fetch(
        `${GEMINI_API_BASE}/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: prompt }]
                }],
                generationConfig: GENERATION_CONFIG,
                safetySettings: [
                    { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_ONLY_HIGH" },
                    { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_ONLY_HIGH" },
                ],
            }),
        }
    );

    if (!response.ok) {
        const error = await response.text();
        throw new Error(`Gemini API error (${response.status}): ${error}`);
    }

    const data = await response.json() as {
        candidates?: Array<{
            content?: {
                parts?: Array<{ text?: string }>;
            };
        }>;
    };

    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    
    return parseGeminiResponse(responseText);
}

/**
 * Parses and validates Gemini response JSON
 * Handles markdown code blocks and extracts valid JSON
 */
function parseGeminiResponse(responseText: string): AnalysisResult {
    // Remove markdown code blocks if present
    let cleanText = responseText
        .replace(/```json\s*/gi, "")
        .replace(/```\s*/g, "")
        .trim();

    // Extract JSON object
    const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
        throw new Error("No valid JSON found in Gemini response");
    }

    try {
        const parsed = JSON.parse(jsonMatch[0]) as AnalysisResult;
        
        // Validate required fields
        if (!parsed.summary || typeof parsed.summary !== "string") {
            throw new Error("Invalid summary field");
        }
        if (!Array.isArray(parsed.keyPoints)) {
            parsed.keyPoints = [];
        }
        if (!Array.isArray(parsed.flashcards)) {
            parsed.flashcards = [];
        }

        // Sanitize flashcards
        parsed.flashcards = parsed.flashcards.filter(
            (fc) => fc && typeof fc.question === "string" && typeof fc.answer === "string"
        );

        return parsed;
    } catch (e) {
        throw new Error(`Failed to parse Gemini response: ${e}`);
    }
}

// ============================================================================
// Fallback Analysis (No API Key)
// ============================================================================

/**
 * Simple text-based analysis when Gemini API is unavailable
 * Uses basic NLP-like patterns for extraction
 */
export function fallbackAnalysis(text: string, targetFlashcards: number): AnalysisResult {
    const sentences = text
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 15);

    const summary = sentences.slice(0, 2).join(". ") + ".";
    const keyPoints = sentences.slice(0, Math.min(5, sentences.length));

    // Generate simple flashcards from sentences
    const flashcards: Array<{ question: string; answer: string }> = [];
    const usedSentences = new Set<number>();

    for (let i = 0; i < Math.min(targetFlashcards, sentences.length); i++) {
        const idx = i % sentences.length;
        if (!usedSentences.has(idx)) {
            usedSentences.add(idx);
            const sentence = sentences[idx];
            flashcards.push({
                question: `Explain: "${sentence.slice(0, 60)}..."`,
                answer: sentence,
            });
        }
    }

    return { summary, keyPoints, flashcards };
}

/**
 * Ensures we have the target number of flashcards
 * Fills remaining slots with fallback-generated cards
 */
export function ensureFlashcardCount(
    cards: Array<{ question: string; answer: string }>,
    target: number,
    sourceText: string
): Array<{ question: string; answer: string }> {
    if (cards.length >= target) {
        return cards.slice(0, target);
    }

    const fallback = fallbackAnalysis(sourceText, target - cards.length);
    return [...cards, ...fallback.flashcards].slice(0, target);
}
