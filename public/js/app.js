/**
 * @fileoverview Main application entry point
 * @module app
 * 
 * Wires together all modules and initializes the application
 */

import { CONFIG, getDeviceId, resetDeviceId } from './config.js';
import { state, updateNotes, updateTranscriptions, updateFlashcardDecks, addTranscription, setActiveNote, setActiveDeck, setRecording, endSession, getRemainingSeconds, formatRemainingTime } from './state.js';
import { apiFetch, getNotes, getTranscriptions, getFlashcardDecks, createTranscription, createNote, updateNote, deleteNote, analyzeTranscript as apiAnalyze, deleteFlashcardDeck } from './api.js';
import { initLocalDatabase, saveLocalTranscription } from './storage.js';
import { isSpeechSupported, initSpeechRecognition, startRecognition, stopRecognition } from './speech.js';
import { $, show, hide, toggle, setText, setHtml, addClass, removeClass, escapeHtml, formatTime, debounce } from './utils.js';

// ============================================================================
// Global State (for inline HTML onclick handlers)
// ============================================================================

// Expose functions to window for HTML onclick handlers
window.switchTab = switchTab;
window.openProfileTab = openProfileTab;
window.handleLeftClick = handleLeftClick;
window.handleEditorReturn = handleEditorReturn;
window.toggleRecording = toggleRecording;
window.leaveSession = leaveSession;
window.analyzeTranscript = handleAnalyzeTranscript;
window.pinLatestTranscript = pinLatestTranscript;
window.pinTranscriptById = pinTranscriptById;
window.createNewNote = createNewNote;
window.openNoteEditor = openNoteEditor;
window.deleteNote = handleDeleteNote;
window.saveActiveNote = saveActiveNote;
window.saveAndCloseNote = saveAndCloseNote;
window.handleSearch = handleSearch;
window.openDeck = openDeck;
window.deleteDeck = handleDeleteDeck;
window.nextCard = handleNextCard;
window.prevCard = handlePrevCard;
window.resetDeck = handleResetDeck;
window.toggleTheme = toggleTheme;
window.resetDevice = resetDevice;
window.exportNotesPdf = exportNotesPdf;
window.exportAnkiFlashcards = exportAnkiFlashcards;
window.toggleTypeMenu = toggleTypeMenu;
window.closeTypeMenu = closeTypeMenu;
window.formatDoc = formatDoc;
window.formatBlock = formatBlock;
window.formatQuote = formatQuote;
window.formatDashedList = formatDashedList;
window.insertChecklist = insertChecklist;
window.insertTable = insertTable;
window.flipCard = flipCard;

// ============================================================================
// Initialization
// ============================================================================

/**
 * Initialize the entire application
 */
async function initSystem() {
    console.log('Initializing NoS application...');
    
    // Initialize local database
    await initLocalDatabase();
    
    // Initialize speech recognition
    initRecognition();
    
    // Initialize flashcard swipe gestures
    initSwipeGestures();
    
    // Update UI
    updateMicNav();
    switchTab('live');
    
    // Load data from API
    await loadData();
    
    // Update usage display
    updateUsageDisplay();
    
    console.log('NoS application initialized');
}

/**
 * Initialize speech recognition with callbacks
 */
function initRecognition() {
    if (!isSpeechSupported()) {
        console.warn('Web Speech API not supported in this browser');
        return;
    }
    
    initSpeechRecognition({
        onResult: (finalText, interimText) => {
            if (interimText) {
                setText('live-text', interimText);
            }
            if (finalText) {
                setText('live-text', finalText);
                
                // Calculate duration since last save
                const durationSeconds = state.recordingStartTime 
                    ? Math.round((Date.now() - state.recordingStartTime) / 1000) 
                    : 3;
                state.recordingStartTime = Date.now();
                
                // Save transcript (cap at 30s per segment)
                saveTranscript(finalText, true, Math.min(durationSeconds, CONFIG.LIMITS.MAX_SEGMENT_SECONDS));
            }
        },
        onStart: () => {
            setRecording(true);
            updateMicNav();
            setText('live-text', 'Listening...');
            addClass('mic-ripple', 'active');
        },
        onEnd: () => {
            state.isRecording = false;
            removeClass('mic-ripple', 'active');
            
            // Auto-restart if still in session
            if (state.inSession) {
                setTimeout(() => {
                    try { startRecognition(); } catch (e) { }
                }, 250);
            }
            updateMicNav();
        },
        onError: (error) => {
            console.error('Speech recognition error:', error);
        }
    });
}

