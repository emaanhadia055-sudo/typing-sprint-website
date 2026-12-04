
        /* -------------------------------------------------------------------
           0. THEME MANAGEMENT (CREAM PASTEL MODE VS. CUSTOM DARK MODE)
        ------------------------------------------------------------------- */
        const THEME_STORAGE_KEY = 'typesprint_theme_v1';

        function applyTheme(theme) {
            const root = document.documentElement;
            const moonIcon = document.getElementById('theme-icon-moon');
            const sunIcon = document.getElementById('theme-icon-sun');
            const desktopLabel = document.getElementById('theme-toggle-label');
            const mobileLabel = document.getElementById('mobile-theme-label');

            if (theme === 'dark') {
                root.setAttribute('data-theme', 'dark');
                if (moonIcon) moonIcon.classList.add('hidden');
                if (sunIcon) sunIcon.classList.remove('hidden');
                if (desktopLabel) desktopLabel.textContent = 'Cream Mode';
                if (mobileLabel) mobileLabel.textContent = 'Switch to Cream Mode';
            } else {
                root.removeAttribute('data-theme');
                if (moonIcon) moonIcon.classList.remove('hidden');
                if (sunIcon) sunIcon.classList.add('hidden');
                if (desktopLabel) desktopLabel.textContent = 'Dark Mode';
                if (mobileLabel) mobileLabel.textContent = 'Switch to Dark Mode';
            }
        }

        function toggleTheme() {
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            const nextTheme = isDark ? 'cream' : 'dark';
            localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
            applyTheme(nextTheme);
        }

        function initTheme() {
            const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || 'cream';
            applyTheme(savedTheme);
        }

        /* -------------------------------------------------------------------
           1. SPA NAVIGATION & MOBILE MENU MANAGEMENT
        ------------------------------------------------------------------- */
        let currentView = 'home';

        function navigateTo(viewId) {
            const pageFiles = {
                home: 'index.html',
                about: 'about.html',
                practice: 'practice.html',
                tips: 'tips.html',
                leaderboard: 'leaderboard.html',
                contact: 'contact.html'
            };
            if (pageFiles[viewId]) window.location.href = pageFiles[viewId];
        }

        function toggleMobileMenu() {
            const menu = document.getElementById('mobile-menu');
            const hamburger = document.getElementById('hamburger-icon');
            const closeIcon = document.getElementById('close-icon');
            menu.classList.toggle('hidden');
            hamburger.classList.toggle('hidden');
            closeIcon.classList.toggle('hidden');
        }

        /* -------------------------------------------------------------------
           2. CURATED PRACTICE PASSAGES
        ------------------------------------------------------------------- */
        const PASSAGE_BANK = {
            quotes: [
                "Simplicity is about subtracting the obvious and adding the meaningful. Focus on steady rhythm and your fingers will naturally find their flow.",
                "We are what we repeatedly do. Excellence, then, is not an act, but a calm and deliberate habit practiced one keystroke at a time.",
                "The secret of getting ahead is getting started. Keep your eyes on the horizon, breathe evenly, and let accuracy lead the way to speed.",
                "In the middle of difficulty lies opportunity. A quiet mind and relaxed hands turn complex thoughts into effortless words on the page."
            ],
            words: [
                "calm focus river morning forest window paper gentle breeze light steady rhythm clarity balance simple motion smooth pattern bridge garden",
                "create design build learn share write think solve craft explore quiet cloud stone ocean valley meadow lantern shadow silver harbor",
                "person system number group problem course program question work point government company place world state hand part child eye woman"
            ],
            code: [
                "const calculateWpm = (chars, seconds) => Math.round((chars / 5) / (seconds / 60)); function sprint(mode) { return mode.trim(); }",
                "for (let i = 0; i < items.length; i++) { const entry = items[i]; if (entry.accuracy >= 95) { leaderboard.push(entry); } }",
                "const theme = { bg: '#FDFBF7', primary: '#5AB1BB', accent: '#2E6F78' }; export default function App() { return <Main theme={theme} />; }"
            ]
        };

        /* -------------------------------------------------------------------
           3. TYPING PRACTICE ENGINE
        ------------------------------------------------------------------- */
        let selectedDuration = 30;
        let selectedMode = 'quotes';
        let currentPassage = '';
        let typedChars = [];
        let timerInterval = null;
        let timeLeft = 30;
        let isRunning = false;
        let isFinished = false;
        let totalMistakes = 0;
        let consecutiveMistakes = 0;
        let bunnyMistakeTimeout = null;

        const hiddenInput = document.getElementById('typing-hidden-input');
        const passageDisplay = document.getElementById('passage-display');

        /* -------------------------------------------------------------------
           BUNNY COMPANION STATE CONTROLLER
        ------------------------------------------------------------------- */
        function setBunnyState(state, customMessage) {
            const card = document.getElementById('bunny-companion-card');
            const moodPill = document.getElementById('bunny-mood-pill');
            const speechText = document.getElementById('bunny-speech-text');
            if (!card) return;

            card.classList.remove(
                'bunny-state-idle',
                'bunny-state-typing',
                'bunny-state-mistake',
                'bunny-state-win',
                'bunny-state-sad'
            );
            card.classList.add(`bunny-state-${state}`);

            // Toggle SVG facial expressions & paws
            const faces = ['normal', 'mistake', 'win', 'sad'];
            faces.forEach(f => {
                const el = document.getElementById(`bunny-face-${f}`);
                if (el) el.classList.add('hidden');
            });

            const activeFace = state === 'typing' ? 'normal' : (state === 'idle' ? 'normal' : state);
            const activeFaceEl = document.getElementById(`bunny-face-${activeFace}`);
            if (activeFaceEl) activeFaceEl.classList.remove('hidden');

            const pawsNormal = document.getElementById('bunny-paws-normal');
            const pawsWin = document.getElementById('bunny-paws-win');
            if (state === 'win') {
                if (pawsNormal) pawsNormal.classList.add('hidden');
                if (pawsWin) pawsWin.classList.remove('hidden');
            } else {
                if (pawsNormal) pawsNormal.classList.remove('hidden');
                if (pawsWin) pawsWin.classList.add('hidden');
            }

            // Update pill & dialogue text
            const stateConfig = {
                idle: {
                    pill: 'Ready',
                    text: '"Ready when you are! Start typing to begin our sprint!"'
                },
                typing: {
                    pill: 'Cheering',
                    text: '"Keep going! You\'re in a great rhythm!"'
                },
                mistake: {
                    pill: 'Oops!',
                    text: '"Oops! Watch those keys—take a breath and steady your pace!"'
                },
                win: {
                    pill: 'Victory!',
                    text: '"Woohoo! Amazing speed & accuracy! You nailed it!"'
                },
                sad: {
                    pill: 'Aww...',
                    text: '"Aww, don\'t give up! Let\'s take a deep breath and try again!"'
                }
            };

            const cfg = stateConfig[state] || stateConfig.idle;
            if (moodPill) moodPill.textContent = cfg.pill;
            if (speechText) speechText.textContent = customMessage || cfg.text;
        }

        function setDuration(seconds) {
            selectedDuration = seconds;
            updatePracticeControlUI();
            resetPractice(false);
        }

        function setMode(mode) {
            selectedMode = mode;
            updatePracticeControlUI();
            resetPractice(true);
        }

        function updatePracticeControlUI() {
            document.querySelectorAll('.duration-btn').forEach(btn => {
                if (Number(btn.dataset.duration) === selectedDuration) {
                    btn.classList.add('bg-tealsoft-600', 'text-white', 'shadow-sm');
                    btn.classList.remove('text-charcoal-muted', 'hover:text-charcoal');
                } else {
                    btn.classList.remove('bg-tealsoft-600', 'text-white', 'shadow-sm');
                    btn.classList.add('text-charcoal-muted', 'hover:text-charcoal');
                }
            });

            document.querySelectorAll('.mode-btn').forEach(btn => {
                if (btn.dataset.mode === selectedMode) {
                    btn.classList.add('bg-tealsoft-600', 'text-white', 'shadow-sm');
                    btn.classList.remove('text-charcoal-muted', 'hover:text-charcoal');
                } else {
                    btn.classList.remove('bg-tealsoft-600', 'text-white', 'shadow-sm');
                    btn.classList.add('text-charcoal-muted', 'hover:text-charcoal');
                }
            });
        }

        function pickRandomPassage() {
            const list = PASSAGE_BANK[selectedMode] || PASSAGE_BANK.quotes;
            let next = list[Math.floor(Math.random() * list.length)];
            // Avoid repeating exact same passage consecutively if possible
            if (next === currentPassage && list.length > 1) {
                next = list[(list.indexOf(next) + 1) % list.length];
            }
            return next;
        }

        function resetPractice(pickNewText = true) {
            clearInterval(timerInterval);
            clearTimeout(bunnyMistakeTimeout);
            timerInterval = null;
            isRunning = false;
            isFinished = false;
            timeLeft = selectedDuration;
            typedChars = [];
            totalMistakes = 0;
            consecutiveMistakes = 0;

            if (pickNewText || !currentPassage) {
                currentPassage = pickRandomPassage();
            }

            hiddenInput.value = '';
            hiddenInput.disabled = false;

            document.getElementById('metric-time').textContent = `${timeLeft}s`;
            document.getElementById('metric-wpm').textContent = '0';
            document.getElementById('metric-accuracy').textContent = '100%';
            document.getElementById('metric-mistakes').textContent = '0';
            document.getElementById('typing-progress-bar').style.width = '0%';

            const statusBadge = document.getElementById('typing-status-badge');
            statusBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-tealsoft-500"></span> Ready — Start typing to begin`;

            setBunnyState('idle');
            renderPassageCharacters();
            focusTypingInput();
        }

        function renderPassageCharacters() {
            const chars = currentPassage.split('');
            const html = chars.map((char, idx) => {
                let cls = 'char-pending';
                if (idx < typedChars.length) {
                    cls = typedChars[idx] === char ? 'char-correct' : 'char-incorrect';
                } else if (idx === typedChars.length && !isFinished) {
                    cls = 'char-current';
                }
                const displayChar = char === ' ' ? ' ' : escapeHtml(char);
                return `<span class="${cls}">${displayChar}</span>`;
            }).join('');

            passageDisplay.innerHTML = html;
        }

        function focusTypingInput() {
            if (!isFinished && currentView === 'practice') {
                hiddenInput.focus();
            }
        }

        function startTimer() {
            if (isRunning) return;
            isRunning = true;

            const statusBadge = document.getElementById('typing-status-badge');
            statusBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-tealsoft-600 animate-ping"></span> Sprint in progress...`;

            timerInterval = setInterval(() => {
                timeLeft--;
                document.getElementById('metric-time').textContent = `${timeLeft}s`;
                updateLiveMetrics();

                if (timeLeft <= 0) {
                    finishSprint();
                }
            }, 1000);
        }

        function updateLiveMetrics() {
            const elapsedSeconds = Math.max(1, selectedDuration - timeLeft);
            let correctCount = 0;
            for (let i = 0; i < typedChars.length; i++) {
                if (typedChars[i] === currentPassage[i]) {
                    correctCount++;
                }
            }

            // Standard WPM formula: (correct characters / 5) / minutes elapsed
            const wpm = Math.round((correctCount / 5) / (elapsedSeconds / 60));
            const totalAttempted = correctCount + totalMistakes;
            const accuracy = totalAttempted === 0 ? 100 : Math.max(0, Math.round((correctCount / totalAttempted) * 100));
            const progressPct = Math.min(100, Math.round((typedChars.length / currentPassage.length) * 100));

            document.getElementById('metric-wpm').textContent = wpm;
            document.getElementById('metric-accuracy').textContent = `${accuracy}%`;
            document.getElementById('metric-mistakes').textContent = totalMistakes;
            document.getElementById('typing-progress-bar').style.width = `${progressPct}%`;
        }

        // Listen for user input in the typing box
        if (hiddenInput) hiddenInput.addEventListener('input', (e) => {
            if (isFinished) return;

            if (!isRunning && e.target.value.length > 0) {
                startTimer();
                setBunnyState('typing');
            }

            const val = e.target.value;

            // Track newly added characters for mistake counter & bunny reactions
            if (val.length > typedChars.length) {
                const newIdx = val.length - 1;
                if (val[newIdx] !== currentPassage[newIdx]) {
                    totalMistakes++;
                    consecutiveMistakes++;

                    // Trigger brief wince if 2+ consecutive mistakes or accuracy drops below 85%
                    const currentAcc = Math.round(((val.length - totalMistakes) / Math.max(1, val.length)) * 100);
                    if (consecutiveMistakes >= 2 || currentAcc < 85) {
                        setBunnyState('mistake');
                        clearTimeout(bunnyMistakeTimeout);
                        bunnyMistakeTimeout = setTimeout(() => {
                            if (isRunning && !isFinished) {
                                setBunnyState('typing');
                            }
                        }, 1100);
                    }
                } else {
                    consecutiveMistakes = 0;
                    if (!bunnyMistakeTimeout) {
                        setBunnyState('typing');
                    }
                }
            } else if (val.length > 0 && !isFinished) {
                setBunnyState('typing');
            }

            typedChars = val.split('').slice(0, currentPassage.length);
            hiddenInput.value = typedChars.join('');

            renderPassageCharacters();
            updateLiveMetrics();

            // Complete sprint early if user finishes entire passage
            if (typedChars.length >= currentPassage.length) {
                finishSprint();
            }
        });

        // Tab shortcut inside practice arena to quickly load a new passage
        document.addEventListener('keydown', (e) => {
            if (currentView === 'practice' && e.key === 'Tab') {
                const modalOpen = !document.getElementById('results-modal').classList.contains('hidden');
                if (!modalOpen) {
                    e.preventDefault();
                    resetPractice(true);
                }
            }
        });

        function finishSprint() {
            clearInterval(timerInterval);
            clearTimeout(bunnyMistakeTimeout);
            timerInterval = null;
            isRunning = false;
            isFinished = true;
            hiddenInput.disabled = true;

            const statusBadge = document.getElementById('typing-status-badge');
            statusBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-tealsoft-700"></span> Sprint finished`;

            // Final calculations
            const elapsedSeconds = Math.max(1, selectedDuration - timeLeft);
            let correctCount = 0;
            for (let i = 0; i < typedChars.length; i++) {
                if (typedChars[i] === currentPassage[i]) correctCount++;
            }

            const finalWpm = Math.round((correctCount / 5) / (elapsedSeconds / 60));
            const totalAttempted = correctCount + totalMistakes;
            const finalAccuracy = totalAttempted === 0 ? 100 : Math.max(0, Math.round((correctCount / totalAttempted) * 100));

            // Determine Win vs. Fail/Low Score outcome for Bunny Companion
            const isWin = finalAccuracy >= 85 && finalWpm >= 20 && correctCount >= 10;

            const modalBadge = document.getElementById('modal-outcome-badge');
            const modalIcon = document.getElementById('modal-bunny-icon');
            const modalTitle = document.getElementById('modal-outcome-title');
            const modalSubtitle = document.getElementById('modal-outcome-subtitle');

            if (isWin) {
                setBunnyState('win', `"Woohoo! ${finalWpm} WPM at ${finalAccuracy}% accuracy! Amazing job!"`);
                if (modalBadge) modalBadge.textContent = 'Sprint Victory!';
                if (modalIcon) modalIcon.textContent = '🐰🎉';
                if (modalTitle) modalTitle.textContent = 'Awesome Sprint!';
                if (modalSubtitle) modalSubtitle.textContent = 'Mochi is jumping for joy at your speed and accuracy!';
            } else {
                setBunnyState('sad', `"Aww, ${finalAccuracy}% accuracy (${finalWpm} WPM). Don't give up—let's try again!"`);
                if (modalBadge) modalBadge.textContent = 'Keep Practising!';
                if (modalIcon) modalIcon.textContent = '🐰💧';
                if (modalTitle) modalTitle.textContent = 'So Close! Try Again';
                if (modalSubtitle) modalSubtitle.textContent = 'Mochi got a little sad—aim for 85%+ accuracy and 20+ WPM to make Mochi cheer!';
            }

            // Store pending score for saving
            window.lastSprintResult = {
                wpm: finalWpm,
                accuracy: finalAccuracy,
                chars: correctCount,
                duration: selectedDuration,
                mode: selectedMode
            };

            // Populate Results Modal
            document.getElementById('result-wpm').textContent = finalWpm;
            document.getElementById('result-accuracy').textContent = `${finalAccuracy}%`;
            document.getElementById('result-chars').textContent = correctCount;

            // Reset save UI state
            const saveBtn = document.getElementById('save-score-btn');
            const feedbackEl = document.getElementById('save-score-feedback');
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save Score';
            saveBtn.classList.remove('opacity-60', 'cursor-not-allowed');
            feedbackEl.classList.add('hidden');

            document.getElementById('results-modal').classList.remove('hidden');
        }

        function closeResultsModal() {
            document.getElementById('results-modal').classList.add('hidden');
        }

        /* -------------------------------------------------------------------
           4. LEADERBOARD & LOCALSTORAGE PERSISTENCE
        ------------------------------------------------------------------- */
        const STORAGE_KEY = 'typesprint_leaderboard_v1';
        let currentLeaderboardFilter = 'all';

        const DEFAULT_SCORES = [
            { id: 1, name: 'Elena R.', wpm: 88, accuracy: 99, duration: 30, mode: 'quotes', date: 'Nov 15, 2026' },
            { id: 2, name: 'Liam K.', wpm: 76, accuracy: 97, duration: 60, mode: 'words', date: 'Nov 16, 2026' },
            { id: 3, name: 'Sora T.', wpm: 69, accuracy: 98, duration: 15, mode: 'code', date: 'Nov 17, 2026' },
            { id: 4, name: 'Noah M.', wpm: 61, accuracy: 95, duration: 30, mode: 'quotes', date: 'Nov 18, 2026' }
        ];

        function getLeaderboardScores() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY);
                if (!raw) {
                    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SCORES));
                    return [...DEFAULT_SCORES];
                }
                const parsed = JSON.parse(raw);
                return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...DEFAULT_SCORES];
            } catch (err) {
                return [...DEFAULT_SCORES];
            }
        }

        function savePracticeScore() {
            if (!window.lastSprintResult) return;

            const nameInput = document.getElementById('player-name-input');
            const rawName = nameInput.value.trim();
            const playerName = rawName.length > 0 ? rawName : 'Guest Sprinter';

            const today = new Date().toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });

            const newEntry = {
                id: Date.now(),
                name: playerName,
                wpm: window.lastSprintResult.wpm,
                accuracy: window.lastSprintResult.accuracy,
                duration: window.lastSprintResult.duration,
                mode: window.lastSprintResult.mode,
                date: today,
                isUser: true
            };

            const scores = getLeaderboardScores();
            scores.push(newEntry);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));

            // Confirm to user
            const saveBtn = document.getElementById('save-score-btn');
            const feedbackEl = document.getElementById('save-score-feedback');
            saveBtn.disabled = true;
            saveBtn.textContent = 'Saved!';
            saveBtn.classList.add('opacity-60', 'cursor-not-allowed');
            feedbackEl.textContent = `Saved ${newEntry.wpm} WPM for "${playerName}" to the leaderboard!`;
            feedbackEl.classList.remove('hidden');

            updateHomeStats();
        }

        function setLeaderboardFilter(filterVal) {
            currentLeaderboardFilter = filterVal;
            document.querySelectorAll('.lb-filter-btn').forEach(btn => {
                if (btn.dataset.lbFilter === filterVal) {
                    btn.classList.add('bg-tealsoft-600', 'text-white', 'shadow-sm');
                    btn.classList.remove('text-charcoal-muted', 'hover:text-charcoal');
                } else {
                    btn.classList.remove('bg-tealsoft-600', 'text-white', 'shadow-sm');
                    btn.classList.add('text-charcoal-muted', 'hover:text-charcoal');
                }
            });
            renderLeaderboard();
        }

        function renderLeaderboard() {
            const tbody = document.getElementById('leaderboard-tbody');
            const emptyState = document.getElementById('leaderboard-empty');

            let scores = getLeaderboardScores();

            // Apply duration filter
            if (currentLeaderboardFilter !== 'all') {
                scores = scores.filter(s => String(s.duration) === currentLeaderboardFilter);
            }

            // Sort descending by WPM, then by Accuracy
            scores.sort((a, b) => b.wpm - a.wpm || b.accuracy - a.accuracy);

            if (scores.length === 0) {
                tbody.innerHTML = '';
                emptyState.classList.remove('hidden');
                return;
            }

            emptyState.classList.add('hidden');

            tbody.innerHTML = scores.map((entry, idx) => {
                const rank = idx + 1;
                let rankBadge = `<span class="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-cream-200 text-charcoal font-bold text-xs">${rank}</span>`;
                if (rank === 1) {
                    rankBadge = `<span class="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-100 text-amber-800 border border-amber-300 font-extrabold text-xs">1</span>`;
                } else if (rank === 2) {
                    rankBadge = `<span class="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-200 text-slate-700 font-extrabold text-xs">2</span>`;
                } else if (rank === 3) {
                    rankBadge = `<span class="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-orange-100 text-orange-800 font-extrabold text-xs">3</span>`;
                }

                const modeLabel = entry.mode ? entry.mode.charAt(0).toUpperCase() + entry.mode.slice(1) : 'Quotes';

                return `
                    <tr class="hover:bg-tealsoft-50/40 transition-colors">
                        <td class="py-4 px-5">${rankBadge}</td>
                        <td class="py-4 px-5 font-semibold text-charcoal">
                            ${escapeHtml(entry.name)}
                            ${entry.isUser ? '<span class="ml-2 px-2 py-0.5 rounded-full bg-tealsoft-100 text-tealsoft-700 text-[10px] font-bold uppercase">You</span>' : ''}
                        </td>
                        <td class="py-4 px-5 font-display font-extrabold text-tealsoft-600 text-base">${entry.wpm} WPM</td>
                        <td class="py-4 px-5 font-medium text-charcoal">${entry.accuracy}%</td>
                        <td class="py-4 px-5">
                            <span class="px-2.5 py-1 rounded-lg bg-cream-100 border border-cream-200 text-xs font-medium text-charcoal-muted">
                                ${entry.duration}s • ${modeLabel}
                            </span>
                        </td>
                        <td class="py-4 px-5 text-xs text-charcoal-muted">${escapeHtml(entry.date)}</td>
                    </tr>
                `;
            }).join('');
        }

        function openClearModal() {
            document.getElementById('clear-confirm-modal').classList.remove('hidden');
        }

        function closeClearModal() {
            document.getElementById('clear-confirm-modal').classList.add('hidden');
        }

        function confirmClearScores() {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SCORES));
            closeClearModal();
            renderLeaderboard();
            updateHomeStats();
        }

        function updateHomeStats() {
            const scores = getLeaderboardScores();
            const bestWpm = scores.reduce((max, s) => Math.max(max, s.wpm), 0);
            const wpmEl = document.getElementById('home-best-wpm');
            const runsEl = document.getElementById('home-total-runs');
            if (wpmEl) wpmEl.textContent = `${bestWpm} WPM`;
            if (runsEl) runsEl.textContent = `${scores.length} Scores`;
        }

        /* -------------------------------------------------------------------
           5. TYPING TIPS FAQ ACCORDION
        ------------------------------------------------------------------- */
        function toggleFaq(buttonEl) {
            const item = buttonEl.closest('.faq-item');
            const wasOpen = item.classList.contains('open');

            // Close all items for clean single-open accordion feel
            document.querySelectorAll('.faq-item').forEach(el => el.classList.remove('open'));

            if (!wasOpen) {
                item.classList.add('open');
            }
        }

        /* -------------------------------------------------------------------
           6. CONTACT FORM & CLIENT-SIDE VALIDATION
        ------------------------------------------------------------------- */
        let selectedRating = 0;

        function setRating(stars) {
            selectedRating = stars;
            const labels = ['', 'Needs Work', 'Fair', 'Good', 'Great', 'Calm & Awesome'];
            document.getElementById('rating-label').textContent = labels[stars];

            document.querySelectorAll('.star-btn').forEach(btn => {
                const starVal = Number(btn.dataset.star);
                if (starVal <= stars) {
                    btn.classList.add('text-amber-400');
                    btn.classList.remove('text-cream-300');
                } else {
                    btn.classList.remove('text-amber-400');
                    btn.classList.add('text-cream-300');
                }
            });

            clearFieldError('error-rating');
        }

        function updateCharCounter() {
            const msg = document.getElementById('contact-message').value.trim();
            const counter = document.getElementById('message-char-count');
            counter.textContent = `${msg.length} / 15 min chars`;
            if (msg.length >= 15) {
                counter.classList.add('text-tealsoft-600', 'font-semibold');
            } else {
                counter.classList.remove('text-tealsoft-600', 'font-semibold');
            }
        }

        function showFieldError(errorId, inputId, message) {
            const errorEl = document.getElementById(errorId);
            errorEl.textContent = message;
            errorEl.classList.remove('hidden');

            if (inputId) {
                const inputEl = document.getElementById(inputId);
                inputEl.classList.add('border-red-400', 'bg-red-50/40');
                inputEl.classList.remove('border-cream-300');
            }
        }

        function clearFieldError(errorId, inputId) {
            const errorEl = document.getElementById(errorId);
            errorEl.classList.add('hidden');

            if (inputId) {
                const inputEl = document.getElementById(inputId);
                inputEl.classList.remove('border-red-400', 'bg-red-50/40');
                inputEl.classList.add('border-cream-300');
            }
        }

        function handleContactSubmit(event) {
            event.preventDefault();

            const nameVal = document.getElementById('contact-name').value.trim();
            const emailVal = document.getElementById('contact-email').value.trim();
            const categoryVal = document.getElementById('contact-category').value;
            const messageVal = document.getElementById('contact-message').value.trim();

            let isValid = true;

            // Validate Name
            if (nameVal.length < 2) {
                showFieldError('error-name', 'contact-name', 'Please enter your name (at least 2 characters).');
                isValid = false;
            } else {
                clearFieldError('error-name', 'contact-name');
            }

            // Validate Email
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(emailVal)) {
                showFieldError('error-email', 'contact-email', 'Please enter a valid email address.');
                isValid = false;
            } else {
                clearFieldError('error-email', 'contact-email');
            }

            // Validate Category
            if (!categoryVal) {
                showFieldError('error-category', 'contact-category', 'Please select a feedback category.');
                isValid = false;
            } else {
                clearFieldError('error-category', 'contact-category');
            }

            // Validate Rating
            if (selectedRating < 1 || selectedRating > 5) {
                showFieldError('error-rating', null, 'Please select a star rating from 1 to 5.');
                isValid = false;
            } else {
                clearFieldError('error-rating', null);
            }

            // Validate Message
            if (messageVal.length < 15) {
                showFieldError('error-message', 'contact-message', 'Please write at least 15 characters in your message.');
                isValid = false;
            } else {
                clearFieldError('error-message', 'contact-message');
            }

            if (!isValid) return;

            // Show Success Confirmation State
            document.getElementById('contact-form').classList.add('hidden');
            const successBox = document.getElementById('contact-success-state');
            document.getElementById('contact-success-summary').textContent =
                `Thank you, ${nameVal}! Your ${categoryVal.toLowerCase()} (${selectedRating}/5 stars) has been logged, and we'll follow up at ${emailVal} if needed.`;
            successBox.classList.remove('hidden');
        }

        function resetContactForm() {
            document.getElementById('contact-form').reset();
            setRating(0);
            document.getElementById('rating-label').textContent = 'Select';
            updateCharCounter();
            document.getElementById('contact-success-state').classList.add('hidden');
            document.getElementById('contact-form').classList.remove('hidden');
        }

        /* -------------------------------------------------------------------
           7. UTILITY & INITIALIZATION
        ------------------------------------------------------------------- */
        function escapeHtml(str) {
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        }

        window.addEventListener('DOMContentLoaded', () => {
            initTheme();
            const page = document.body.dataset.page;
            currentView = page;
            document.querySelectorAll('.nav-link, .mobile-nav-link').forEach(link => {
                if (link.dataset.nav === page) {
                    if (link.classList.contains('nav-link')) {
                        link.classList.add('bg-tealsoft-100', 'text-tealsoft-700');
                        link.classList.remove('text-charcoal-muted', 'hover:bg-cream-100', 'hover:text-charcoal');
                    } else {
                        link.classList.add('bg-tealsoft-600', 'text-white');
                        link.classList.remove('text-charcoal', 'hover:bg-cream-200');
                    }
                }
            });
            if (page === 'practice') {
                updatePracticeControlUI();
                resetPractice(true);
            }
            if (page === 'leaderboard') setLeaderboardFilter('all');
            if (page === 'home') updateHomeStats();
        });
    