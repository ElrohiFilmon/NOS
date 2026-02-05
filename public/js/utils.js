/**
 * @fileoverview DOM utility functions
 * @module utils/dom
 */

// ============================================================================
// Element Selection
// ============================================================================

/**
 * Shorthand for document.getElementById
 * @param {string} id - Element ID
 * @returns {HTMLElement|null}
 */
export const $ = (id) => document.getElementById(id);

/**
 * Shorthand for document.querySelector
 * @param {string} selector - CSS selector
 * @returns {Element|null}
 */
export const $q = (selector) => document.querySelector(selector);

/**
 * Shorthand for document.querySelectorAll
 * @param {string} selector - CSS selector
 * @returns {NodeList}
 */
export const $qa = (selector) => document.querySelectorAll(selector);

// ============================================================================
// DOM Manipulation
// ============================================================================

/**
 * Shows an element by removing hidden class
 * @param {HTMLElement|string} element - Element or ID
 */
export function show(element) {
    const el = typeof element === 'string' ? $(element) : element;
    if (el) el.classList.remove('hidden');
}

/**
 * Hides an element by adding hidden class
 * @param {HTMLElement|string} element - Element or ID
 */
export function hide(element) {
    const el = typeof element === 'string' ? $(element) : element;
    if (el) el.classList.add('hidden');
}

/**
 * Toggles element visibility
 * @param {HTMLElement|string} element - Element or ID
 * @param {boolean} [visible] - Force visibility state
 */
export function toggle(element, visible) {
    const el = typeof element === 'string' ? $(element) : element;
    if (el) {
        if (visible === undefined) {
            el.classList.toggle('hidden');
        } else {
            el.classList.toggle('hidden', !visible);
        }
    }
}

/**
 * Sets element text content
 * @param {HTMLElement|string} element - Element or ID
 * @param {string} text - Text content
 */
export function setText(element, text) {
    const el = typeof element === 'string' ? $(element) : element;
    if (el) el.textContent = text;
}

/**
 * Sets element innerHTML
 * @param {HTMLElement|string} element - Element or ID
 * @param {string} html - HTML content
 */
export function setHtml(element, html) {
    const el = typeof element === 'string' ? $(element) : element;
    if (el) el.innerHTML = html;
}

/**
 * Adds one or more classes to an element
 * @param {HTMLElement|string} element - Element or ID
 * @param {...string} classes - Class names
 */
export function addClass(element, ...classes) {
    const el = typeof element === 'string' ? $(element) : element;
    if (el) el.classList.add(...classes);
}

/**
 * Removes one or more classes from an element
 * @param {HTMLElement|string} element - Element or ID
 * @param {...string} classes - Class names
 */
export function removeClass(element, ...classes) {
    const el = typeof element === 'string' ? $(element) : element;
    if (el) el.classList.remove(...classes);
}

/**
 * Checks if element has a class
 * @param {HTMLElement|string} element - Element or ID
 * @param {string} className - Class name
 * @returns {boolean}
 */
export function hasClass(element, className) {
    const el = typeof element === 'string' ? $(element) : element;
    return el ? el.classList.contains(className) : false;
}

// ============================================================================
// String Utilities
// ============================================================================

/**
 * Escapes HTML special characters to prevent XSS
 * @param {string} str - String to escape
 * @returns {string}
 */
export function escapeHtml(str) {
    const escapeMap = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    };
    return String(str).replace(/[&<>"']/g, (s) => escapeMap[s]);
}

/**
 * Truncates string to max length with ellipsis
 * @param {string} str - String to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string}
 */
export function truncate(str, maxLength) {
    if (str.length <= maxLength) return str;
    return str.slice(0, maxLength - 3) + '...';
}

/**
 * Extracts plain text from HTML string
 * @param {string} html - HTML string
 * @returns {string}
 */
export function htmlToText(html) {
    const temp = document.createElement('div');
    temp.innerHTML = html;
    return temp.textContent || temp.innerText || '';
}

// ============================================================================
// Date Utilities
// ============================================================================

/**
 * Formats date as locale string
 * @param {string|Date} date - Date to format
 * @returns {string}
 */
export function formatDate(date) {
    return new Date(date).toLocaleDateString();
}

/**
 * Formats date as locale time string
 * @param {string|Date} date - Date to format
 * @returns {string}
 */
export function formatTime(date) {
    return new Date(date).toLocaleTimeString();
}

/**
 * Formats duration in seconds as MM:SS
 * @param {number} seconds - Duration in seconds
 * @returns {string}
 */
export function formatDuration(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// ============================================================================
// Event Utilities
// ============================================================================

/**
 * Creates a debounced version of a function
 * @param {Function} fn - Function to debounce
 * @param {number} delay - Delay in milliseconds
 * @returns {Function}
 */
export function debounce(fn, delay) {
    let timeoutId;
    return function (...args) {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => fn.apply(this, args), delay);
    };
}

/**
 * Creates a throttled version of a function
 * @param {Function} fn - Function to throttle
 * @param {number} limit - Minimum time between calls
 * @returns {Function}
 */
export function throttle(fn, limit) {
    let inThrottle;
    return function (...args) {
        if (!inThrottle) {
            fn.apply(this, args);
            inThrottle = true;
            setTimeout(() => (inThrottle = false), limit);
        }
    };
}