/**
 * Load all data from API
 */
async function loadData() {
    const [notesData, flashData, transData] = await Promise.all([
        getNotes(),
        getFlashcardDecks(),
        getTranscriptions()
    ]);
    
    if (notesData) {
        updateNotes(notesData);
    }
    if (flashData) {
        updateFlashcardDecks(flashData);
    }
    if (transData) {
        updateTranscriptions(transData);
        renderTranscriptions();
        updateTranscriptionTimer();
    }
    
    renderNotesList();
    renderDecksList();
    updateUsageDisplay();
}

// ============================================================================
// Usage Display
// ============================================================================

function updateUsageDisplay() {
    setText('usage-notes', `${state.notesCount}/${state.notesLimit}`);
    setText('usage-transcription', formatRemainingTime());
    setText('usage-decks', state.flashcardDecks.length.toString());
}

function updateTranscriptionTimer() {
    const timerEl = $('transcription-timer');
    if (!timerEl) return;
    
    const remaining = getRemainingSeconds();
    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;
    timerEl.textContent = `${mins}:${secs.toString().padStart(2, '0')} remaining`;
    
    if (remaining < 60) {
        addClass(timerEl, 'text-red-400');
    } else {
        removeClass(timerEl, 'text-red-400');
    }
}

// ============================================================================
// Transcription Functions
// ============================================================================

async function saveTranscript(text, isFinal = true, durationSeconds = 0) {
    // Save to local database (offline cache)
    saveLocalTranscription(text, durationSeconds, isFinal);
    
    // Send to API
    const res = await createTranscription(text, isFinal, durationSeconds);
    
    if (res) {
        const transcription = res.transcription || res;
        addTranscription(transcription, res.totalDurationSeconds || state.transcriptionTotalSeconds);
        renderTranscriptions();
        updateTranscriptionTimer();
        updateUsageDisplay();
        
        // Check if limit reached
        if (res.remainingSeconds <= 0) {
            alert("You've used all 20 minutes of transcription time!");
            leaveSession();
        }
    }
}

function renderTranscriptions() {
    const streamEl = $('transcription-stream');
    if (!streamEl) return;
    
    streamEl.innerHTML = '';
    
    state.transcriptions.forEach(row => {
        const el = document.createElement('div');
        el.className = 'transcript-item';
        el.innerHTML = `
            <div class="flex justify-between items-start gap-4">
                <div>
                    <div class="text-sm">${escapeHtml(row.text)}</div>
                    <div class="transcript-meta mt-1">${new Date(row.createdAt).toLocaleTimeString()}</div>
                </div>
                <div class="flex flex-col items-end gap-2">
                    <button onclick="pinTranscriptById(${row.id})" class="text-xs text-sky-400">Pin</button>
                </div>
            </div>
        `;
        streamEl.appendChild(el);
    });
}

function pinLatestTranscript() {
    if (state.transcriptions.length > 0) {
        pinTranscriptById(state.transcriptions[0].id);
    }
}

async function pinTranscriptById(id) {
    const trans = state.transcriptions.find(t => t.id === id);
    if (!trans) return;
    
    // Check note limit
    if (state.notesCount >= state.notesLimit) {
        return alert(`You've reached the limit of ${state.notesLimit} notes. Delete a note first.`);
    }
    
    const title = `Transcript ${new Date(trans.createdAt).toLocaleString()}`;
    const content = `<h1>${escapeHtml(title)}</h1><p>${escapeHtml(trans.text)}</p>`;
    
    const res = await createNote(title, content);
    
    if (res && res.note) {
        state.notes.unshift(res.note);
        state.notesCount = res.count || (state.notesCount + 1);
        renderNotesList();
        updateUsageDisplay();
        alert('Pinned transcript to notes.');
    } else if (res?.error) {
        alert(res.message || res.error);
    }
}

