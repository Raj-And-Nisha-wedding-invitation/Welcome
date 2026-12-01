/* ==========================================================================
   WEDDING INVITATION INTERACTIVE CONTROLLER
   ========================================================================== */

(function () {
  "use strict";

  const CFG = window.WEDDING_CONFIG || {};

  // --------------------------------------------------------------------------
  // 1. CONFIG HYDRATION & DYNAMIC CONTENT
  // --------------------------------------------------------------------------
  function getByPath(obj, path) {
    return path.split(".").reduce((acc, key) => (acc ? acc[key] : undefined), obj);
  }

  function hydrateBindings() {
    document.querySelectorAll("[data-bind]").forEach((el) => {
      const key = el.getAttribute("data-bind");
      const val = getByPath(CFG, key);
      if (typeof val === "string" && val.length > 0) {
        el.textContent = val;
      }
    });

    if (CFG.couple) {
      document.title = `${CFG.couple.groomFirst} & ${CFG.couple.brideFirst} — Wedding Invitation`;
    }
    if (CFG.saveTheDate && CFG.saveTheDate.promptBeforeReveal) {
      const cap = document.getElementById("scratch-caption");
      if (cap) cap.textContent = CFG.saveTheDate.promptBeforeReveal;
    }
  }

  // --------------------------------------------------------------------------
  // 2. TOAST HELPER
  // --------------------------------------------------------------------------
  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById("toast-banner");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 3200);
  }

  // --------------------------------------------------------------------------
  // 3. SOFT AMBIENT ROMANTIC MELODY (WEB AUDIO API — ZERO EXTERNAL DEPENDENCY)
  // --------------------------------------------------------------------------
  const MusicPlayer = (() => {
    let ctx = null;
    let isPlaying = false;
    let loopTimer = null;
    let masterGain = null;
    let stepIndex = 0;

    // Gentle romantic harp/celesta arpeggio notes in D major / warm Raag feel
    const melodyNotes = [
      293.66, 369.99, 440.0, 587.33, 554.37, 440.0, 369.99, 329.63,
      246.94, 369.99, 440.0, 493.88, 440.0, 369.99, 329.63, 293.66,
      220.0, 293.66, 369.99, 440.0, 587.33, 493.88, 440.0, 369.99,
      196.0, 293.66, 329.63, 392.0, 440.0, 369.99, 329.63, 293.66,
    ];

    function ensureContext() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0.16;
        masterGain.connect(ctx.destination);
      }
      if (ctx.state === "suspended") {
        ctx.resume();
      }
      return ctx;
    }

    function playPluck(freq) {
      if (!ctx || !masterGain) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const noteGain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 2, now);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.18, now);
      overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

      noteGain.gain.setValueAtTime(0.001, now);
      noteGain.gain.linearRampToValueAtTime(0.28, now + 0.04);
      noteGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.85);

      osc.connect(noteGain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(noteGain);
      noteGain.connect(masterGain);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 1.9);
      overtone.stop(now + 1.9);
    }

    function updateButtonUi() {
      const btn = document.getElementById("music-toggle-btn");
      if (!btn) return;
      btn.classList.toggle("is-playing", isPlaying);
    }

    function start() {
      if (isPlaying) return;
      if (!ensureContext()) return;
      isPlaying = true;
      updateButtonUi();

      playPluck(melodyNotes[stepIndex % melodyNotes.length]);
      stepIndex += 1;

      loopTimer = setInterval(() => {
        if (!isPlaying) return;
        playPluck(melodyNotes[stepIndex % melodyNotes.length]);
        stepIndex += 1;
      }, 540);
    }

    function stop() {
      isPlaying = false;
      clearInterval(loopTimer);
      loopTimer = null;
      updateButtonUi();
    }

    function toggle() {
      if (isPlaying) {
        stop();
      } else {
        start();
      }
    }

    return { start, stop, toggle };
  })();

  // --------------------------------------------------------------------------
  // 4. INTRO DOORS + CURTAIN REVEAL + HERO SPARKLES
  // --------------------------------------------------------------------------
  function initIntroSequence() {
    const overlay = document.getElementById("intro-overlay");
    const doors = document.getElementById("doors-container");
    const curtains = overlay ? overlay.querySelector(".curtain-stage") : null;
    const skipBtn = document.getElementById("skip-intro-btn");
    const scrollBtn = document.getElementById("hero-scroll-btn");
    const musicBtn = document.getElementById("music-toggle-btn");

    let sequenceStarted = false;
    let sequenceTimers = [];

    function finishIntroImmediately() {
      sequenceTimers.forEach(clearTimeout);
      if (overlay) overlay.classList.add("is-finished");
      document.body.classList.remove("intro-locked");
      document.body.classList.add("hero-revealed");
    }

    function runOpeningChoreography() {
      if (sequenceStarted) return;
      sequenceStarted = true;

      // Gently start music on first user gesture
      MusicPlayer.start();

      if (doors) doors.classList.add("is-opening");

      sequenceTimers.push(
        setTimeout(() => {
          if (curtains) curtains.classList.add("is-parting");
        }, 420)
      );

      sequenceTimers.push(
        setTimeout(() => {
          finishIntroImmediately();
        }, 1750)
      );
    }

    if (doors) {
      doors.addEventListener("click", runOpeningChoreography);
      doors.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          runOpeningChoreography();
        }
      });
    }

    if (skipBtn) {
      skipBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        finishIntroImmediately();
      });
    }

    if (scrollBtn) {
      scrollBtn.addEventListener("click", () => {
        const blessing = document.getElementById("section-blessing");
        if (blessing) {
          blessing.scrollIntoView({ behavior: "smooth" });
        }
      });
    }

    if (musicBtn) {
      musicBtn.addEventListener("click", () => {
        MusicPlayer.toggle();
      });
    }

    // Populate floating hero sparkles
    const sparklesRoot = document.getElementById("hero-sparkles");
    if (sparklesRoot) {
      const positions = [
        [14, 16], [84, 18], [26, 28], [72, 26], [19, 44], [81, 42],
        [45, 14], [58, 48], [32, 62], [68, 64], [22, 74], [78, 72],
      ];
      positions.forEach(([left, top], idx) => {
        const dot = document.createElement("span");
        dot.className = "sparkle-dot";
        dot.style.left = `${left}%`;
        dot.style.top = `${top}%`;
        dot.style.setProperty("--dur", `${4 + (idx % 3)}s`);
        dot.style.setProperty("--delay", `${(idx * 0.4).toFixed(1)}s`);
        sparklesRoot.appendChild(dot);
      });
    }
  }

  // --------------------------------------------------------------------------
  // 5. SCRATCH TO REVEAL HEART CANVAS + .ICS CALENDAR DOWNLOAD
  // --------------------------------------------------------------------------
  function initScratchHeart() {
    const canvas = document.getElementById("scratch-heart-canvas");
    const caption = document.getElementById("scratch-caption");
    const burst = document.getElementById("scratch-burst");
    const saveDateBtn = document.getElementById("save-date-btn");
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const W = canvas.width;
    const H = canvas.height;
    let isDrawing = false;
    let revealed = false;
    let strokeCounter = 0;

    function traceHeartPath(c) {
      c.beginPath();
      c.moveTo(140, 242);
      c.bezierCurveTo(140, 242, 20, 166, 20, 84);
      c.bezierCurveTo(20, 42, 54, 14, 92, 14);
      c.bezierCurveTo(116, 14, 133, 27, 140, 42);
      c.bezierCurveTo(147, 27, 164, 14, 188, 14);
      c.bezierCurveTo(226, 14, 260, 42, 260, 84);
      c.bezierCurveTo(260, 166, 140, 242, 140, 242);
      c.closePath();
    }

    function paintSageGlitterFoil() {
      ctx.save();
      traceHeartPath(ctx);
      ctx.clip();

      // Base sage metallic foil gradient
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, "#aab991");
      grad.addColorStop(0.45, "#8d9f70");
      grad.addColorStop(0.75, "#9dae80");
      grad.addColorStop(1, "#7c8e60");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Subtle foil texture sheen
      const sheen = ctx.createRadialGradient(110, 80, 15, 140, 120, 150);
      sheen.addColorStop(0, "rgba(255, 250, 232, 0.28)");
      sheen.addColorStop(1, "rgba(65, 78, 48, 0.14)");
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, W, H);

      // Multi-tone glitter specks across the heart
      for (let i = 0; i < 650; i++) {
        const x = Math.random() * W;
        const y = Math.random() * H;
        const r = Math.random() * 1.7 + 0.4;
        const alpha = Math.random() * 0.65 + 0.15;
        ctx.fillStyle =
          i % 3 === 0
            ? `rgba(255, 245, 210, ${alpha})`
            : i % 3 === 1
            ? `rgba(218, 228, 196, ${alpha})`
            : `rgba(112, 128, 86, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle inner rose-gold/ivory foil border
      ctx.strokeStyle = "rgba(255, 244, 232, 0.5)";
      ctx.lineWidth = 3;
      traceHeartPath(ctx);
      ctx.stroke();

      ctx.restore();
    }

    paintSageGlitterFoil();

    function spawnSparkle(x, y) {
      if (!burst) return;
      const dot = document.createElement("span");
      dot.className = "burst-particle";
      dot.style.left = `${(x / W) * 100}%`;
      dot.style.top = `${(y / H) * 100}%`;
      const angle = Math.random() * Math.PI * 2;
      const dist = 14 + Math.random() * 24;
      dot.style.setProperty("--tx", `${Math.cos(angle) * dist}px`);
      dot.style.setProperty("--ty", `${Math.sin(angle) * dist}px`);
      burst.appendChild(dot);
      setTimeout(() => dot.remove(), 820);
    }

    function celebrateReveal() {
      if (revealed) return;
      revealed = true;
      canvas.classList.add("is-revealed");
      if (caption && CFG.saveTheDate) {
        caption.textContent =
          CFG.saveTheDate.promptAfterReveal ||
          "We can't wait to celebrate with you";
      }
      for (let i = 0; i < 16; i++) {
        setTimeout(() => {
          spawnSparkle(70 + Math.random() * 140, 60 + Math.random() * 120);
        }, i * 30);
      }
    }

    function checkRevealProgress() {
      if (revealed) return;
      const imgData = ctx.getImageData(40, 35, 200, 175).data;
      let transparentPixels = 0;
      let sampled = 0;
      for (let i = 3; i < imgData.length; i += 16) {
        sampled++;
        if (imgData[i] < 40) transparentPixels++;
      }
      if (sampled > 0 && transparentPixels / sampled >= 0.42) {
        celebrateReveal();
      }
    }

    function getPointerCoords(evt) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((evt.clientX - rect.left) / rect.width) * W,
        y: ((evt.clientY - rect.top) / rect.height) * H,
      };
    }

    function scratchAt(x, y) {
      ctx.save();
      traceHeartPath(ctx);
      ctx.clip();
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      strokeCounter++;
      if (strokeCounter % 4 === 0) {
        spawnSparkle(x, y);
      }
      if (strokeCounter % 8 === 0) {
        checkRevealProgress();
      }
    }

    canvas.addEventListener("pointerdown", (e) => {
      if (revealed) return;
      isDrawing = true;
      canvas.setPointerCapture(e.pointerId);
      const { x, y } = getPointerCoords(e);
      scratchAt(x, y);
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!isDrawing || revealed) return;
      const { x, y } = getPointerCoords(e);
      scratchAt(x, y);
    });

    const endDraw = () => {
      if (!isDrawing) return;
      isDrawing = false;
      checkRevealProgress();
    };
    canvas.addEventListener("pointerup", endDraw);
    canvas.addEventListener("pointercancel", endDraw);

    // Save the Date (.ics Calendar Download)
    if (saveDateBtn && CFG.saveTheDate && CFG.saveTheDate.calendarEvent) {
      saveDateBtn.addEventListener("click", () => {
        const ev = CFG.saveTheDate.calendarEvent;
        const formatIcsDate = (iso) =>
          new Date(iso).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

        const ics = [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//WeddingInvitation//EN",
          "BEGIN:VEVENT",
          `DTSTART:${formatIcsDate(ev.startIso)}`,
          `DTEND:${formatIcsDate(ev.endIso)}`,
          `SUMMARY:${ev.title}`,
          `DESCRIPTION:${ev.description}`,
          `LOCATION:${ev.location}`,
          "END:VEVENT",
          "END:VCALENDAR",
        ].join("\r\n");

        const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${CFG.couple.groomFirst}-${CFG.couple.brideFirst}-Wedding.ics`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        showToast("Wedding date saved to your calendar!");
      });
    }
  }

  // --------------------------------------------------------------------------
  // 6. CELEBRATIONS STACK RENDERING
  // --------------------------------------------------------------------------
  function renderCelebrations() {
    const container = document.getElementById("celebrations-stack");
    if (!container || !CFG.celebrations || !Array.isArray(CFG.celebrations.events)) {
      return;
    }

    const butterflySvg = `
      <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
        <path d="M12 12c-2-4.5-7.5-7-9.5-3.5-1.5 2.7 1.2 6.3 5 6.8-2.2 1.2-3 4.2-1 5.6 2 1.4 4.8-.6 5.5-3.9.7 3.3 3.5 5.3 5.5 3.9 2-1.4 1.2-4.4-1-5.6 3.8-.5 6.5-4.1 5-6.8C19.5 5 14 7.5 12 12z"/>
      </svg>`;

    container.innerHTML = CFG.celebrations.events
      .map(
        (ev) => `
      <article class="event-card reveal-on-scroll" id="event-${ev.id}">
        <span class="card-butterfly card-butterfly-left">${butterflySvg}</span>
        <span class="card-butterfly card-butterfly-right">${butterflySvg}</span>

        <div class="event-illustration-wrap">
          <img src="${ev.icon}" alt="${ev.title} celebration illustration" class="event-illustration-img" />
        </div>

        <h3 class="event-title-script">${ev.title}</h3>
        ${
          ev.subtitle
            ? `<p class="event-subtitle-caps">${ev.subtitle}</p>`
            : ""
        }

        <p class="event-day">${ev.day}</p>

        <div class="event-meta-row event-meta-caps">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <span>${ev.date}</span>
        </div>

        <br />

        <div class="event-meta-row">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <polyline points="12 7 12 12 15.5 14" />
          </svg>
          <span>${ev.time}</span>
        </div>

        <div class="event-venue-block">
          <div class="event-venue-main">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span>${ev.venue}</span>
          </div>
          <p class="event-venue-sub">${ev.venueSub}</p>
        </div>

        <div class="event-dress-block">
          <div class="event-dress-label">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M12 6a2 2 0 1 1 2 2l-2 1.5L4 15.5A1.5 1.5 0 0 0 5 18h14a1.5 1.5 0 0 0 1-2.5L12 9.5" />
            </svg>
            <span>DRESS CODE</span>
          </div>
          <p class="event-dress-value">${ev.dressCode}</p>
        </div>

        <a
          href="${ev.mapUrl}"
          target="_blank"
          rel="noopener noreferrer"
          class="outline-pill-btn"
        >
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span>VIEW ON MAP</span>
        </a>
      </article>`
      )
      .join("");
  }

  // --------------------------------------------------------------------------
  // 7. LIVE COUNTDOWN TIMER
  // --------------------------------------------------------------------------
  function initCountdown() {
    const daysEl = document.getElementById("cd-days");
    const hoursEl = document.getElementById("cd-hours");
    const minsEl = document.getElementById("cd-minutes");
    const secsEl = document.getElementById("cd-seconds");
    if (!daysEl || !CFG.countdown) return;

    const targetMs = new Date(CFG.countdown.targetIso).getTime();

    function pad(n) {
      return String(Math.max(0, n)).padStart(2, "0");
    }

    function tick() {
      const diff = Math.max(0, targetMs - Date.now());
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);

      daysEl.textContent = pad(days);
      hoursEl.textContent = pad(hours);
      minsEl.textContent = pad(mins);
      secsEl.textContent = pad(secs);
    }

    tick();
    setInterval(tick, 1000);
  }

  // --------------------------------------------------------------------------
  // 8. PHOTO GALLERY CAROUSEL ("OUR MOMENTS")
  // --------------------------------------------------------------------------
  function initGallery() {
    if (!CFG.gallery || !Array.isArray(CFG.gallery.slides)) return;
    const slides = CFG.gallery.slides;
    let activeIdx = 0;

    const mainImg = document.getElementById("gallery-main-img");
    const blurImg = document.getElementById("gallery-blur-img");
    const captionEl = document.getElementById("gallery-caption");
    const dotsEl = document.getElementById("gallery-dots");
    const thumbsEl = document.getElementById("gallery-thumbs");
    const prevBtn = document.getElementById("gallery-prev");
    const nextBtn = document.getElementById("gallery-next");
    const frameEl = document.getElementById("ornate-photo-frame");
    if (!mainImg || !dotsEl || !thumbsEl) return;

    function fitFrameToPhoto() {
      if (!frameEl || !mainImg.naturalWidth || !mainImg.naturalHeight) return;
      const ratio = mainImg.naturalWidth / mainImg.naturalHeight;
      const maxInnerW = Math.min(312, window.innerWidth - 96);
      const maxInnerH = 382;
      let innerW = maxInnerW;
      let innerH = innerW / ratio;
      if (innerH > maxInnerH) {
        innerH = maxInnerH;
        innerW = innerH * ratio;
      }
      frameEl.style.width = `${Math.round(innerW + 24)}px`;
      frameEl.style.height = `${Math.round(innerH + 24)}px`;
    }

    mainImg.addEventListener("load", fitFrameToPhoto);
    window.addEventListener("resize", fitFrameToPhoto);
    if (mainImg.complete) fitFrameToPhoto();

    dotsEl.innerHTML = slides
      .map(
        (_, i) =>
          `<button type="button" class="gallery-dot ${i === 0 ? "active" : ""}" data-slide="${i}" aria-label="View photo ${i + 1}"></button>`
      )
      .join("");

    thumbsEl.innerHTML = slides
      .map(
        (s, i) =>
          `<button type="button" class="thumb-btn ${i === 0 ? "active" : ""}" data-slide="${i}" aria-label="${s.caption}">
            <img src="${s.src}" alt="${s.caption}" />
          </button>`
      )
      .join("");

    function goToSlide(idx) {
      activeIdx = (idx + slides.length) % slides.length;
      const slide = slides[activeIdx];

      mainImg.classList.add("is-fading");
      setTimeout(() => {
        mainImg.src = slide.src;
        mainImg.alt = slide.caption;
        if (blurImg) blurImg.src = slide.src;
        if (captionEl) captionEl.textContent = slide.caption;
        if (mainImg.complete) fitFrameToPhoto();
        mainImg.classList.remove("is-fading");
      }, 170);

      dotsEl.querySelectorAll(".gallery-dot").forEach((dot, i) => {
        dot.classList.toggle("active", i === activeIdx);
      });
      thumbsEl.querySelectorAll(".thumb-btn").forEach((btn, i) => {
        btn.classList.toggle("active", i === activeIdx);
      });
    }

    if (prevBtn) prevBtn.addEventListener("click", () => goToSlide(activeIdx - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => goToSlide(activeIdx + 1));

    dotsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-slide]");
      if (btn) goToSlide(Number(btn.dataset.slide));
    });

    thumbsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-slide]");
      if (btn) goToSlide(Number(btn.dataset.slide));
    });

    // Touch swipe support
    if (frameEl) {
      let startX = 0;
      frameEl.addEventListener(
        "touchstart",
        (e) => {
          startX = e.changedTouches[0].clientX;
        },
        { passive: true }
      );
      frameEl.addEventListener(
        "touchend",
        (e) => {
          const dx = e.changedTouches[0].clientX - startX;
          if (Math.abs(dx) > 40) {
            goToSlide(dx < 0 ? activeIdx + 1 : activeIdx - 1);
          }
        },
        { passive: true }
      );
    }
  }

  // --------------------------------------------------------------------------
  // 9. INTERACTIVE RSVP FORM
  // --------------------------------------------------------------------------
  function initRsvpForm() {
    const form = document.getElementById("rsvp-form");
    const confirmBox = document.getElementById("rsvp-confirmation");
    const confirmTitle = document.getElementById("confirm-title");
    const confirmText = document.getElementById("confirm-text");
    const editBtn = document.getElementById("rsvp-edit-btn");
    const choiceBtns = document.querySelectorAll(".rsvp-choice-btn");
    const decBtn = document.getElementById("guests-dec");
    const incBtn = document.getElementById("guests-inc");
    const guestsVal = document.getElementById("guests-count");
    const guestsGroup = document.getElementById("guest-count-group");

    if (!form) return;

    let attendance = "accept";
    let guests = 1;

    function syncGuestVisibility() {
      if (guestsGroup) {
        guestsGroup.style.display = attendance === "accept" ? "flex" : "none";
      }
    }

    choiceBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        attendance = btn.dataset.attendance;
        choiceBtns.forEach((b) =>
          b.classList.toggle("active", b === btn)
        );
        syncGuestVisibility();
      });
    });

    if (decBtn && incBtn && guestsVal) {
      decBtn.addEventListener("click", () => {
        guests = Math.max(1, guests - 1);
        guestsVal.textContent = String(guests);
      });
      incBtn.addEventListener("click", () => {
        guests = Math.min(12, guests + 1);
        guestsVal.textContent = String(guests);
      });
    }

    function showConfirmation(data) {
      form.hidden = true;
      confirmBox.hidden = false;
      if (confirmTitle) {
        confirmTitle.textContent =
          data.attendance === "accept"
            ? `Thank You, ${data.name}!`
            : `We'll Miss You, ${data.name}`;
      }
      if (confirmText) {
        confirmText.textContent =
          data.attendance === "accept"
            ? `We are delighted to welcome ${data.guests} ${data.guests > 1 ? "guests" : "guest"} to celebrate with us.`
            : "Thank you for letting us know. Your warm wishes mean the world to us.";
      }
    }

    // Restore saved RSVP if present
    try {
      const saved = localStorage.getItem("wedding_rsvp_v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.name) {
          document.getElementById("rsvp-name").value = parsed.name;
          document.getElementById("rsvp-phone").value = parsed.phone || "";
          document.getElementById("rsvp-message").value = parsed.message || "";
          attendance = parsed.attendance || "accept";
          guests = parsed.guests || 1;
          if (guestsVal) guestsVal.textContent = String(guests);
          choiceBtns.forEach((b) =>
            b.classList.toggle("active", b.dataset.attendance === attendance)
          );
          syncGuestVisibility();
        }
      }
    } catch (_) {
      // Ignore storage errors
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const nameInput = document.getElementById("rsvp-name");
      const phoneInput = document.getElementById("rsvp-phone");
      const messageInput = document.getElementById("rsvp-message");

      const name = nameInput.value.trim();
      const phone = phoneInput.value.trim();
      if (!name) {
        nameInput.focus();
        showToast("Please enter your full name.");
        return;
      }
      if (!phone) {
        phoneInput.focus();
        showToast("Please enter your phone number.");
        return;
      }

      const payload = {
        name,
        phone,
        attendance,
        guests: attendance === "accept" ? guests : 0,
        message: messageInput.value.trim(),
        submittedAt: new Date().toISOString(),
      };

      try {
        localStorage.setItem("wedding_rsvp_v1", JSON.stringify(payload));
      } catch (_) {}

      showConfirmation(payload);
      showToast("Your RSVP has been sent with love!");
    });

    if (editBtn) {
      editBtn.addEventListener("click", () => {
        confirmBox.hidden = true;
        form.hidden = false;
      });
    }
  }

  // --------------------------------------------------------------------------
  // 10. SEND A BLESSING + ANIMATED BUTTERFLIES
  // --------------------------------------------------------------------------
  function initBlessings() {
    const sendBtn = document.getElementById("send-blessing-btn");
    const modal = document.getElementById("blessing-modal");
    const closeBtn = document.getElementById("blessing-modal-close");
    const form = document.getElementById("blessing-form");
    const quoteEl = document.getElementById("blessing-quote");
    const fxLayer = document.getElementById("butterfly-fx-layer");

    function spawnButterflies(originEl) {
      if (!fxLayer) return;
      const rect = originEl
        ? originEl.getBoundingClientRect()
        : { left: window.innerWidth / 2, top: window.innerHeight - 100, width: 0 };

      const colors = ["#e48ca0", "#d4a464", "#f0a9b9", "#9caf7c"];
      for (let i = 0; i < 8; i++) {
        const b = document.createElement("span");
        b.className = "fx-butterfly";
        b.style.left = `${rect.left + rect.width * 0.5 + (Math.random() * 90 - 45)}px`;
        b.style.top = `${rect.top + (Math.random() * 20 - 10)}px`;
        b.style.color = colors[i % colors.length];
        b.style.setProperty("--sway-x", `${(Math.random() * 110 - 55).toFixed(0)}px`);
        b.style.setProperty("--end-x", `${(Math.random() * 140 - 70).toFixed(0)}px`);
        b.style.setProperty("--fly-dur", `${(3.2 + Math.random() * 1.6).toFixed(2)}s`);
        b.innerHTML = `<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M12 12c-2-4.5-7.5-7-9.5-3.5-1.5 2.7 1.2 6.3 5 6.8-2.2 1.2-3 4.2-1 5.6 2 1.4 4.8-.6 5.5-3.9.7 3.3 3.5 5.3 5.5 3.9 2-1.4 1.2-4.4-1-5.6 3.8-.5 6.5-4.1 5-6.8C19.5 5 14 7.5 12 12z"/></svg>`;
        fxLayer.appendChild(b);
        setTimeout(() => b.remove(), 5000);
      }
    }

    // Rotate subtle default blessings if user hasn't added one
    if (
      quoteEl &&
      CFG.closing &&
      Array.isArray(CFG.closing.defaultBlessings) &&
      CFG.closing.defaultBlessings.length > 0
    ) {
      let qIdx = 0;
      quoteEl.textContent = CFG.closing.defaultBlessings[0];
      setInterval(() => {
        if (quoteEl.dataset.custom === "true") return;
        qIdx = (qIdx + 1) % CFG.closing.defaultBlessings.length;
        quoteEl.style.opacity = "0";
        setTimeout(() => {
          quoteEl.textContent = CFG.closing.defaultBlessings[qIdx];
          quoteEl.style.opacity = "1";
        }, 350);
      }, 6500);
    }

    if (sendBtn && modal) {
      sendBtn.addEventListener("click", () => {
        modal.hidden = false;
        const textEl = document.getElementById("blessing-text");
        if (textEl) textEl.focus();
      });
    }

    function closeModal() {
      if (modal) modal.hidden = true;
    }

    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal();
      });
    }

    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const sender = document.getElementById("blessing-sender").value.trim();
        const text = document.getElementById("blessing-text").value.trim();
        if (!text) return;

        if (quoteEl) {
          quoteEl.dataset.custom = "true";
          quoteEl.textContent = sender
            ? `"${text}" — ${sender}`
            : `"${text}"`;
        }
        closeModal();
        form.reset();
        spawnButterflies(sendBtn);
        showToast("Your blessing is on its way with a butterfly!");
      });
    }
  }

  // --------------------------------------------------------------------------
  // 11. SCROLL REVEAL OBSERVER
  // --------------------------------------------------------------------------
  function initScrollReveal() {
    const items = document.querySelectorAll(".reveal-on-scroll");
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );

    items.forEach((el) => observer.observe(el));
  }

  // --------------------------------------------------------------------------
  // BOOTSTRAP
  // --------------------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", () => {
    hydrateBindings();
    renderCelebrations();
    initIntroSequence();
    initScratchHeart();
    initCountdown();
    initGallery();
    initRsvpForm();
    initBlessings();
    initScrollReveal();
  });
})();
