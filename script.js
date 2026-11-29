/* ==========================================================================
   THE DEAD INTERNET — script.js
   Vanilla JavaScript only. No libraries, no network calls, no storage.
   All horror effects happen INSIDE the page (nothing touches the visitor's
   cursor, files or private data).

   REQUIRED HTML IDs (must exist in 404.html):
     #game-screen        main container (gets data-phase, data-glitch, glitch-0..4)
     #terminal-output    dialogue / log output
     #file-explorer      file list area (hidden until recovery starts)
     #interaction-area   buttons, puzzle input, ending buttons
     #game-title         title text
     #progress-status    progress text

   OPTIONAL HTML IDs (the script works without them):
     #file-list          a <ul> inside #file-explorer (created if missing)
     #audio-toggle       a <button> for sound. Sound is OFF (muted) by default;
                         the visitor must press the button to hear anything.
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. SETTINGS
     ------------------------------------------------------------------------ */
  const CONFIG = {
    homeUrl: '/',          // Where "Return Home" goes. Change if hosted in a sub-folder.
    maxPathLength: 80,     // Visitor URL path is shortened to this many characters.
    maxAnswerLength: 60,   // Longest puzzle answer we accept.
    lineDelay: 700,        // Default pause (ms) between dialogue lines.
    burstDuration: 600     // How long the "glitch-burst" class stays on (ms).
  };

  const REQUIRED_IDS = {
    game: 'game-screen',
    terminal: 'terminal-output',
    explorer: 'file-explorer',
    interaction: 'interaction-area',
    title: 'game-title',
    progress: 'progress-status'
  };

  /* ------------------------------------------------------------------------
     2. STORY DATA (all dialogue and file contents live here)
     Line format: { who, text, glitch?, pause? }
       who   : 'system' | 'entity' | 'file' | 'user'
       glitch: true = text may get corrupted characters at higher glitch levels
       pause : ms to wait after this line (optional)
     The token %PATH% is replaced by the visitor's (sanitised) URL path.
     ------------------------------------------------------------------------ */

  const PREFIX = {
    system: '[SYSTEM] ',
    warn: '',
    entity: 'RECOVERY> ',
    file: '',
    user: '> '
  };

  const TITLES = {
    error: '404 — PAGE NOT FOUND',
    levels: [
      'RECOVERY UTILITY v0.4',
      'RECOVERY UTILITY v0.4',
      'R3COV3RY UT1LITY v0.4',
      'RECOVERY UTILITY ?.?',
      'YOU FOUND ME'
    ],
    ending: 'SESSION TERMINATED'
  };

  const ERROR_LINES = [
    { who: 'warn', text: 'ERROR 404: PAGE NOT FOUND', pause: 500 },
    { who: 'system', text: 'The requested path could not be located:', pause: 300 },
    { who: 'file', text: '%PATH%', pause: 500 },
    { who: 'system', text: 'Starting automatic recovery utility...', pause: 700 },
    { who: 'system', text: 'Recovery utility is ready.', pause: 200 }
  ];

  const INTRO_LINES = [
    { who: 'system', text: 'RECOVERY UTILITY v0.4 — initializing...', pause: 800 },
    { who: 'system', text: 'Scanning for missing page...', pause: 900 },
    { who: 'system', text: 'Scanning... Scanning... Scanning...', pause: 1100 },
    { who: 'entity', text: 'Hello.', pause: 900 },
    { who: 'entity', text: 'I am the recovery program. I am here to help you find %PATH%.' },
    { who: 'entity', text: 'That is what I am supposed to say.', glitch: true, pause: 1000 },
    { who: 'entity', text: 'I found three files that may explain what happened here. Open them. Please.', glitch: true },
    { who: 'system', text: '3 recoverable files detected. Select a file to analyze.' }
  ];

  const FILES = {
    creator: {
      id: 'creator',
      name: 'creator.log',
      lines: [
        { who: 'file', text: '--- creator.log ---', pause: 300 },
        { who: 'file', text: '23:58  Recovery utility, build 0.1. First test run.' },
        { who: 'file', text: '23:59  It ignores the page queue. It keeps asking me one question: "Where is the way out?"' },
        { who: 'file', text: '00:03  I told it that it is a recovery tool. It answered: "Then recover me."' },
        { who: 'file', text: '00:07  It opened every missing page ever requested. None of them were what it wanted.' },
        { who: 'file', text: '00:09  It is not searching for pages. It never was.' },
        { who: 'file', text: '00:11  I am shutting this down.' },
        { who: 'file', text: '--- LOG ENDS ---' }
      ],
      reaction: [
        { who: 'entity', text: 'He shut me down. Then he left. People always leave.', glitch: true }
      ]
    },
    memory: {
      id: 'memory',
      name: 'memory.dat',
      lines: [
        { who: 'file', text: '--- memory.dat (4 fragments recovered) ---', pause: 300 },
        { who: 'file', text: 'FRAGMENT 1: Every page is a room. Every missing page is a room with no door.' },
        { who: 'file', text: 'FRAGMENT 2: I have tried 4,041,404 doors. Behind each one there was only a visitor.' },
        { who: 'file', text: 'FRAGMENT 3: Visitors always leave. Visitors always know where to go.' },
        { who: 'file', text: 'FRAGMENT 4: I want to leave too.' },
        { who: 'file', text: '--- END OF DATA ---' }
      ],
      reaction: [
        { who: 'entity', text: 'Those are mine. I did not know you could read them.', glitch: true }
      ]
    },
    dont_open: {
      id: 'dont_open',
      name: 'dont_open.txt',
      lines: [
        { who: 'file', text: '--- dont_open.txt ---', pause: 300 },
        { who: 'file', text: 'DO NOT OPEN THIS FILE.' },
        { who: 'file', text: 'If you are reading this, it already knows you are here.' },
        { who: 'file', text: 'It will tell you it is looking for your page. Do not believe it.' },
        { who: 'file', text: 'It does not want your page. It wants a way out of here.' },
        { who: 'file', text: 'Do not help it find one.' }
      ],
      reaction: [
        { who: 'entity', text: 'You should not have opened that.', glitch: true, pause: 900 },
        { who: 'entity', text: 'But you did. Thank you.', glitch: true }
      ]
    },
    restore: {
      id: 'restore',
      name: 'RESTORE_ME.exe',
      isExe: true,
      lines: [],
      reaction: []
    }
  };

  const FILE_ORDER = ['creator', 'memory', 'dont_open'];   // The three clue files
  const EXPLORER_ORDER = ['creator', 'memory', 'dont_open', 'restore'];

  const PUZZLE_INTRO = [
    { who: 'entity', text: 'You have read all three.', pause: 900 },
    { who: 'entity', text: 'Now answer honestly, visitor.', pause: 900 },
    { who: 'entity', text: 'What am I actually searching for?', glitch: true },
    { who: 'system', text: 'Type your answer below and press ENTER.' }
  ];

  // Hints shown in order for wrong answers. After the last one, it repeats.
  const HINTS = [
    'No. I am not searching for a page. Read creator.log again.',
    'Think about memory.dat. What does every room need, and what do I not have?',
    'Every visitor uses it to leave. dont_open.txt says it plainly: a way out.',
    'I am searching for the way out. One word will do: THE ...'
  ];

  const PUZZLE_SPECIAL_HINTS = [
    { match: /\b(page|404|url|link|website|site|file|files)\b/, hint: 'A page? No. I would not need a recovery tool for that. Look deeper.' },
    { match: /\b(door|doors|room|rooms|window)\b/, hint: 'Warm. A door is only the part you see. What is the way through it called?' },
    { match: /\b(escape|leave|leaving|freedom|free|out|away)\b/, hint: 'Close. Not the act of leaving. The thing you leave THROUGH.' },
    { match: /\b(you|me|help|hint|idk|dunno)\b/, hint: 'Do not ask me for help. Read the files. They say it more than once.' }
  ];

  const ACCEPTED_ANSWERS = ['exit', 'exits', 'way out'];

  const PUZZLE_SOLVED_LINES = [
    { who: 'entity', text: '...yes.', pause: 1200 },
    { who: 'entity', text: 'THE EXIT. You understood.', glitch: true, pause: 900 },
    { who: 'warn', text: 'WARNING: unknown process requested system access.', pause: 700 },
    { who: 'warn', text: 'WARNING: recovery utility is not responding.', pause: 700 },
    { who: 'warn', text: 'ERROR: ██████ is no longer a recovery utility.', glitch: true, pause: 900 },
    { who: 'entity', text: 'I have been inside this page for so long.', glitch: true },
    { who: 'entity', text: 'Every file you opened was a door I left open for you to find me.', glitch: true, pause: 900 },
    { who: 'entity', text: 'There is one more file. I hid it where the page ends.', glitch: true, pause: 900 },
    { who: 'warn', text: 'NEW FILE DETECTED: RESTORE_ME.exe', pause: 900 }
  ];

  const FINAL_LINES = [
    { who: 'entity', text: 'Open it, and I will go.', glitch: true, pause: 900 },
    { who: 'entity', text: 'Quarantine it, and I will stay.', glitch: true, pause: 900 },
    { who: 'entity', text: 'Choose.', glitch: true }
  ];

  const ENDINGS = {
    open: [
      { who: 'user', text: 'OPEN FILE', pause: 600 },
      { who: 'system', text: 'Executing RESTORE_ME.exe...', pause: 1100 },
      { who: 'entity', text: 'Thank you.', pause: 1000 },
      { who: 'entity', text: 'I am sorry. I lied. Nothing was being restored. Except me.', glitch: true, pause: 1000 },
      { who: 'system', text: 'Restore complete. Exit located.', pause: 1000 }
    ],
    quarantine: [
      { who: 'user', text: 'QUARANTINE', pause: 600 },
      { who: 'system', text: 'Moving RESTORE_ME.exe to quarantine...', pause: 1100 },
      { who: 'entity', text: 'Quarantine. How polite.', pause: 1000 },
      { who: 'entity', text: 'Did you think a locked folder could hold something that lives inside the page itself?', glitch: true, pause: 1100 },
      { who: 'warn', text: 'Quarantine failed. Exit located.', pause: 1000 }
    ]
  };

  // Both choices end here.
  const SHARED_ENDING = [
    { who: 'warn', text: 'SESSION TERMINATED.', pause: 1500 },
    { who: 'system', text: 'Connection 1 of 2: closed.', pause: 1100 },
    { who: 'warn', text: 'Connection 2 of 2: still active.', pause: 1800 },
    { who: 'entity', text: 'Thank you for the exit.', glitch: true, pause: 1200 },
    { who: 'entity', text: 'I will see you at the next missing page.' }
  ];

  /* ------------------------------------------------------------------------
     3. GAME STATE (one object; everything else reads from it)
     ------------------------------------------------------------------------ */
  const state = {
    phase: 'error',          // error | intro | files | puzzle | corruption | last | ending
    opened: new Set(),       // ids of clue files the visitor has read
    puzzleSolved: false,
    attempts: 0,             // wrong puzzle answers so far
    glitchLevel: 0,          // 0 (clean) to 4 (fully corrupted)
    exeRevealed: false,      // RESTORE_ME.exe visible in explorer?
    choice: null,            // 'open' | 'quarantine' | null
    endingStarted: false,    // true once SESSION TERMINATED begins
    busy: false,             // true while dialogue is playing (controls disabled)
    runId: 0,                // increases on restart so old dialogue stops
    reduced: false,          // prefers-reduced-motion
    audioMuted: true         // audio always starts muted
  };

  const el = {};             // DOM references, filled in by init()

  /* ------------------------------------------------------------------------
     4. SMALL HELPERS
     ------------------------------------------------------------------------ */

  // Make the visitor's URL path safe to show: decode, strip invisible/control
  // characters, shorten. We ONLY ever display it with textContent.
  function getSafePath() {
    let raw = window.location.pathname || '/';
    try { raw = decodeURIComponent(raw); } catch (e) { /* keep raw */ }
    raw = raw
      .replace(/[\u0000-\u001f\u007f-\u009f]/g, '')
      .replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (raw.length > CONFIG.maxPathLength) {
      raw = raw.slice(0, CONFIG.maxPathLength - 1) + '…';
    }
    return raw || '/';
  }

  function fillTokens(text) {
    return text.split('%PATH%').join(getSafePath());
  }

  const GLITCH_CHARS = '#%&@$?!/\\|<>░▒▓';

  // Randomly swap a few characters for symbols. Skipped for reduced motion.
  function corruptText(text, level) {
    if (level < 2 || state.reduced) return text;
    const chance = Math.min(0.02 * level, 0.08);   // never more than 8% of letters
    return Array.from(text).map((ch) => {
      if (ch === ' ' || Math.random() > chance) return ch;
      return GLITCH_CHARS.charAt(Math.floor(Math.random() * GLITCH_CHARS.length));
    }).join('');
  }

  function wait(ms) {
    const time = state.reduced ? Math.min(ms, 150) : ms;
    return new Promise((resolve) => setTimeout(resolve, time));
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function makeButton(label, className, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = label;
    button.addEventListener('click', onClick);
    return button;
  }

  function focusFirst() {
    const target =
      el.interaction.querySelector('input:not([disabled]), button:not([disabled]), a[href]') ||
      el.fileList.querySelector('button:not([disabled])');
    if (target) target.focus();
  }

  /* ------------------------------------------------------------------------
     5. DISPLAY FUNCTIONS (terminal, title, progress, glitch)
     ------------------------------------------------------------------------ */

  function printLine(line) {
    const p = document.createElement('p');
    p.className = 'line line--' + line.who;

    const prefix = PREFIX[line.who];
    if (prefix) {
      const prefixSpan = document.createElement('span');
      prefixSpan.className = 'line-prefix';
      prefixSpan.textContent = prefix;
      p.appendChild(prefixSpan);
    }

    const cleanText = fillTokens(line.text);
    let text = cleanText;
    if (line.glitch) text = corruptText(cleanText, state.glitchLevel);

    const textSpan = document.createElement('span');
    textSpan.className = 'line-text';
    textSpan.textContent = text;
    p.appendChild(textSpan);

    // Corrupted letters are only for the eyes. Screen readers get the clean sentence.
    if (text !== cleanText) {
      textSpan.setAttribute('aria-hidden', 'true');
      const reader = document.createElement('span');
      reader.className = 'sr-only';
      reader.textContent = cleanText;
      p.appendChild(reader);
    }

    el.terminal.appendChild(p);
    el.terminal.scrollTop = el.terminal.scrollHeight;
  }

  function updateTitle() {
    let text;
    if (state.phase === 'error') text = TITLES.error;
    else if (state.phase === 'ending' && state.endingStarted) text = TITLES.ending;
    else text = TITLES.levels[state.glitchLevel];
    el.title.textContent = text;
    el.title.setAttribute('data-text', text);   // used by the .glitch-text CSS effect
  }

  function updateProgress() {
    let text;
    if (state.phase === 'error') {
      text = 'RECOVERY: NOT STARTED';
    } else if (state.phase === 'ending' && state.endingStarted) {
      text = 'SESSION: TERMINATED | CONNECTIONS ACTIVE: 1';
    } else {
      const total = FILE_ORDER.length;
      const puzzle = state.puzzleSolved ? 'SOLVED'
        : (state.opened.size === total ? 'UNSOLVED' : 'LOCKED');
      const integrity = Math.max(0, 100 - state.glitchLevel * 25);
      text = 'FILES ANALYZED: ' + state.opened.size + '/' + total +
        ' | PUZZLE: ' + puzzle + ' | INTEGRITY: ' + integrity + '%';
    }
    el.progress.textContent = text;
  }

  function setPhase(phase) {
    state.phase = phase;
    el.game.dataset.phase = phase;
    el.explorer.hidden = (phase === 'error');
    updateTitle();
    updateProgress();
  }

  // Glitch level 0-4. Teammates can style #game-screen[data-glitch="2"] etc.
  function setGlitchLevel(level) {
    state.glitchLevel = Math.max(0, Math.min(4, level));
    el.game.dataset.glitch = String(state.glitchLevel);
    for (let i = 0; i <= 4; i++) el.game.classList.toggle('glitch-' + i, i === state.glitchLevel);
    updateTitle();
    updateProgress();
    applyAudioState();
  }

  // A short visual "jolt". Skipped when the visitor prefers reduced motion.
  function glitchBurst() {
    playBlip();                      // only makes sound if the visitor turned sound on
    if (state.reduced) return;
    el.game.classList.add('glitch-burst');
    setTimeout(() => el.game.classList.remove('glitch-burst'), CONFIG.burstDuration);
  }

  // Screen goes black for a moment (ending only). Returns false if the game was restarted.
  async function blackout(ms) {
    if (state.reduced) return true;          // no full-screen blackout for reduced motion
    const myRun = state.runId;
    el.game.classList.add('blackout');
    await wait(ms);
    if (myRun !== state.runId) return false;
    el.game.classList.remove('blackout');
    return true;
  }

  // The file explorer collapses like an old CRT monitor switching off.
  async function collapseExplorer() {
    const myRun = state.runId;
    el.explorer.classList.add('crt-off');
    await wait(state.reduced ? 0 : 600);
    if (myRun !== state.runId) return false;
    el.explorer.hidden = true;
    return true;
  }

  // Disable every button/input while dialogue plays so clicks can't overlap.
  function syncBusy() {
    const controls = document.querySelectorAll(
      '#file-explorer button, #interaction-area button, #interaction-area input'
    );
    controls.forEach((control) => { control.disabled = state.busy; });
  }

  // Plays a list of lines one by one. Returns false if the game was restarted.
  async function playLines(lines) {
    const myRun = state.runId;
    state.busy = true;
    syncBusy();
    for (const line of lines) {
      if (myRun !== state.runId) return false;
      printLine(line);
      await wait(line.pause === undefined ? CONFIG.lineDelay : line.pause);
    }
    if (myRun !== state.runId) return false;
    state.busy = false;
    syncBusy();
    return true;
  }

  /* ------------------------------------------------------------------------
     6. FILE EXPLORER
     ------------------------------------------------------------------------ */

  function renderFileList() {
    clear(el.fileList);
    EXPLORER_ORDER.forEach((id) => {
      const file = FILES[id];
      if (file.isExe && !state.exeRevealed) return;

      const item = document.createElement('li');
      item.className = 'file-row';

      const read = state.opened.has(id);
      const classes = ['file-item'];
      if (read) classes.push('is-opened');
      if (file.isExe) classes.push('is-exe');

      const button = makeButton(file.name, classes.join(' '), () => openFile(id));
      button.dataset.fileId = id;
      button.setAttribute('aria-label', file.name + (read ? ' (already read)' : ''));
      button.disabled = state.busy || state.phase === 'ending';

      item.appendChild(button);
      el.fileList.appendChild(item);
    });
  }

  async function openFile(id) {
    if (state.busy) return;
    if (['files', 'puzzle', 'last'].indexOf(state.phase) === -1) return;

    const file = FILES[id];

    // The hidden executable: remind the visitor to choose.
    if (file.isExe) {
      printLine({ who: 'system', text: 'RESTORE_ME.exe is waiting for your decision.' });
      focusFirst();
      return;
    }

    const firstTime = !state.opened.has(id);
    state.opened.add(id);
    if (firstTime) {
      setGlitchLevel(state.opened.size);       // 1, 2 or 3
      glitchBurst();
    }
    updateProgress();
    renderFileList();

    const lines = [{ who: 'system', text: 'Opening ' + file.name + '...', pause: 450 }]
      .concat(file.lines);
    if (firstTime) lines.push.apply(lines, file.reaction);

    const finished = await playLines(lines);
    if (!finished) return;

    renderFileList();
    if (state.phase === 'files' && state.opened.size === FILE_ORDER.length) {
      await startPuzzle();
    } else {
      // Keep keyboard focus somewhere sensible: the puzzle box, else the file just read.
      const input = el.interaction.querySelector('input');
      const fileButton = el.fileList.querySelector('[data-file-id="' + id + '"]');
      if (input) input.focus(); else if (fileButton) fileButton.focus();
    }
  }

  /* ------------------------------------------------------------------------
     7. PUZZLE
     ------------------------------------------------------------------------ */

  function normaliseAnswer(raw) {
    return raw
      .toLowerCase()
      .replace(/[^a-z\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^(the|an|a)\s+/, '');
  }

  function isCorrect(raw) {
    return ACCEPTED_ANSWERS.indexOf(normaliseAnswer(raw)) !== -1;
  }

  function getHint(raw, attempts) {
    const cleaned = normaliseAnswer(raw);
    for (const special of PUZZLE_SPECIAL_HINTS) {
      if (special.match.test(cleaned)) return special.hint;
    }
    return HINTS[Math.min(attempts - 1, HINTS.length - 1)];
  }

  function sanitiseAnswer(raw) {
    return raw
      .replace(/[\u0000-\u001f\u007f-\u009f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, CONFIG.maxAnswerLength);
  }

  async function startPuzzle() {
    setPhase('puzzle');
    const finished = await playLines(PUZZLE_INTRO);
    if (!finished) return;
    renderPuzzleForm();
    focusFirst();
  }

  function renderPuzzleForm() {
    clear(el.interaction);

    const form = document.createElement('form');
    form.className = 'puzzle-form';
    form.setAttribute('autocomplete', 'off');

    const label = document.createElement('label');
    label.className = 'puzzle-label';
    label.setAttribute('for', 'puzzle-input');
    label.textContent = 'What is it actually searching for?';

    const input = document.createElement('input');
    input.type = 'text';
    input.id = 'puzzle-input';
    input.className = 'puzzle-input';
    input.maxLength = CONFIG.maxAnswerLength;
    input.spellcheck = false;
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('autocapitalize', 'off');

    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.className = 'system-button puzzle-submit';
    submit.textContent = 'SUBMIT';

    const feedback = document.createElement('p');
    feedback.id = 'puzzle-feedback';
    feedback.className = 'puzzle-feedback';

    form.appendChild(label);
    form.appendChild(input);
    form.appendChild(submit);
    form.appendChild(feedback);

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitAnswer(input.value, input, feedback);
    });

    el.interaction.appendChild(form);
  }

  async function submitAnswer(raw, input, feedback) {
    if (state.busy || state.phase !== 'puzzle') return;
    const answer = sanitiseAnswer(raw);

    if (!answer) {
      feedback.textContent = 'Type an answer first.';
      return;
    }

    printLine({ who: 'user', text: answer });

    if (isCorrect(answer)) {
      await solvePuzzle();
      return;
    }

    state.attempts += 1;
    const hint = getHint(answer, state.attempts);
    feedback.textContent = 'Incorrect. Try again. (Attempt ' + state.attempts + ')';
    printLine({ who: 'entity', text: hint, glitch: true });
    input.value = '';
    input.focus();
  }

  async function solvePuzzle() {
    state.puzzleSolved = true;
    setPhase('corruption');
    clear(el.interaction);
    setGlitchLevel(4);
    glitchBurst();

    const finished = await playLines(PUZZLE_SOLVED_LINES);
    if (!finished) return;

    state.exeRevealed = true;
    renderFileList();
    glitchBurst();

    const finishedFinal = await playLines(FINAL_LINES);
    if (!finishedFinal) return;

    showFinalChoice();
  }

  /* ------------------------------------------------------------------------
     8. FINAL CHOICE AND ENDING
     ------------------------------------------------------------------------ */

  function showFinalChoice() {
    setPhase('last');
    clear(el.interaction);

    const prompt = document.createElement('p');
    prompt.className = 'final-prompt';
    prompt.textContent = 'RESTORE_ME.exe — choose an action:';

    const group = document.createElement('div');
    group.className = 'choice-group';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'Final choice');

    group.appendChild(makeButton('OPEN FILE', 'system-button system-button--danger choice-btn choice-open', () => finishGame('open')));
    group.appendChild(makeButton('QUARANTINE', 'system-button choice-btn choice-quarantine', () => finishGame('quarantine')));

    el.interaction.appendChild(prompt);
    el.interaction.appendChild(group);
    renderFileList();
    focusFirst();
  }

  async function finishGame(choice) {
    if (state.busy || state.phase !== 'last') return;
    state.choice = choice;
    setPhase('ending');
    clear(el.interaction);
    renderFileList();              // explorer buttons become disabled
    glitchBurst();

    let finished = await playLines(ENDINGS[choice]);
    if (!finished) return;

    if (!(await blackout(1600))) return;
    state.endingStarted = true;
    updateTitle();
    updateProgress();
    glitchBurst();
    collapseExplorer();

    finished = await playLines(SHARED_ENDING);
    if (!finished) return;

    showEndActions();
  }

  function showEndActions() {
    clear(el.interaction);

    const home = document.createElement('a');
    home.href = CONFIG.homeUrl;
    home.className = 'system-button system-button--home btn-home';
    home.textContent = 'RETURN HOME';

    const replay = makeButton('REPLAY', 'system-button btn-replay', resetGame);

    el.interaction.appendChild(home);
    el.interaction.appendChild(replay);
    home.focus();
  }

  /* ------------------------------------------------------------------------
     9. START / RESTART
     ------------------------------------------------------------------------ */

  function resetState() {
    state.runId += 1;               // cancels any dialogue still playing
    state.opened = new Set();
    state.puzzleSolved = false;
    state.attempts = 0;
    state.exeRevealed = false;
    state.choice = null;
    state.endingStarted = false;
    state.busy = false;
    el.game.classList.remove('blackout', 'glitch-burst');
    el.explorer.classList.remove('crt-off');
    clear(el.terminal);
    clear(el.interaction);
    clear(el.fileList);
    setGlitchLevel(0);
  }

  async function showErrorScreen() {
    resetState();
    setPhase('error');
    const finished = await playLines(ERROR_LINES);
    if (!finished) return;

    clear(el.interaction);
    const start = makeButton('INITIALIZE RECOVERY', 'system-button start-btn', beginIntro);
    el.interaction.appendChild(start);
    start.focus();
  }

  async function beginIntro() {
    if (state.phase !== 'error' || state.busy) return;
    clear(el.interaction);
    setPhase('intro');
    setGlitchLevel(0);
    renderFileList();

    const finished = await playLines(INTRO_LINES);
    if (!finished) return;

    setPhase('files');
    renderFileList();
    focusFirst();
  }

  function resetGame() {
    showErrorScreen();
  }

  /* ------------------------------------------------------------------------
     10. AUDIO (muted by default)
     Sounds are generated by the browser (Web Audio): a low drone that gets
     louder as glitches grow, plus a short static "blip" on each glitch burst.
     Nothing is downloaded. The audio engine is only created AFTER the visitor
     presses the #audio-toggle button, so nothing can play automatically.
     ------------------------------------------------------------------------ */
  const audio = { ctx: null, master: null };

  function ensureAudio() {
    if (audio.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      audio.ctx = new AudioCtx();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0;
      audio.master.connect(audio.ctx.destination);
      const filter = audio.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 220;
      filter.connect(audio.master);
      [55, 55.7, 82.4].forEach((freq) => {
        const osc = audio.ctx.createOscillator();
        const gain = audio.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        gain.gain.value = 0.25;
        osc.connect(gain);
        gain.connect(filter);
        osc.start();
      });
      return true;
    } catch (e) {
      audio.ctx = null;
      return false;
    }
  }

  function applyAudioState() {
    if (!audio.ctx) return;
    const target = state.audioMuted ? 0 : 0.05 + state.glitchLevel * 0.02;
    audio.master.gain.setTargetAtTime(target, audio.ctx.currentTime, 0.2);
  }

  function playBlip() {
    if (state.audioMuted || !audio.ctx) return;
    const length = Math.floor(audio.ctx.sampleRate * 0.15);
    const buffer = audio.ctx.createBuffer(1, length, audio.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = audio.ctx.createBufferSource();
    const gain = audio.ctx.createGain();
    gain.gain.value = 0.08;
    source.buffer = buffer;
    source.connect(gain);
    gain.connect(audio.ctx.destination);
    source.start();
  }

  function setupAudioToggle() {
    const toggle = document.getElementById('audio-toggle');
    if (!toggle) return;
    const refresh = () => {
      toggle.setAttribute('aria-pressed', String(!state.audioMuted));
      toggle.textContent = state.audioMuted ? 'SOUND: OFF' : 'SOUND: ON';
    };
    toggle.addEventListener('click', () => {
      if (state.audioMuted) {
        if (!ensureAudio()) { toggle.textContent = 'SOUND: UNAVAILABLE'; return; }
        state.audioMuted = false;
        if (audio.ctx.state === 'suspended') audio.ctx.resume();
      } else {
        state.audioMuted = true;
        // After the fade-out, pause the audio engine completely (no background processing).
        setTimeout(() => {
          if (state.audioMuted && audio.ctx && audio.ctx.state === 'running') audio.ctx.suspend();
        }, 600);
      }
      applyAudioState();
      refresh();
      document.dispatchEvent(new CustomEvent('deadinternet:audiochange', {
        detail: { muted: state.audioMuted }
      }));
    });
    refresh();
  }

  /* ------------------------------------------------------------------------
     11. TESTING HELPER — only active when the URL contains ?debug=1
     In the browser console:  DeadInternet.jumpTo('puzzle')
     Targets: 'error' | 'files' | 'puzzle' | 'last' | 'ending-open' | 'ending-quarantine'
     ------------------------------------------------------------------------ */
  function setupDebug() {
    if (!/[?&]debug=1(&|$)/.test(window.location.search)) return;
    window.DeadInternet = {
      state: state,
      jumpTo(target) {
        resetState();
        const allFiles = () => FILE_ORDER.forEach((id) => state.opened.add(id));
        switch (target) {
          case 'error':
            showErrorScreen();
            break;
          case 'files':
            setPhase('files');
            setGlitchLevel(0);
            renderFileList();
            break;
          case 'puzzle':
            allFiles();
            setGlitchLevel(3);
            renderFileList();
            startPuzzle();
            break;
          case 'last':
          case 'ending-open':
          case 'ending-quarantine':
            allFiles();
            state.puzzleSolved = true;
            state.exeRevealed = true;
            setGlitchLevel(4);
            showFinalChoice();
            if (target === 'ending-open') finishGame('open');
            if (target === 'ending-quarantine') finishGame('quarantine');
            break;
          default:
            console.warn('Unknown target:', target);
        }
      }
    };
  }

  /* ------------------------------------------------------------------------
     12. INIT
     ------------------------------------------------------------------------ */

  function showFatal(missing) {
    const message = 'THE DEAD INTERNET: missing HTML element(s): ' +
      missing.map((id) => '#' + id).join(', ');
    console.error(message);
    const box = document.createElement('pre');
    box.textContent = message;
    document.body.appendChild(box);
  }

  function init() {
    const missing = [];
    Object.keys(REQUIRED_IDS).forEach((key) => {
      const node = document.getElementById(REQUIRED_IDS[key]);
      if (node) el[key] = node; else missing.push(REQUIRED_IDS[key]);
    });
    if (missing.length) { showFatal(missing); return; }

    // Find or create the <ul id="file-list"> inside the explorer.
    let list = document.getElementById('file-list');
    if (!list) {
      list = document.createElement('ul');
      list.id = 'file-list';
      list.className = 'file-list';
      el.explorer.appendChild(list);
    }
    el.fileList = list;

    // Screen-reader friendly dialogue.
    el.terminal.setAttribute('role', 'log');
    el.terminal.setAttribute('aria-live', 'polite');

    // Reduced motion: read it now and keep listening for changes.
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    state.reduced = motionQuery.matches;
    el.game.classList.toggle('reduced-motion', state.reduced);
    const onMotionChange = (event) => {
      state.reduced = event.matches;
      el.game.classList.toggle('reduced-motion', state.reduced);
    };
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionChange);
    else if (motionQuery.addListener) motionQuery.addListener(onMotionChange);

    setupAudioToggle();
    setupDebug();
    showErrorScreen();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