// ============================================================================
// Recording Controls
// ============================================================================

function toggleRecording() {
    if (!isSpeechSupported()) return;
    
    if (!state.isRecording) {
        try {
            startRecognition();
            setRecording(true);
            addClass('mic-btn', 'bg-red-500');
            updateMicNav();
            setText('live-text', 'Starting engine...');
        } catch (e) { 
            console.error('Failed to start recording:', e);
        }
    } else {
        stopRecognition();
        state.isRecording = false;
        removeClass('mic-btn', 'bg-red-500');
        setText('live-text', 'Tap mic to resume listening...');
    }
}

function leaveSession() {
    endSession();
    stopRecognition();
    updateMicNav();
    setText('live-text', 'Session ended.');
    
    const micBtn = $('mic-btn');
    if (micBtn) {
        removeClass(micBtn, 'bg-red-500');
        addClass(micBtn, 'bg-green-500');
    }
}

function updateMicNav() {
    const micBtn = $('mic-btn');
    const btnPin = $('btn-pin');
    const btnLeave = $('btn-leave');
    
    if (!micBtn) return;
    
    if (state.currentTab !== 'live' && !state.inSession) {
        addClass(micBtn, 'hidden');
        addClass(btnPin, 'hidden');
        addClass(btnLeave, 'hidden');
    } else if (state.inSession && state.currentTab !== 'live') {
        addClass(micBtn, 'hidden');
        removeClass(btnPin, 'hidden');
        removeClass(btnLeave, 'hidden');
    } else {
        removeClass(micBtn, 'hidden');
        addClass(btnPin, 'hidden');
        addClass(btnLeave, 'hidden');
    }
    
    const ripple = $('mic-ripple');
    if (ripple) {
        toggle(ripple, state.isRecording);
        if (state.isRecording) {
            addClass(ripple, 'active');
        } else {
            removeClass(ripple, 'active');
        }
    }
}

// ============================================================================
// Analysis
// ============================================================================

async function handleAnalyzeTranscript() {
    const fullText = state.transcriptions.map(t => t.text).join('. ');
    if (!fullText) return alert('Nothing to analyze yet!');
    
    // Check if user can create more notes
    if (state.notesCount >= state.notesLimit) {
        return alert(`You have reached the limit of ${state.notesLimit} notes. Delete a note first to analyze.`);
    }
    
    const analyzeBtn = document.querySelector('[onclick="analyzeTranscript()"]');
    if (analyzeBtn) {
        analyzeBtn.innerHTML = '<svg class="w-6 h-6 animate-spin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" fill="none" stroke-dasharray="31.4" stroke-linecap="round"/></svg>';
    }
    
    try {
        const res = await apiAnalyze(fullText);
        
        // Reset button
        if (analyzeBtn) {
            analyzeBtn.innerHTML = '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
        }
        
        if (res && res.note) {
            state.notes.unshift(res.note);
            state.notesCount = res.noteCount || (state.notesCount + 1);
            state.notesLimit = res.noteLimit || state.notesLimit;
            renderNotesList();
            
            // Reload flashcards if deck was created
            if (res.deck) {
                await loadData();
            }
            
            switchTab('notes');
            updateUsageDisplay();
            
            let message = 'Session analyzed and saved to notes!';
            if (res.flashcardCount > 0) {
                message += ` ${res.flashcardCount} flashcards were also created.`;
            }
            alert(message);
        } else if (res?.error) {
            alert(res.message || res.error);
        }
    } catch (err) {
        if (analyzeBtn) {
            analyzeBtn.innerHTML = '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
        }
        alert('Analysis failed. Please try again.');
    }
}

// ============================================================================
// Tab Navigation
// ============================================================================

