/* ==========================================================================
   DUAL AUDIO ENGINE
   --------------------------------------------------------------------------
   1. Jika user mengisi `music.src` di content.js (atau memilih file .mp3 lokal),
      player memakai native HTML <audio> element secara penuh.
   2. Jika belum ada file audio eksternal, player otomatis menghasilkan
      komposisi piano lembut ("Nocturne in Cream & Rose") via Web Audio API
      — hangat, tanpa klik/pop, tidak pernah autoplay, dan mendukung
      play/pause/seek/volume serta progress bar real-time.
   ========================================================================== */

(function () {
  "use strict";

  const NOTE_FREQ = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, Bb3: 233.08, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, Bb4: 466.16,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, Bb5: 932.33,
    C6: 1046.5,
  };

  /* Original romantic felt-piano progression — F major / D minor, 68 BPM, 16 bars × 4 beats */
  const BEAT_SEC = 60 / 68; // ~0.8824s per beat
  const TOTAL_BEATS = 64;   // 16 bars = ~56.5s phrase × 2 = ~113s loopable piece
  const PHRASE_DURATION = TOTAL_BEATS * BEAT_SEC;

  const CHORDS = [
    // Bars 1–4: warm dawn opening
    { bass: "F3", arp: ["C4", "E4", "A4", "G4"], mel: [[0, "A5", 2.2, 0.36], [2.5, "G5", 1.2, 0.25]] },
    { bass: "D3", arp: ["A3", "C4", "F4", "E4"], mel: [[0, "F5", 2.5, 0.34], [3, "E5", 1.0, 0.22]] },
    { bass: "Bb3", arp: ["D4", "F4", "A4", "C5"], mel: [[0, "D5", 2.0, 0.32], [2, "F5", 1.8, 0.3]] },
    { bass: "C3", arp: ["G3", "C4", "F4", "E4"], mel: [[0, "E5", 2.0, 0.3], [2.5, "D5", 1.2, 0.22]] },
    // Bars 5–8: quiet answer
    { bass: "F3", arp: ["C4", "G4", "A4", "C5"], mel: [[0, "C5", 1.5, 0.28], [1.5, "A5", 2.2, 0.36]] },
    { bass: "D3", arp: ["A3", "E4", "F4", "A4"], mel: [[0, "G5", 1.5, 0.32], [1.5, "F5", 2.0, 0.3]] },
    { bass: "Bb3", arp: ["F4", "A4", "C5", "D5"], mel: [[0, "E5", 1.0, 0.28], [1, "D5", 1.5, 0.26], [2.5, "C5", 1.5, 0.24]] },
    { bass: "C3", arp: ["G3", "Bb3", "D4", "E4"], mel: [[0, "G5", 3.0, 0.3]] },
    // Bars 9–12: tender bridge
    { bass: "D3", arp: ["A3", "C4", "E4", "F4"], mel: [[0, "A5", 2.0, 0.35], [2, "Bb5", 1.0, 0.3], [3, "A5", 1.0, 0.28]] },
    { bass: "A3", arp: ["E4", "G4", "C5", "E5"], mel: [[0, "G5", 2.5, 0.32], [2.5, "F5", 1.3, 0.25]] },
    { bass: "Bb3", arp: ["D4", "F4", "A4", "C5"], mel: [[0, "F5", 1.8, 0.34], [2, "E5", 1.0, 0.28], [3, "D5", 1.0, 0.24]] },
    { bass: "A3", arp: ["C4", "F4", "A4", "C5"], mel: [[0, "C5", 2.0, 0.28], [2, "F5", 1.8, 0.3]] },
    // Bars 13–16: gentle resolution
    { bass: "G3", arp: ["D4", "F4", "Bb4", "C5"], mel: [[0, "D5", 2.0, 0.3], [2, "E5", 1.8, 0.28]] },
    { bass: "C3", arp: ["G3", "C4", "F4", "E4"], mel: [[0, "G5", 1.6, 0.3], [2, "E5", 1.8, 0.25]] },
    { bass: "F3", arp: ["C4", "G4", "A4", "C5"], mel: [[0, "F5", 3.5, 0.34]] },
    { bass: "F3", arp: ["A3", "C4", "E4", "G4"], mel: [[0, "A5", 3.8, 0.28]] },
  ];

  const TOTAL_SYNTH_DURATION = PHRASE_DURATION * 2; // 2 soft movements (~112.9s)

  class StoryAudioEngine {
    constructor(options = {}) {
      this.onUpdate = options.onUpdate || (() => {});
      this.onStateChange = options.onStateChange || (() => {});
      this.audioEl = options.audioEl || null;
      this.volume = 0.72;
      this.mode = "synth"; // "file" | "synth"
      this.isPlaying = false;

      // Synth internals
      this.ctx = null;
      this.masterGain = null;
      this.reverbNode = null;
      this.timerId = null;
      this.rafId = null;
      this.offsetSec = 0;       // saved position when paused/seeked
      this.startedAtCtx = 0;    // ctx.currentTime when playback began
      this.nextBeat = 0;        // fractional/quarter step index
      this.objectUrl = null;

      this._bindAudioEl();
    }

    _bindAudioEl() {
      if (!this.audioEl) return;
      this.audioEl.volume = this.volume;

      this.audioEl.addEventListener("timeupdate", () => {
        if (this.mode !== "file") return;
        this.onUpdate(this.audioEl.currentTime, this.audioEl.duration || 0);
      });

      this.audioEl.addEventListener("loadedmetadata", () => {
        if (this.mode !== "file") return;
        this.onUpdate(this.audioEl.currentTime, this.audioEl.duration || 0);
      });

      this.audioEl.addEventListener("ended", () => {
        if (this.mode !== "file") return;
        this.isPlaying = false;
        this.onStateChange(false);
        this.onUpdate(this.audioEl.duration || 0, this.audioEl.duration || 0);
      });

      this.audioEl.addEventListener("error", () => {
        if (this.mode === "file") {
          // Graceful fallback back to felt piano if configured src is missing
          this.mode = "synth";
          this.isPlaying = false;
          this.onStateChange(false);
          this.onUpdate(0, TOTAL_SYNTH_DURATION);
        }
      });
    }

    setSource(src) {
      this.pause();
      if (this.objectUrl && this.objectUrl !== src) {
        URL.revokeObjectURL(this.objectUrl);
        this.objectUrl = null;
      }

      if (src && this.audioEl) {
        this.mode = "file";
        this.audioEl.src = src;
        this.audioEl.load();
        this.onUpdate(0, this.audioEl.duration || 0);
      } else {
        this.mode = "synth";
        if (this.audioEl) {
          this.audioEl.removeAttribute("src");
        }
        this.offsetSec = 0;
        this.onUpdate(0, TOTAL_SYNTH_DURATION);
      }
    }

    loadLocalFile(file) {
      if (!file || !this.audioEl) return;
      if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = URL.createObjectURL(file);
      this.mode = "file";
      this.pause();
      this.audioEl.src = this.objectUrl;
      this.audioEl.load();
      this.onUpdate(0, 0);
    }

    getDuration() {
      if (this.mode === "file" && this.audioEl) {
        return Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : 0;
      }
      return TOTAL_SYNTH_DURATION;
    }

    getCurrentTime() {
      if (this.mode === "file" && this.audioEl) {
        return this.audioEl.currentTime || 0;
      }
      if (!this.isPlaying || !this.ctx) return this.offsetSec;
      const elapsed = Math.max(0, this.ctx.currentTime - this.startedAtCtx);
      return Math.min(TOTAL_SYNTH_DURATION, this.offsetSec + elapsed);
    }

    setVolume(val) {
      this.volume = Math.max(0, Math.min(1, Number(val)));
      if (this.audioEl) this.audioEl.volume = this.volume;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.volume * 0.55, this.ctx.currentTime, 0.04);
      }
    }

    toggle() {
      if (this.isPlaying) {
        this.pause();
      } else {
        this.play();
      }
    }

    play() {
      if (this.isPlaying) return;

      if (this.mode === "file" && this.audioEl) {
        const playPromise = this.audioEl.play();
        if (playPromise && typeof playPromise.then === "function") {
          playPromise
            .then(() => {
              this.isPlaying = true;
              this.onStateChange(true);
            })
            .catch(() => {
              this.isPlaying = false;
              this.onStateChange(false);
            });
        } else {
          this.isPlaying = true;
          this.onStateChange(true);
        }
        return;
      }

      // Synth mode
      if (this.offsetSec >= TOTAL_SYNTH_DURATION - 0.1) {
        this.offsetSec = 0;
      }
      this._ensureSynthContext();
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }

      this.isPlaying = true;
      this.startedAtCtx = this.ctx.currentTime;
      this.nextStepIndex = Math.ceil((this.offsetSec / BEAT_SEC) * 2);
      if (this.offsetSec === 0) this.nextStepIndex = 0;

      this._startSynthLoop();
      this._startRaf();
      this.onStateChange(true);
    }

    pause() {
      if (!this.isPlaying) return;

      if (this.mode === "file" && this.audioEl) {
        this.audioEl.pause();
        this.isPlaying = false;
        this.onStateChange(false);
        return;
      }

      this.offsetSec = this.getCurrentTime();
      this.isPlaying = false;
      this._stopSynthLoop();
      this._stopRaf();
      this.onStateChange(false);
      this.onUpdate(this.offsetSec, TOTAL_SYNTH_DURATION);
    }

    seek(targetSec) {
      const dur = this.getDuration() || TOTAL_SYNTH_DURATION;
      const clamped = Math.max(0, Math.min(dur, Number(targetSec) || 0));

      if (this.mode === "file" && this.audioEl) {
        this.audioEl.currentTime = clamped;
        this.onUpdate(clamped, dur);
        return;
      }

      this.offsetSec = clamped;
      if (this.isPlaying && this.ctx) {
        this.startedAtCtx = this.ctx.currentTime;
        this.nextStepIndex = Math.floor((this.offsetSec / BEAT_SEC) * 2);
      }
      this.onUpdate(clamped, TOTAL_SYNTH_DURATION);
    }

    restart() {
      this.seek(0);
      if (!this.isPlaying) this.play();
    }

    _ensureSynthContext() {
      if (this.ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      // Master warm gain
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.55;

      // Felt-piano gentle low-pass warmth
      const warmFilter = this.ctx.createBiquadFilter();
      warmFilter.type = "lowpass";
      warmFilter.frequency.value = 1850;
      warmFilter.Q.value = 0.6;

      // Soft convolution hall reverb
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this._createImpulse(2.4, 2.8);

      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.34;
      const dryGain = this.ctx.createGain();
      dryGain.gain.value = 0.82;

      warmFilter.connect(dryGain);
      warmFilter.connect(this.reverbNode);
      this.reverbNode.connect(wetGain);
      dryGain.connect(this.masterGain);
      wetGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.inputBus = warmFilter;
    }

    _createImpulse(durationSec, decay) {
      const rate = this.ctx.sampleRate;
      const length = Math.floor(rate * durationSec);
      const impulse = this.ctx.createBuffer(2, length, rate);
      for (let ch = 0; ch < 2; ch += 1) {
        const data = impulse.getChannelData(ch);
        for (let i = 0; i < length; i += 1) {
          const env = Math.pow(1 - i / length, decay);
          data[i] = (Math.random() * 2 - 1) * env * 0.6;
        }
      }
      return impulse;
    }

    _playFeltNote(freq, startTime, durationSec, velocity, shimmer = false) {
      if (!this.ctx || !freq) return;

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const env = this.ctx.createGain();

      osc1.type = "triangle";
      osc1.frequency.setValueAtTime(freq, startTime);

      // Subtle warm detuned sine overtone
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(freq * (shimmer ? 2 : 1.0022), startTime);

      const osc2Gain = this.ctx.createGain();
      osc2Gain.gain.value = shimmer ? 0.14 : 0.28;

      const peak = Math.max(0.001, velocity);
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(peak, startTime + 0.028);
      env.gain.exponentialRampToValueAtTime(peak * 0.42, startTime + 0.22);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

      osc1.connect(env);
      osc2.connect(osc2Gain);
      osc2Gain.connect(env);
      env.connect(this.inputBus);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + durationSec + 0.05);
      osc2.stop(startTime + durationSec + 0.05);
    }

    _scheduleStep(stepIdx, whenCtx) {
      const halfBeat = stepIdx;
      const totalHalfBeats = TOTAL_BEATS * 2;
      const movement = Math.floor(halfBeat / totalHalfBeats);
      const localHalfBeat = halfBeat % totalHalfBeats;
      const barIdx = Math.floor(localHalfBeat / 8); // 4 beats = 8 half-beats
      const subBeat = localHalfBeat % 8;
      const chord = CHORDS[barIdx];
      if (!chord) return;

      const isSecondMovement = movement === 1;
      const dynamicScale = isSecondMovement ? 1.12 : 0.94;

      // Soft bass pedal on beat 1
      if (subBeat === 0) {
        this._playFeltNote(NOTE_FREQ[chord.bass], whenCtx, BEAT_SEC * 4.2, 0.28 * dynamicScale, false);
      }

      // Gentle rolling arpeggio every beat (subBeat 0, 2, 4, 6)
      if (subBeat % 2 === 0) {
        const arpIdx = subBeat / 2;
        const noteName = chord.arp[arpIdx];
        const vel = (arpIdx === 0 ? 0.14 : 0.115) * dynamicScale;
        this._playFeltNote(NOTE_FREQ[noteName], whenCtx, BEAT_SEC * 2.1, vel, false);
      }

      // Poetic melody notes
      const beatOffset = subBeat / 2;
      for (const [mBeat, mNote, mDur, mVel] of chord.mel) {
        if (Math.abs(mBeat - beatOffset) < 0.01) {
          this._playFeltNote(
            NOTE_FREQ[mNote],
            whenCtx,
            BEAT_SEC * mDur,
            mVel * (isSecondMovement ? 0.9 : 0.78),
            true
          );
        }
      }
    }

    _startSynthLoop() {
      this._stopSynthLoop();
      const lookahead = 0.25;
      const totalSteps = TOTAL_BEATS * 2 * 2; // 2 movements

      this.timerId = window.setInterval(() => {
        if (!this.isPlaying || !this.ctx) return;
        const currentPos = this.getCurrentTime();

        if (currentPos >= TOTAL_SYNTH_DURATION) {
          this.pause();
          this.offsetSec = 0;
          this.onUpdate(TOTAL_SYNTH_DURATION, TOTAL_SYNTH_DURATION);
          return;
        }

        const horizonSec = currentPos + lookahead;
        while (this.nextStepIndex < totalSteps) {
          const stepSongSec = this.nextStepIndex * (BEAT_SEC / 2);
          if (stepSongSec > horizonSec) break;
          const delta = Math.max(0.01, stepSongSec - currentPos);
          this._scheduleStep(this.nextStepIndex, this.ctx.currentTime + delta);
          this.nextStepIndex += 1;
        }
      }, 60);
    }

    _stopSynthLoop() {
      if (this.timerId !== null) {
        window.clearInterval(this.timerId);
        this.timerId = null;
      }
    }

    _startRaf() {
      this._stopRaf();
      const tick = () => {
        if (!this.isPlaying) return;
        this.onUpdate(this.getCurrentTime(), TOTAL_SYNTH_DURATION);
        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    }

    _stopRaf() {
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }
  }

  window.StoryAudioEngine = StoryAudioEngine;
})();
