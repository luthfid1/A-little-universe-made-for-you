/* ==========================================================================
   A LITTLE UNIVERSE MADE FOR YOU
   Mobile-First Interactive Storytelling Controller
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY_LETTER = "littleUniverse.customLetter.v1";
  const content = window.STORY_CONTENT;
  if (!content) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const isCoarsePointer = window.matchMedia("(pointer: coarse)");
  let motionPausedByUser = false;
  let audioEngine = null;
  let currentFilteredMemories = [];
  let activeLightboxIndex = 0;
  let typingTimer = null;
  let letterOpenState = false;
  let revealObserver = null;
  let scrollFxBound = false;

  /* ------------------------------------------------------------------------
     Utility Helpers
     ------------------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function stripExt(src) {
    return String(src || "").replace(/\.[^.]+$/, "");
  }

  function buildPictureMarkup({ src, alt, width, height, hasModernFormats, hasSmallVariant, sizes }) {
    const safeSrc = escapeHtml(src);
    const safeAlt = escapeHtml(alt);
    const safeW = Number(width) || 800;
    const safeH = Number(height) || 1000;

    if (!hasModernFormats) {
      return `<img src="${safeSrc}" alt="${safeAlt}" width="${safeW}" height="${safeH}" loading="lazy" decoding="async">`;
    }

    const base = escapeHtml(stripExt(src));
    const avifSrcset = hasSmallVariant ? `${base}-480.avif 480w, ${base}.avif ${safeW}w` : `${base}.avif`;
    const webpSrcset = hasSmallVariant ? `${base}-480.webp 480w, ${base}.webp ${safeW}w` : `${base}.webp`;
    const sizesAttr = hasSmallVariant && sizes ? ` sizes="${escapeHtml(sizes)}"` : "";

    return `
      <picture>
        <source type="image/avif" srcset="${avifSrcset}"${sizesAttr}>
        <source type="image/webp" srcset="${webpSrcset}"${sizesAttr}>
        <img src="${safeSrc}" alt="${safeAlt}" width="${safeW}" height="${safeH}" loading="lazy" decoding="async">
      </picture>
    `;
  }

  function announce(message) {
    const live = $("#live-status");
    if (!live) return;
    live.textContent = "";
    window.setTimeout(() => {
      live.textContent = message;
    }, 30);
  }

  let toastTimer = null;
  function showToast(message) {
    const toast = $("#toast-banner");
    const toastText = $("#toast-text");
    if (!toast || !toastText) return;
    toastText.textContent = message;
    if (typeof toast.showPopover === "function") {
      try {
        toast.showPopover();
      } catch {
        // Already visible
      }
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => {
        try {
          toast.hidePopover();
        } catch {
          // Ignore
        }
      }, 2600);
    } else {
      announce(message);
    }
  }

  function createSvgMotif(name) {
    const paths = {
      sun: `<circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>`,
      sparkle: `<path d="M12 3l1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8L12 3z" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/><circle cx="18.5" cy="5.5" r="1.2" fill="currentColor"/>`,
      blossom: `<path d="M12 12c-1.5-3.2 0-6.8 0-6.8s1.5 3.6 0 6.8zm0 0c3.2-1.5 6.8 0 6.8 0s-3.6 1.5-6.8 0zm0 0c1.5 3.2 0 6.8 0 6.8s-1.5-3.6 0-6.8zm0 0c-3.2 1.5-6.8 0-6.8 0s3.6-1.5 6.8 0z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>`,
      ribbon: `<path d="M12 7c2.4-2.8 6.5-2 6.5 1.2 0 2.5-3.2 3.3-6.5 3.3S5.5 10.7 5.5 8.2C5.5 5 9.6 4.2 12 7zm0 4.5l-3.2 8.2M12 11.5l3.2 8.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>`,
      constellation: `<path d="M4.5 15.5l4.2-6 5.4 3.5 5.4-7.5" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/><circle cx="4.5" cy="15.5" r="1.6" fill="currentColor"/><circle cx="8.7" cy="9.5" r="1.6" fill="currentColor"/><circle cx="14.1" cy="13" r="1.6" fill="currentColor"/><circle cx="19.5" cy="5.5" r="1.6" fill="currentColor"/>`,
    };
    return `<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">${paths[name] || paths.sparkle}</svg>`;
  }

  /* ------------------------------------------------------------------------
     Dialog Helpers (top-layer exit + closedby fallback)
     ------------------------------------------------------------------------ */
  let supportsDisplayTransitionCache;
  function canTransitionDisplay() {
    if (supportsDisplayTransitionCache !== undefined) return supportsDisplayTransitionCache;
    if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
      return false;
    }
    const probe = document.createElement("div");
    probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = "none";
    supportsDisplayTransitionCache = getComputedStyle(probe).display === "block";
    probe.remove();
    return supportsDisplayTransitionCache;
  }

  function supportsTopLayerExit() {
    return window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay();
  }

  async function closeDialogSmooth(dialog) {
    if (!dialog || !dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute("data-closing", "");
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((resolve) => window.setTimeout(resolve, 420)),
        ]);
      }
      if (!dialog.hasAttribute("data-closing")) return;
      dialog.removeAttribute("data-closing");
    }
    dialog.close();
  }

  function wireDialogEnhancements(dialog) {
    if (!dialog) return;
    dialog.addEventListener("close", () => {
      dialog.returnValue = "";
    });
    dialog.addEventListener("cancel", (event) => {
      if (!supportsTopLayerExit()) {
        event.preventDefault();
        closeDialogSmooth(dialog);
      }
    });
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener("pointerdown", (e) => {
        pressedOutside = outside(e);
      });
      dialog.addEventListener("pointerup", (e) => {
        if (pressedOutside && outside(e)) {
          closeDialogSmooth(dialog);
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     Populate Content from window.STORY_CONTENT
     ------------------------------------------------------------------------ */
  function loadSavedLetter() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_LETTER);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.paragraphs) && parsed.salutation) {
        return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return null;
  }

  function getActiveLetterData() {
    return loadSavedLetter() || content.letter;
  }

  function syncPictureSources(pictureEl, imgEl, media, hasSmallVariant, sizes) {
    if (!imgEl || !media) return;
    imgEl.src = media.src;
    imgEl.alt = media.alt;
    imgEl.width = media.width;
    imgEl.height = media.height;

    if (!pictureEl) return;
    const sources = $$("source", pictureEl);
    const avifSource = sources.find((s) => s.type === "image/avif");
    const webpSource = sources.find((s) => s.type === "image/webp");

    if (media.hasModernFormats) {
      const base = stripExt(media.src);
      if (avifSource) {
        avifSource.srcset = hasSmallVariant ? `${base}-480.avif 480w, ${base}.avif ${media.width}w` : `${base}.avif`;
        if (sizes) avifSource.sizes = sizes;
      }
      if (webpSource) {
        webpSource.srcset = hasSmallVariant ? `${base}-480.webp 480w, ${base}.webp ${media.width}w` : `${base}.webp`;
        if (sizes) webpSource.sizes = sizes;
      }
    } else {
      if (avifSource) avifSource.removeAttribute("srcset");
      if (webpSource) webpSource.removeAttribute("srcset");
    }
  }

  function hydrateStaticText() {
    document.title = content.meta.siteTitle;
    $("#loading-monogram").textContent = content.loading.monogram;
    $("#loading-text").textContent = content.loading.text;

    // Hero
    $("#hero-eyebrow").textContent = content.hero.eyebrow;
    $("#hero-heading").textContent = content.hero.title;
    $("#hero-subtitle").textContent = content.hero.subtitle;
    $("#hero-btn-label").textContent = content.hero.buttonLabel;
    $("#hero-edition").textContent = content.meta.editionLabel;
    $("#hero-corner-stamp").textContent = content.hero.cornerStamp;
    $("#hero-frame-note").textContent = content.hero.frameNote;
    syncPictureSources(
      $("#hero-picture"),
      $("#hero-image"),
      content.hero.image,
      true,
      "(max-width: 599px) 78vw, (max-width: 899px) 360px, 405px"
    );

    // Interlude
    $("#interlude-quote").textContent = content.interlude.quote;
    $("#interlude-attribution").textContent = content.interlude.attribution;

    // Memories Header
    $("#memories-eyebrow").textContent = content.memories.eyebrow;
    $("#memories-heading").textContent = content.memories.title;
    $("#memories-desc").textContent = content.memories.description;

    // Letter Header & Envelope
    $("#letter-eyebrow").textContent = content.letter.eyebrow;
    $("#letter-heading").textContent = content.letter.title;
    $("#letter-subtitle").textContent = content.letter.subtitle;
    $("#envelope-stamp-label").textContent = content.letter.stampLabel;
    $("#envelope-label").textContent = content.letter.envelopeLabel;

    // Little Things Header
    $("#things-eyebrow").textContent = content.littleThings.eyebrow;
    $("#things-heading").textContent = content.littleThings.title;
    $("#things-desc").textContent = content.littleThings.description;

    // Timeline Header
    $("#timeline-eyebrow").textContent = content.timeline.eyebrow;
    $("#timeline-heading").textContent = content.timeline.title;
    $("#timeline-desc").textContent = content.timeline.description;

    // Music
    $("#music-eyebrow").textContent = content.music.eyebrow;
    $("#music-heading").textContent = content.music.title;
    $("#music-desc").textContent = content.music.description;
    $("#music-track-title").textContent = content.music.trackTitle;
    $("#mini-track-title").textContent = content.music.trackTitle;
    $("#music-artist").textContent = content.music.artist;
    $("#music-note").textContent = content.music.note;
    syncPictureSources($("#music-cover-picture"), $("#music-cover"), content.music.cover, false);

    // Final
    $("#final-eyebrow").textContent = content.final.eyebrow;
    $("#final-heading").textContent = content.final.title;
    $("#final-message").textContent = content.final.message;
    $("#final-subnote").textContent = content.final.subnote;
    $("#final-btn-label").textContent = content.final.buttonLabel;
    $("#footer-year").textContent = content.meta.year;
    syncPictureSources(
      $("#final-picture"),
      $("#final-image"),
      content.final.image,
      true,
      "(max-width: 480px) 220px, 270px"
    );
  }

  /* ------------------------------------------------------------------------
     Our Memories (2-Col Mobile / 3-Col Desktop Masonry + Lightbox + Swipe)
     ------------------------------------------------------------------------ */
  function renderMemoryFilters() {
    const bar = $("#memory-filters");
    bar.innerHTML = "";
    content.memories.filters.forEach((filterName, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-pill" + (idx === 0 ? " is-active" : "");
      btn.textContent = filterName;
      btn.setAttribute("aria-pressed", idx === 0 ? "true" : "false");
      btn.addEventListener("click", () => {
        $$(".filter-pill", bar).forEach((p) => {
          const active = p === btn;
          p.classList.toggle("is-active", active);
          p.setAttribute("aria-pressed", active ? "true" : "false");
        });
        applyMemoryFilter(filterName);
      });
      bar.appendChild(btn);
    });
  }

  function renderMemories() {
    const grid = $("#memories-grid");
    grid.innerHTML = "";

    content.memories.items.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = "memory-item reveal-item";
      li.dataset.category = item.category;

      const tapeHtml =
        item.tape && item.tape !== "none"
          ? `<span class="memory-tape memory-tape--${escapeHtml(item.tape)}" aria-hidden="true"></span>`
          : "";

      const pictureHtml = buildPictureMarkup({
        src: item.src,
        alt: item.alt,
        width: item.width,
        height: item.height,
        hasModernFormats: Boolean(item.hasModernFormats),
        hasSmallVariant: true,
        sizes: "(max-width: 979px) 46vw, 320px",
      });

      li.innerHTML = `
        <button
          type="button"
          class="memory-card"
          data-memory-id="${escapeHtml(item.id)}"
          style="--tilt: ${Number(item.tilt) || 0}deg; --ratio: ${escapeHtml(item.ratio || "4 / 5")};"
          aria-label="Open memory: ${escapeHtml(item.caption)}"
        >
          ${tapeHtml}
          <div class="memory-photo-wrap">
            ${pictureHtml}
            <span class="memory-expand-hint" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="14" height="14">
                <path d="M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </span>
          </div>
          <div class="memory-caption-box">
            <span class="memory-date">${escapeHtml(item.date)}</span>
            <p class="memory-caption">${escapeHtml(item.caption)}</p>
          </div>
        </button>
      `;

      $(".memory-card", li).addEventListener("click", () => {
        const idxInFiltered = currentFilteredMemories.findIndex((m) => m.id === item.id);
        openLightbox(idxInFiltered >= 0 ? idxInFiltered : index);
      });

      grid.appendChild(li);
    });

    currentFilteredMemories = [...content.memories.items];
  }

  function applyMemoryFilter(filterName) {
    const items = $$(".memory-item", $("#memories-grid"));
    items.forEach((li) => {
      const show = filterName === "All" || li.dataset.category === filterName;
      li.hidden = !show;
      if (show) li.classList.add("is-visible");
    });

    currentFilteredMemories =
      filterName === "All"
        ? [...content.memories.items]
        : content.memories.items.filter((m) => m.category === filterName);

    announce(`${currentFilteredMemories.length} memories shown.`);
  }

  function openLightbox(idx) {
    const dialog = $("#lightbox-dialog");
    if (!dialog || currentFilteredMemories.length === 0) return;
    activeLightboxIndex = (idx + currentFilteredMemories.length) % currentFilteredMemories.length;
    updateLightboxSlide();
    dialog.removeAttribute("data-closing");
    dialog.showModal();
  }

  function stepLightbox(delta) {
    if (currentFilteredMemories.length === 0) return;
    activeLightboxIndex = (activeLightboxIndex + delta + currentFilteredMemories.length) % currentFilteredMemories.length;
    updateLightboxSlide();
  }

  function updateLightboxSlide() {
    const item = currentFilteredMemories[activeLightboxIndex];
    if (!item) return;

    const img = $("#lightbox-img");
    const avifSource = $("#lightbox-source-avif");
    const webpSource = $("#lightbox-source-webp");

    img.style.opacity = "0";
    window.setTimeout(() => {
      if (item.hasModernFormats) {
        const base = stripExt(item.src);
        avifSource.srcset = `${base}.avif`;
        webpSource.srcset = `${base}.webp`;
      } else {
        avifSource.removeAttribute("srcset");
        webpSource.removeAttribute("srcset");
      }
      img.src = item.src;
      img.alt = item.alt;
      img.width = item.width;
      img.height = item.height;
      img.style.opacity = "1";
    }, prefersReducedMotion.matches ? 0 : 110);

    const num = String(activeLightboxIndex + 1).padStart(2, "0");
    const total = String(currentFilteredMemories.length).padStart(2, "0");
    $("#lightbox-counter").textContent = `${num} / ${total}`;
    $("#lightbox-date").textContent = item.date;
    $("#lightbox-category").textContent = item.category;
    $("#lightbox-title").textContent = item.caption;
    $("#lightbox-note").textContent = item.note;
  }

  function initLightbox() {
    const dialog = $("#lightbox-dialog");
    wireDialogEnhancements(dialog);

    $("#lightbox-close-btn").addEventListener("click", () => closeDialogSmooth(dialog));
    $("#lightbox-prev-btn").addEventListener("click", () => stepLightbox(-1));
    $("#lightbox-next-btn").addEventListener("click", () => stepLightbox(1));
    $$("[data-lightbox-prev]").forEach((btn) => btn.addEventListener("click", () => stepLightbox(-1)));
    $$("[data-lightbox-next]").forEach((btn) => btn.addEventListener("click", () => stepLightbox(1)));

    dialog.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepLightbox(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepLightbox(1);
      }
    });

    // Touch swipe left/right support on mobile lightbox
    const swipeArea = $("#lightbox-swipe-area");
    let startX = 0;
    let startY = 0;
    let tracking = false;

    swipeArea.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length !== 1) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        tracking = true;
      },
      { passive: true }
    );

    swipeArea.addEventListener(
      "touchend",
      (e) => {
        if (!tracking || e.changedTouches.length !== 1) return;
        tracking = false;
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
          stepLightbox(dx < 0 ? 1 : -1);
        }
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     Little Things About You
     ------------------------------------------------------------------------ */
  function renderLittleThings() {
    const grid = $("#things-grid");
    grid.innerHTML = "";

    content.littleThings.items.forEach((item, idx) => {
      const whisperId = `thing-whisper-${idx}`;
      const li = document.createElement("li");
      li.className = "reveal-item";

      li.innerHTML = `
        <article class="thing-card">
          <div class="thing-top">
            <span class="thing-numeral">${escapeHtml(item.numeral)}</span>
            <span class="thing-motif">${createSvgMotif(item.motif)}</span>
          </div>
          <h3 class="thing-title">${escapeHtml(item.title)}</h3>
          <p class="thing-summary">${escapeHtml(item.summary)}</p>
          <div class="thing-whisper-wrap">
            <button
              type="button"
              class="thing-toggle"
              aria-expanded="false"
              aria-controls="${whisperId}"
            >
              <span>Read quiet note</span>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15">
                <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
            <p class="thing-whisper" id="${whisperId}" hidden>${escapeHtml(item.whisper)}</p>
          </div>
          <span class="thing-sparkle" aria-hidden="true">✦</span>
        </article>
      `;

      const toggleBtn = $(".thing-toggle", li);
      const whisperEl = $(`#${whisperId}`, li);
      toggleBtn.addEventListener("click", () => {
        const expanded = toggleBtn.getAttribute("aria-expanded") === "true";
        toggleBtn.setAttribute("aria-expanded", String(!expanded));
        whisperEl.hidden = expanded;
        toggleBtn.querySelector("span").textContent = expanded ? "Read quiet note" : "Hide quiet note";
      });

      grid.appendChild(li);
    });
  }

  /* ------------------------------------------------------------------------
     Our Timeline
     ------------------------------------------------------------------------ */
  function renderTimeline() {
    const list = $("#timeline-list");
    list.innerHTML = "";

    content.timeline.milestones.forEach((m, idx) => {
      const side = idx % 2 === 0 ? "left" : "right";
      const li = document.createElement("li");
      li.className = `timeline-item timeline-item--${side} reveal-item`;

      const pictureHtml = buildPictureMarkup({
        src: m.image,
        alt: m.alt,
        width: m.width,
        height: m.height,
        hasModernFormats: Boolean(m.hasModernFormats),
        hasSmallVariant: false,
      });

      li.innerHTML = `
        <div class="timeline-content">
          <span class="timeline-date">${escapeHtml(m.date)}</span>
          <h3 class="timeline-title">${escapeHtml(m.title)}</h3>
          <p class="timeline-story">${escapeHtml(m.story)}</p>
        </div>
        <div class="timeline-node-col" aria-hidden="true">
          <div class="timeline-node"></div>
        </div>
        <div class="timeline-media">
          <figure class="timeline-media-frame">
            <div class="timeline-media-inner">
              ${pictureHtml}
            </div>
          </figure>
        </div>
      `;

      list.appendChild(li);
    });
  }

  /* ------------------------------------------------------------------------
     A Letter for You — Envelope Open, Typewriter & Stationery Editor
     ------------------------------------------------------------------------ */
  function populateLetterPaper() {
    const data = getActiveLetterData();
    $("#letter-date").textContent = data.date;
    $("#letter-closing").textContent = data.closing;
    $("#letter-signature").textContent = data.signature;

    const bodyEl = $("#letter-body");
    bodyEl.innerHTML = "";
    data.paragraphs.forEach((text) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const p = document.createElement("p");
      p.textContent = trimmed;
      bodyEl.appendChild(p);
    });
  }

  function stopTyping() {
    if (typingTimer !== null) {
      window.clearTimeout(typingTimer);
      typingTimer = null;
    }
  }

  function startTypewriterSalutation() {
    stopTyping();
    const data = getActiveLetterData();
    const fullText = data.salutation || "";
    const typedEl = $("#letter-salutation-typed");
    const cursorEl = $("#type-cursor");
    const skipBtn = $("#skip-type-btn");

    if (prefersReducedMotion.matches || motionPausedByUser) {
      typedEl.textContent = fullText;
      cursorEl.classList.add("is-done");
      skipBtn.hidden = true;
      return;
    }

    typedEl.textContent = "";
    cursorEl.classList.remove("is-done");
    skipBtn.hidden = false;

    let i = 0;
    const step = () => {
      if (i <= fullText.length) {
        typedEl.textContent = fullText.slice(0, i);
        const char = fullText[i - 1];
        const delay = char === "," ? 180 : char === " " ? 34 : 40 + Math.random() * 20;
        i += 1;
        typingTimer = window.setTimeout(step, delay);
      } else {
        cursorEl.classList.add("is-done");
        skipBtn.hidden = true;
      }
    };
    step();
  }

  function openEnvelope() {
    if (letterOpenState) return;
    letterOpenState = true;

    const stage = $("#letter-stage");
    const envelopeWrap = $("#envelope-wrapper");
    const paper = $("#letter-paper");
    const sealBtn = $("#wax-seal-btn");
    const rect = sealBtn.getBoundingClientRect();

    spawnHeartBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 8);

    stage.classList.add("is-unsealing");
    const delayMs = prefersReducedMotion.matches ? 40 : 600;

    window.setTimeout(() => {
      envelopeWrap.hidden = true;
      paper.hidden = false;
      stage.dataset.state = "open";
      populateLetterPaper();
      startTypewriterSalutation();
      paper.scrollIntoView({ behavior: prefersReducedMotion.matches ? "auto" : "smooth", block: "nearest" });
      announce("Letter opened.");
    }, delayMs);
  }

  function refoldEnvelope() {
    stopTyping();
    letterOpenState = false;
    const stage = $("#letter-stage");
    const envelopeWrap = $("#envelope-wrapper");
    const paper = $("#letter-paper");

    paper.hidden = true;
    envelopeWrap.hidden = false;
    stage.classList.remove("is-unsealing");
    stage.dataset.state = "sealed";
  }

  function initLetter() {
    populateLetterPaper();
    $("#wax-seal-btn").addEventListener("click", openEnvelope);
    $("#refold-letter-btn").addEventListener("click", refoldEnvelope);

    $("#skip-type-btn").addEventListener("click", () => {
      stopTyping();
      const data = getActiveLetterData();
      $("#letter-salutation-typed").textContent = data.salutation;
      $("#type-cursor").classList.add("is-done");
      $("#skip-type-btn").hidden = true;
    });

    const editorDialog = $("#letter-editor-dialog");
    const form = $("#letter-editor-form");
    wireDialogEnhancements(editorDialog);

    $("#edit-letter-btn").addEventListener("click", () => {
      const data = getActiveLetterData();
      $("#edit-date").value = data.date;
      $("#edit-salutation").value = data.salutation;
      $("#edit-paragraphs").value = data.paragraphs.join("\n\n");
      $("#edit-closing").value = data.closing;
      $("#edit-signature").value = data.signature;
      editorDialog.showModal();
    });

    $("#editor-close-btn").addEventListener("click", () => closeDialogSmooth(editorDialog));

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const updated = {
        date: $("#edit-date").value.trim(),
        salutation: $("#edit-salutation").value.trim(),
        paragraphs: $("#edit-paragraphs").value
          .split(/\n\s*\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        closing: $("#edit-closing").value.trim(),
        signature: $("#edit-signature").value.trim(),
      };
      try {
        window.localStorage.setItem(STORAGE_KEY_LETTER, JSON.stringify(updated));
      } catch {
        // Ignore storage quota
      }
      populateLetterPaper();
      stopTyping();
      $("#letter-salutation-typed").textContent = updated.salutation;
      $("#type-cursor").classList.add("is-done");
      $("#skip-type-btn").hidden = true;
      closeDialogSmooth(editorDialog);
      showToast("Surat berhasil diperbarui.");
    });

    $("#reset-letter-btn").addEventListener("click", () => {
      try {
        window.localStorage.removeItem(STORAGE_KEY_LETTER);
      } catch {
        // Ignore
      }
      const orig = content.letter;
      $("#edit-date").value = orig.date;
      $("#edit-salutation").value = orig.salutation;
      $("#edit-paragraphs").value = orig.paragraphs.join("\n\n");
      $("#edit-closing").value = orig.closing;
      $("#edit-signature").value = orig.signature;
      populateLetterPaper();
      $("#letter-salutation-typed").textContent = orig.salutation;
      showToast("Dikembalikan ke teks surat awal.");
    });

    $("#copy-letter-json-btn").addEventListener("click", async () => {
      const snippet = {
        date: $("#edit-date").value.trim(),
        salutation: $("#edit-salutation").value.trim(),
        paragraphs: $("#edit-paragraphs").value
          .split(/\n\s*\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        closing: $("#edit-closing").value.trim(),
        signature: $("#edit-signature").value.trim(),
      };
      try {
        await navigator.clipboard.writeText(JSON.stringify(snippet, null, 2));
        showToast("Config surat disalin ke clipboard.");
      } catch {
        showToast("Gagal menyalin otomatis. Pilih teks secara manual.");
      }
    });
  }

  /* ------------------------------------------------------------------------
     Music Player Controller (Zero Autoplay)
     ------------------------------------------------------------------------ */
  function syncSliderVars(slider) {
    slider.style.setProperty("--attr-min", slider.min || 0);
    slider.style.setProperty("--attr-max", slider.max || 100);
    slider.style.setProperty("--control-value", slider.value);
  }

  function initMusicPlayer() {
    const audioEl = $("#bg-audio");
    const playerCard = $("#player-card");
    const playBtn = $("#music-play-btn");
    const miniPlayer = $("#mini-player");
    const miniPlayBtn = $("#mini-play-btn");
    const restartBtn = $("#music-restart-btn");
    const progressSlider = $("#music-progress");
    const volumeSlider = $("#music-volume");
    const currentTimeEl = $("#music-current-time");
    const durationEl = $("#music-duration");
    const fileInput = $("#audio-file-input");
    const badge = $("#music-source-badge");

    syncSliderVars(progressSlider);
    syncSliderVars(volumeSlider);

    let isScrubbing = false;

    const updatePlayIcons = (playing) => {
      playerCard.classList.toggle("is-playing", playing);
      $(".play-icon", playBtn).hidden = playing;
      $(".pause-icon", playBtn).hidden = !playing;
      playBtn.setAttribute("aria-label", playing ? "Pause song" : "Play song");
      miniPlayer.hidden = !playing;
      miniPlayBtn.setAttribute("aria-label", playing ? "Pause music" : "Play music");
    };

    audioEngine = new window.StoryAudioEngine({
      audioEl,
      onStateChange: (playing) => updatePlayIcons(playing),
      onUpdate: (curr, dur) => {
        const safeDur = dur > 0 ? dur : 113;
        if (!isScrubbing) {
          progressSlider.max = String(safeDur);
          progressSlider.value = String(Math.min(curr, safeDur));
          syncSliderVars(progressSlider);
          progressSlider.setAttribute("aria-valuetext", `${formatTime(curr)} of ${formatTime(safeDur)}`);
        }
        currentTimeEl.textContent = formatTime(curr);
        durationEl.textContent = dur > 0 ? formatTime(dur) : "1:53";
      },
    });

    if (content.music.src) {
      audioEngine.setSource(content.music.src);
      badge.textContent = "Custom Soundtrack · Press Play";
    } else {
      badge.textContent = "Original Piano · Press Play";
    }

    playBtn.addEventListener("click", () => audioEngine.toggle());
    miniPlayBtn.addEventListener("click", () => audioEngine.toggle());
    restartBtn.addEventListener("click", () => audioEngine.restart());

    progressSlider.addEventListener("pointerdown", () => { isScrubbing = true; });
    progressSlider.addEventListener("pointerup", () => { isScrubbing = false; });
    progressSlider.addEventListener("pointercancel", () => { isScrubbing = false; });
    progressSlider.addEventListener("input", () => {
      syncSliderVars(progressSlider);
      const val = Number(progressSlider.value);
      currentTimeEl.textContent = formatTime(val);
      audioEngine.seek(val);
    });

    volumeSlider.addEventListener("input", () => {
      syncSliderVars(volumeSlider);
      const vol = Number(volumeSlider.value);
      audioEngine.setVolume(vol);
      volumeSlider.setAttribute("aria-valuetext", `${Math.round(vol * 100)}%`);
    });

    fileInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      audioEngine.loadLocalFile(file);
      const cleanName = file.name.replace(/\.[^.]+$/, "");
      $("#music-track-title").textContent = cleanName;
      $("#mini-track-title").textContent = cleanName;
      $("#music-artist").textContent = "Local Audio Selected · Press Play";
      badge.textContent = "Personal Song · Ready";
      showToast(`Lagu "${cleanName}" siap diputar.`);
    });
  }

  /* ------------------------------------------------------------------------
     Ambient Floating Stars & Soft Petals (Lightened on Smartphones)
     ------------------------------------------------------------------------ */
  function buildAmbientLayer() {
    const layer = $("#ambient-layer");
    layer.innerHTML = "";
    const isSmall = window.innerWidth < 640;

    const allStars = [
      { top: 12, left: 8, size: 10, dur: 4.8, delay: 0.2 },
      { top: 24, left: 89, size: 12, dur: 5.4, delay: 1.1 },
      { top: 46, left: 6, size: 9, dur: 6.1, delay: 2.3 },
      { top: 64, left: 93, size: 11, dur: 5.2, delay: 0.7 },
      { top: 82, left: 11, size: 10, dur: 4.9, delay: 1.8 },
      { top: 76, left: 84, size: 13, dur: 6.4, delay: 0.5 },
      { top: 18, left: 48, size: 9, dur: 5.8, delay: 2.7 },
      { top: 90, left: 52, size: 11, dur: 5.1, delay: 1.4 },
    ];
    const stars = isSmall ? allStars.slice(0, 5) : allStars;

    stars.forEach((s) => {
      const el = document.createElement("span");
      el.className = "ambient-star";
      el.textContent = "✦";
      el.style.setProperty("--top", `${s.top}%`);
      el.style.setProperty("--left", `${s.left}%`);
      el.style.setProperty("--size", `${s.size}px`);
      el.style.setProperty("--dur", `${s.dur}s`);
      el.style.setProperty("--delay", `${s.delay}s`);
      layer.appendChild(el);
    });

    const petalCount = isSmall ? 5 : 10;
    for (let i = 0; i < petalCount; i += 1) {
      const petal = document.createElement("span");
      petal.className = "ambient-petal";
      petal.style.setProperty("--left", `${8 + i * (84 / petalCount)}%`);
      petal.style.setProperty("--size", `${(isSmall ? 9 : 10) + (i % 3) * 3}px`);
      petal.style.setProperty("--dur", `${18 + (i % 4) * 3.5}s`);
      petal.style.setProperty("--delay", `${(i * 2.1).toFixed(1)}s`);
      petal.style.setProperty("--drift", `${(i % 2 === 0 ? 1 : -1) * (isSmall ? 22 : 38 + (i % 3) * 16)}px`);
      layer.appendChild(petal);
    }
  }

  function spawnHeartBurst(x, y, count = 8) {
    if (prefersReducedMotion.matches || motionPausedByUser) return;
    const symbols = ["♡", "✦", "♡", "·"];
    const colors = ["#6a2434", "#b97d82", "#8c4f57", "#cbb9a6"];
    const actualCount = window.innerWidth < 640 ? Math.min(count, 6) : count;

    for (let i = 0; i < actualCount; i += 1) {
      const el = document.createElement("span");
      el.className = "burst-heart";
      el.setAttribute("aria-hidden", "true");
      el.textContent = symbols[i % symbols.length];
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      const angle = (Math.PI * 2 * i) / actualCount + (Math.random() - 0.5) * 0.4;
      const dist = 36 + Math.random() * 48;
      el.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
      el.style.setProperty("--dy", `${Math.sin(angle) * dist - 24}px`);
      el.style.setProperty("--rot", `${(Math.random() - 0.5) * 40}deg`);
      el.style.setProperty("--b-size", `${12 + Math.random() * 6}px`);
      el.style.setProperty("--b-color", colors[i % colors.length]);
      document.body.appendChild(el);
      window.setTimeout(() => el.remove(), 1100);
    }
  }

  /* ------------------------------------------------------------------------
     Motion Toggle, Animated Mobile Drawer, Header Scroll & Custom Cursor
     ------------------------------------------------------------------------ */
  function initMotionAndChrome() {
    const motionBtn = $("#motion-toggle");
    motionBtn.addEventListener("click", () => {
      motionPausedByUser = !motionPausedByUser;
      document.body.classList.toggle("motion-paused", motionPausedByUser);
      $(".icon-pause", motionBtn).hidden = motionPausedByUser;
      $(".icon-play", motionBtn).hidden = !motionPausedByUser;
      $(".pill-label", motionBtn).textContent = motionPausedByUser ? "Resume motion" : "Pause motion";
      motionBtn.setAttribute("aria-label", motionPausedByUser ? "Resume ambient motion" : "Pause ambient motion");
      announce(motionPausedByUser ? "Ambient motion paused." : "Ambient motion resumed.");
    });

    // Header scroll state
    const header = $("#site-header");
    const onHeaderScroll = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 24);
    };
    window.addEventListener("scroll", onHeaderScroll, { passive: true });
    onHeaderScroll();

    // Active section indicator on desktop
    const navLinks = $$(".primary-nav a");
    const sections = navLinks.map((a) => $(a.getAttribute("href"))).filter(Boolean);
    if (sections.length) {
      const spy = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const id = `#${entry.target.id}`;
            navLinks.forEach((a) => a.classList.toggle("is-current", a.getAttribute("href") === id));
          });
        },
        { rootMargin: "-35% 0px -55% 0px" }
      );
      sections.forEach((s) => spy.observe(s));
    }

    // Animated Mobile Hamburger Menu + Scrim
    const mobileBtn = $("#mobile-menu-btn");
    const mobileNav = $("#mobile-nav");
    const navScrim = $("#nav-scrim");

    const setMenuOpen = (open) => {
      mobileBtn.setAttribute("aria-expanded", String(open));
      mobileBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      header.classList.toggle("is-menu-open", open);
      mobileNav.classList.toggle("is-open", open);
      mobileNav.inert = !open;
      navScrim.hidden = !open;
      navScrim.classList.toggle("is-open", open);
    };

    mobileBtn.addEventListener("click", () => {
      const currentlyOpen = mobileBtn.getAttribute("aria-expanded") === "true";
      setMenuOpen(!currentlyOpen);
    });

    navScrim.addEventListener("click", () => setMenuOpen(false));

    $$("a", mobileNav).forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mobileBtn.getAttribute("aria-expanded") === "true") {
        setMenuOpen(false);
        mobileBtn.focus();
      }
    });

    // Subtle Desktop Custom Cursor (Fine pointer + no reduced motion only)
    const cursor = $("#custom-cursor");
    const canCustomCursor =
      window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
      !prefersReducedMotion.matches;

    if (canCustomCursor && cursor) {
      let cx = -100;
      let cy = -100;
      let rx = -100;
      let ry = -100;
      let cursorShown = false;

      window.addEventListener(
        "pointermove",
        (e) => {
          cx = e.clientX;
          cy = e.clientY;
          if (!cursorShown) {
            cursorShown = true;
            cursor.classList.add("is-active");
          }
          const interactive = e.target.closest("a, button, input, label.file-pill");
          cursor.classList.toggle("is-hovering", Boolean(interactive));
        },
        { passive: true }
      );

      document.addEventListener("pointerleave", () => {
        cursor.classList.remove("is-active");
        cursorShown = false;
      });

      const dot = $(".cursor-dot", cursor);
      const ring = $(".cursor-ring", cursor);
      const renderCursor = () => {
        if (!motionPausedByUser && cursorShown) {
          rx += (cx - rx) * 0.16;
          ry += (cy - ry) * 0.16;
          dot.style.setProperty("--cx", `${cx}px`);
          dot.style.setProperty("--cy", `${cy}px`);
          ring.style.setProperty("--cx", `${rx}px`);
          ring.style.setProperty("--cy", `${ry}px`);
        }
        window.requestAnimationFrame(renderCursor);
      };
      window.requestAnimationFrame(renderCursor);
    }
  }

  function initScrollRevealsAndFallbacks() {
    const revealEls = $$(".reveal-item");
    if (prefersReducedMotion.matches || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    } else {
      document.documentElement.classList.add("reveal-ready");
      if (revealObserver) revealObserver.disconnect();
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -6% 0px", threshold: 0.06 }
      );
      revealEls.forEach((el) => revealObserver.observe(el));
    }

    if (scrollFxBound) return;
    scrollFxBound = true;

    // Fallback for CSS Scroll Progress bar
    if (!window.CSS?.supports?.("animation-timeline", "scroll()") && !prefersReducedMotion.matches) {
      const progress = $("#scroll-progress");
      const updateProgress = () => {
        const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        progress.style.transform = `scaleX(${Math.min(1, Math.max(0, window.scrollY / scrollable))})`;
      };
      window.addEventListener("scroll", updateProgress, { passive: true });
      updateProgress();
    }

    // Parallax only on desktop fine-pointer devices; timeline spine fallback everywhere
    const supportsViewTimeline = window.CSS?.supports?.("(animation-timeline: view()) and (animation-range: entry)");
    if (!supportsViewTimeline && !prefersReducedMotion.matches) {
      const heroCopy = $(".hero-copy.parallax-layer");
      const heroVisual = $(".hero-visual.parallax-layer");
      const timelineWrap = $("#timeline-wrapper");
      const timelineFill = $("#timeline-track-fill");

      const updateScrollFx = () => {
        if (motionPausedByUser) return;
        const y = window.scrollY;
        const allowParallax = window.innerWidth >= 900 && !isCoarsePointer.matches;
        if (allowParallax && y < window.innerHeight * 1.2) {
          if (heroCopy) heroCopy.style.transform = `translateY(${y * -0.09}px)`;
          if (heroVisual) heroVisual.style.transform = `translateY(${y * 0.07}px)`;
        } else if (!allowParallax) {
          if (heroCopy) heroCopy.style.transform = "";
          if (heroVisual) heroVisual.style.transform = "";
        }

        if (timelineWrap && timelineFill) {
          const rect = timelineWrap.getBoundingClientRect();
          const winH = window.innerHeight;
          const pct = Math.max(0, Math.min(1, (winH * 0.72 - rect.top) / Math.max(1, rect.height * 0.88)));
          timelineFill.style.setProperty("--timeline-progress", String(pct));
        }
      };
      window.addEventListener("scroll", updateScrollFx, { passive: true });
      updateScrollFx();
    }
  }

  /* ------------------------------------------------------------------------
     Hero CTA, Replay Our Story & Customization Guide
     ------------------------------------------------------------------------ */
  function initStoryActions() {
    $("#open-world-btn").addEventListener("click", (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      spawnHeartBurst(r.left + r.width / 2, r.top + r.height / 2, 10);
      $("#memories").scrollIntoView({
        behavior: prefersReducedMotion.matches ? "auto" : "smooth",
        block: "start",
      });
    });

    $("#replay-story-btn").addEventListener("click", () => {
      const loader = $("#loading-screen");
      document.body.classList.remove("is-ready");
      document.body.classList.add("is-loading");
      loader.classList.remove("is-hidden");

      window.setTimeout(() => {
        window.scrollTo({ top: 0, behavior: "auto" });
        refoldEnvelope();
        if (audioEngine && audioEngine.isPlaying) {
          audioEngine.restart();
        }
        if (!prefersReducedMotion.matches) {
          $$(".reveal-item").forEach((el) => el.classList.remove("is-visible"));
        }

        window.setTimeout(() => {
          loader.classList.add("is-hidden");
          document.body.classList.remove("is-loading");
          document.body.classList.add("is-ready");
          initScrollRevealsAndFallbacks();
        }, prefersReducedMotion.matches ? 80 : 620);
      }, prefersReducedMotion.matches ? 40 : 400);
    });

    const guideDialog = $("#guide-dialog");
    wireDialogEnhancements(guideDialog);
    $("#customize-guide-btn").addEventListener("click", () => guideDialog.showModal());
    $("#guide-close-btn").addEventListener("click", () => closeDialogSmooth(guideDialog));
    $("#guide-done-btn").addEventListener("click", () => closeDialogSmooth(guideDialog));
  }

  /* ------------------------------------------------------------------------
     Boot Sequence
     ------------------------------------------------------------------------ */
  function finishLoading() {
    const loader = $("#loading-screen");
    const delay = prefersReducedMotion.matches ? 100 : 880;
    window.setTimeout(() => {
      loader.classList.add("is-hidden");
      document.body.classList.remove("is-loading");
      document.body.classList.add("is-ready");
    }, delay);
  }

  function init() {
    document.body.classList.add("is-loading");
    hydrateStaticText();
    renderMemoryFilters();
    renderMemories();
    renderLittleThings();
    renderTimeline();
    buildAmbientLayer();
    initLetter();
    initLightbox();
    initMusicPlayer();
    initMotionAndChrome();
    initScrollRevealsAndFallbacks();
    initStoryActions();

    if (document.readyState === "complete") {
      finishLoading();
    } else {
      window.addEventListener("load", finishLoading, { once: true });
      window.setTimeout(finishLoading, 1800);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