function switchTab(tabId) {
    state.currentTab = tabId;
    
    const headerLogo = $('header-logo');
    const headerSearch = $('header-search');
    const headerBack = $('header-back');
    const profileBtn = $('btn-profile-trigger');
    const centralNav = $('central-nav');
    const searchBar = $('search-bar-container');
    const searchInput = $('search-input');
    const mainFooter = $('main-footer');
    
    // Hide all header elements first
    addClass(headerLogo, 'hidden');
    addClass(headerSearch, 'hidden');
    addClass(headerBack, 'hidden');
    addClass(searchBar, 'hidden');
    removeClass(mainFooter, 'opacity-0', 'pointer-events-none');
    
    // Show relevant header elements based on context
    if (tabId === 'live') {
        // Live tab: show logo
        removeClass(headerLogo, 'hidden');
    } else if (tabId === 'notes' || tabId === 'flash') {
        // Notes/Flash tab: show search icon (toggles search bar)
        removeClass(headerSearch, 'hidden');
    } else if (tabId === 'profile') {
        // Profile: show back arrow
        removeClass(headerBack, 'hidden');
    } else if (tabId === 'editor') {
        // Editor: show back arrow to return to notes, hide footer
        removeClass(headerBack, 'hidden');
        addClass(mainFooter, 'opacity-0', 'pointer-events-none');
    }
    
    // Profile tab special handling
    const isProfile = tabId === 'profile';
    toggle(profileBtn, !isProfile);
    if (isProfile) {
        addClass(centralNav, 'opacity-50', 'pointer-events-none');
    } else {
        removeClass(centralNav, 'opacity-50', 'pointer-events-none');
    }
    
    // Switch panes
    const panes = {
        live: 'tab-content-live',
        notes: 'tab-content-notes',
        flash: 'tab-content-flash',
        profile: 'tab-content-profile',
        editor: 'note-editor-view'
    };
    
    Object.keys(panes).forEach(p => {
        const el = $(panes[p]);
        if (!el) return;
        
        const active = p === tabId;
        
        if (active) {
            addClass(el, 'opacity-100', 'translate-y-0');
            removeClass(el, 'opacity-0', 'translate-y-8', 'pointer-events-none');
        } else {
            removeClass(el, 'opacity-100', 'translate-y-0');
            addClass(el, 'opacity-0', 'translate-y-8', 'pointer-events-none');
        }
        
        const btn = $('btn-' + p);
        if (btn) {
            if (active) {
                addClass(btn, 'active-tab');
            } else {
                removeClass(btn, 'active-tab');
            }
        }
    });
    
    // Reset flash view
    if (tabId !== 'flash') {
        removeClass('flash-list', 'hidden');
        addClass('flash-player', 'hidden');
    }
    
    updateMicNav();
}

function handleLeftClick() {
    if (state.currentTab === 'profile') {
        // From profile, go back to live
        switchTab('live');
    } else if (state.currentTab === 'editor') {
        // From editor, save and go back to notes
        saveAndCloseNote();
    } else if (state.currentTab === 'notes' || state.currentTab === 'flash') {
        // Toggle search bar
        const bar = $('search-bar-container');
        const input = $('search-input');
        toggle(bar);
        if (bar && !bar.classList.contains('hidden')) {
            input?.focus();
        }
    }
}

function openProfileTab() {
    switchTab('profile');
}

function handleEditorReturn() {
    saveAndCloseNote();
}

// ============================================================================
// Notes
// ============================================================================

