window.OrbitBancho = window.OrbitBancho || {};

(function (OB) {
  function SoundEngine() {
    this.ctx = null;
    this.bgmEnabled = true;
    this.sfxEnabled = true;
    this.bgmTimer = null;
    this.step = 0;
    this.bgmPlaying = false;
    this.bgmMood = 'menu'; // 'menu' | 'battle' | 'boss'
  }

  SoundEngine.prototype.unlock = function () {
    if (!this.ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(function () {});
    }
  };

  SoundEngine.prototype._tone = function (opts) {
    if (!this.sfxEnabled && !opts.isBgm) return;
    if (opts.isBgm && !this.bgmEnabled) return;
    if (!this.ctx) return;

    var now = this.ctx.currentTime + (opts.delay || 0);
    var osc = this.ctx.createOscillator();
    var gain = this.ctx.createGain();

    osc.type = opts.type || 'square';
    osc.frequency.setValueAtTime(opts.freq || 440, now);
    if (opts.freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), now + (opts.dur || 0.1));
    }

    var vol = opts.vol != null ? opts.vol : 0.12;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + (opts.attack || 0.006));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (opts.dur || 0.12));

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (opts.dur || 0.12) + 0.02);
  };

  SoundEngine.prototype._noise = function (dur, vol, highpass) {
    if (!this.sfxEnabled || !this.ctx) return;
    var sampleRate = this.ctx.sampleRate;
    var length = Math.max(1, Math.floor(sampleRate * dur));
    var buffer = this.ctx.createBuffer(1, length, sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    var src = this.ctx.createBufferSource();
    src.buffer = buffer;

    var filter = this.ctx.createBiquadFilter();
    filter.type = highpass ? 'highpass' : 'bandpass';
    filter.frequency.value = highpass || 950;

    var gain = this.ctx.createGain();
    var now = this.ctx.currentTime;
    gain.gain.setValueAtTime(vol || 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  };

  SoundEngine.prototype.play = function (name) {
    this.unlock();
    if (!this.sfxEnabled || !this.ctx) return;

    switch (name) {
      case 'select':
        this._tone({ type: 'square', freq: 520, freqEnd: 780, dur: 0.06, vol: 0.08 });
        break;
      case 'confirm':
        this._tone({ type: 'square', freq: 440, dur: 0.07, vol: 0.09 });
        this._tone({ type: 'square', freq: 660, dur: 0.11, vol: 0.09, delay: 0.06 });
        break;
      case 'whoosh':
        this._noise(0.07, 0.07, 1600);
        this._tone({ type: 'triangle', freq: 380, freqEnd: 150, dur: 0.07, vol: 0.06 });
        break;
      case 'dash':
        this._noise(0.09, 0.08, 2200);
        this._tone({ type: 'sawtooth', freq: 240, freqEnd: 520, dur: 0.09, vol: 0.07 });
        break;
      case 'jump':
        this._tone({ type: 'square', freq: 220, freqEnd: 540, dur: 0.11, vol: 0.07 });
        break;
      case 'hitLight':
        this._noise(0.08, 0.16, 700);
        this._tone({ type: 'square', freq: 280, freqEnd: 95, dur: 0.09, vol: 0.14 });
        break;
      case 'hitHeavy':
        this._noise(0.14, 0.22, 420);
        this._tone({ type: 'sawtooth', freq: 190, freqEnd: 48, dur: 0.16, vol: 0.18 });
        this._tone({ type: 'square', freq: 520, freqEnd: 140, dur: 0.1, vol: 0.1, delay: 0.02 });
        break;
      case 'slap':
        this._noise(0.09, 0.22, 1800);
        this._tone({ type: 'square', freq: 780, freqEnd: 260, dur: 0.07, vol: 0.12 });
        break;
      case 'boom':
        this._noise(0.3, 0.28, 180);
        this._tone({ type: 'sawtooth', freq: 150, freqEnd: 32, dur: 0.32, vol: 0.22 });
        break;
      case 'pickup':
        this._tone({ type: 'square', freq: 440, freqEnd: 880, dur: 0.08, vol: 0.09 });
        break;
      case 'eat':
        this._tone({ type: 'triangle', freq: 523, dur: 0.06, vol: 0.1 });
        this._tone({ type: 'triangle', freq: 659, dur: 0.06, vol: 0.1, delay: 0.06 });
        this._tone({ type: 'triangle', freq: 880, dur: 0.12, vol: 0.11, delay: 0.12 });
        break;
      case 'go':
        this._tone({ type: 'square', freq: 660, dur: 0.08, vol: 0.1 });
        this._tone({ type: 'square', freq: 880, dur: 0.12, vol: 0.1, delay: 0.09 });
        break;
      case 'guard':
        this._tone({ type: 'triangle', freq: 320, freqEnd: 180, dur: 0.08, vol: 0.11 });
        this._noise(0.04, 0.08, 2500);
        break;
      case 'parry':
        this._tone({ type: 'square', freq: 880, freqEnd: 1760, dur: 0.14, vol: 0.14 });
        this._tone({ type: 'triangle', freq: 1320, freqEnd: 2200, dur: 0.18, vol: 0.12, delay: 0.04 });
        break;
      case 'taunt':
        this._tone({ type: 'square', freq: 392, dur: 0.07, vol: 0.09 });
        this._tone({ type: 'square', freq: 523, dur: 0.07, vol: 0.09, delay: 0.07 });
        this._tone({ type: 'square', freq: 659, dur: 0.14, vol: 0.1, delay: 0.14 });
        break;
      case 'superStart':
        this._tone({ type: 'sawtooth', freq: 220, freqEnd: 880, dur: 0.22, vol: 0.16 });
        this._tone({ type: 'square', freq: 440, freqEnd: 1320, dur: 0.26, vol: 0.13, delay: 0.08 });
        this._noise(0.18, 0.12, 1200);
        break;
      case 'ko':
        this._noise(0.28, 0.24, 260);
        this._tone({ type: 'sawtooth', freq: 280, freqEnd: 48, dur: 0.36, vol: 0.19 });
        break;
      case 'win':
        var notes = [523, 659, 784, 1046];
        for (var i = 0; i < notes.length; i++) {
          this._tone({ type: 'square', freq: notes[i], dur: i === 3 ? 0.35 : 0.1, vol: 0.1, delay: i * 0.1 });
        }
        break;
    }
  };

  // Upbeat Kunio-kun / Synthwave 8-bit chiptune loop
  SoundEngine.prototype.startBgm = function (mood) {
    this.bgmMood = mood || 'battle';
    if (this.bgmPlaying) return;
    this.bgmPlaying = true;
    var self = this;
    var bassBattle = [110, 110, 130.8, 146.8, 110, 110, 164.8, 146.8, 98, 98, 110, 130.8, 87.3, 98, 110, 130.8];
    var leadBattle = [440, 0, 523.3, 587.3, 659.3, 0, 587.3, 523.3, 440, 392, 440, 0, 587.3, 523.3, 440, 329.6];
    var bassBoss   = [92.5, 92.5, 110, 123.5, 92.5, 138.6, 123.5, 110, 82.4, 82.4, 98, 110, 123.5, 110, 98, 92.5];
    var leadBoss   = [554.4, 587.3, 659.3, 0, 740, 659.3, 587.3, 554.4, 493.9, 0, 554.4, 587.3, 659.3, 740, 880, 0];
    var bassMenu   = [130.8, 0, 164.8, 0, 146.8, 0, 196, 0, 110, 0, 146.8, 0, 98, 0, 130.8, 146.8];
    var leadMenu   = [523.3, 0, 659.3, 784, 0, 659.3, 587.3, 0, 440, 0, 523.3, 587.3, 659.3, 0, 523.3, 0];

    this.bgmTimer = setInterval(function () {
      if (!self.bgmEnabled || !self.ctx || self.ctx.state !== 'running') return;
      var idx = self.step % 16;
      var bass = self.bgmMood === 'boss' ? bassBoss : (self.bgmMood === 'menu' ? bassMenu : bassBattle);
      var lead = self.bgmMood === 'boss' ? leadBoss : (self.bgmMood === 'menu' ? leadMenu : leadBattle);

      if (bass[idx]) {
        self._tone({ type: 'triangle', freq: bass[idx], dur: 0.14, vol: 0.055, isBgm: true });
      }
      if (lead[idx]) {
        self._tone({ type: 'square', freq: lead[idx], dur: 0.11, vol: 0.032, isBgm: true });
      }
      if (self.bgmMood !== 'menu' && idx % 2 === 1) {
        self._tone({ type: 'sawtooth', freq: 1800, freqEnd: 600, dur: 0.025, vol: 0.014, isBgm: true });
      }
      self.step++;
    }, 152);
  };

  SoundEngine.prototype.setMood = function (mood) {
    this.bgmMood = mood;
  };

  OB.sound = new SoundEngine();
})(window.OrbitBancho);
