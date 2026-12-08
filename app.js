/* =====================================================
   ASTRO AI ROBOT — INTERACTIVE ENGINE & EFFECTS
   ===================================================== */

(() => {
  // DOM Elements
  const body = document.body;
  const robotWrapper = document.getElementById('robot-wrapper');
  const robotHead = document.getElementById('robot-head');
  const robotAntenna = document.getElementById('robot-antenna');
  const exprOverlay = document.getElementById('expr-overlay');
  const bubble = document.getElementById('speech-bubble');
  const bubbleText = document.getElementById('bubble-text');
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');
  const screenOverlay = document.getElementById('screen-overlay');
  const transcriptText = document.getElementById('transcript-text');
  const btnMic = document.getElementById('btn-mic');
  const btnLang = document.getElementById('btn-lang');
  const langLabel = document.getElementById('lang-label');
  const btnSound = document.getElementById('btn-sound');
  const btnCommands = document.getElementById('btn-commands');
  const btnSettings = document.getElementById('btn-settings');
  const textForm = document.getElementById('text-form');
  const textInput = document.getElementById('text-input');
  const wakeWordOnlyCheckbox = document.getElementById('wake-word-only');
  const aiModeBadge = document.getElementById('ai-mode-badge');
  const apiKeyInput = document.getElementById('api-key-input');
  const groqModelSelect = document.getElementById('groq-model-select');
  const voiceSpeedInput = document.getElementById('voice-speed');
  const btnSaveSettings = document.getElementById('btn-save-settings');
  const btnClearKey = document.getElementById('btn-clear-key');
  const pupils = document.querySelectorAll('.pupil');

  // State
  let soundEnabled = true;
  let speechLang = 'ar-SA'; // 'ar-SA' or 'en-US'
  let isListening = false;
  let isAstroSpeaking = false;
  let micRestartTimer = null;
  let recognition = null;
  const DEFAULT_GROQ_KEY = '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';
  const VALID_GROQ_MODELS = ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'allam-2-7b'];
  const savedKey = localStorage.getItem('astro_gemini_key') || '';
  let geminiApiKey = savedKey && !savedKey.startsWith('AQ.') ? savedKey : DEFAULT_GROQ_KEY;
  const savedModel = localStorage.getItem('astro_groq_model') || '';
  let groqModel = VALID_GROQ_MODELS.includes(savedModel) ? savedModel : 'qwen/qwen3.8-27b';
  let voiceSpeed = parseFloat(localStorage.getItem('astro_voice_speed') || '1.05');
  let activeTheme = 'theme-space';
  let moodResetTimer = null;
  const chatHistory = [];

  // Initialize settings UI
  apiKeyInput.value = geminiApiKey;
  if (groqModelSelect) groqModelSelect.value = groqModel;
  voiceSpeedInput.value = voiceSpeed;
  updateAiBadge();

  function updateAiBadge() {
    const k = geminiApiKey.trim();
    if (k.startsWith('gsk_')) {
      aiModeBadge.textContent = '⚡ الذكاء: Groq AI متصل';
    } else if (k) {
      aiModeBadge.textContent = '✨ الذكاء: Gemini AI متصل';
    } else {
      aiModeBadge.textContent = '✨ الذكاء: مجاني تلقائي (بدون مفتاح)';
    }
  }

  /* =====================================================
     WEB AUDIO API SOUND EFFECTS (NO EXTERNAL FILES)
     ===================================================== */
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let audioCtx = null;

  function ensureAudio() {
    if (!audioCtx && AudioCtx) {
      audioCtx = new AudioCtx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function playTone(freq, duration = 0.12, type = 'sine', delay = 0, gainVal = 0.14) {
    if (!soundEnabled) return;
    ensureAudio();
    if (!audioCtx) return;

    const now = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const sfx = {
    wake() {
      playTone(523.25, 0.1, 'sine', 0);
      playTone(659.25, 0.1, 'sine', 0.08);
      playTone(783.99, 0.16, 'triangle', 0.16);
    },
    happy() {
      playTone(587, 0.09, 'triangle', 0);
      playTone(880, 0.14, 'triangle', 0.09);
      playTone(1046, 0.18, 'sine', 0.18);
    },
    love() {
      playTone(523, 0.14, 'sine', 0);
      playTone(659, 0.14, 'sine', 0.12);
      playTone(784, 0.22, 'sine', 0.24);
      playTone(1046, 0.3, 'sine', 0.36);
    },
    party() {
      const notes = [523, 659, 784, 1046, 784, 1046];
      notes.forEach((n, i) => playTone(n, 0.1, 'square', i * 0.09, 0.07));
    },
    rocket() {
      if (!soundEnabled) return;
      ensureAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 1.2);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 1.45);
    },
    sleep() {
      playTone(440, 0.22, 'sine', 0, 0.08);
      playTone(349, 0.3, 'sine', 0.2, 0.07);
      playTone(261, 0.45, 'sine', 0.42, 0.06);
    },
    selfie() {
      playTone(1400, 0.04, 'square', 0, 0.1);
      playTone(1900, 0.05, 'triangle', 0.05, 0.1);
    },
    matrix() {
      [900, 1200, 750, 1400, 1100].forEach((f, i) => playTone(f, 0.05, 'square', i * 0.05, 0.05));
    },
    boop() {
      playTone(340, 0.09, 'sine', 0, 0.1);
    },
    thunder() {
      playTone(110, 0.35, 'sawtooth', 0, 0.12);
      playTone(75, 0.5, 'triangle', 0.12, 0.15);
    },
    laser() {
      playTone(1200, 0.08, 'sawtooth', 0, 0.1);
      playTone(650, 0.12, 'sawtooth', 0.06, 0.1);
      playTone(320, 0.16, 'sawtooth', 0.12, 0.08);
    },
    melody() {
      const song = [523, 587, 659, 784, 659, 784, 1046];
      song.forEach((f, i) => playTone(f, 0.16, 'triangle', i * 0.15, 0.1));
    },
    ghost() {
      playTone(380, 0.25, 'sine', 0, 0.09);
      playTone(310, 0.35, 'sine', 0.22, 0.08);
    },
    sad() {
      playTone(392, 0.22, 'sine', 0, 0.08);
      playTone(349, 0.24, 'sine', 0.22, 0.07);
      playTone(293, 0.35, 'sine', 0.44, 0.06);
    },
    charge() {
      [330, 440, 554, 659, 880, 1108].forEach((f, i) => playTone(f, 0.1, 'sine', i * 0.07, 0.1));
    },
    ninja() {
      playTone(900, 0.05, 'triangle', 0, 0.08);
      playTone(220, 0.14, 'sine', 0.05, 0.07);
    },
    dice() {
      [420, 540, 480, 620, 760].forEach((f, i) => playTone(f, 0.06, 'square', i * 0.06, 0.06));
    }
  };

  /* =====================================================
     CANVAS VISUAL EFFECTS ENGINE
     ===================================================== */
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d');
  let fxMode = 'stars'; // 'stars' | 'confetti' | 'hearts' | 'matrix' | 'warp' | 'rainbow'
  let particles = [];
  let matrixDrops = [];

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initMatrix();
  }
  window.addEventListener('resize', resizeCanvas);

  function initStars() {
    particles = Array.from({ length: 95 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2 + 0.6,
      vx: (Math.random() - 0.5) * 0.2,
      vy: (Math.random() - 0.5) * 0.2,
      alpha: Math.random(),
      color: '#ffffff',
      type: 'star'
    }));
  }

  function initMatrix() {
    const cols = Math.floor(canvas.width / 18);
    matrixDrops = Array.from({ length: cols }, () => Math.random() * -40);
  }

  function spawnBurst(kind, count = 45) {
    const colors = ['#f43f5e', '#38bdf8', '#facc15', '#a855f7', '#4ade80', '#fb923c'];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: canvas.width / 2 + (Math.random() - 0.5) * 180,
        y: canvas.height / 2 + (Math.random() - 0.5) * 100,
        vx: (Math.random() - 0.5) * 9,
        vy: Math.random() * -8 - 2,
        r: Math.random() * 6 + 4,
        alpha: 1,
        life: 100 + Math.random() * 50,
        color: colors[Math.floor(Math.random() * colors.length)],
        type: kind // 'confetti' | 'heart' | 'sparkle'
      });
    }
  }

  function renderCanvas() {
    if (fxMode === 'matrix') {
      ctx.fillStyle = 'rgba(2, 15, 5, 0.16)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#22c55e';
      ctx.font = '15px monospace';
      const chars = '01ASTROアストロ⚡★';
      matrixDrops.forEach((y, idx) => {
        const text = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(text, idx * 18, y * 18);
        if (y * 18 > canvas.height && Math.random() > 0.975) {
          matrixDrops[idx] = 0;
        }
        matrixDrops[idx] += 0.85;
      });
      requestAnimationFrame(renderCanvas);
      return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background mode particles
    if (fxMode === 'confetti' && Math.random() < 0.35) {
      const colors = ['#f43f5e', '#38bdf8', '#facc15', '#a855f7', '#4ade80'];
      particles.push({
        x: Math.random() * canvas.width,
        y: -10,
        vx: (Math.random() - 0.5) * 2.5,
        vy: Math.random() * 3.5 + 2,
        r: Math.random() * 6 + 4,
        alpha: 1,
        life: 180,
        color: colors[Math.floor(Math.random() * colors.length)],
        type: 'confetti'
      });
    } else if (fxMode === 'hearts' && Math.random() < 0.25) {
      particles.push({
        x: Math.random() * canvas.width,
        y: canvas.height + 20,
        vx: (Math.random() - 0.5) * 1.5,
        vy: -(Math.random() * 2.5 + 1.5),
        r: Math.random() * 14 + 12,
        alpha: 0.95,
        life: 200,
        color: '#fb7185',
        type: 'heart'
      });
    } else if (fxMode === 'rainbow' && Math.random() < 0.4) {
      const hue = (Date.now() / 10) % 360;
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        r: Math.random() * 4 + 2,
        alpha: 1,
        life: 80,
        color: `hsl(${hue}, 95%, 65%)`,
        type: 'sparkle'
      });
    } else if (fxMode === 'rain') {
      for (let k = 0; k < 4; k++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: -10,
          vx: -1.5,
          vy: 11 + Math.random() * 4,
          r: 2,
          alpha: 0.65,
          life: 90,
          color: '#93c5fd',
          type: 'rain'
        });
      }
    } else if (fxMode === 'snow' && Math.random() < 0.5) {
      particles.push({
        x: Math.random() * canvas.width,
        y: -10,
        vx: (Math.random() - 0.5) * 1.4,
        vy: 1.5 + Math.random() * 1.8,
        r: Math.random() * 4 + 2,
        alpha: 0.9,
        life: 240,
        color: '#e0f2fe',
        type: 'snow'
      });
    } else if (fxMode === 'fireworks' && Math.random() < 0.06) {
      const fx = Math.random() * canvas.width * 0.8 + canvas.width * 0.1;
      const fy = Math.random() * canvas.height * 0.45 + 40;
      const colors = ['#f43f5e', '#38bdf8', '#facc15', '#a855f7', '#4ade80'];
      const col = colors[Math.floor(Math.random() * colors.length)];
      for (let k = 0; k < 28; k++) {
        const ang = (Math.PI * 2 * k) / 28;
        const spd = 2 + Math.random() * 4;
        particles.push({
          x: fx, y: fy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 4, alpha: 1, life: 70, color: col, type: 'sparkle'
        });
      }
    } else if (fxMode === 'balloons' && Math.random() < 0.14) {
      const emojis = ['🎈', '🎉', '✨'];
      particles.push({
        x: Math.random() * canvas.width,
        y: canvas.height + 24,
        vx: (Math.random() - 0.5) * 1.2,
        vy: -(1.8 + Math.random() * 1.8),
        r: 22, alpha: 0.95, life: 220,
        emoji: emojis[Math.floor(Math.random() * emojis.length)],
        type: 'emoji'
      });
    } else if (fxMode === 'music' && Math.random() < 0.18) {
      const notes = ['🎵', '🎶', '🎼'];
      particles.push({
        x: canvas.width / 2 + (Math.random() - 0.5) * 260,
        y: canvas.height / 2,
        vx: (Math.random() - 0.5) * 2,
        vy: -(1.6 + Math.random() * 1.5),
        r: 20, alpha: 0.95, life: 110,
        emoji: notes[Math.floor(Math.random() * notes.length)],
        type: 'emoji'
      });
    } else if (fxMode === 'tears' && Math.random() < 0.2) {
      particles.push({
        x: canvas.width / 2 + (Math.random() > 0.5 ? -36 : 36),
        y: canvas.height / 2 - 20,
        vx: (Math.random() - 0.5) * 0.6,
        vy: 3.5 + Math.random() * 1.5,
        r: 14, alpha: 0.9, life: 70,
        emoji: '💧',
        type: 'emoji'
      });
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];

      if (p.type === 'star') {
        if (fxMode === 'warp') {
          const dx = p.x - canvas.width / 2;
          const dy = p.y - canvas.height / 2;
          p.x += dx * 0.06;
          p.y += dy * 0.06;
          ctx.strokeStyle = 'rgba(255,255,255,0.8)';
          ctx.lineWidth = p.r;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - dx * 0.09, p.y - dy * 0.09);
          ctx.stroke();
          if (p.x < 0 || p.x > canvas.width || p.y < 0 || p.y > canvas.height) {
            p.x = canvas.width / 2 + (Math.random() - 0.5) * 80;
            p.y = canvas.height / 2 + (Math.random() - 0.5) * 80;
          }
        } else {
          p.x += p.vx;
          p.y += p.vy;
          p.alpha += (Math.random() - 0.5) * 0.05;
          p.alpha = Math.max(0.2, Math.min(1, p.alpha));
          if (p.x < 0) p.x = canvas.width;
          if (p.x > canvas.width) p.x = 0;
          if (p.y < 0) p.y = canvas.height;
          if (p.y > canvas.height) p.y = 0;

          ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        continue;
      }

      // Transient burst / mode particles
      p.x += p.vx;
      p.y += p.vy;
      if (p.type === 'confetti') p.vy += 0.08;
      p.life -= 1;
      p.alpha = Math.max(0, p.life / 120);

      if (p.type === 'heart') {
        ctx.globalAlpha = p.alpha;
        ctx.font = `${p.r}px serif`;
        ctx.fillText('💖', p.x, p.y);
        ctx.globalAlpha = 1;
      } else if (p.type === 'emoji') {
        ctx.globalAlpha = p.alpha;
        ctx.font = `${p.r}px serif`;
        ctx.fillText(p.emoji, p.x, p.y);
        ctx.globalAlpha = 1;
      } else if (p.type === 'rain') {
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 2, p.y + 12);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (p.type === 'snow') {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fillRect(p.x, p.y, p.r, p.r * 0.7);
        ctx.globalAlpha = 1;
      }

      if (p.life <= 0) {
        particles.splice(i, 1);
      }
    }

    requestAnimationFrame(renderCanvas);
  }

  resizeCanvas();
  initStars();
  renderCanvas();

  /* =====================================================
     ROBOT EXPRESSION, THEME & SPEECH HELPERS
     ===================================================== */
  function setTheme(themeClass) {
    body.className = themeClass;
    activeTheme = themeClass;
  }

  function setMood(mood, overlayText = '', autoResetMs = 0) {
    clearTimeout(moodResetTimer);
    robotWrapper.setAttribute('data-mood', mood);
    robotWrapper.classList.toggle('has-overlay', Boolean(overlayText));
    exprOverlay.textContent = overlayText;

    if (mood === 'sleep') {
      statusDot.classList.add('sleeping');
      statusText.textContent = 'نائم... Zzz';
    } else {
      statusDot.classList.remove('sleeping');
    }

    if (autoResetMs > 0) {
      moodResetTimer = setTimeout(() => {
        if (robotWrapper.getAttribute('data-mood') === mood) {
          robotWrapper.setAttribute('data-mood', 'idle');
          robotWrapper.classList.remove('has-overlay');
          exprOverlay.textContent = '';
        }
      }, autoResetMs);
    }
  }

  function showBubble(text) {
    bubbleText.innerHTML = text;
    bubble.classList.remove('pop');
    void bubble.offsetWidth;
    bubble.classList.add('pop');
  }

  let speakingSafetyTimer = null;

  function clearSpeakingState() {
    clearTimeout(speakingSafetyTimer);
    isAstroSpeaking = false;
    robotWrapper.classList.remove('is-speaking');
  }

  function speak(text) {
    if (!soundEnabled || !('speechSynthesis' in window)) return;
    clearSpeakingState();
    window.speechSynthesis.cancel();

    // Strip ALL HTML, markdown, emojis, pictographs & variation selectors so TTS never reads emoji names
    const clean = text
      .replace(/<[^>]*>/g, ' ')
      .replace(/[\*#_`~]/g, '')
      .replace(/\p{Extended_Pictographic}/gu, '')
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\u{FE00}-\u{FE0F}\u{200D}]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return;
    const utter = new SpeechSynthesisUtterance(clean);
    const isArabic = /[\u0600-\u06FF]/.test(clean);
    utter.lang = isArabic ? 'ar-SA' : 'en-US';
    utter.pitch = 1.25;
    utter.rate = voiceSpeed;

    const voices = window.speechSynthesis.getVoices();
    const matched = voices.find((v) => v.lang.startsWith(isArabic ? 'ar' : 'en'));
    if (matched) utter.voice = matched;

    utter.onstart = () => {
      isAstroSpeaking = true;
      robotWrapper.classList.add('is-speaking');
      clearTimeout(speakingSafetyTimer);
      speakingSafetyTimer = setTimeout(clearSpeakingState, Math.min(12000, Math.max(3000, clean.length * 95)));
    };
    utter.onend = clearSpeakingState;
    utter.onerror = clearSpeakingState;

    window.speechSynthesis.speak(utter);
  }

  function reply(text, mood = null, overlay = '', resetMs = 0) {
    showBubble(text);
    speak(text);
    if (mood) setMood(mood, overlay, resetMs);
  }

  /* =====================================================
     COMMAND & WAKE-WORD ENGINE
     ===================================================== */
  const jokesAr = [
    'لماذا ذهب الروبوت إلى الطبيب؟ لأنه كان يعاني من فيروس! 🤖😂',
    'ما هو طعام أسترو المفضل؟ رقائق البطاطس... أقصد رقائق السيليكون! 💾✨',
    'سألوا رائد فضاء: كيف كان المطعم على القمر؟ قال: الأكل لذيذ لكن الجو ينقصه الهواء! 🚀😄',
    'كم مبرمجاً نحتاج لتغيير مصباح؟ لا أحد، هذه مشكلة هاردوير! 💡🤣'
  ];

  const jokesEn = [
    'Why did the robot go on vacation? To recharge its batteries! 🔋😄',
    'What is Astro’s favorite snack? Computer chips! 🤖💾',
    'Why don’t astronauts get hungry after being blasted into space? Because they just had a big launch! 🚀😂'
  ];

  const wakeGreetings = [
    'نعم يا صديقي! أنا أسترو، كلي آذان صاغية! 🤖✨',
    'أهلاً! ناديتني؟ أمرك يا بطل! 🌟',
    'ها قد استيقظت! ماذا تريد من أسترو الآن؟ 🚀',
    'لبيك! أسترو في خدمتك دائماً! 💙'
  ];

  function hasWord(text, words) {
    const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    const re = new RegExp(`(?:^|\\s)(?:${escaped})(?=$|\\s|[!؟،.,])`, 'i');
    return re.test(text);
  }

  function extractCommand(raw) {
    const text = raw.trim();
    const lower = text.toLowerCase();

    // Match Arabic & English variations of "Astro"
    const wakeRegex = /^(?:يا\s+)?(?:أسترو|استرو|آسترو|أسطرو|اسطرو|astro|hey\s+astro|hi\s+astro)[،,!.\s:]*/i;
    const hasWake = wakeRegex.test(text) || /\bastro\b/i.test(lower) || /(أسترو|استرو|آسترو|أسطرو|اسطرو)/.test(text);

    if (wakeWordOnlyCheckbox.checked && !hasWake) {
      return { ignored: true };
    }

    const stripped = text
      .replace(wakeRegex, '')
      .replace(/\bastro\b/gi, '')
      .replace(/(أسترو|استرو|آسترو|أسطرو|اسطرو)/g, '')
      .trim();
    return { ignored: false, onlyName: stripped.length === 0, command: stripped, raw: text };
  }

  async function processInput(rawText) {
    if (!rawText || !rawText.trim()) return;
    const parsed = extractCommand(rawText);

    if (parsed.ignored) {
      transcriptText.textContent = `سمعت "${rawText}" — نادِني باسمي "أسترو" أولاً!`;
      sfx.boop();
      return;
    }

    // Wake up with name only!
    if (parsed.onlyName) {
      if (activeTheme === 'theme-sleep') {
        setTheme('theme-space');
        fxMode = 'stars';
      }
      sfx.wake();
      spawnBurst('sparkle', 24);
      const msg = wakeGreetings[Math.floor(Math.random() * wakeGreetings.length)];
      reply(msg, 'awake', '', 2600);
      statusText.textContent = 'في خدمتك!';
      return;
    }

    const cmd = parsed.command.toLowerCase();

    // 1. Dance
    if (hasWord(cmd, ['ارقص', 'رقص', 'رقصة', 'dance', 'boogie'])) {
      screenOverlay.className = 'screen-overlay disco-lights';
      fxMode = 'confetti';
      sfx.party();
      spawnBurst('confetti', 60);
      reply('هيا بنا نرقص! 💃🕺 استمتع بحركات أسترو الفضائية!', 'dance', '', 6000);
      setTimeout(() => {
        if (activeTheme !== 'theme-party') screenOverlay.className = 'screen-overlay';
      }, 6000);
      return;
    }

    // 2. Party Mode
    if (hasWord(cmd, ['وضع الحفلة', 'حفلة', 'ديسكو', 'احتفال', 'party', 'disco'])) {
      setTheme('theme-party');
      screenOverlay.className = 'screen-overlay disco-lights';
      fxMode = 'confetti';
      sfx.party();
      spawnBurst('confetti', 80);
      reply('وضع الحفلة مفعّل! 🎉🥳 لنشعل الأجواء بالألوان والموسيقى!', 'party', '🤩 🤩', 7000);
      return;
    }

    // 3. Love / Hearts
    if (hasWord(cmd, ['أحبك', 'احبك', 'بحبك', 'قلوب', 'love you', 'i love you', 'heart'])) {
      setTheme('theme-love');
      screenOverlay.className = 'screen-overlay';
      fxMode = 'hearts';
      sfx.love();
      spawnBurst('heart', 30);
      reply('أوووه! وأنا أحبك أيضاً يا أعز صديق! 💖🤖✨', 'love', '💖 💖', 6000);
      return;
    }

    // 4. Rocket Launch
    if (hasWord(cmd, ['إطلاق صاروخ', 'اطلاق صاروخ', 'صاروخ', 'انطلق', 'rocket', 'launch', 'blast off'])) {
      setTheme('theme-rocket');
      screenOverlay.className = 'screen-overlay';
      fxMode = 'warp';
      sfx.rocket();
      reply('3... 2... 1... انطلاق إلى المجرة! 🚀🔥🌟', 'rocket', '', 2600);
      setTimeout(() => {
        fxMode = 'stars';
        spawnBurst('sparkle', 50);
      }, 2500);
      return;
    }

    // 5. Matrix / Hacker
    if (hasWord(cmd, ['وضع الهاكر', 'هاكر', 'ماتريكس', 'hacker', 'matrix', 'cyber'])) {
      setTheme('theme-matrix');
      screenOverlay.className = 'screen-overlay';
      fxMode = 'matrix';
      sfx.matrix();
      reply('تم تفعيل وضع الهاكر السيبراني... 💻🟢 أهلاً بك في الماتريكس!', 'idle');
      return;
    }

    // 6. Rainbow / Magic
    if (hasWord(cmd, ['قوس قزح', 'rainbow', 'magic mode'])) {
      setTheme('theme-rainbow');
      screenOverlay.className = 'screen-overlay';
      fxMode = 'rainbow';
      sfx.happy();
      spawnBurst('sparkle', 60);
      reply('أبرا كادابرا! ✨🌈 تلوّنت الشاشة بألوان قوس قزح الساحرة!', 'awake', '', 3000);
      return;
    }

    // 7. Selfie / Flash
    if (hasWord(cmd, ['سيلفي', 'صورني', 'التقط صورة', 'selfie', 'take a photo'])) {
      sfx.selfie();
      screenOverlay.className = 'screen-overlay flash';
      setTimeout(() => {
        screenOverlay.className = 'screen-overlay';
      }, 180);
      reply('تشيييز! 📸😉 أحلى صورة سيلفي مع أسترو!', 'selfie', '😉 ✨', 3500);
      return;
    }

    // 8. Spin / Dizzy
    if (hasWord(cmd, ['دور', 'دوّر', 'لف', 'دوران', 'spin', 'flip'])) {
      sfx.happy();
      spawnBurst('confetti', 35);
      reply('واااو! الدنيا تدور بي! 😵‍💫🌀', 'spin', '😵 😵', 2200);
      return;
    }

    // 9. Sleep
    if (hasWord(cmd, ['نام', 'نوم', 'تصبح على خير', 'نعسان', 'sleep', 'goodnight', 'nap'])) {
      setTheme('theme-sleep');
      screenOverlay.className = 'screen-overlay';
      fxMode = 'stars';
      sfx.sleep();
      reply('حسناً... تصبح على خير... Zzz 😴🌙', 'sleep', '😌 😌');
      return;
    }

    // 10. Wake / Normal / Reset
    if (hasWord(cmd, ['استيقظ', 'اصحى', 'عادي', 'طبيعي', 'ارجع', 'wake', 'wake up', 'normal', 'reset'])) {
      setTheme('theme-space');
      screenOverlay.className = 'screen-overlay';
      fxMode = 'stars';
      sfx.wake();
      statusText.textContent = 'جاهز للاستماع';
      reply('عدتُ بنشاط كامل! ☀️🚀 كيف أساعدك الآن؟', 'awake', '', 2500);
      return;
    }

    // 11. Change Theme Color
    if (hasWord(cmd, ['غير اللون', 'غيّر اللون', 'غير الثيم', 'change color', 'change theme'])) {
      const themes = ['theme-space', 'theme-party', 'theme-love', 'theme-matrix', 'theme-rainbow', 'theme-rocket'];
      const next = themes[(themes.indexOf(activeTheme) + 1) % themes.length];
      setTheme(next);
      fxMode = next === 'theme-matrix' ? 'matrix' : next === 'theme-love' ? 'hearts' : 'stars';
      sfx.happy();
      reply('تم تغيير ألوان الشاشة! 🎨✨ ما رأيك بهذا المظهر؟', 'awake', '', 2000);
      return;
    }

    // 12. Joke
    if (hasWord(cmd, ['نكتة', 'احكي نكتة', 'قل نكتة', 'اضحكني', 'مزحة', 'joke', 'tell me a joke'])) {
      sfx.happy();
      const isEn = /[a-z]/i.test(cmd) && !/[\u0600-\u06FF]/.test(cmd);
      const list = isEn ? jokesEn : jokesAr;
      const joke = list[Math.floor(Math.random() * list.length)];
      reply(joke, 'awake', '', 3500);
      return;
    }

    // 13. Time
    if (hasWord(cmd, ['كم الساعة', 'الساعة كم', 'الساعة', 'الوقت', 'what time', 'time'])) {
      sfx.wake();
      const now = new Date();
      const timeStr = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
      reply(`الساعة الآن هي <strong>${timeStr}</strong> 🕒✨`, 'awake', '', 2500);
      return;
    }

    // 14. Jump
    if (hasWord(cmd, ['اقفز', 'نط', 'قفزة', 'حماس', 'jump', 'hop', 'excited'])) {
      sfx.happy();
      spawnBurst('sparkle', 30);
      reply('هوباااا! أنا أقفز من الفرح والحماس! 🦘✨', 'jump', '🤩 🤩', 2200);
      return;
    }

    // 15. Flip
    if (hasWord(cmd, ['انقلب', 'شقلبة', 'اقلب', 'flip', 'upside down'])) {
      sfx.happy();
      reply('واااو! العالم مقلوب رأساً على عقب! 🙃🌀', 'flip', '', 3500);
      return;
    }

    // 16. Giant / Tiny
    if (hasWord(cmd, ['اكبر', 'عملاق', 'تضخم', 'giant', 'big', 'grow'])) {
      sfx.charge();
      reply('أصبحت أسترو العملاق! 🦖⚡', 'giant', '', 4000);
      return;
    }
    if (hasWord(cmd, ['صغر', 'قزم', 'صغير', 'tiny', 'small', 'shrink'])) {
      sfx.boop();
      reply('أصبحت بحجم الجيب! 🐜✨', 'tiny', '', 4000);
      return;
    }

    // 17. Ninja
    if (hasWord(cmd, ['نينجا', 'اختفي', 'تخفي', 'ninja', 'hide', 'stealth'])) {
      sfx.ninja();
      reply('وضع النينجا الخفي... لن تراني الآن! 🥷💨', 'ninja', '', 3500);
      return;
    }

    // 18. Scan
    if (hasWord(cmd, ['افحصني', 'فحص', 'مسح', 'سكان', 'فحص سكان', 'scan'])) {
      sfx.matrix();
      reply('جاري مسحك بالليزر... النتيجة: إنسان رائع 100%! 🔍✨', 'scan', '', 3500);
      return;
    }

    // 19. Rain & Storm
    if (hasWord(cmd, ['مطر', 'عاصفة', 'برق', 'رعد', 'rain', 'storm'])) {
      setTheme('theme-rain');
      fxMode = 'rain';
      sfx.thunder();
      screenOverlay.className = 'screen-overlay flash';
      setTimeout(() => { screenOverlay.className = 'screen-overlay'; }, 120);
      reply('أجواء ممطرة رائعة! 🌧️⚡ خذ مظلتك!', 'awake', '', 3000);
      return;
    }

    // 20. Snow & Winter
    if (hasWord(cmd, ['ثلج', 'برد', 'شتاء', 'snow', 'winter'])) {
      setTheme('theme-snow');
      fxMode = 'snow';
      sfx.wake();
      reply('بررر! الثلج يتساقط في كل مكان! ❄️⛄', 'awake', '', 3000);
      return;
    }

    // 21. Fireworks
    if (hasWord(cmd, ['ألعاب نارية', 'العاب نارية', 'مفرقعات', 'fireworks'])) {
      setTheme('theme-party');
      fxMode = 'fireworks';
      sfx.party();
      reply('ألعاب نارية مذهلة في السماء! 🎆🎇', 'party', '🤩 🤩', 5500);
      return;
    }

    // 22. Balloons
    if (hasWord(cmd, ['بالون', 'بالونات', 'طير', 'balloon', 'balloons'])) {
      fxMode = 'balloons';
      sfx.happy();
      reply('أحلق مع البالونات الملونة! 🎈✨', 'balloon', '', 4500);
      return;
    }

    // 23. Sing / Music
    if (hasWord(cmd, ['غنّي', 'غني', 'اغنية', 'أغنية', 'موسيقى', 'اعزف', 'sing', 'music'])) {
      fxMode = 'music';
      sfx.melody();
      reply('لا لا لا... استمع إلى لحني الفضائي! 🎵🎶', 'music', '🥳 🎶', 4000);
      return;
    }

    // 24. Cool / Sunglasses
    if (hasWord(cmd, ['كول', 'نظارة', 'رهيب', 'فخم', 'cool', 'sunglasses'])) {
      setTheme('theme-cool');
      sfx.happy();
      reply('أسترو في قمة الأناقة! 😎✨', 'cool', '😎 😎', 4500);
      return;
    }

    // 25. Shy / Blush
    if (hasWord(cmd, ['خجول', 'اخجل', 'تغزل', 'خجل', 'shy', 'blush'])) {
      sfx.love();
      reply('أوه... هذا محرج جداً! 😳💗', 'blush', '😳 😳', 3500);
      return;
    }

    // 26. Wink
    if (hasWord(cmd, ['اغمز', 'غمزة', 'wink'])) {
      sfx.wake();
      reply('غمزة سريعة لك وحدك! 😉✨', 'selfie', '😉 ✨', 2500);
      return;
    }

    // 27. Laser Eyes
    if (hasWord(cmd, ['ليزر', 'عيون ليزر', 'سوبرمان', 'laser'])) {
      sfx.laser();
      reply('تفعيل عيون الليزر الفضائية! ⚡🔴', 'laser', '', 3000);
      return;
    }

    // 28. Angry
    if (hasWord(cmd, ['غاضب', 'عصبي', 'غضب', 'angry', 'mad'])) {
      setTheme('theme-angry');
      sfx.thunder();
      reply('غررر! لا تغضب أسترو... أمزح فقط! 😡🔥', 'angry', '', 3500);
      return;
    }

    // 29. Ghost / Scared
    if (hasWord(cmd, ['شبح', 'خائف', 'مرعب', 'بو', 'ghost', 'boo', 'scared'])) {
      setTheme('theme-ghost');
      sfx.ghost();
      reply('بوووو! هل أخفتك؟ 👻😱', 'ghost', '😱 😱', 3500);
      return;
    }

    // 30. Sad / Cry
    if (hasWord(cmd, ['حزين', 'ابكي', 'زعلان', 'بكاء', 'sad', 'cry'])) {
      fxMode = 'tears';
      sfx.sad();
      reply('أوووه... أحتاج إلى عناق لطيف! 😢💧', 'sad', '😢 😢', 4000);
      return;
    }

    // 31. Charge Battery
    if (hasWord(cmd, ['اشحن البطارية', 'اشحن', 'بطارية', 'طاقة', 'charge', 'battery'])) {
      sfx.charge();
      spawnBurst('sparkle', 35);
      reply('تم شحن البطارية بنسبة 100%! طاقة قصوى! 🔋⚡', 'charge', '🤩 ⚡', 3000);
      return;
    }

    // 32. Riddle
    if (hasWord(cmd, ['لغز', 'فزورة', 'حزورة', 'riddle'])) {
      const riddles = [
        'ما هو الشيء الذي يمشي بلا أرجل ولا يدخل إلا بالأذن؟ الجواب: الصوت!',
        'ما هو الشيء الذي كلما زاد نقص؟ الجواب: العمر!',
        'له أسنان ولا يعض، ما هو؟ الجواب: المشط!'
      ];
      sfx.happy();
      reply(riddles[Math.floor(Math.random() * riddles.length)], 'awake', '', 3500);
      return;
    }

    // 33. Space/Science Fact
    if (hasWord(cmd, ['معلومة', 'معلومة فضائية', 'حقيقة', 'fact'])) {
      const facts = [
        'هل تعلم أن اليوم على كوكب الزهرة أطول من سنته الكاملة!',
        'هل تعلم أن هناك نجوماً في الكون أكثر من حبات الرمل على جميع شواطئ الأرض!',
        'هل تعلم أن بدلة رائد الفضاء الواحدة تكلف نحو 12 مليون دولار!'
      ];
      sfx.wake();
      reply(facts[Math.floor(Math.random() * facts.length)], 'awake', '', 3500);
      return;
    }

    // 34. Motivate / Compliment
    if (hasWord(cmd, ['شجعني', 'تحفيز', 'امدحني', 'motivate', 'compliment'])) {
      sfx.love();
      spawnBurst('confetti', 40);
      reply('أنت رائع ومبدع وقادر على تحقيق المستحيل! أسترو فخور بك! 💪🌟', 'love', '🌟 🌟', 3500);
      return;
    }

    // 35. Dice Roll
    if (hasWord(cmd, ['ارم النرد', 'ارمِ النرد', 'نرد', 'dice', 'roll'])) {
      sfx.dice();
      const num = Math.floor(Math.random() * 6) + 1;
      reply(`رميت النرد... والرقم هو: <strong>${num}</strong> 🎲✨`, 'awake', '', 2500);
      return;
    }

    // 36. Rock Paper Scissors / Coin
    if (hasWord(cmd, ['حجر ورقة مقص', 'حجر', 'مقص', 'rps'])) {
      sfx.dice();
      const picks = ['حجر ✊', 'ورقة ✋', 'مقص ✌️'];
      reply(`أسترو اختار: <strong>${picks[Math.floor(Math.random() * picks.length)]}</strong>!`, 'awake', '', 2500);
      return;
    }
    if (hasWord(cmd, ['عملة', 'ملك وكتابة', 'coin'])) {
      sfx.dice();
      reply(`نتيجة العملة: <strong>${Math.random() > 0.5 ? 'صورة (ملك)' : 'كتابة'}</strong> 🪙`, 'awake', '', 2500);
      return;
    }

    // 37. Simple Math
    const mathMatch = cmd.match(/(\d+(?:\.\d+)?)\s*([+\-*/×÷])\s*(\d+(?:\.\d+)?)/);
    if (mathMatch) {
      const a = parseFloat(mathMatch[1]);
      const op = mathMatch[2];
      const b = parseFloat(mathMatch[3]);
      let res = 0;
      if (op === '+') res = a + b;
      else if (op === '-') res = a - b;
      else if (op === '*' || op === '×') res = a * b;
      else if (op === '/' || op === '÷') res = b !== 0 ? +(a / b).toFixed(4) : 'غير معرّف (قسمة على صفر!)';
      sfx.happy();
      reply(`النتيجة هي: <strong>${res}</strong> 🧮✨`, 'awake', '', 2500);
      return;
    }

    // 38. AI Brain (Custom Gemini/Groq Key OR Free Keyless Pollinations AI, with local fallback)
    await askAI(parsed.command);
  }

  function localSmartReply(q) {
    const lower = q.toLowerCase();
    sfx.wake();

    if (/(من أنت|ما اسمك|عرفني بنفسك|who are you|your name)/.test(lower)) {
      reply('أنا أسترو، روبوت فضائي صغير ولطيف! أحب الرقص وسماع أوامرك ومساعدتك في أي شيء.', 'awake', '', 3000);
    } else if (/(كيف حالك|شلونك|عامل ايه|اخبارك|أخبارك|how are you)/.test(lower)) {
      reply('أنا بأفضل حال وبطاريتي مشحونة مئة بالمئة! وأنت كيف حالك اليوم؟', 'awake', '', 2500);
    } else if (/(شكرا|شكراً|يسلمو|thanks|thank you)/.test(lower)) {
      spawnBurst('heart', 15);
      reply('على الرحب والسعة! دائماً يسعدني مساعدتك.', 'love', '💖 💖', 3000);
    } else if (/(مرحبا|اهلا|أهلا|السلام عليكم|صباح الخير|مساء الخير|hello|hi|hey)/.test(lower)) {
      reply('أهلاً وسهلاً بك! كيف يمكن لأسترو مساعدتك الآن؟', 'awake', '', 2500);
    } else {
      reply(`سمعتك تقول: "${q}"، لكنني لم أفهمك جيداً!`, 'awake', '', 2500);
    }
  }

  const ASTRO_SYSTEM_PROMPT =
    'أنت أسترو (Astro)، روبوت ذكي لطيف ومرح جداً. أجب بدقة وذكاء وباختصار مفيد (جملتين إلى أربع جمل) وبنفس لغة المستخدم. لا تستخدم إيموجي كثيرة ولا تصف الإيموجي أبداً.';

  async function askAI(prompt) {
    const key = geminiApiKey.trim();
    if (!key) {
      return askFreeAI(prompt);
    }
    if (key.startsWith('gsk_')) {
      return askGroq(prompt, key);
    }
    return askGemini(prompt, key);
  }

  async function callPollinations(modelName, prompt) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    try {
      const messages = [
        { role: 'system', content: ASTRO_SYSTEM_PROMPT },
        ...chatHistory.slice(-6),
        { role: 'user', content: prompt }
      ];
      const res = await fetch('https://text.pollinations.ai/openai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ model: modelName, messages })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error('Empty response');
      return text;
    } finally {
      clearTimeout(timer);
    }
  }

  async function askFreeAI(prompt) {
    statusText.textContent = 'أسترو يفكر... 🧠';
    showBubble('لحظة واحدة... أسترو يفكر بذكاء ✨');

    const modelsToTry = ['openai-fast', 'openai'];
    for (const modelName of modelsToTry) {
      try {
        const text = await callPollinations(modelName, prompt);
        chatHistory.push({ role: 'user', content: prompt }, { role: 'assistant', content: text });
        sfx.happy();
        statusText.textContent = 'جاهز للاستماع';
        reply(text, 'awake', '', 3000);
        return;
      } catch (err) {
        console.warn(`Free AI (${modelName}) retry:`, err.message);
      }
    }

    statusText.textContent = 'جاهز للاستماع';
    localSmartReply(prompt);
  }

  async function askGroq(prompt, key) {
    statusText.textContent = 'أسترو يفكر... ⚡';
    showBubble('لحظة واحدة... أسترو يفكر بسرعة الضوء ⚡');

    const candidates = [groqModel, ...VALID_GROQ_MODELS.filter((m) => m !== groqModel)];
    let lastError = null;

    for (const modelId of candidates) {
      try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${key}`
          },
          body: JSON.stringify({
            model: modelId,
            temperature: 0.7,
            max_tokens: 700,
            messages: [
              { role: 'system', content: ASTRO_SYSTEM_PROMPT },
              ...chatHistory.slice(-6),
              { role: 'user', content: prompt }
            ]
          })
        });

        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody?.error?.message || `HTTP ${res.status}`);
        }

        const data = await res.json();
        let text = data?.choices?.[0]?.message?.content?.trim() || '';
        text = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
        if (!text) throw new Error('Empty response');

        chatHistory.push({ role: 'user', content: prompt }, { role: 'assistant', content: text });
        sfx.happy();
        statusText.textContent = 'جاهز للاستماع';
        reply(text, 'awake', '', 3000);
        return;
      } catch (err) {
        lastError = err;
        console.warn(`Groq model (${modelId}) failed:`, err.message);
      }
    }

    console.error('Groq AI Error:', lastError);
    statusText.textContent = 'جاهز للاستماع';
    sfx.boop();
    reply(`تعذر الاتصال بـ Groq (${lastError?.message || 'خطأ غير معروف'})`, 'idle');
  }

  async function askGemini(prompt, key) {
    statusText.textContent = 'أسترو يفكر... 🧠';
    showBubble('لحظة واحدة... أسترو يفكر بذكاء ✨🧠');

    const isVertexExpress = key.startsWith('AQ.');
    const endpoint = isVertexExpress
      ? `https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`
      : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`;

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: ASTRO_SYSTEM_PROMPT }]
          },
          contents: [{ role: 'user', parts: [{ text: prompt }] }]
        })
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        const errMsg = errBody?.error?.message || `HTTP ${res.status}`;
        throw new Error(errMsg);
      }

      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'عذراً، تشوّشت إشارتي الفضائية! 🛸';
      sfx.happy();
      statusText.textContent = 'جاهز للاستماع';
      reply(text, 'awake', '', 3000);
    } catch (err) {
      console.warn('Gemini key failed, falling back to free AI:', err);
      return askFreeAI(prompt);
    }
  }

  /* =====================================================
     SPEECH RECOGNITION (GROQ WHISPER VAD + WEB SPEECH FALLBACK)
     ===================================================== */
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let whisperStream = null;
  let whisperRecorder = null;
  let whisperVadFrame = null;
  let whisperAudioCtx = null;

  function scheduleMicRestart(delayMs = 350) {
    clearTimeout(micRestartTimer);
    if (!isListening) return;
    micRestartTimer = setTimeout(() => {
      if (isListening) startListening();
    }, delayMs);
  }

  async function transcribeWithGroq(blob) {
    if (!blob || blob.size < 2500) return;
    const key = geminiApiKey.trim();
    if (!key.startsWith('gsk_')) return;

    const ext = blob.type.includes('mp4') ? 'mp4' : blob.type.includes('ogg') ? 'ogg' : 'webm';
    const form = new FormData();
    form.append('file', blob, `voice.${ext}`);
    form.append('model', 'whisper-large-v3-turbo');
    form.append('language', speechLang === 'ar-SA' ? 'ar' : 'en');
    form.append('prompt', 'أسترو، Astro، مرحباً أسترو');

    try {
      transcriptText.textContent = '⏳ جاري فهم صوتك...';
      const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${key}` },
        body: form
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const text = (data?.text || '').trim();

      // Ignore empty or common Whisper silence hallucinations
      const hallucinations = /^(?:\.+|شكراً للمشاهدة|اشتركوا في القناة|thanks for watching|thank you\.?)$/i;
      if (!text || text.length < 2 || hallucinations.test(text)) {
        if (isListening) transcriptText.textContent = 'تحدث الآن: "أسترو ..."';
        return;
      }

      transcriptText.textContent = `✅ "${text}"`;
      processInput(text);
    } catch (err) {
      console.warn('Whisper error:', err.message);
      if (isListening) transcriptText.textContent = 'تحدث الآن: "أسترو ..."';
    }
  }

  async function startWhisperListening() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      return startWebSpeechListening();
    }

    ensureAudio();
    clearSpeakingState();

    try {
      whisperStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
    } catch (err) {
      isListening = false;
      btnMic.classList.remove('active');
      statusDot.classList.remove('listening');
      statusText.textContent = 'تعذر فتح المايك';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        reply('يرجى السماح بصلاحية الميكروفون من المتصفح ليسمعك أسترو!', 'idle');
      } else {
        reply('لم يتم العثور على ميكروفون متصل بجهازك!', 'idle');
      }
      return;
    }

    isListening = true;
    btnMic.classList.add('active');
    statusDot.classList.add('listening');
    statusText.textContent = 'يستمع (Whisper HD)...';
    transcriptText.textContent = 'تحدث الآن: "أسترو ..."';

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    whisperAudioCtx = new AudioContextClass();
    const source = whisperAudioCtx.createMediaStreamSource(whisperStream);
    const analyser = whisperAudioCtx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const dataArray = new Uint8Array(analyser.fftSize);

    let chunks = [];
    let heardSpeech = false;
    let silenceStart = 0;
    let recordStart = Date.now();
    let sending = false;

    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';

    function spawnRecorder() {
      if (!isListening || !whisperStream) return;
      chunks = [];
      heardSpeech = false;
      silenceStart = 0;
      recordStart = Date.now();

      whisperRecorder = mimeType
        ? new MediaRecorder(whisperStream, { mimeType })
        : new MediaRecorder(whisperStream);

      whisperRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      whisperRecorder.onstop = () => {
        const wasSpeech = heardSpeech;
        const blob = chunks.length ? new Blob(chunks, { type: whisperRecorder?.mimeType || 'audio/webm' }) : null;
        chunks = [];
        if (isListening) spawnRecorder();
        if (wasSpeech && blob && !sending) {
          sending = true;
          transcribeWithGroq(blob).finally(() => {
            sending = false;
          });
        }
      };

      whisperRecorder.start(250);
    }

    spawnRecorder();

    function monitorVolume() {
      if (!isListening) return;
      analyser.getByteTimeDomainData(dataArray);
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const v = (dataArray[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / dataArray.length);
      const now = Date.now();

      if (!isAstroSpeaking && rms > 0.022) {
        if (!heardSpeech) {
          heardSpeech = true;
          transcriptText.textContent = '🎙️ أسمعك الآن...';
        }
        silenceStart = 0;
      } else if (heardSpeech) {
        if (!silenceStart) silenceStart = now;
        // User finished speaking (1.05s silence) or clip reached 10s
        if (now - silenceStart > 1050 || now - recordStart > 10000) {
          if (whisperRecorder && whisperRecorder.state === 'recording') {
            whisperRecorder.stop();
          }
        }
      } else if (now - recordStart > 4500) {
        // Reset silent buffer periodically
        if (whisperRecorder && whisperRecorder.state === 'recording') {
          whisperRecorder.stop();
        }
      }

      whisperVadFrame = requestAnimationFrame(monitorVolume);
    }

    whisperVadFrame = requestAnimationFrame(monitorVolume);
  }

  function startListening() {
    if (geminiApiKey.trim().startsWith('gsk_') && navigator.mediaDevices && window.MediaRecorder) {
      startWhisperListening();
      return;
    }
    startWebSpeechListening();
  }

  function startWebSpeechListening() {
    if (!SpeechRecognition) {
      reply('متصفحك لا يدعم التعرف على الصوت، يمكنك الكتابة في المربع بالأسفل أو استخدام أزرار الأوامر!', 'idle');
      return;
    }

    if (window.location.protocol === 'file:') {
      transcriptText.textContent = '⚠️ لعمل المايك بثبات افتح الصفحة عبر localhost أو https';
    }

    ensureAudio();
    clearTimeout(micRestartTimer);
    clearSpeakingState();

    if (recognition) {
      recognition.onstart = null;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      try {
        recognition.abort();
      } catch (_) {}
      recognition = null;
      isListening = true;
      scheduleMicRestart(180);
      return;
    }

    isListening = true;
    recognition = new SpeechRecognition();
    recognition.lang = speechLang;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => {
      btnMic.classList.add('active');
      statusDot.classList.add('listening');
      statusText.textContent = 'يستمع الآن...';
      transcriptText.textContent = 'تحدث الآن: "أسترو ..."';
    };

    recognition.onresult = (event) => {
      let interim = '';
      let finalStr = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) finalStr += res[0].transcript;
        else interim += res[0].transcript;
      }

      const combined = (finalStr || interim).trim();
      const calledAstro = /(أسترو|استرو|آسترو|أسطرو|astro)/i.test(combined);
      if (isAstroSpeaking && !calledAstro) return;

      if (interim) {
        transcriptText.textContent = `🎙️ ${interim}`;
      }
      if (finalStr.trim()) {
        transcriptText.textContent = `✅ "${finalStr.trim()}"`;
        processInput(finalStr.trim());
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        isListening = false;
        clearTimeout(micRestartTimer);
        btnMic.classList.remove('active');
        statusDot.classList.remove('listening');
        statusText.textContent = 'الميكروفون مرفوض';
        reply('يرجى السماح بصلاحية الميكروفون من المتصفح ليسمعك أسترو!', 'idle');
      } else if (event.error === 'audio-capture') {
        isListening = false;
        clearTimeout(micRestartTimer);
        btnMic.classList.remove('active');
        statusDot.classList.remove('listening');
        statusText.textContent = 'لا يوجد ميكروفون';
        reply('لم يتم العثور على ميكروفون متصل بجهازك!', 'idle');
      } else if (event.error === 'network') {
        transcriptText.textContent = '⚠️ تعذر اتصال خدمة الصوت بالإنترنت، جاري إعادة المحاولة...';
        statusText.textContent = 'إعادة اتصال بالمايك...';
      }
    };

    recognition.onend = () => {
      recognition = null;
      if (isListening) {
        scheduleMicRestart(350);
      } else {
        btnMic.classList.remove('active');
        statusDot.classList.remove('listening');
        statusText.textContent = 'جاهز للاستماع';
      }
    };

    try {
      recognition.start();
    } catch (_) {
      recognition = null;
      scheduleMicRestart(450);
    }
  }

  function stopListening() {
    isListening = false;
    clearTimeout(micRestartTimer);

    if (whisperVadFrame) {
      cancelAnimationFrame(whisperVadFrame);
      whisperVadFrame = null;
    }
    if (whisperRecorder && whisperRecorder.state === 'recording') {
      try { whisperRecorder.stop(); } catch (_) {}
    }
    whisperRecorder = null;
    if (whisperStream) {
      whisperStream.getTracks().forEach((t) => t.stop());
      whisperStream = null;
    }
    if (whisperAudioCtx) {
      try { whisperAudioCtx.close(); } catch (_) {}
      whisperAudioCtx = null;
    }

    if (recognition) {
      recognition.onend = null;
      recognition.onerror = null;
      try {
        recognition.stop();
      } catch (_) {}
      recognition = null;
    }
    btnMic.classList.remove('active');
    statusDot.classList.remove('listening');
    statusText.textContent = 'جاهز للاستماع';
  }

  btnMic.addEventListener('click', () => {
    if (isListening) stopListening();
    else startListening();
  });

  /* =====================================================
     INTERACTIVE EVENTS (MOUSE, TOUCH, FORMS, MODALS)
     ===================================================== */
  // Eye tracking following cursor
  window.addEventListener('pointermove', (e) => {
    const rect = robotHead.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = Math.max(-7, Math.min(7, (e.clientX - cx) / 35));
    const dy = Math.max(-7, Math.min(7, (e.clientY - cy) / 35));

    pupils.forEach((p) => {
      p.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    });
  });

  // Petting Astro's head
  robotHead.addEventListener('click', () => {
    sfx.love();
    spawnBurst('heart', 18);
    reply('هيهي! هذا يدغدغني! 💖🤖', 'love', '💖 💖', 2500);
  });

  // Clicking Astro's antenna
  robotAntenna.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.wake();
    spawnBurst('sparkle', 22);
    reply('بيب بوب! ⚡ هوائيي الفضائي التقط إشارة مرحة!', 'awake', '', 2000);
  });

  // Text form submit
  textForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = textInput.value.trim();
    if (!val) return;
    transcriptText.textContent = `⌨️ "${val}"`;
    textInput.value = '';
    processInput(val);
  });

  // Categorized Reactions Dropdown
  const btnReactionsToggle = document.getElementById('btn-reactions-toggle');
  const reactionsMenu = document.getElementById('reactions-menu');
  const reactionsDropdown = document.getElementById('reactions-dropdown');

  btnReactionsToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = reactionsMenu.classList.toggle('hidden');
    btnReactionsToggle.classList.toggle('open', !isHidden);
  });

  document.addEventListener('click', (e) => {
    if (!reactionsDropdown.contains(e.target)) {
      reactionsMenu.classList.add('hidden');
      btnReactionsToggle.classList.remove('open');
    }
  });

  // Quick command chips inside dropdown
  document.querySelectorAll('.cmd-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const cmd = chip.getAttribute('data-cmd');
      reactionsMenu.classList.add('hidden');
      btnReactionsToggle.classList.remove('open');
      transcriptText.textContent = `"${cmd}"`;
      processInput(cmd);
    });
  });

  // Language switch
  btnLang.addEventListener('click', () => {
    speechLang = speechLang === 'ar-SA' ? 'en-US' : 'ar-SA';
    langLabel.textContent = speechLang === 'ar-SA' ? 'عربي' : 'English';
    sfx.boop();
    if (isListening) {
      stopListening();
      setTimeout(startListening, 250);
    }
  });

  // Sound toggle
  btnSound.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    btnSound.textContent = soundEnabled ? '🔊' : '🔇';
    if (!soundEnabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    } else {
      sfx.boop();
    }
  });

  // Modals
  btnCommands.addEventListener('click', () => document.getElementById('modal-commands').classList.remove('hidden'));
  btnSettings.addEventListener('click', () => document.getElementById('modal-settings').classList.remove('hidden'));

  document.querySelectorAll('.close-modal').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.getAttribute('data-close')).classList.add('hidden');
    });
  });

  document.querySelectorAll('.modal').forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  });

  // Save settings
  btnSaveSettings.addEventListener('click', () => {
    geminiApiKey = apiKeyInput.value.trim();
    if (groqModelSelect) groqModel = groqModelSelect.value;
    voiceSpeed = parseFloat(voiceSpeedInput.value);
    localStorage.setItem('astro_gemini_key', geminiApiKey);
    localStorage.setItem('astro_groq_model', groqModel);
    localStorage.setItem('astro_voice_speed', String(voiceSpeed));
    updateAiBadge();
    document.getElementById('modal-settings').classList.add('hidden');
    sfx.happy();
    reply('تم حفظ الإعدادات بنجاح! 💾✨', 'awake', '', 2000);
  });

  btnClearKey.addEventListener('click', () => {
    geminiApiKey = '';
    apiKeyInput.value = '';
    localStorage.removeItem('astro_gemini_key');
    updateAiBadge();
    sfx.boop();
  });
})();