function renderNotesList() {
    const list = $('notes-list');
    if (!list) return;
    
    list.innerHTML = '';
    
    // Add header with count and new note button
    const header = document.createElement('div');
    header.className = 'flex items-center justify-between mb-4 px-2';
    header.innerHTML = `
        <span class="text-xs font-bold text-[var(--text-dim)] uppercase tracking-wider">${state.notesCount}/${state.notesLimit} Notes</span>
        <button onclick="createNewNote()" class="px-4 py-2 text-xs font-bold rounded-full bg-sky-500 text-white active:scale-95 transition-all ${state.notesCount >= state.notesLimit ? 'opacity-50 cursor-not-allowed' : ''}">
            + New Note
        </button>
    `;
    list.appendChild(header);
    
    // Render notes
    state.notes.forEach((note, idx) => {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = note.content;
        const text = tempDiv.textContent || tempDiv.innerText || '';
        const preview = text.substring(0, 60) + (text.length > 60 ? '...' : '');
        
        const el = document.createElement('div');
        el.className = 'note-item themed-card p-6 rounded-3xl transition-all cursor-pointer relative group';
        el.innerHTML = `
            <div onclick="openNoteEditor(${idx})" class="active:scale-[0.98]">
                <h4 class="text-sky-400 text-[10px] font-bold uppercase mb-2 tracking-widest pr-8">${escapeHtml(note.title)}</h4>
                <p class="text-sm opacity-80">${preview}</p>
            </div>
            <button onclick="event.stopPropagation(); deleteNote(${idx})" 
                class="absolute top-4 right-4 w-8 h-8 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center opacity-0 group-hover:opacity-100 md:opacity-100 transition-opacity active:scale-90">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                </svg>
            </button>
        `;
        list.appendChild(el);
    });
    
    // Show empty state if no notes
    if (state.notes.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'text-center py-12 opacity-60';
        empty.innerHTML = `
            <svg class="w-16 h-16 mx-auto mb-4 text-[var(--text-dim)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-width="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
            </svg>
            <p class="text-sm">No notes yet</p>
            <p class="text-xs mt-2">Create a new note or analyze a transcript</p>
        `;
        list.appendChild(empty);
    }
}

async function createNewNote() {
    if (state.notesCount >= state.notesLimit) {
        return alert(`You've reached the limit of ${state.notesLimit} notes. Delete a note first.`);
    }
    
    const title = `New Note - ${new Date().toLocaleDateString()}`;
    const content = `<h1>${title}</h1><p>Start typing here...</p>`;
    
    const res = await createNote(title, content);
    
    if (res && res.note) {
        state.notes.unshift(res.note);
        state.notesCount = res.count || (state.notesCount + 1);
        renderNotesList();
        updateUsageDisplay();
        openNoteEditor(0);
    } else if (res?.error) {
        alert(res.message || res.error);
    }
}

async function handleDeleteNote(idx) {
    const note = state.notes[idx];
    if (!note) return;
    
    if (!confirm(`Delete "${note.title}"? This cannot be undone.`)) return;
    
    const res = await deleteNote(note.id);
    
    if (res && res.success) {
        state.notes.splice(idx, 1);
        state.notesCount = res.count || (state.notesCount - 1);
        setActiveNote(-1);
        renderNotesList();
        updateUsageDisplay();
        
        // Clear editor
        setHtml('editor-content', '');
        setHtml('editor-content-desktop', '');
    } else if (res?.error) {
        alert(res.message || res.error);
    }
}

function openNoteEditor(idx) {
    setActiveNote(idx);
    const note = state.notes[idx];
    
    // Mobile
    setHtml('editor-content', note.content);
    
    // Desktop
    setHtml('editor-content-desktop', note.content);
    
    if (window.innerWidth < 768) {
        switchTab('editor');
    } else {
        // Highlight active note in sidebar
        document.querySelectorAll('.note-item').forEach((el, i) => {
            if (i === idx) {
                addClass(el, 'ring-2', 'ring-sky-500');
            } else {
                removeClass(el, 'ring-2', 'ring-sky-500');
            }
        });
    }
}

function saveActiveNote() {
    if (state.activeNoteIndex === -1) return;
    const content = $('editor-content-desktop')?.innerHTML || '';
    saveNoteInternal(state.activeNoteIndex, content);
}

function saveAndCloseNote() {
    if (state.activeNoteIndex !== -1) {
        const content = $('editor-content')?.innerHTML || '';
        saveNoteInternal(state.activeNoteIndex, content);
    }
    switchTab('notes');
}

async function saveNoteInternal(idx, content) {
    const doc = document.createElement('div');
    doc.innerHTML = content;
    const h1 = doc.querySelector('h1');
    const title = h1 ? h1.textContent : state.notes[idx].title;
    const noteId = state.notes[idx].id;
    
    const res = await updateNote(noteId, title, content);
    
    if (res) {
        state.notes[idx] = res;
        renderNotesList();
    }
}

function handleSearch(val) {
    const term = val.toLowerCase();
    const items = document.querySelectorAll('.note-item');
    items.forEach(item => {
        const text = item.innerText.toLowerCase();
        item.style.display = text.includes(term) ? 'block' : 'none';
    });
}

