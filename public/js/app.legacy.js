/**
 * @fileoverview Legacy bundle for browsers without ES module support
 * @description This is a standalone IIFE bundle that provides the same functionality
 * as the modular app.js but works in older browsers (IE11, older Safari, etc.)
 * 
 * This file should be loaded with the `nomodule` attribute so modern browsers skip it.
 * 
 * Usage in HTML:
 *   <script type="module" src="/js/app.js"></script>
 *   <script nomodule src="/js/app.legacy.js"></script>
 */

(function(window, document) {
    'use strict';

    // ============================================================================
    // Polyfills for older browsers
    // ============================================================================

    // Promise polyfill check
    if (typeof Promise === 'undefined') {
        console.error('NoS requires Promise support. Please use a polyfill.');
        showUnsupportedBrowser();
        return;
    }

    // Fetch polyfill check
    if (typeof fetch === 'undefined') {
        console.error('NoS requires Fetch API support. Please use a polyfill.');
        showUnsupportedBrowser();
        return;
    }

    // Array.prototype.includes polyfill
    if (!Array.prototype.includes) {
        Array.prototype.includes = function(search, start) {
            if (typeof start !== 'number') start = 0;
            if (start < 0) start = Math.max(0, this.length + start);
            for (var i = start; i < this.length; i++) {
                if (this[i] === search) return true;
            }
            return false;
        };
    }

    // Object.assign polyfill
    if (typeof Object.assign !== 'function') {
        Object.assign = function(target) {
            if (target == null) throw new TypeError('Cannot convert undefined or null to object');
            var to = Object(target);
            for (var i = 1; i < arguments.length; i++) {
                var nextSource = arguments[i];
                if (nextSource != null) {
                    for (var key in nextSource) {
                        if (Object.prototype.hasOwnProperty.call(nextSource, key)) {
                            to[key] = nextSource[key];
                        }
                    }
                }
            }
            return to;
        };
    }

    // String.prototype.startsWith polyfill
    if (!String.prototype.startsWith) {
        String.prototype.startsWith = function(search, pos) {
            pos = !pos || pos < 0 ? 0 : +pos;
            return this.substring(pos, pos + search.length) === search;
        };
    }

    // String.prototype.padStart polyfill
    if (!String.prototype.padStart) {
        String.prototype.padStart = function(targetLength, padString) {
            targetLength = targetLength >> 0;
            padString = String(typeof padString !== 'undefined' ? padString : ' ');
            if (this.length >= targetLength) return String(this);
            targetLength = targetLength - this.length;
            if (targetLength > padString.length) {
                padString += padString.repeat(targetLength / padString.length);
            }
            return padString.slice(0, targetLength) + String(this);
        };
    }

    // ============================================================================
    // Configuration
    // ============================================================================

    var CONFIG = {
        API_URL: '',
        API_VERSION: '/api/v1',
        STORAGE_KEYS: {
            DEVICE_ID: 'nos_device_id',
            THEME: 'nos_theme',
            LOCAL_TRANSCRIPTS: 'nos_local_transcripts'
        },
        LIMITS: {
            MAX_TRANSCRIPTION_SECONDS: 20 * 60,
            MAX_NOTES: 3,
            MAX_ANALYSES: 3,
            MAX_SEGMENT_SECONDS: 30
        },
        SPEECH: {
            LANGUAGE: 'en-US',
            CONTINUOUS: true,
            INTERIM_RESULTS: true
        }
    };

    // ============================================================================
    // State Management
    // ============================================================================

    var state = {
        notes: [],
        transcriptions: [],
        flashcardDecks: [],
        notesCount: 0,
        notesLimit: 3,
        transcriptionTotalSeconds: 0,
        transcriptionLimitSeconds: 20 * 60,
        currentTab: 'live',
        activeNoteIndex: -1,
        activeDeck: null,
        activeDeckIndex: -1,
        currentCardIndex: 0,
        isRecording: false,
        inSession: false,
        recordingStartTime: null,
        localDb: null
    };

    // ============================================================================
    // Utility Functions
    // ============================================================================

    function $(id) {
        return document.getElementById(id);
    }

    function show(element) {
        var el = typeof element === 'string' ? $(element) : element;
        if (el) el.classList.remove('hidden');
    }

    function hide(element) {
        var el = typeof element === 'string' ? $(element) : element;
        if (el) el.classList.add('hidden');
    }

    function addClass(element) {
        var el = typeof element === 'string' ? $(element) : element;
        if (!el) return;
        var classes = Array.prototype.slice.call(arguments, 1);
        for (var i = 0; i < classes.length; i++) {
            el.classList.add(classes[i]);
        }
    }

    function removeClass(element) {
        var el = typeof element === 'string' ? $(element) : element;
        if (!el) return;
        var classes = Array.prototype.slice.call(arguments, 1);
        for (var i = 0; i < classes.length; i++) {
            el.classList.remove(classes[i]);
        }
    }

    function setText(element, text) {
        var el = typeof element === 'string' ? $(element) : element;
        if (el) el.textContent = text;
    }

    function setHtml(element, html) {
        var el = typeof element === 'string' ? $(element) : element;
        if (el) el.innerHTML = html;
    }

    function escapeHtml(str) {
        var escapeMap = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        };
        return String(str).replace(/[&<>"']/g, function(s) {
            return escapeMap[s];
        });
    }

    function formatRemainingTime() {
        var remaining = Math.max(0, state.transcriptionLimitSeconds - state.transcriptionTotalSeconds);
        var mins = Math.floor(remaining / 60);
        var secs = remaining % 60;
        return mins + ':' + String(secs).padStart(2, '0');
    }

    // ============================================================================
    // Device ID Management
    // ============================================================================

    function getDeviceId() {
        var deviceId = localStorage.getItem(CONFIG.STORAGE_KEYS.DEVICE_ID);
        if (!deviceId) {
            deviceId = 'device_' + Date.now() + '_' + Math.random().toString(36).substring(2, 15);
            localStorage.setItem(CONFIG.STORAGE_KEYS.DEVICE_ID, deviceId);
        }
        return deviceId;
    }

    function resetDeviceId() {
        localStorage.removeItem(CONFIG.STORAGE_KEYS.DEVICE_ID);
    }

    // ============================================================================
    // API Functions
    // ============================================================================

    function apiFetch(path, options) {
        options = options || {};
        
        return fetch(CONFIG.API_URL + CONFIG.API_VERSION + path, Object.assign({}, options, {
            headers: Object.assign({
                'Content-Type': 'application/json',
                'X-Device-ID': getDeviceId()
            }, options.headers || {})
        }))
        .then(function(response) {
            return response.json().catch(function() { return null; })
                .then(function(data) {
                    if (!response.ok) {
                        console.error('API Error [' + response.status + ']:', data);
                        return Object.assign({ error: (data && data.error) || 'Request failed', status: response.status }, data || {});
                    }
                    return data;
                });
        })
        .catch(function(error) {
            console.error('API Fetch Error:', error);
            return { error: 'Network error', message: error.message };
        });
    }

    function getNotes() {
        return apiFetch('/notes');
    }

    function getTranscriptions() {
        return apiFetch('/transcriptions');
    }

    function getFlashcardDecks() {
        return apiFetch('/flashcards/decks');
    }

    function createTranscription(text, isFinal, durationSeconds) {
        return apiFetch('/transcriptions', {
            method: 'POST',
            body: JSON.stringify({ text: text, isFinal: isFinal, durationSeconds: durationSeconds })
        });
    }

    function createNote(title, content) {
        return apiFetch('/notes', {
            method: 'POST',
            body: JSON.stringify({ title: title, content: content })
        });
    }

    function updateNoteApi(noteId, title, content) {
        return apiFetch('/notes/' + noteId, {
            method: 'PUT',
            body: JSON.stringify({ title: title, content: content })
        });
    }

    function deleteNoteApi(noteId) {
        return apiFetch('/notes/' + noteId, {
            method: 'DELETE'
        });
    }

    function analyzeTranscriptApi(text) {
        return apiFetch('/analyze', {
            method: 'POST',
            body: JSON.stringify({ text: text })
        });
    }

    function deleteFlashcardDeckApi(deckId) {
        return apiFetch('/flashcards/decks/' + deckId, {
            method: 'DELETE'
        });
    }

    // ============================================================================
    // Local Database (sql.js)
    // ============================================================================

    function initLocalDatabase() {
        if (typeof initSqlJs === 'undefined') {
            console.warn('sql.js not available, local storage disabled');
            return Promise.resolve(false);
        }

        return initSqlJs({
            locateFile: function(file) {
                return 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.6.2/' + file;
            }
        }).then(function(SQL) {
            state.localDb = new SQL.Database();
            state.localDb.run(
                'CREATE TABLE IF NOT EXISTS local_transcriptions (' +
                'id INTEGER PRIMARY KEY AUTOINCREMENT,' +
                'text TEXT NOT NULL,' +
                'duration_seconds INTEGER DEFAULT 0,' +
                'is_final INTEGER DEFAULT 1,' +
                'created_at TEXT NOT NULL,' +
                'synced INTEGER DEFAULT 0)'
            );
            console.log('Local SQL.js database initialized');
            return true;
        }).catch(function(error) {
            console.error('Failed to initialize local database:', error);
            return false;
        });
    }

    function saveLocalTranscription(text, durationSeconds, isFinal) {
        if (!state.localDb) return;
        state.localDb.run(
            'INSERT INTO local_transcriptions (text, duration_seconds, is_final, created_at) VALUES (?, ?, ?, ?)',
            [text, durationSeconds || 0, isFinal ? 1 : 0, new Date().toISOString()]
        );
    }

    // ============================================================================
    // Speech Recognition
    // ============================================================================

    var recognition = null;

    function isSpeechSupported() {
        return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
    }

    function initRecognition() {
        if (!isSpeechSupported()) {
            console.warn('Web Speech API not supported in this browser');
            return;
        }

        var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();

        recognition.continuous = CONFIG.SPEECH.CONTINUOUS;
        recognition.interimResults = CONFIG.SPEECH.INTERIM_RESULTS;
        recognition.lang = CONFIG.SPEECH.LANGUAGE;

        recognition.onstart = function() {
            state.isRecording = true;
            state.inSession = true;
            state.recordingStartTime = Date.now();
            updateMicNav();
            setText('live-text', 'Listening...');
            addClass('mic-ripple', 'active');
        };

        recognition.onresult = function(event) {
            var interimTranscript = '';
            var finalTranscript = '';

            for (var i = event.resultIndex; i < event.results.length; i++) {
                var result = event.results[i];
                if (result.isFinal) {
                    finalTranscript += result[0].transcript;
                } else {
                    interimTranscript += result[0].transcript;
                }
            }

            if (interimTranscript) {
                setText('live-text', interimTranscript);
            }
            if (finalTranscript) {
                setText('live-text', finalTranscript);
                
                var durationSeconds = state.recordingStartTime 
                    ? Math.round((Date.now() - state.recordingStartTime) / 1000) 
                    : 3;
                state.recordingStartTime = Date.now();
                
                saveTranscript(finalTranscript, true, Math.min(durationSeconds, CONFIG.LIMITS.MAX_SEGMENT_SECONDS));
            }
        };

        recognition.onend = function() {
            state.isRecording = false;
            removeClass('mic-ripple', 'active');
            
            if (state.inSession) {
                setTimeout(function() {
                    try { recognition.start(); } catch (e) { }
                }, 250);
            }
            updateMicNav();
        };

        recognition.onerror = function(event) {
            console.error('Speech recognition error:', event.error);
        };
    }

    // ============================================================================
    // Application Logic
    // ============================================================================

    function initSystem() {
        console.log('Initializing NoS application (legacy mode)...');
        
        return initLocalDatabase()
            .then(function() {
                initRecognition();
                initSwipeGestures();
                updateMicNav();
                switchTab('live');
                return loadData();
            })
            .then(function() {
                updateUsageDisplay();
                console.log('NoS application initialized (legacy mode)');
            });
    }

    function loadData() {
        return Promise.all([
            getNotes(),
            getFlashcardDecks(),
            getTranscriptions()
        ]).then(function(results) {
            var notesData = results[0];
            var flashData = results[1];
            var transData = results[2];

            if (notesData && notesData.notes) {
                state.notes = notesData.notes;
                state.notesCount = notesData.count || notesData.notes.length;
                state.notesLimit = notesData.limit || 3;
            }
            
            if (flashData && Array.isArray(flashData)) {
                state.flashcardDecks = flashData;
            }
            
            if (transData && transData.transcriptions) {
                state.transcriptions = transData.transcriptions;
                state.transcriptionTotalSeconds = transData.totalDurationSeconds || 0;
                state.transcriptionLimitSeconds = transData.limitSeconds || 20 * 60;
                renderTranscriptions();
                updateTranscriptionTimer();
            }

            renderNotesList();
            renderDecksList();
            updateUsageDisplay();
        });
    }

    function updateUsageDisplay() {
        setText('usage-notes', state.notesCount + '/' + state.notesLimit);
        setText('usage-transcription', formatRemainingTime());
        setText('usage-decks', String(state.flashcardDecks.length));
    }

    function updateTranscriptionTimer() {
        var timerEl = $('transcription-timer');
        if (!timerEl) return;
        
        var remaining = Math.max(0, state.transcriptionLimitSeconds - state.transcriptionTotalSeconds);
        var mins = Math.floor(remaining / 60);
        var secs = remaining % 60;
        timerEl.textContent = mins + ':' + String(secs).padStart(2, '0') + ' remaining';
        
        if (remaining < 60) {
            addClass(timerEl, 'text-red-400');
        } else {
            removeClass(timerEl, 'text-red-400');
        }
    }

    // ============================================================================
    // Transcription Functions
    // ============================================================================

    function saveTranscript(text, isFinal, durationSeconds) {
        saveLocalTranscription(text, durationSeconds, isFinal);
        
        createTranscription(text, isFinal, durationSeconds).then(function(res) {
            if (res) {
                var transcription = res.transcription || res;
                state.transcriptions.unshift(transcription);
                state.transcriptionTotalSeconds = res.totalDurationSeconds || state.transcriptionTotalSeconds;
                renderTranscriptions();
                updateTranscriptionTimer();
                updateUsageDisplay();
                
                if (res.remainingSeconds <= 0) {
                    alert("You've used all 20 minutes of transcription time!");
                    leaveSession();
                }
            }
        });
    }

    function renderTranscriptions() {
        var streamEl = $('transcription-stream');
        if (!streamEl) return;
        
        streamEl.innerHTML = '';
        
        state.transcriptions.forEach(function(row) {
            var el = document.createElement('div');
            el.className = 'transcript-item';
            el.innerHTML = 
                '<div class="flex justify-between items-start gap-4">' +
                    '<div>' +
                        '<div class="text-sm">' + escapeHtml(row.text) + '</div>' +
                        '<div class="transcript-meta mt-1">' + new Date(row.createdAt).toLocaleTimeString() + '</div>' +
                    '</div>' +
                    '<div class="flex flex-col items-end gap-2">' +
                        '<button onclick="window.NOS.pinTranscriptById(' + row.id + ')" class="text-xs text-sky-400">Pin</button>' +
                    '</div>' +
                '</div>';
            streamEl.appendChild(el);
        });
    }

    function pinLatestTranscript() {
        if (state.transcriptions.length > 0) {
            pinTranscriptById(state.transcriptions[0].id);
        }
    }

    function pinTranscriptById(id) {
        var trans = state.transcriptions.find(function(t) { return t.id === id; });
        if (!trans) return;
        
        if (state.notesCount >= state.notesLimit) {
            return alert('You\'ve reached the limit of ' + state.notesLimit + ' notes. Delete a note first.');
        }
        
        var title = 'Transcript ' + new Date(trans.createdAt).toLocaleString();
        var content = '<h1>' + escapeHtml(title) + '</h1><p>' + escapeHtml(trans.text) + '</p>';
        
        createNote(title, content).then(function(res) {
            if (res && res.note) {
                state.notes.unshift(res.note);
                state.notesCount = res.count || (state.notesCount + 1);
                renderNotesList();
                updateUsageDisplay();
                alert('Pinned transcript to notes.');
            } else if (res && res.error) {
                alert(res.message || res.error);
            }
        });
    }

    // ============================================================================
    // Recording Controls
    // ============================================================================

    function toggleRecording() {
        if (!isSpeechSupported() || !recognition) return;
        
        if (!state.isRecording) {
            try {
                recognition.start();
                state.isRecording = true;
                state.inSession = true;
                addClass('mic-btn', 'bg-red-500');
                updateMicNav();
                setText('live-text', 'Starting engine...');
            } catch (e) { 
                console.error('Failed to start recording:', e);
            }
        } else {
            recognition.stop();
            state.isRecording = false;
            removeClass('mic-btn', 'bg-red-500');
            setText('live-text', 'Tap mic to resume listening...');
        }
    }

    function leaveSession() {
        state.inSession = false;
        state.isRecording = false;
        state.recordingStartTime = null;
        
        if (recognition) {
            recognition.stop();
        }
        
        updateMicNav();
        setText('live-text', 'Session ended.');
        
        var micBtn = $('mic-btn');
        if (micBtn) {
            removeClass(micBtn, 'bg-red-500');
            addClass(micBtn, 'bg-green-500');
        }
    }

    function updateMicNav() {
        var micBtn = $('mic-btn');
        var btnPin = $('btn-pin');
        var btnLeave = $('btn-leave');
        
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
        
        var ripple = $('mic-ripple');
        if (ripple) {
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

    function handleAnalyzeTranscript() {
        var fullText = state.transcriptions.map(function(t) { return t.text; }).join('. ');
        if (!fullText) return alert('Nothing to analyze yet!');
        
        if (state.notesCount >= state.notesLimit) {
            return alert('You have reached the limit of ' + state.notesLimit + ' notes. Delete a note first to analyze.');
        }
        
        var analyzeBtn = document.querySelector('[onclick="analyzeTranscript()"]');
        if (analyzeBtn) {
            analyzeBtn.innerHTML = '<svg class="w-6 h-6 animate-spin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" fill="none" stroke-dasharray="31.4" stroke-linecap="round"/></svg>';
        }
        
        analyzeTranscriptApi(fullText).then(function(res) {
            if (analyzeBtn) {
                analyzeBtn.innerHTML = '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
            }
            
            if (res && res.note) {
                state.notes.unshift(res.note);
                state.notesCount = res.noteCount || (state.notesCount + 1);
                state.notesLimit = res.noteLimit || state.notesLimit;
                renderNotesList();
                
                if (res.deck) {
                    loadData();
                }
                
                switchTab('notes');
                updateUsageDisplay();
                
                var message = 'Session analyzed and saved to notes!';
                if (res.flashcardCount > 0) {
                    message += ' ' + res.flashcardCount + ' flashcards were also created.';
                }
                alert(message);
            } else if (res && res.error) {
                alert(res.message || res.error);
            }
        }).catch(function() {
            if (analyzeBtn) {
                analyzeBtn.innerHTML = '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
            }
            alert('Analysis failed. Please try again.');
        });
    }

    // ============================================================================
    // Tab Navigation
    // ============================================================================

    function switchTab(tabId) {
        state.currentTab = tabId;
        
        var headerLogo = $('header-logo');
        var headerSearch = $('header-search');
        var headerBack = $('header-back');
        var profileBtn = $('btn-profile-trigger');
        var centralNav = $('central-nav');
        var searchBar = $('search-bar-container');
        var searchInput = $('search-input');
        var mainFooter = $('main-footer');
        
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
            // Notes/Flash tab: show search icon
            removeClass(headerSearch, 'hidden');
        } else if (tabId === 'profile') {
            // Profile: show back arrow
            removeClass(headerBack, 'hidden');
        } else if (tabId === 'editor') {
            // Editor: show back arrow to return to notes, hide footer
            removeClass(headerBack, 'hidden');
            addClass(mainFooter, 'opacity-0', 'pointer-events-none');
        }
        
        var isProfile = tabId === 'profile';
        if (isProfile) {
            addClass(profileBtn, 'hidden');
            addClass(centralNav, 'opacity-50', 'pointer-events-none');
        } else {
            removeClass(profileBtn, 'hidden');
            removeClass(centralNav, 'opacity-50', 'pointer-events-none');
        }
        
        var panes = {
            live: 'tab-content-live',
            notes: 'tab-content-notes',
            flash: 'tab-content-flash',
            profile: 'tab-content-profile',
            editor: 'note-editor-view'
        };
        
        Object.keys(panes).forEach(function(p) {
            var el = $(panes[p]);
            if (!el) return;
            
            var active = p === tabId;
            
            if (active) {
                addClass(el, 'opacity-100', 'translate-y-0');
                removeClass(el, 'opacity-0', 'translate-y-8', 'pointer-events-none');
            } else {
                removeClass(el, 'opacity-100', 'translate-y-0');
                addClass(el, 'opacity-0', 'translate-y-8', 'pointer-events-none');
            }
            
            var btn = $('btn-' + p);
            if (btn) {
                if (active) {
                    addClass(btn, 'active-tab');
                } else {
                    removeClass(btn, 'active-tab');
                }
            }
        });
        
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
            var bar = $('search-bar-container');
            var input = $('search-input');
            bar.classList.toggle('hidden');
            if (!bar.classList.contains('hidden') && input) {
                input.focus();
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
        var list = $('notes-list');
        if (!list) return;
        
        list.innerHTML = '';
        
        var header = document.createElement('div');
        header.className = 'flex items-center justify-between mb-4 px-2';
        header.innerHTML = 
            '<span class="text-xs font-bold text-[var(--text-dim)] uppercase tracking-wider">' + state.notesCount + '/' + state.notesLimit + ' Notes</span>' +
            '<button onclick="window.NOS.createNewNote()" class="px-4 py-2 text-xs font-bold rounded-full bg-sky-500 text-white active:scale-95 transition-all ' + (state.notesCount >= state.notesLimit ? 'opacity-50 cursor-not-allowed' : '') + '">' +
                '+ New Note' +
            '</button>';
        list.appendChild(header);
        
        state.notes.forEach(function(note, idx) {
            var tempDiv = document.createElement('div');
            tempDiv.innerHTML = note.content;
            var text = tempDiv.textContent || tempDiv.innerText || '';
            var preview = text.substring(0, 60) + (text.length > 60 ? '...' : '');
            
            var el = document.createElement('div');
            el.className = 'note-item themed-card p-6 rounded-3xl transition-all cursor-pointer relative group';
            el.innerHTML = 
                '<div onclick="window.NOS.openNoteEditor(' + idx + ')" class="active:scale-[0.98]">' +
                    '<h4 class="text-sky-400 text-[10px] font-bold uppercase mb-2 tracking-widest pr-8">' + escapeHtml(note.title) + '</h4>' +
                    '<p class="text-sm opacity-80">' + preview + '</p>' +
                '</div>' +
                '<button onclick="event.stopPropagation(); window.NOS.deleteNote(' + idx + ')" ' +
                    'class="absolute top-4 right-4 w-8 h-8 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center opacity-0 group-hover:opacity-100 md:opacity-100 transition-opacity active:scale-90">' +
                    '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">' +
                        '<path stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>' +
                    '</svg>' +
                '</button>';
            list.appendChild(el);
        });
        
        if (state.notes.length === 0) {
            var empty = document.createElement('div');
            empty.className = 'text-center py-12 opacity-60';
            empty.innerHTML = 
                '<svg class="w-16 h-16 mx-auto mb-4 text-[var(--text-dim)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">' +
                    '<path stroke-width="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>' +
                '</svg>' +
                '<p class="text-sm">No notes yet</p>' +
                '<p class="text-xs mt-2">Create a new note or analyze a transcript</p>';
            list.appendChild(empty);
        }
    }

    function createNewNote() {
        if (state.notesCount >= state.notesLimit) {
            return alert('You\'ve reached the limit of ' + state.notesLimit + ' notes. Delete a note first.');
        }
        
        var title = 'New Note - ' + new Date().toLocaleDateString();
        var content = '<h1>' + title + '</h1><p>Start typing here...</p>';
        
        createNote(title, content).then(function(res) {
            if (res && res.note) {
                state.notes.unshift(res.note);
                state.notesCount = res.count || (state.notesCount + 1);
                renderNotesList();
                updateUsageDisplay();
                openNoteEditor(0);
            } else if (res && res.error) {
                alert(res.message || res.error);
            }
        });
    }

    function handleDeleteNote(idx) {
        var note = state.notes[idx];
        if (!note) return;
        
        if (!confirm('Delete "' + note.title + '"? This cannot be undone.')) return;
        
        deleteNoteApi(note.id).then(function(res) {
            if (res && res.success) {
                state.notes.splice(idx, 1);
                state.notesCount = res.count || (state.notesCount - 1);
                state.activeNoteIndex = -1;
                renderNotesList();
                updateUsageDisplay();
                
                setHtml('editor-content', '');
                setHtml('editor-content-desktop', '');
            } else if (res && res.error) {
                alert(res.message || res.error);
            }
        });
    }

    function openNoteEditor(idx) {
        state.activeNoteIndex = idx;
        var note = state.notes[idx];
        
        setHtml('editor-content', note.content);
        setHtml('editor-content-desktop', note.content);
        
        if (window.innerWidth < 768) {
            switchTab('editor');
        } else {
            document.querySelectorAll('.note-item').forEach(function(el, i) {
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
        var editorDesktop = $('editor-content-desktop');
        var content = editorDesktop ? editorDesktop.innerHTML : '';
        saveNoteInternal(state.activeNoteIndex, content);
    }

    function saveAndCloseNote() {
        if (state.activeNoteIndex !== -1) {
            var editor = $('editor-content');
            var content = editor ? editor.innerHTML : '';
            saveNoteInternal(state.activeNoteIndex, content);
        }
        switchTab('notes');
    }

    function saveNoteInternal(idx, content) {
        var doc = document.createElement('div');
        doc.innerHTML = content;
        var h1 = doc.querySelector('h1');
        var title = h1 ? h1.textContent : state.notes[idx].title;
        var noteId = state.notes[idx].id;
        
        updateNoteApi(noteId, title, content).then(function(res) {
            if (res) {
                state.notes[idx] = res;
                renderNotesList();
            }
        });
    }

    function handleSearch(val) {
        var term = val.toLowerCase();
        var items = document.querySelectorAll('.note-item');
        items.forEach(function(item) {
            var text = item.innerText.toLowerCase();
            item.style.display = text.indexOf(term) !== -1 ? 'block' : 'none';
        });
    }

    // ============================================================================
    // Rich Text Editor
    // ============================================================================

    function toggleTypeMenu() {
        var menu = $('typography-menu');
        if (menu) menu.classList.toggle('hidden');
    }

    function closeTypeMenu() {
        hide('typography-menu');
    }

    function execCmd(cmd, val) {
        document.execCommand(cmd, false, val || null);
        var editor = $('editor-content');
        if (editor) editor.focus();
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
        var selection = window.getSelection();
        if (selection.rangeCount > 0) {
            var node = selection.anchorNode;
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
        var id = 'chk-' + Date.now();
        var html = '<div><input type="checkbox" id="' + id + '"> <label for="' + id + '">&nbsp;</label></div>';
        document.execCommand('insertHTML', false, html);
    }

    function insertTable() {
        var html = '<table class="w-full border-collapse my-2 border border-white/20">' +
            '<tr><td class="border border-white/20 p-2">Cell 1</td><td class="border border-white/20 p-2">Cell 2</td></tr>' +
            '<tr><td class="border border-white/20 p-2">Cell 3</td><td class="border border-white/20 p-2">Cell 4</td></tr>' +
            '</table><p><br></p>';
        document.execCommand('insertHTML', false, html);
    }

    // ============================================================================
    // Flashcards
    // ============================================================================

    function renderDecksList() {
        var list = $('flash-list');
        if (!list) return;
        
        list.innerHTML = '';
        
        if (state.flashcardDecks.length === 0) {
            var empty = document.createElement('div');
            empty.className = 'text-center py-12 opacity-60';
            empty.innerHTML = 
                '<svg class="w-16 h-16 mx-auto mb-4 text-[var(--text-dim)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">' +
                    '<path stroke-width="1.5" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5S19.832 5.477 21 6.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>' +
                '</svg>' +
                '<p class="text-sm">No flashcard decks yet</p>' +
                '<p class="text-xs mt-2">Analyze a transcript to generate flashcards</p>';
            list.appendChild(empty);
            return;
        }
        
        state.flashcardDecks.forEach(function(deck, idx) {
            var el = document.createElement('div');
            el.className = 'themed-card p-5 rounded-[2.5rem] flex items-center justify-between relative group';
            el.innerHTML = 
                '<div onclick="window.NOS.openDeck(' + idx + ')" class="flex items-center gap-4 flex-1 cursor-pointer">' +
                    '<div class="w-12 h-12 rounded-2xl bg-sky-500/10 flex items-center justify-center text-sky-400">' +
                        '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">' +
                            '<path stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5S19.832 5.477 21 6.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>' +
                        '</svg>' +
                    '</div>' +
                    '<div>' +
                        '<h3 class="font-bold text-sm">' + escapeHtml(deck.name) + '</h3>' +
                        '<span class="text-[10px] font-bold opacity-50">' + (deck.flashcards ? deck.flashcards.length : 0) + ' CARDS</span>' +
                    '</div>' +
                '</div>' +
                '<button onclick="event.stopPropagation(); window.NOS.deleteDeck(' + idx + ')" ' +
                    'class="w-8 h-8 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center opacity-0 group-hover:opacity-100 md:opacity-100 transition-opacity active:scale-90">' +
                    '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">' +
                        '<path stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>' +
                    '</svg>' +
                '</button>';
            list.appendChild(el);
        });
    }

    function openDeck(idx) {
        state.activeDeckIndex = idx;
        state.activeDeck = state.flashcardDecks[idx];
        state.currentCardIndex = 0;
        hide('flash-list');
        show('flash-player');
        updateCard();
    }

    function handleDeleteDeck(idx) {
        var deck = state.flashcardDecks[idx];
        if (!deck) return;
        
        var cardCount = deck.flashcards ? deck.flashcards.length : 0;
        if (!confirm('Delete "' + deck.name + '"? This will remove all ' + cardCount + ' flashcards.')) return;
        
        deleteFlashcardDeckApi(deck.id).then(function(res) {
            if (res && res.success) {
                state.flashcardDecks.splice(idx, 1);
                renderDecksList();
                updateUsageDisplay();
            } else if (res && res.error) {
                alert(res.message || res.error);
            }
        });
    }

    function updateCard() {
        if (!state.activeDeck || !state.activeDeck.flashcards) return;
        
        var card = state.activeDeck.flashcards[state.currentCardIndex];
        if (!card) return;
        
        removeClass('flash-card-el', 'flipped');
        setText('card-q', card.question);
        setText('card-a', card.answer);
        setText('card-count', (state.currentCardIndex + 1) + ' / ' + state.activeDeck.flashcards.length);
        
        var pct = ((state.currentCardIndex + 1) / state.activeDeck.flashcards.length) * 100;
        var progressEl = $('flash-progress');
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
        var card = $('flash-card-el');
        if (card) {
            toggle(card, 'flipped');
        }
    }

    /**
     * Initialize swipe gestures for flashcards (ES5 compatible)
     */
    function initSwipeGestures() {
        var container = $('card-swipe-container');
        if (!container) return;
        
        var startX = 0;
        var startY = 0;
        var currentX = 0;
        var isDragging = false;
        var isFlipping = false;
        
        var card = $('flash-card-el');
        var SWIPE_THRESHOLD = 80;
        var VERTICAL_THRESHOLD = 50;
        
        // Touch events
        container.addEventListener('touchstart', handleTouchStart, false);
        container.addEventListener('touchmove', handleTouchMove, false);
        container.addEventListener('touchend', handleTouchEnd, false);
        
        // Mouse events
        container.addEventListener('mousedown', handleMouseDown, false);
        document.addEventListener('mousemove', handleMouseMove, false);
        document.addEventListener('mouseup', handleMouseUp, false);
        
        function handleTouchStart(e) {
            if (!state.activeDeck) return;
            var touch = e.touches[0];
            startX = touch.clientX;
            startY = touch.clientY;
            isDragging = true;
            isFlipping = false;
            addClass(container, 'swiping');
        }
        
        function handleTouchMove(e) {
            if (!isDragging || !state.activeDeck) return;
            
            var touch = e.touches[0];
            var deltaX = touch.clientX - startX;
            var deltaY = Math.abs(touch.clientY - startY);
            
            if (deltaY > VERTICAL_THRESHOLD && Math.abs(deltaX) < VERTICAL_THRESHOLD) {
                return;
            }
            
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
                    swipeCard('right', handlePrevCard);
                } else {
                    swipeCard('left', handleNextCard);
                }
            } else if (Math.abs(currentX) < 10 && !isFlipping) {
                isFlipping = true;
                flipCard();
            } else {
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
            var deltaX = e.clientX - startX;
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
            var rotation = deltaX * 0.05;
            var opacity = 1 - Math.abs(deltaX) / 300;
            card.style.transform = 'translateX(' + deltaX + 'px) rotate(' + rotation + 'deg)';
            card.style.opacity = Math.max(0.5, opacity);
        }
        
        function swipeCard(direction, callback) {
            if (!card) return;
            
            if (direction === 'right' && state.currentCardIndex <= 0) {
                resetCardPosition();
                return;
            }
            if (direction === 'left' && state.currentCardIndex >= state.activeDeck.flashcards.length - 1) {
                resetCardPosition();
                return;
            }
            
            addClass(card, 'swipe-' + direction);
            
            setTimeout(function() {
                callback();
                
                removeClass(card, 'swipe-' + direction);
                removeClass(card, 'flipped');
                card.style.transform = '';
                card.style.opacity = '';
                
                card.style.transform = direction === 'left' ? 'translateX(50px)' : 'translateX(-50px)';
                card.style.opacity = '0';
                
                setTimeout(function() {
                    addClass(card, 'swipe-reset');
                    card.style.transform = '';
                    card.style.opacity = '';
                    
                    setTimeout(function() {
                        removeClass(card, 'swipe-reset');
                    }, 200);
                }, 10);
            }, 250);
        }
        
        function resetCardPosition() {
            if (!card) return;
            addClass(card, 'swipe-reset');
            card.style.transform = '';
            card.style.opacity = '';
            
            setTimeout(function() {
                removeClass(card, 'swipe-reset');
            }, 200);
        }
    }

    // ============================================================================
    // Theme & Settings
    // ============================================================================

    function toggleTheme() {
        var isLight = document.body.classList.toggle('light-theme');
        var thumb = $('theme-slider-thumb');
        var track = $('theme-slider-track');
        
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
        
        var notesHtml = state.notes.map(function(n) {
            return '<div class="note"><h1>' + escapeHtml(n.title) + '</h1>' + n.content + '</div>';
        }).join('\n');
        
        var html = 
            '<html>' +
            '<head>' +
                '<title>Notes Export</title>' +
                '<style>' +
                    'body { font-family: Inter, Arial, sans-serif; padding: 24px; }' +
                    'h1 { font-size: 24px; margin-bottom: 8px; }' +
                    'h2 { font-size: 18px; margin-top: 24px; }' +
                    '.note { page-break-after: always; }' +
                '</style>' +
            '</head>' +
            '<body>' + notesHtml + '</body>' +
            '</html>';
        
        var win = window.open('', '_blank');
        if (!win) return alert('Popup blocked. Please allow popups to export PDF.');
        win.document.write(html);
        win.document.close();
        win.focus();
        win.print();
    }

    function exportAnkiFlashcards() {
        if (!state.flashcardDecks.length) return alert('No flashcards to export.');
        
        var rows = ['deck\tfront\tback'];
        state.flashcardDecks.forEach(function(deck) {
            (deck.flashcards || []).forEach(function(card) {
                var deckName = String(deck.name || 'Deck').replace(/\t/g, ' ');
                var front = String(card.question || '').replace(/\t/g, ' ');
                var back = String(card.answer || '').replace(/\t/g, ' ');
                rows.push(deckName + '\t' + front + '\t' + back);
            });
        });
        
        var blob = new Blob([rows.join('\n')], { type: 'text/tab-separated-values' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'anki_flashcards.tsv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }

    // ============================================================================
    // Unsupported Browser Message
    // ============================================================================

    function showUnsupportedBrowser() {
        document.body.innerHTML = 
            '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;text-align:center;padding:20px;font-family:Arial,sans-serif;">' +
                '<h1 style="color:#ef4444;margin-bottom:16px;">Browser Not Supported</h1>' +
                '<p style="color:#666;max-width:400px;margin-bottom:24px;">' +
                    'NoS requires a modern browser with JavaScript ES6 support. ' +
                    'Please upgrade to the latest version of Chrome, Firefox, Safari, or Edge.' +
                '</p>' +
                '<a href="https://browsehappy.com/" style="color:#38bdf8;text-decoration:underline;">Update your browser</a>' +
            '</div>';
    }

    // ============================================================================
    // Public API (exposed to window for onclick handlers)
    // ============================================================================

    window.NOS = {
        // Tab navigation
        switchTab: switchTab,
        openProfileTab: openProfileTab,
        handleLeftClick: handleLeftClick,
        handleEditorReturn: handleEditorReturn,
        
        // Recording
        toggleRecording: toggleRecording,
        leaveSession: leaveSession,
        
        // Analysis & Transcripts
        analyzeTranscript: handleAnalyzeTranscript,
        pinLatestTranscript: pinLatestTranscript,
        pinTranscriptById: pinTranscriptById,
        
        // Notes
        createNewNote: createNewNote,
        openNoteEditor: openNoteEditor,
        deleteNote: handleDeleteNote,
        saveActiveNote: saveActiveNote,
        saveAndCloseNote: saveAndCloseNote,
        handleSearch: handleSearch,
        
        // Flashcards
        openDeck: openDeck,
        deleteDeck: handleDeleteDeck,
        nextCard: handleNextCard,
        prevCard: handlePrevCard,
        resetDeck: handleResetDeck,
        
        // Editor
        toggleTypeMenu: toggleTypeMenu,
        closeTypeMenu: closeTypeMenu,
        formatDoc: formatDoc,
        formatBlock: formatBlock,
        formatQuote: formatQuote,
        formatDashedList: formatDashedList,
        insertChecklist: insertChecklist,
        insertTable: insertTable,
        
        // Settings
        toggleTheme: toggleTheme,
        resetDevice: resetDevice,
        exportNotesPdf: exportNotesPdf,
        exportAnkiFlashcards: exportAnkiFlashcards
    };

    // Also expose with original function names for existing onclick handlers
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
    window.toggleTypeMenu = toggleTypeMenu;
    window.closeTypeMenu = closeTypeMenu;
    window.formatDoc = formatDoc;
    window.formatBlock = formatBlock;
    window.formatQuote = formatQuote;
    window.formatDashedList = formatDashedList;
    window.insertChecklist = insertChecklist;
    window.insertTable = insertTable;
    window.toggleTheme = toggleTheme;
    window.resetDevice = resetDevice;
    window.exportNotesPdf = exportNotesPdf;
    window.exportAnkiFlashcards = exportAnkiFlashcards;
    window.flipCard = flipCard;

    // ============================================================================
    // Bootstrap
    // ============================================================================

    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            initSystem().catch(function(e) {
                console.error('Failed to initialize (legacy):', e);
            });
        });
    } else {
        initSystem().catch(function(e) {
            console.error('Failed to initialize (legacy):', e);
        });
    }

})(window, document);
