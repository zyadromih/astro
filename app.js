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
  const voiceSpeedInput = document.getElementById('voice-speed');
  const btnSaveSettings = document.getElementById('btn-save-settings');
  const btnClearKey = document.getElementById('btn-clear-key');
  const pupils = document.querySelectorAll('.pupil');

  // State
  let soundEnabled = true;
  let speechLang = 'ar-SA'; // 'ar-SA' or 'en-US'
  let isListening = false;
  let recognition = null;
  let geminiApiKey = localStorage.getItem('astro_gemini_key') || '';
  let voiceSpeed = parseFloat(localStorage.getItem('astro_voice_speed') || '1.05');
  let activeTheme = 'theme-space';
  let moodResetTimer = null;

  // Initialize settings UI
  apiKeyInput.value = geminiApiKey;
  voiceSpeedInput.value = voiceSpeed;
  updateAiBadge();

  function updateAiBadge() {
    if (geminiApiKey.trim()) {
      aiModeBadge.textContent = '✨ الذكاء: Gemini AI متصل';
    } else {
      aiModeBadge.textContent = '🧠 الذكاء: محلي ذكي';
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

  function speak(text) {
    if (!soundEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    // Strip emojis & HTML for cleaner speech
    const clean = text.replace(/<[^>]*>/g, '').replace(/[\u{1F300}-\u{1FAFF}]/gu, '');
    const utter = new SpeechSynthesisUtterance(clean);
    const isArabic = /[\u0600-\u06FF]/.test(clean);
    utter.lang = isArabic ? 'ar-SA' : 'en-US';
    utter.pitch = 1.25;
    utter.rate = voiceSpeed;

    const voices = window.speechSynthesis.getVoices();
    const matched = voices.find((v) => v.lang.startsWith(isArabic ? 'ar' : 'en'));
    if (matched) utter.voice = matched;

    utter.onstart = () => robotWrapper.classList.add('is-speaking');
    utter.onend = () => robotWrapper.classList.remove('is-speaking');
    utter.onerror = () => robotWrapper.classList.remove('is-speaking');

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

  function extractCommand(raw) {
    const text = raw.trim();
    const lower = text.toLowerCase();

    // Match Arabic & English variations of "Astro"
    const wakeRegex = /^(?:يا\s+)?(?:أسترو|استرو|آسترو|astro|hey\s+astro|hi\s+astro)[،,!.\s:]*/i;
    const hasWake = wakeRegex.test(text) || /\bastro\b/i.test(lower) || /(أسترو|استرو|آسترو)/.test(text);

    if (wakeWordOnlyCheckbox.checked && !hasWake) {
      return { ignored: true };
    }

    const stripped = text.replace(wakeRegex, '').replace(/\bastro\b/gi, '').replace(/(أسترو|استرو|آسترو)/g, '').trim();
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
    if (/(ارقص|رقص|رقصة|dance|boogie)/.test(cmd)) {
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
    if (/(حفلة|ديسكو|احتفال|party|disco)/.test(cmd)) {
      setTheme('theme-party');
      screenOverlay.className = 'screen-overlay disco-lights';
      fxMode = 'confetti';
      sfx.party();
      spawnBurst('confetti', 80);
      reply('وضع الحفلة مفعّل! 🎉🥳 لنشعل الأجواء بالألوان والموسيقى!', 'party', '🤩 🤩', 7000);
      return;
    }

    // 3. Love / Hearts
    if (/(أحبك|احبك|حب|قلب|لطيف|love|heart|cute)/.test(cmd)) {
      setTheme('theme-love');
      screenOverlay.className = 'screen-overlay';
      fxMode = 'hearts';
      sfx.love();
      spawnBurst('heart', 30);
      reply('أوووه! وأنا أحبك أيضاً يا أعز صديق! 💖🤖✨', 'love', '💖 💖', 6000);
      return;
    }

    // 4. Rocket Launch
    if (/(صاروخ|انطلق|فضاء|سافر|rocket|launch|blast off)/.test(cmd)) {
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
    if (/(هاكر|ماتريكس|برمجة|كود|hacker|matrix|cyber)/.test(cmd)) {
      setTheme('theme-matrix');
      screenOverlay.className = 'screen-overlay';
      fxMode = 'matrix';
      sfx.matrix();
      reply('تم تفعيل وضع الهاكر السيبراني... 💻🟢 أهلاً بك في الماتريكس!', 'idle');
      return;
    }

    // 6. Rainbow / Magic
    if (/(قوس قزح|سحر|rainbow|magic)/.test(cmd)) {
      setTheme('theme-rainbow');
      screenOverlay.className = 'screen-overlay';
      fxMode = 'rainbow';
      sfx.happy();
      spawnBurst('sparkle', 60);
      reply('أبرا كادابرا! ✨🌈 تلوّنت الشاشة بألوان قوس قزح الساحرة!', 'awake', '', 3000);
      return;
    }

    // 7. Selfie / Flash
    if (/(سيلفي|صورة|صورني|كاميرا|selfie|photo|picture)/.test(cmd)) {
      sfx.selfie();
      screenOverlay.className = 'screen-overlay flash';
      setTimeout(() => {
        screenOverlay.className = 'screen-overlay';
      }, 180);
      reply('تشيييز! 📸😉 أحلى صورة سيلفي مع أسترو!', 'selfie', '😉 ✨', 3500);
      return;
    }

    // 8. Spin / Dizzy
    if (/(دور|دوّر|لف|دوران|spin|flip)/.test(cmd)) {
      sfx.happy();
      spawnBurst('confetti', 35);
      reply('واااو! الدنيا تدور بي! 😵‍💫🌀', 'spin', '😵 😵', 2200);
      return;
    }

    // 9. Sleep
    if (/(نام|نوم|تصبح على خير|نعسان|sleep|goodnight|nap)/.test(cmd)) {
      setTheme('theme-sleep');
      screenOverlay.className = 'screen-overlay';
      fxMode = 'stars';
      sfx.sleep();
      reply('حسناً... تصبح على خير... Zzz 😴🌙', 'sleep', '😌 😌');
      return;
    }

    // 10. Wake / Normal / Reset
    if (/(استيقظ|اصحى|عادي|طبيعي|ارجع|wake|normal|reset)/.test(cmd)) {
      setTheme('theme-space');
      screenOverlay.className = 'screen-overlay';
      fxMode = 'stars';
      sfx.wake();
      statusText.textContent = 'جاهز للاستماع';
      reply('عدتُ بنشاط كامل! ☀️🚀 كيف أساعدك الآن؟', 'awake', '', 2500);
      return;
    }

    // 11. Change Theme Color
    if (/(غير اللون|غيّر اللون|لون|ثيم|theme|color)/.test(cmd)) {
      const themes = ['theme-space', 'theme-party', 'theme-love', 'theme-matrix', 'theme-rainbow', 'theme-rocket'];
      const next = themes[(themes.indexOf(activeTheme) + 1) % themes.length];
      setTheme(next);
      fxMode = next === 'theme-matrix' ? 'matrix' : next === 'theme-love' ? 'hearts' : 'stars';
      sfx.happy();
      reply('تم تغيير ألوان الشاشة! 🎨✨ ما رأيك بهذا المظهر؟', 'awake', '', 2000);
      return;
    }

    // 12. Joke
    if (/(نكتة|اضحكني|مزحة|joke|funny)/.test(cmd)) {
      sfx.happy();
      const isEn = /[a-z]/i.test(cmd) && !/[\u0600-\u06FF]/.test(cmd);
      const list = isEn ? jokesEn : jokesAr;
      const joke = list[Math.floor(Math.random() * list.length)];
      reply(joke, 'awake', '', 3500);
      return;
    }

    // 13. Time
    if (/(الساعة|الوقت|كم الساعة|time|clock)/.test(cmd)) {
      sfx.wake();
      const now = new Date();
      const timeStr = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
      reply(`الساعة الآن هي <strong>${timeStr}</strong> 🕒✨`, 'awake', '', 2500);
      return;
    }

    // 14. Simple Math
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

    // 15. Gemini AI or Smart Local Brain
    if (geminiApiKey.trim()) {
      await askGemini(parsed.command);
    } else {
      localSmartReply(parsed.command);
    }
  }

  function localSmartReply(q) {
    const lower = q.toLowerCase();
    sfx.wake();

    if (/(من أنت|ما اسمك|عرفني بنفسك|who are you|your name)/.test(lower)) {
      reply('أنا <strong>أسترو (Astro)</strong>، روبوت فضائي صغير ولطيف! 🤖🚀 أحب الرقص وسماع أوامرك!', 'awake', '', 3000);
    } else if (/(كيف حالك|شلونك|عامل ايه|how are you)/.test(lower)) {
      reply('أنا بأفضل حال وبطاريتي مشحونة 100%! 🔋⚡ وأنت كيف حالك؟', 'awake', '', 2500);
    } else if (/(شكرا|شكراً|يسلمو|thanks|thank you)/.test(lower)) {
      spawnBurst('heart', 15);
      reply('على الرحب والسعة! دائماً يسعدني مساعدتك 💖🤖', 'love', '💖 💖', 3000);
    } else if (/(مرحبا|اهلا|أهلا|السلام عليكم|hello|hi|hey)/.test(lower)) {
      reply('أهلاً وسهلاً بك! 👋✨ جرّب أن تقول لي "أسترو ارقص" أو "أسترو وضع الحفلة"!', 'awake', '', 2500);
    } else {
      reply(`سمعتك تقول: "<strong>${q}</strong>"! 🤖✨ يمكنك تجربة أوامر مثل: ارقص، صاروخ، هاكر، نكتة — أو أضف مفتاح Gemini في ⚙️ الذكاء لأجيب عن أي سؤال!`, 'awake', '', 2500);
    }
  }

  async function askGemini(prompt) {
    statusText.textContent = 'أسترو يفكر... 🧠';
    showBubble('لحظة واحدة... أسترو يفكر بذكاء ✨🧠');

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiApiKey.trim())}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{
                text: 'أنت أسترو (Astro)، روبوت فضائي صغير لطيف ومرح جداً. أجب باختصار (جملتين إلى ثلاث جمل كحد أقصى) وبأسلوب ودود ومرح مع إيموجي لطيفة. أجب بنفس لغة المستخدم.'
              }]
            },
            contents: [{ parts: [{ text: prompt }] }]
          })
        }
      );

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'عذراً، تشوّشت إشارتي الفضائية! 🛸';
      sfx.happy();
      statusText.textContent = 'جاهز للاستماع';
      reply(text, 'awake', '', 3000);
    } catch (err) {
      statusText.textContent = 'جاهز للاستماع';
      sfx.boop();
      reply('تعذر الاتصال بالذكاء الاصطناعي الآن، تأكد من مفتاح API أو الاتصال بالإنترنت! 🛸', 'idle');
    }
  }

  /* =====================================================
     SPEECH RECOGNITION (MICROPHONE)
     ===================================================== */
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  function startListening() {
    if (!SpeechRecognition) {
      reply('متصفحك لا يدعم التعرف على الصوت، يمكنك الكتابة في المربع بالأسفل أو استخدام أزرار الأوامر! 💬', 'idle');
      return;
    }

    ensureAudio();
    recognition = new SpeechRecognition();
    recognition.lang = speechLang;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => {
      isListening = true;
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

      if (interim) {
        transcriptText.textContent = `🎙️ ${interim}`;
      }
      if (finalStr.trim()) {
        transcriptText.textContent = `✅ "${finalStr.trim()}"`;
        processInput(finalStr.trim());
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed') {
        isListening = false;
        btnMic.classList.remove('active');
        statusDot.classList.remove('listening');
        statusText.textContent = 'الميكروفون مرفوض';
        reply('يرجى السماح بصلاحية الميكروفون من المتصفح ليسمعك أسترو! 🎤', 'idle');
      }
    };

    recognition.onend = () => {
      if (isListening) {
        try {
          recognition.start();
        } catch (_) {
          // Ignore restart race
        }
      } else {
        btnMic.classList.remove('active');
        statusDot.classList.remove('listening');
        statusText.textContent = 'جاهز للاستماع';
      }
    };

    try {
      recognition.start();
    } catch (_) {}
  }

  function stopListening() {
    isListening = false;
    if (recognition) {
      recognition.stop();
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

  // Quick command chips
  document.querySelectorAll('.cmd-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const cmd = chip.getAttribute('data-cmd');
      transcriptText.textContent = `✨ "${cmd}"`;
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
    voiceSpeed = parseFloat(voiceSpeedInput.value);
    localStorage.setItem('astro_gemini_key', geminiApiKey);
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