// ============================================================================
// Rich Text Editor
// ============================================================================

function toggleTypeMenu() {
    toggle('typography-menu');
}

function closeTypeMenu() {
    hide('typography-menu');
}

function execCmd(cmd, val = null) {
    document.execCommand(cmd, false, val);
    $('editor-content')?.focus();
}

function formatDoc(cmd) {
    execCmd(cmd);
}

function formatBlock(tag) {
    execCmd('formatBlock', tag);
    closeTypeMenu();
}

function formatQuote() {
    execCmd('formatBlock', 'BLOCKQUOTE');
    closeTypeMenu();
}

function formatDashedList() {
    execCmd('insertUnorderedList');
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
        let node = selection.anchorNode;
        while (node && node.nodeName !== 'UL') {
            node = node.parentNode;
        }
        if (node) {
            node.classList.add('dashed-list');
        }
    }
    closeTypeMenu();
}

function insertChecklist() {
    const id = 'chk-' + Date.now();
    const html = `<div><input type="checkbox" id="${id}"> <label for="${id}">&nbsp;</label></div>`;
    document.execCommand('insertHTML', false, html);
}

function insertTable() {
    const html = `<table class="w-full border-collapse my-2 border border-white/20">
        <tr><td class="border border-white/20 p-2">Cell 1</td><td class="border border-white/20 p-2">Cell 2</td></tr>
        <tr><td class="border border-white/20 p-2">Cell 3</td><td class="border border-white/20 p-2">Cell 4</td></tr>
    </table><p><br></p>`;
    document.execCommand('insertHTML', false, html);
}

// ============================================================================
// Flashcards
// ============================================================================

function renderDecksList() {
    const list = $('flash-list');
    if (!list) return;
    
    list.innerHTML = '';
    
    if (state.flashcardDecks.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'text-center py-12 opacity-60';
        empty.innerHTML = `
            <svg class="w-16 h-16 mx-auto mb-4 text-[var(--text-dim)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-width="1.5" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5S19.832 5.477 21 6.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
            </svg>
            <p class="text-sm">No flashcard decks yet</p>
            <p class="text-xs mt-2">Analyze a transcript to generate flashcards</p>
        `;
        list.appendChild(empty);
        return;
    }
    
    state.flashcardDecks.forEach((deck, idx) => {
        const el = document.createElement('div');
        el.className = 'themed-card p-5 rounded-[2.5rem] flex items-center justify-between relative group';
        el.innerHTML = `
            <div onclick="openDeck(${idx})" class="flex items-center gap-4 flex-1 cursor-pointer">
                <div class="w-12 h-12 rounded-2xl bg-sky-500/10 flex items-center justify-center text-sky-400">
                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5S19.832 5.477 21 6.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
                    </svg>
                </div>
                <div>
                    <h3 class="font-bold text-sm">${escapeHtml(deck.name)}</h3>
                    <span class="text-[10px] font-bold opacity-50">${deck.flashcards?.length || 0} CARDS</span>
                </div>
            </div>
            <button onclick="event.stopPropagation(); deleteDeck(${idx})" 
                class="w-8 h-8 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center opacity-0 group-hover:opacity-100 md:opacity-100 transition-opacity active:scale-90">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                </svg>
            </button>
        `;
        list.appendChild(el);
    });
}

function openDeck(idx) {
    setActiveDeck(idx);
    hide('flash-list');
    show('flash-player');
    updateCard();
}

async function handleDeleteDeck(idx) {
    const deck = state.flashcardDecks[idx];
    if (!deck) return;
    
    if (!confirm(`Delete "${deck.name}"? This will remove all ${deck.flashcards?.length || 0} flashcards.`)) return;
    
    const res = await deleteFlashcardDeck(deck.id);
    
    if (res && res.success) {
        state.flashcardDecks.splice(idx, 1);
        renderDecksList();
        updateUsageDisplay();
    } else if (res?.error) {
        alert(res.message || res.error);
    }
}

function updateCard() {
    if (!state.activeDeck || !state.activeDeck.flashcards) return;
    
    const card = state.activeDeck.flashcards[state.currentCardIndex];
    if (!card) return;
    
    removeClass('flash-card-el', 'flipped');
    setText('card-q', card.question);
    setText('card-a', card.answer);
    setText('card-count', `${state.currentCardIndex + 1} / ${state.activeDeck.flashcards.length}`);
    
    const pct = ((state.currentCardIndex + 1) / state.activeDeck.flashcards.length) * 100;
    const progressEl = $('flash-progress');
    if (progressEl) {
        progressEl.style.width = pct + '%';
    }
}

function handleNextCard() {
    if (state.activeDeck && state.currentCardIndex < state.activeDeck.flashcards.length - 1) {
        state.currentCardIndex++;
        updateCard();
    }
}

function handlePrevCard() {
    if (state.currentCardIndex > 0) {
        state.currentCardIndex--;
        updateCard();
    }
}

function handleResetDeck() {
    state.currentCardIndex = 0;
    updateCard();
}

/**
 * Flip the flashcard (toggle front/back)
 */
function flipCard() {
    const card = $('flash-card-el');
    if (card) {
        toggle(card, 'flipped');
    }
}

/**
 * Initialize swipe gestures for flashcards
 */
function initSwipeGestures() {
    const container = $('card-swipe-container');
    if (!container) return;
    
    let startX = 0;
    let startY = 0;
    let currentX = 0;
    let isDragging = false;
    let isFlipping = false;
    
    const card = $('flash-card-el');
    const SWIPE_THRESHOLD = 80;
    const VERTICAL_THRESHOLD = 50;
    
    // Prevent default touch behavior on card
    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });
    
    // Mouse support for desktop
    container.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    
    function handleTouchStart(e) {
        if (!state.activeDeck) return;
        const touch = e.touches[0];
        startX = touch.clientX;
        startY = touch.clientY;
        isDragging = true;
        isFlipping = false;
        addClass(container, 'swiping');
    }
    
    function handleTouchMove(e) {
        if (!isDragging || !state.activeDeck) return;
        
        const touch = e.touches[0];
        const deltaX = touch.clientX - startX;
        const deltaY = Math.abs(touch.clientY - startY);
        
        // If vertical movement is greater, it's a scroll - don't swipe
        if (deltaY > VERTICAL_THRESHOLD && Math.abs(deltaX) < VERTICAL_THRESHOLD) {
            return;
        }
        
        // Prevent scroll when swiping horizontally
        if (Math.abs(deltaX) > 10) {
            e.preventDefault();
        }
        
        currentX = deltaX;
        updateCardPosition(deltaX);
    }
    
    function handleTouchEnd() {
        if (!isDragging) return;
        isDragging = false;
        removeClass(container, 'swiping');
        
        if (Math.abs(currentX) > SWIPE_THRESHOLD) {
            if (currentX > 0) {
                // Swipe right = previous card
                swipeCard('right', handlePrevCard);
            } else {
                // Swipe left = next card
                swipeCard('left', handleNextCard);
            }
        } else if (Math.abs(currentX) < 10 && !isFlipping) {
            // It was a tap, not a swipe - flip the card
            isFlipping = true;
            flipCard();
        } else {
            // Reset position
            resetCardPosition();
        }
        
        currentX = 0;
    }
    
    function handleMouseDown(e) {
        if (!state.activeDeck) return;
        startX = e.clientX;
        startY = e.clientY;
        isDragging = true;
        isFlipping = false;
        addClass(container, 'swiping');
        e.preventDefault();
    }
    
    function handleMouseMove(e) {
        if (!isDragging || !state.activeDeck) return;
        
        const deltaX = e.clientX - startX;
        currentX = deltaX;
        updateCardPosition(deltaX);
    }
    
    function handleMouseUp() {
        if (!isDragging) return;
        isDragging = false;
        removeClass(container, 'swiping');
        
        if (Math.abs(currentX) > SWIPE_THRESHOLD) {
            if (currentX > 0) {
                swipeCard('right', handlePrevCard);
            } else {
                swipeCard('left', handleNextCard);
            }
        } else {
            resetCardPosition();
        }
        
        currentX = 0;
    }
    
    function updateCardPosition(deltaX) {
        if (!card) return;
        const rotation = deltaX * 0.05;
        const opacity = 1 - Math.abs(deltaX) / 300;
        card.style.transform = `translateX(${deltaX}px) rotate(${rotation}deg)`;
        card.style.opacity = Math.max(0.5, opacity);
    }
    
    function swipeCard(direction, callback) {
        if (!card) return;
        
        // Check bounds
        if (direction === 'right' && state.currentCardIndex <= 0) {
            resetCardPosition();
            return;
        }
        if (direction === 'left' && state.currentCardIndex >= state.activeDeck.flashcards.length - 1) {
            resetCardPosition();
            return;
        }
        
        // Animate out
        addClass(card, `swipe-${direction}`);
        
        setTimeout(() => {
            // Change card
            callback();
            
            // Reset and animate back
            removeClass(card, `swipe-${direction}`, 'flipped');
            card.style.transform = '';
            card.style.opacity = '';
            
            // Quick fade in from opposite side
            card.style.transform = direction === 'left' ? 'translateX(50px)' : 'translateX(-50px)';
            card.style.opacity = '0';
            
            requestAnimationFrame(() => {
                addClass(card, 'swipe-reset');
                card.style.transform = '';
                card.style.opacity = '';
                
                setTimeout(() => {
                    removeClass(card, 'swipe-reset');
                }, 200);
            });
        }, 250);
    }
    
    function resetCardPosition() {
        if (!card) return;
        addClass(card, 'swipe-reset');
        card.style.transform = '';
        card.style.opacity = '';
        
        setTimeout(() => {
            removeClass(card, 'swipe-reset');
        }, 200);
    }
}

// ============================================================================
// Theme & Settings
// ============================================================================

function toggleTheme() {
    const isLight = document.body.classList.toggle('light-theme');
    const thumb = $('theme-slider-thumb');
    const track = $('theme-slider-track');
    
    if (isLight) {
        removeClass(thumb, 'ml-auto');
        addClass(thumb, 'ml-0');
        removeClass(track, 'bg-sky-500');
        addClass(track, 'bg-zinc-300');
    } else {
        removeClass(thumb, 'ml-0');
        addClass(thumb, 'ml-auto');
        removeClass(track, 'bg-zinc-300');
        addClass(track, 'bg-sky-500');
    }
}

function resetDevice() {
    if (!confirm('This will reset ALL your data (notes, transcriptions, flashcards) and generate a new device ID. This cannot be undone. Continue?')) {
        return;
    }
    resetDeviceId();
    window.location.reload();
}

function exportNotesPdf() {
    if (!state.notes.length) return alert('No notes to export.');
    
    const html = `
        <html>
        <head>
            <title>Notes Export</title>
            <style>
                body { font-family: Inter, Arial, sans-serif; padding: 24px; }
                h1 { font-size: 24px; margin-bottom: 8px; }
                h2 { font-size: 18px; margin-top: 24px; }
                .note { page-break-after: always; }
            </style>
        </head>
        <body>
            ${state.notes.map(n => `<div class="note"><h1>${escapeHtml(n.title)}</h1>${n.content}</div>`).join('\n')}
        </body>
        </html>
    `;
    
    const win = window.open('', '_blank');
    if (!win) return alert('Popup blocked. Please allow popups to export PDF.');
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
}

function exportAnkiFlashcards() {
    if (!state.flashcardDecks.length) return alert('No flashcards to export.');
    
    const rows = ['deck\tfront\tback'];
    state.flashcardDecks.forEach(deck => {
        (deck.flashcards || []).forEach(card => {
            const deckName = String(deck.name || 'Deck').replace(/\t/g, ' ');
            const front = String(card.question || '').replace(/\t/g, ' ');
            const back = String(card.answer || '').replace(/\t/g, ' ');
            rows.push(`${deckName}\t${front}\t${back}`);
        });
    });
    
    const blob = new Blob([rows.join('\n')], { type: 'text/tab-separated-values' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'anki_flashcards.tsv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

// ============================================================================
// Bootstrap
// ============================================================================

// Initialize on DOM ready
window.onload = () => {
    initSystem().catch(e => console.error('Failed to initialize:', e));
};
