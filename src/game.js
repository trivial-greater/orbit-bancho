window.OrbitBancho = window.OrbitBancho || {};

(function (OB) {
  function Game() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;

    this.screen = 'title'; // title | select | stageIntro | playing | paused | stageClear | victory | gameover
    this.tick = 0;

    // Settings
    this.modeIdx = 0; // 0: story, 1: coop, 2: endless
    this.diffIdx = 1; // 0: easy, 1: normal, 2: hard
    this.p1CharIdx = 0;
    this.p2CharIdx = 1;
    this.selectStep = 0; // for 2P coop: 0 = pick 1P, 1 = pick 2P
    this.pauseIdx = 0;

    // World & Gameplay State
    this.stageIdx = 0;
    this.stage = OB.STAGES[0];
    this.camX = 0;
    this.zoneIdx = 0;
    this.zoneActive = false;
    this.zoneLockedX = 0;
    this.waveIdx = 0;
    this.goArrowTimer = 0;
    this.endlessWave = 1;

    this.players = [];
    this.enemies = [];
    this.props = [];
    this.items = [];

    this.score = 0;
    this.koCount = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.hitstop = 0;
    this.slowMoTimer = 0;
    this.hypeTimer = 0;
    this.introTimer = 0;
    this.clearTimer = 0;

    // Input state
    this.keys = {};
    this.justPressed = {};
    this.clickAreas = [];

    this._bindDOM();
    this._setupLoop();
  }

  Game.prototype._bindDOM = function () {
    var self = this;
    window.addEventListener('keydown', function (e) {
      OB.sound.unlock();
      OB.sound.startBgm(self.screen === 'playing' ? 'battle' : 'menu');
      var code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(code) !== -1) {
        e.preventDefault();
      }
      if (!self.keys[code]) {
        self.justPressed[code] = true;
      }
      self.keys[code] = true;
    });

    window.addEventListener('keyup', function (e) {
      self.keys[e.code] = false;
    });

    this.canvas.addEventListener('click', function (e) {
      OB.sound.unlock();
      OB.sound.startBgm(self.screen === 'playing' ? 'battle' : 'menu');
      var rect = self.canvas.getBoundingClientRect();
      var mx = (e.clientX - rect.left) * (OB.WIDTH / rect.width);
      var my = (e.clientY - rect.top) * (OB.HEIGHT / rect.height);
      for (var i = self.clickAreas.length - 1; i >= 0; i--) {
        var a = self.clickAreas[i];
        if (mx >= a.x && mx <= a.x + a.w && my >= a.y && my <= a.y + a.h) {
          a.onClick();
          break;
        }
      }
    });

    // Cabinet bar buttons
    var btnBgm = document.getElementById('btn-bgm');
    var btnSfx = document.getElementById('btn-sfx');
    var btnCrt = document.getElementById('btn-crt');
    var btnHelp = document.getElementById('btn-help');
    var btnCloseHelp = document.getElementById('btn-close-help');
    var helpModal = document.getElementById('help-modal');
    var crtOverlay = document.getElementById('crt-overlay');

    btnBgm.addEventListener('click', function () {
      OB.sound.unlock();
      OB.sound.bgmEnabled = !OB.sound.bgmEnabled;
      btnBgm.textContent = '♪ BGM: ' + (OB.sound.bgmEnabled ? '开' : '关');
      btnBgm.classList.toggle('off', !OB.sound.bgmEnabled);
    });
    btnSfx.addEventListener('click', function () {
      OB.sound.unlock();
      OB.sound.sfxEnabled = !OB.sound.sfxEnabled;
      btnSfx.textContent = '🔊 音效: ' + (OB.sound.sfxEnabled ? '开' : '关');
      btnSfx.classList.toggle('off', !OB.sound.sfxEnabled);
    });
    btnCrt.addEventListener('click', function () {
      var on = crtOverlay.classList.toggle('crt-on');
      btnCrt.textContent = '📺 扫描线: ' + (on ? '开' : '关');
      btnCrt.classList.toggle('off', !on);
    });
    btnHelp.addEventListener('click', function () {
      helpModal.classList.remove('hidden');
    });
    btnCloseHelp.addEventListener('click', function () {
      helpModal.classList.add('hidden');
    });
    helpModal.addEventListener('click', function (e) {
      if (e.target === helpModal) helpModal.classList.add('hidden');
    });
  };

  Game.prototype._setupLoop = function () {
    var self = this;
    var lastTime = performance.now();
    var acc = 0;
    var STEP = 1000 / 60;

    function frame(now) {
      var dt = Math.min(50, now - lastTime);
      lastTime = now;
      acc += dt;
      while (acc >= STEP) {
        self.update();
        self.justPressed = {};
        acc -= STEP;
      }
      self.render();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };

  Game.prototype.jp = function () {
    for (var i = 0; i < arguments.length; i++) {
      if (this.justPressed[arguments[i]]) return true;
    }
    return false;
  };

  Game.prototype.getMinX = function (entity) {
    if (this.zoneActive) return this.zoneLockedX + 18;
    return Math.max(18, this.camX + 14);
  };

  Game.prototype.getMaxX = function (entity) {
    if (this.zoneActive) {
      // Allow spawning mobs slightly outside screen to walk in
      if (entity.team === 'enemy' && (entity.x > this.zoneLockedX + OB.WIDTH - 14)) {
        return this.zoneLockedX + OB.WIDTH + 90;
      }
      return this.zoneLockedX + OB.WIDTH - 18;
    }
    return this.stage.worldWidth - 22;
  };

  Game.prototype.addScore = function (pts) {
    this.score += pts;
  };

  Game.prototype.registerPlayerHit = function (enemy, isKo) {
    this.comboCount++;
    this.comboTimer = 95;
    if (this.comboCount > this.bestCombo) this.bestCombo = this.comboCount;
    this.score += 25 + this.comboCount * 5;
    if (this.comboCount >= 4) this.hypeTimer = 70;
    if (isKo) {
      this.koCount++;
      this.score += enemy.scoreValue || 180;
      if (enemy.isBoss) {
        this.slowMoTimer = 36;
      }
    }
  };

  Game.prototype.spawnItem = function (type, x, z) {
    var def = OB.ITEMS[type];
    if (!def) return;
    this.items.push({
      type: type,
      def: def,
      uses: def.uses,
      x: x,
      z: Math.max(OB.LANE_MIN_Z, Math.min(OB.LANE_MAX_Z, z)),
      y: -14
    });
  };

  Game.prototype.startNewRun = function () {
    this.score = 0;
    this.koCount = 0;
    this.comboCount = 0;
    this.bestCombo = 0;
    this.stageIdx = 0;
    this.endlessWave = 1;
    this.loadStage(0);
  };

  Game.prototype.loadStage = function (idx) {
    this.stageIdx = idx;
    this.stage = OB.STAGES[idx % OB.STAGES.length];
    this.camX = 0;
    this.zoneIdx = 0;
    this.zoneActive = false;
    this.zoneLockedX = 0;
    this.waveIdx = 0;
    this.goArrowTimer = 0;
    this.enemies = [];
    this.items = [];
    this.props = [];
    OB.effects.reset();

    // Create players (preserve HP partially on stage transition or full heal between stages)
    this.players = [];
    var c1 = OB.CHARACTERS[this.p1CharIdx];
    this.players.push(new OB.Fighter({
      team: 'player', playerIndex: 0, charId: c1.id, name: c1.name, superName: c1.superName,
      palette: c1.palette, quotes: c1.quotes, maxHp: c1.maxHp, speedX: c1.speedX, speedZ: c1.speedZ,
      jumpPower: c1.jumpPower, power: c1.power, x: 86, z: 204, facing: 1, startEnergy: 35
    }));

    if (OB.MODES[this.modeIdx].id === 'coop') {
      var c2 = OB.CHARACTERS[this.p2CharIdx];
      this.players.push(new OB.Fighter({
        team: 'player', playerIndex: 1, charId: c2.id, name: c2.name, superName: c2.superName,
        palette: c2.palette, quotes: c2.quotes, maxHp: c2.maxHp, speedX: c2.speedX, speedZ: c2.speedZ,
        jumpPower: c2.jumpPower, power: c2.power, x: 56, z: 226, facing: 1, startEnergy: 35
      }));
    }

    // Populate breakable roadside props & ground weapons
    for (var p = 0; p < this.stage.props.length; p++) {
      var pd = this.stage.props[p];
      this.props.push({ type: pd.type, x: pd.x, z: pd.z, drop: pd.drop, hp: 3, maxHp: 3, shake: 0 });
    }
    for (var gi = 0; gi < this.stage.groundItems.length; gi++) {
      var it = this.stage.groundItems[gi];
      this.spawnItem(it.type, it.x, it.z);
    }

    this.screen = 'stageIntro';
    this.introTimer = 92;
    OB.sound.setMood('battle');
    OB.sound.play('confirm');
  };

  Game.prototype._spawnWave = function (waveDefs, lockX) {
    var diff = OB.DIFFICULTIES[this.diffIdx];
    var isCoop = this.players.length > 1;
    var hpScale = diff.hpMult * (isCoop ? 1.25 : 1.0);

    for (var i = 0; i < waveDefs.length; i++) {
      var wd = waveDefs[i];
      var spawnX = wd.side === 'left' ? (lockX - 24 - i * 18) : (lockX + OB.WIDTH + 20 + i * 24);
      var facing = wd.side === 'left' ? 1 : -1;

      if (wd.boss) {
        var bChar = OB.getCharById(wd.boss);
        // Funny clone check if player picked this exact character!
        var isMirror = this.players.some(function (p) { return p.charId === bChar.id; });
        var boss = new OB.Fighter({
          team: 'enemy',
          isBoss: true,
          charId: bChar.id,
          name: isMirror ? ('山寨·' + bChar.name) : bChar.name,
          superName: bChar.superName,
          palette: bChar.palette,
          quotes: bChar.quotes,
          maxHp: Math.round((bChar.maxHp + 85) * hpScale),
          speedX: bChar.speedX * 0.88,
          speedZ: bChar.speedZ * 0.85,
          power: bChar.power * 0.78 * diff.dmgMult,
          x: Math.min(this.stage.worldWidth - 36, spawnX),
          z: wd.z || 208,
          facing: facing,
          scale: 1.15
        });
        this.enemies.push(boss);
        OB.sound.setMood('boss');
        OB.effects.say(boss, isMirror ? '你才是假货！我这天线可是 5G 的！' : bChar.quotes.intro[0], 110);
      } else {
        var mob = OB.MOBS[wd.mob] || OB.MOBS.punk;
        var m = new OB.Fighter({
          team: 'enemy',
          mobType: mob.id,
          name: mob.name,
          palette: mob.palette,
          quotes: mob.quotes,
          maxHp: Math.round(mob.maxHp * hpScale),
          speedX: mob.speedX,
          speedZ: mob.speedZ,
          power: mob.power * diff.dmgMult,
          score: mob.score,
          scale: mob.scale || 1.0,
          x: Math.max(20, Math.min(this.stage.worldWidth - 20, spawnX)),
          z: wd.z || 205,
          facing: facing
        });
        this.enemies.push(m);
        if (i === 0) {
          OB.effects.say(m, mob.quotes[0], 75);
        }
      }
    }
  };

  Game.prototype._spawnEndlessWave = function () {
    var mobKeys = ['punk', 'courier', 'bruiser', 'nerd'];
    var count = 2 + Math.min(4, Math.floor(this.endlessWave * 0.8));
    var wave = [];
    for (var i = 0; i < count; i++) {
      wave.push({
        mob: mobKeys[(this.endlessWave + i) % mobKeys.length],
        side: i % 2 === 0 ? 'right' : 'left',
        z: 180 + ((i * 23) % 64)
      });
    }
    if (this.endlessWave % 3 === 0) {
      var bossOrder = ['goro', 'masaru', 'auntie'];
      wave.push({ boss: bossOrder[(this.endlessWave / 3 - 1) % 3], side: 'right', z: 208 });
    }
    this._spawnWave(wave, this.camX);
    // Drop a random comedy weapon or ramen each wave!
    var dropPool = ['mop', 'wrench', 'battery', 'bowl', 'ramen', 'sausage'];
    var drop = dropPool[this.endlessWave % dropPool.length];
    this.spawnItem(drop, this.camX + 120 + Math.random() * 240, 190 + Math.random() * 45);
    OB.effects.spawnPopup(this.camX + OB.WIDTH / 2, 110, '第 ' + this.endlessWave + ' 波来袭!!', '#fde047', 1.3);
  };

  Game.prototype._readPlayerInput = function (idx) {
    if (idx === 0) {
      return {
        left: !!this.keys['KeyA'],
        right: !!this.keys['KeyD'],
        up: !!this.keys['KeyW'],
        down: !!this.keys['KeyS'],
        leftJust: !!this.justPressed['KeyA'],
        rightJust: !!this.justPressed['KeyD'],
        jumpJust: !!(this.justPressed['Space'] || this.justPressed['KeyK'] && false),
        lightJust: !!this.justPressed['KeyJ'],
        heavyJust: !!this.justPressed['KeyK'],
        guard: !!this.keys['KeyL'],
        superJust: !!(this.justPressed['KeyU'] || this.justPressed['KeyI']),
        tauntJust: !!this.justPressed['KeyT']
      };
    }
    return {
      left: !!this.keys['ArrowLeft'],
      right: !!this.keys['ArrowRight'],
      up: !!this.keys['ArrowUp'],
      down: !!this.keys['ArrowDown'],
      leftJust: !!this.justPressed['ArrowLeft'],
      rightJust: !!this.justPressed['ArrowRight'],
      jumpJust: !!(this.justPressed['ShiftRight'] || this.justPressed['Numpad0']),
      lightJust: !!(this.justPressed['Numpad1'] || this.justPressed['KeyN']),
      heavyJust: !!(this.justPressed['Numpad2'] || this.justPressed['KeyM']),
      guard: !!(this.keys['Numpad3'] || this.keys['Comma']),
      superJust: !!(this.justPressed['Numpad4'] || this.justPressed['Period']),
      tauntJust: !!(this.justPressed['Numpad5'] || this.justPressed['Slash'])
    };
  };

  Game.prototype.update = function () {
    this.tick++;

    if (this.screen === 'title') {
      OB.stageRenderer.update('station', this.tick);
      if (this.jp('ArrowUp', 'KeyW')) {
        this.modeIdx = (this.modeIdx + OB.MODES.length - 1) % OB.MODES.length;
        OB.sound.play('select');
      }
      if (this.jp('ArrowDown', 'KeyS')) {
        this.modeIdx = (this.modeIdx + 1) % OB.MODES.length;
        OB.sound.play('select');
      }
      if (this.jp('ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD')) {
        var dir = this.jp('ArrowLeft', 'KeyA') ? -1 : 1;
        this.diffIdx = (this.diffIdx + OB.DIFFICULTIES.length + dir) % OB.DIFFICULTIES.length;
        OB.sound.play('select');
      }
      if (this.jp('Enter', 'Space', 'KeyJ')) {
        OB.sound.play('confirm');
        this.selectStep = 0;
        this.screen = 'select';
      }
      return;
    }

    if (this.screen === 'select') {
      OB.stageRenderer.update('rooftop', this.tick);
      var isCoop = OB.MODES[this.modeIdx].id === 'coop';
      if (this.jp('Escape')) {
        OB.sound.play('select');
        this.screen = 'title';
        return;
      }
      if (this.jp('ArrowLeft', 'KeyA')) {
        if (this.selectStep === 0) this.p1CharIdx = (this.p1CharIdx + OB.CHARACTERS.length - 1) % OB.CHARACTERS.length;
        else this.p2CharIdx = (this.p2CharIdx + OB.CHARACTERS.length - 1) % OB.CHARACTERS.length;
        OB.sound.play('select');
      }
      if (this.jp('ArrowRight', 'KeyD')) {
        if (this.selectStep === 0) this.p1CharIdx = (this.p1CharIdx + 1) % OB.CHARACTERS.length;
        else this.p2CharIdx = (this.p2CharIdx + 1) % OB.CHARACTERS.length;
        OB.sound.play('select');
      }
      if (this.jp('Enter', 'Space', 'KeyJ')) {
        OB.sound.play('confirm');
        if (isCoop && this.selectStep === 0) {
          this.selectStep = 1;
        } else {
          this.startNewRun();
        }
      }
      return;
    }

    if (this.screen === 'stageIntro') {
      OB.stageRenderer.update(this.stage.id, this.tick);
      this.introTimer--;
      if (this.introTimer <= 0 || this.jp('Enter', 'Space', 'KeyJ')) {
        this.screen = 'playing';
        OB.effects.say(this.players[0], this.players[0].quotes.intro[0], 95);
        if (OB.MODES[this.modeIdx].id === 'endless') {
          this.zoneActive = true;
          this.zoneLockedX = 0;
          this._spawnEndlessWave();
        }
      }
      return;
    }

    if (this.screen === 'paused') {
      if (this.jp('Escape')) {
        this.screen = 'playing';
        return;
      }
      if (this.jp('ArrowUp', 'KeyW')) {
        this.pauseIdx = (this.pauseIdx + 2) % 3;
        OB.sound.play('select');
      }
      if (this.jp('ArrowDown', 'KeyS')) {
        this.pauseIdx = (this.pauseIdx + 1) % 3;
        OB.sound.play('select');
      }
      if (this.jp('Enter', 'Space', 'KeyJ')) {
        OB.sound.play('confirm');
        if (this.pauseIdx === 0) this.screen = 'playing';
        else if (this.pauseIdx === 1) this.loadStage(this.stageIdx);
        else { OB.sound.setMood('menu'); this.screen = 'title'; }
      }
      return;
    }

    if (this.screen === 'stageClear') {
      OB.stageRenderer.update(this.stage.id, this.tick);
      OB.effects.update();
      this.clearTimer--;
      if (this.clearTimer <= 0 || this.jp('Enter', 'Space', 'KeyJ')) {
        if (this.stageIdx + 1 < OB.STAGES.length) {
          this.loadStage(this.stageIdx + 1);
        } else {
          OB.sound.play('win');
          this.screen = 'victory';
        }
      }
      return;
    }

    if (this.screen === 'victory' || this.screen === 'gameover') {
      OB.stageRenderer.update(this.stage.id, this.tick);
      if (this.jp('Enter', 'Space', 'KeyJ')) {
        OB.sound.play('confirm');
        if (this.screen === 'gameover') {
          this.loadStage(this.stageIdx);
        } else {
          OB.sound.setMood('menu');
          this.screen = 'title';
        }
      }
      if (this.jp('Escape')) {
        OB.sound.setMood('menu');
        this.screen = 'title';
      }
      return;
    }

    // === PLAYING STATE ===
    if (this.jp('Escape')) {
      this.pauseIdx = 0;
      this.screen = 'paused';
      return;
    }

    if (this.hitstop > 0) {
      this.hitstop--;
      OB.effects.update();
      return;
    }
    if (this.slowMoTimer > 0) {
      this.slowMoTimer--;
      if (this.slowMoTimer % 2 === 1) return;
    }

    if (this.comboTimer > 0) {
      this.comboTimer--;
      if (this.comboTimer === 0) this.comboCount = 0;
    }
    if (this.hypeTimer > 0) this.hypeTimer--;
    if (this.goArrowTimer > 0) this.goArrowTimer--;

    OB.stageRenderer.update(this.stage.id, this.tick);
    OB.effects.update();

    // Update props shake & ground item bounce
    for (var pr = 0; pr < this.props.length; pr++) {
      if (this.props[pr].shake > 0) this.props[pr].shake--;
    }
    for (var gi = 0; gi < this.items.length; gi++) {
      if (this.items[gi].y < 0) {
        this.items[gi].y = Math.min(0, this.items[gi].y + 1.5);
      }
    }

    // Update players
    for (var i = 0; i < this.players.length; i++) {
      var p = this.players[i];
      var inp = this._readPlayerInput(i);
      p.update(inp, this);
    }

    // Update enemies AI
    var diff = OB.DIFFICULTIES[this.diffIdx];
    OB.updateEnemyAI(this.enemies, this.players, diff, this);

    // Update projectiles (battery bombs, flying bowls, falling PC towers!)
    this._updateProjectiles();

    // Cleanup dead enemies
    for (var e = this.enemies.length - 1; e >= 0; e--) {
      if (this.enemies[e].removeMe) {
        this.enemies.splice(e, 1);
      }
    }

    // Check game over
    var anyAlive = this.players.some(function (pl) { return pl.state !== 'dead'; });
    if (!anyAlive) {
      OB.sound.setMood('menu');
      this.screen = 'gameover';
      return;
    }

    // Camera follow & Beat 'em up Zone Trigger Progression!
    if (OB.MODES[this.modeIdx].id === 'endless') {
      if (this.enemies.length === 0) {
        this.endlessWave++;
        this._spawnEndlessWave();
      }
    } else {
      this._updateZoneProgression();
    }
  };

  Game.prototype._updateProjectiles = function () {
    var list = OB.effects.projectiles;
    for (var i = list.length - 1; i >= 0; i--) {
      var o = list[i];
      o.life--;
      o.x += o.vx;
      o.y += o.vy;
      o.vy += o.gravity || 0;
      o.rot = (o.rot || 0) + 0.35;

      var targets = o.team === 'player' ? this.enemies : this.players;
      var exploded = false;

      if (o.kind === 'pctower') {
        if (o.y >= 0) {
          exploded = true;
          o.y = 0;
        }
      } else {
        for (var t = 0; t < targets.length; t++) {
          var tg = targets[t];
          if (tg.state === 'dead' || o.hitTargets.indexOf(tg) !== -1) continue;
          if (Math.abs(tg.x - o.x) < 22 && Math.abs(tg.z - o.z) < 22) {
            o.hitTargets.push(tg);
            if (o.explosive) {
              exploded = true;
              break;
            } else {
              var res = tg.takeHit(o.owner, o.damage, o.knockback, -4.8, true, true, true, this);
              OB.sound.play('hitHeavy');
              OB.effects.spawnHitSparks(tg.x, tg.z - 22, '#fb923c', 12, true);
              OB.effects.spawnPopup(tg.x, tg.z - 42, '咣当!', '#fb923c', 1.2);
              if (o.team === 'player') this.registerPlayerHit(tg, res === 'ko');
            }
          }
        }
        if (o.y >= 0 && o.explosive) exploded = true;
      }

      if (exploded) {
        OB.sound.play('boom');
        OB.effects.spawnExplosion(o.x, o.z + o.y - 10, o.kind === 'pctower' ? '#38bdf8' : '#fb7185');
        OB.effects.spawnPopup(o.x, o.z - 44, o.kind === 'pctower' ? '机箱砸扁!!' : '嘭! 充电宝炸了!', '#fef08a', 1.35);
        for (var k = 0; k < targets.length; k++) {
          var kt = targets[k];
          if (kt.state === 'dead') continue;
          if (Math.abs(kt.x - o.x) < 68 && Math.abs(kt.z - o.z) < 38) {
            var rk = kt.takeHit(o.owner, o.damage, o.knockback, -6.0, true, true, true, this);
            if (o.team === 'player') this.registerPlayerHit(kt, rk === 'ko');
          }
        }
        list.splice(i, 1);
      } else if (o.life <= 0) {
        list.splice(i, 1);
      }
    }
  };

  Game.prototype._updateZoneProgression = function () {
    // Follow average alive player X when camera isn't locked
    var leadX = 0;
    for (var i = 0; i < this.players.length; i++) {
      if (this.players[i].state !== 'dead') {
        leadX = Math.max(leadX, this.players[i].x);
      }
    }

    if (!this.zoneActive) {
      var targetCam = Math.max(0, Math.min(this.stage.worldWidth - OB.WIDTH, leadX - 180));
      if (targetCam > this.camX) {
        this.camX += (targetCam - this.camX) * 0.14;
      }

      // Check trigger of next zone
      if (this.zoneIdx < this.stage.zones.length) {
        var z = this.stage.zones[this.zoneIdx];
        if (leadX >= z.triggerX + 120 || this.camX >= z.lockX - 6) {
          this.zoneActive = true;
          this.zoneLockedX = z.lockX;
          this.waveIdx = 0;
          this._spawnWave(z.waves[0], z.lockX);
        }
      }
    } else {
      // Smoothly snap camera to zone lock
      this.camX += (this.zoneLockedX - this.camX) * 0.18;

      if (this.enemies.length === 0) {
        var curZone = this.stage.zones[this.zoneIdx];
        this.waveIdx++;
        if (this.waveIdx < curZone.waves.length) {
          this._spawnWave(curZone.waves[this.waveIdx], this.zoneLockedX);
        } else {
          // Zone cleared!
          this.zoneActive = false;
          this.zoneIdx++;
          if (this.zoneIdx >= this.stage.zones.length) {
            // STAGE CLEAR!!
            OB.sound.play('win');
            this.score += 1000;
            this.screen = 'stageClear';
            this.clearTimer = 155;
            OB.effects.say(this.players[0], this.players[0].quotes.win[0], 140);
          } else {
            this.goArrowTimer = 150;
            OB.sound.play('go');
          }
        }
      }
    }
  };

  // ==================== RENDERING ====================
  Game.prototype.render = function () {
    var ctx = this.ctx;
    this.clickAreas = [];
    ctx.clearRect(0, 0, OB.WIDTH, OB.HEIGHT);

    if (this.screen === 'title') {
      this._renderTitle(ctx);
      return;
    }
    if (this.screen === 'select') {
      this._renderSelect(ctx);
      return;
    }

    // Gameplay / intro / clear / pause world render
    var shake = OB.effects.getShakeOffset();
    ctx.save();
    ctx.translate(shake.x, shake.y);

    OB.stageRenderer.drawBackground(ctx, this.stage, this.camX, this.tick, this.hypeTimer);

    // Z-depth sorted draw list (Props + Items + Players + Enemies)!
    var drawables = [];
    for (var p = 0; p < this.props.length; p++) {
      drawables.push({ z: this.props[p].z, kind: 'prop', obj: this.props[p] });
    }
    for (var it = 0; it < this.items.length; it++) {
      drawables.push({ z: this.items[it].z - 1, kind: 'item', obj: this.items[it] });
    }
    for (var pl = 0; pl < this.players.length; pl++) {
      drawables.push({ z: this.players[pl].z, kind: 'fighter', obj: this.players[pl] });
    }
    for (var en = 0; en < this.enemies.length; en++) {
      drawables.push({ z: this.enemies[en].z, kind: 'fighter', obj: this.enemies[en] });
    }
    drawables.sort(function (a, b) { return a.z - b.z; });

    for (var d = 0; d < drawables.length; d++) {
      var item = drawables[d];
      if (item.kind === 'prop') OB.stageRenderer.drawProp(ctx, item.obj, this.camX, this.tick);
      else if (item.kind === 'item') OB.stageRenderer.drawItem(ctx, item.obj, this.camX, this.tick);
      else OB.drawCharacter(ctx, item.obj, this.camX, this.tick);
    }

    OB.effects.drawWorld(ctx, this.camX);
    OB.stageRenderer.drawForeground(ctx, this.stage);
    ctx.restore();

    // Screen overlays (BSOD, blackout, super cut-in banner!)
    OB.effects.drawScreenOverlays(ctx, this.camX);

    // Arcade Beat 'em up HUD
    this._renderHUD(ctx);

    // Screen-specific overlays
    if (this.screen === 'stageIntro') this._renderStageIntro(ctx);
    else if (this.screen === 'paused') this._renderPause(ctx);
    else if (this.screen === 'stageClear') this._renderStageClear(ctx);
    else if (this.screen === 'victory') this._renderVictory(ctx);
    else if (this.screen === 'gameover') this._renderGameOver(ctx);
  };

  Game.prototype._renderTitle = function (ctx) {
    var self = this;
    OB.stageRenderer.drawBackground(ctx, OB.STAGES[0], (this.tick * 0.4) % 900, this.tick, 0);
    OB.stageRenderer.drawForeground(ctx, OB.STAGES[0]);

    ctx.fillStyle = 'rgba(7, 5, 18, 0.52)';
    ctx.fillRect(0, 0, OB.WIDTH, OB.HEIGHT);

    // Showcase Ringo & Auntie strutting on title street!
    var demoRingo = {
      charId: 'ringo', palette: OB.CHARACTERS[0].palette, state: 'walk',
      x: 82, z: 226, y: 0, facing: 1, scale: 1.25,
      getExpression: function () { return 'smug'; }
    };
    var demoGoro = {
      charId: 'goro', palette: OB.CHARACTERS[1].palette, state: 'taunt',
      x: 398, z: 226, y: 0, facing: -1, scale: 1.25,
      getExpression: function () { return 'win'; }
    };
    OB.drawCharacter(ctx, demoRingo, 0, this.tick);
    OB.drawCharacter(ctx, demoGoro, 0, this.tick);

    // Bold Retro Neon Title Logo
    ctx.textAlign = 'center';
    ctx.font = 'bold 10px monospace';
    ctx.fillStyle = '#22d3ee';
    ctx.fillText('★ 921 ORBITAL HIGH SCHOOL · 2.5D STREET BRAWLER ★', OB.WIDTH / 2, 34);

    ctx.font = 'bold 26px "Microsoft YaHei", sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0b0a14';
    ctx.strokeText('轨道不良：赛博铁头功', OB.WIDTH / 2, 66);
    var tGrad = ctx.createLinearGradient(120, 42, 360, 70);
    tGrad.addColorStop(0, '#fde047');
    tGrad.addColorStop(0.5, '#f472b6');
    tGrad.addColorStop(1, '#38bdf8');
    ctx.fillStyle = tGrad;
    ctx.fillText('轨道不良：赛博铁头功', OB.WIDTH / 2, 66);

    ctx.font = 'bold 9px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('致敬《石河伦吾的朋友们》复古像素喜剧街头群架 · 捡拖把砸充电宝', OB.WIDTH / 2, 82);

    // Mode menu buttons (clickable + keyboard!)
    for (var i = 0; i < OB.MODES.length; i++) {
      var m = OB.MODES[i];
      var sel = (i === this.modeIdx);
      var bx = 135, by = 98 + i * 32, bw = 210, bh = 26;
      ctx.fillStyle = sel ? 'rgba(168, 85, 247, 0.94)' : 'rgba(16, 12, 36, 0.94)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = sel ? '#fde047' : '#4c3b85';
      ctx.lineWidth = sel ? 2 : 1;
      ctx.strokeRect(bx, by, bw, bh);

      ctx.fillStyle = sel ? '#fef08a' : '#e2e8f0';
      ctx.font = 'bold 11px "Microsoft YaHei", sans-serif';
      ctx.fillText((sel ? '▶ ' : '') + m.name, OB.WIDTH / 2, by + 13);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '7px "Microsoft YaHei", sans-serif';
      ctx.fillText(m.desc, OB.WIDTH / 2, by + 22);

      (function (idx) {
        self.clickAreas.push({
          x: bx, y: by, w: bw, h: bh,
          onClick: function () {
            self.modeIdx = idx;
            OB.sound.play('confirm');
            self.selectStep = 0;
            self.screen = 'select';
          }
        });
      })(i);
    }

    // Difficulty selector bar
    var diff = OB.DIFFICULTIES[this.diffIdx];
    var dbx = 155, dby = 200, dbw = 170, dbh = 20;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(dbx, dby, dbw, dbh);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    ctx.strokeRect(dbx, dby, dbw, dbh);
    ctx.fillStyle = '#67e8f9';
    ctx.font = 'bold 9px "Microsoft YaHei", sans-serif';
    ctx.fillText('◀ 难度：' + diff.name + ' ▶', OB.WIDTH / 2, dby + 13);

    this.clickAreas.push({
      x: dbx, y: dby, w: dbw, h: dbh,
      onClick: function () {
        self.diffIdx = (self.diffIdx + 1) % OB.DIFFICULTIES.length;
        OB.sound.play('select');
      }
    });

    // Blinking start prompt
    if (Math.floor(this.tick / 24) % 2 === 0) {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 9px "Microsoft YaHei", sans-serif';
      ctx.fillText('按 Enter / 空格 / 点击上方模式开始出街！', OB.WIDTH / 2, 248);
    }
  };

  Game.prototype._renderSelect = function (ctx) {
    var self = this;
    OB.stageRenderer.drawBackground(ctx, OB.STAGES[2], (this.tick * 0.25) % 800, this.tick, 0);
    ctx.fillStyle = 'rgba(8, 6, 20, 0.72)';
    ctx.fillRect(0, 0, OB.WIDTH, OB.HEIGHT);

    var isCoop = OB.MODES[this.modeIdx].id === 'coop';
    var activeIdx = this.selectStep === 0 ? this.p1CharIdx : this.p2CharIdx;
    var activeChar = OB.CHARACTERS[activeIdx];

    ctx.textAlign = 'center';
    ctx.font = 'bold 14px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#fef08a';
    var header = isCoop
      ? (this.selectStep === 0 ? '选择 1P 出战不良少年（点击或方向键）' : '选择 2P 搭档角色（点击或方向键）')
      : '选择你的轨道不良主角（点击卡片或按 A/D + Enter）';
    ctx.fillText(header, OB.WIDTH / 2, 24);

    // 4 Character cards
    var cardW = 104, cardH = 112, gap = 10;
    var startX = (OB.WIDTH - (cardW * 4 + gap * 3)) / 2;

    for (var i = 0; i < OB.CHARACTERS.length; i++) {
      var c = OB.CHARACTERS[i];
      var cx = startX + i * (cardW + gap);
      var cy = 36;
      var isSel = (i === activeIdx);

      ctx.fillStyle = isSel ? 'rgba(56, 36, 108, 0.92)' : 'rgba(18, 14, 36, 0.88)';
      ctx.fillRect(cx, cy, cardW, cardH);
      ctx.strokeStyle = isSel ? '#fde047' : '#3b2e69';
      ctx.lineWidth = isSel ? 2 : 1;
      ctx.strokeRect(cx, cy, cardW, cardH);

      // Live animated pixel character inside card!
      var preview = {
        charId: c.id, palette: c.palette, state: isSel ? 'taunt' : 'idle',
        x: cx + cardW / 2, z: cy + 72, y: 0, facing: 1, scale: 1.05,
        getExpression: function () { return isSel ? 'win' : 'smug'; }
      };
      OB.drawCharacter(ctx, preview, 0, this.tick + i * 11);

      ctx.textAlign = 'center';
      ctx.fillStyle = isSel ? '#fde047' : '#f8fafc';
      ctx.font = 'bold 10px "Microsoft YaHei", sans-serif';
      ctx.fillText(c.name, cx + cardW / 2, cy + 92);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '7px "Microsoft YaHei", sans-serif';
      ctx.fillText(c.title, cx + cardW / 2, cy + 104);

      if (isCoop && i === this.p1CharIdx && this.selectStep === 1) {
        ctx.fillStyle = '#22d3ee';
        ctx.font = 'bold 8px monospace';
        ctx.fillText('1P ✓', cx + 16, cy + 12);
      }

      (function (idx) {
        self.clickAreas.push({
          x: cx, y: cy, w: cardW, h: cardH,
          onClick: function () {
            if (self.selectStep === 0) self.p1CharIdx = idx;
            else self.p2CharIdx = idx;
            OB.sound.play('select');
          }
        });
      })(i);
    }

    // Selected Character Detail Bio Panel
    ctx.fillStyle = 'rgba(14, 11, 30, 0.92)';
    ctx.fillRect(24, 158, 432, 68);
    ctx.strokeStyle = activeChar.palette.accent;
    ctx.lineWidth = 1;
    ctx.strokeRect(24, 158, 432, 68);

    OB.drawPortrait(ctx, activeChar.id, activeChar.palette, 'smug', 34, 168, 46);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 11px "Microsoft YaHei", sans-serif';
    ctx.fillText(activeChar.name + '  [' + activeChar.en + ']', 90, 174);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '8px "Microsoft YaHei", sans-serif';
    ctx.fillText('“' + activeChar.tagline + '”', 90, 188);
    ctx.fillStyle = '#67e8f9';
    ctx.fillText('★ 搞笑必杀【' + activeChar.superName + '】：' + activeChar.superDesc, 90, 203);
    ctx.fillStyle = '#a5b4fc';
    ctx.fillText(
      '力量 ' + '★'.repeat(activeChar.stats.power) +
      '   速度 ' + '★'.repeat(activeChar.stats.speed) +
      '   喜感 ' + '★'.repeat(activeChar.stats.comedy),
      90, 217
    );

    // Action Buttons: Back & Start
    ctx.fillStyle = '#332763';
    ctx.fillRect(96, 234, 96, 24);
    ctx.strokeStyle = '#64748b';
    ctx.strokeRect(96, 234, 96, 24);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 10px "Microsoft YaHei", sans-serif';
    ctx.fillText('← 返回 (ESC)', 144, 249);
    this.clickAreas.push({
      x: 96, y: 234, w: 96, h: 24,
      onClick: function () { OB.sound.play('select'); self.screen = 'title'; }
    });

    ctx.fillStyle = '#db2777';
    ctx.fillRect(216, 234, 168, 24);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.strokeRect(216, 234, 168, 24);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(isCoop && this.selectStep === 0 ? '确认 1P → 选 2P (Enter)' : '🔥 确认出街开打！(Enter)', 300, 249);
    this.clickAreas.push({
      x: 216, y: 234, w: 168, h: 24,
      onClick: function () {
        OB.sound.play('confirm');
        if (isCoop && self.selectStep === 0) self.selectStep = 1;
        else self.startNewRun();
      }
    });
  };

  Game.prototype._renderHUD = function (ctx) {
    // Player 1 & Player 2 top HUD cards with reactive portraits!
    for (var i = 0; i < this.players.length; i++) {
      var p = this.players[i];
      var ox = i === 0 ? 8 : 254;
      var oy = 6;

      ctx.fillStyle = 'rgba(10, 8, 24, 0.78)';
      ctx.fillRect(ox, oy, 164, 34);
      ctx.strokeStyle = '#3c2f6b';
      ctx.lineWidth = 1;
      ctx.strokeRect(ox + 0.5, oy + 0.5, 163, 33);

      // Live Reactive Pixel Portrait!
      OB.drawPortrait(ctx, p.charId, p.palette, p.getExpression(), ox + 3, oy + 3, 28);

      // Name + Held Weapon indicator
      ctx.textAlign = 'left';
      ctx.font = 'bold 8px "Microsoft YaHei", sans-serif';
      ctx.fillStyle = '#f8fafc';
      var tag = (i === 0 ? '1P ' : '2P ') + p.name;
      ctx.fillText(tag, ox + 35, oy + 11);

      if (p.weapon) {
        ctx.fillStyle = p.weapon.def.color;
        ctx.font = 'bold 7px "Microsoft YaHei", sans-serif';
        ctx.fillText('[' + p.weapon.def.name + '×' + p.weapon.uses + ']', ox + 102, oy + 11);
      }

      // HP Bar
      var hpW = 122;
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(ox + 35, oy + 14, hpW, 7);
      var hpRatio = Math.max(0, p.hp / p.maxHp);
      ctx.fillStyle = hpRatio > 0.35 ? '#22c55e' : (Math.floor(this.tick / 6) % 2 === 0 ? '#ef4444' : '#facc15');
      ctx.fillRect(ox + 35, oy + 14, Math.round(hpW * hpRatio), 7);

      // Energy Bar (flashes when MAX!)
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(ox + 35, oy + 24, hpW, 6);
      var enRatio = Math.min(1, p.energy / OB.MAX_ENERGY);
      var isMax = p.energy >= OB.MAX_ENERGY;
      ctx.fillStyle = isMax ? (Math.floor(this.tick / 5) % 2 === 0 ? '#fde047' : '#f472b6') : '#38bdf8';
      ctx.fillRect(ox + 35, oy + 24, Math.round(hpW * enRatio), 6);
      if (isMax) {
        ctx.fillStyle = '#0b0a14';
        ctx.font = 'bold 6px "Microsoft YaHei", monospace';
        ctx.fillText(i === 0 ? 'MAX! 按 U 放必杀!' : 'MAX! 按 4/. 放必杀!', ox + 46, oy + 29);
      }
    }

    // Score & Stage info on top right (when 1P) or center
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(10, 8, 24, 0.72)';
    ctx.fillRect(OB.WIDTH - 108, 6, 100, 26);
    ctx.font = 'bold 8px "Microsoft YaHei", monospace';
    ctx.fillStyle = '#fde047';
    ctx.fillText('SCORE ' + String(this.score).padStart(6, '0'), OB.WIDTH - 12, 17);
    ctx.fillStyle = '#67e8f9';
    ctx.font = '7px "Microsoft YaHei", sans-serif';
    var stageLabel = OB.MODES[this.modeIdx].id === 'endless'
      ? ('无限巷战 · 第 ' + this.endlessWave + ' 波')
      : this.stage.shortName;
    ctx.fillText(stageLabel + ' | KO:' + this.koCount, OB.WIDTH - 12, 28);

    // Big Combo Counter!
    if (this.comboCount >= 2) {
      ctx.textAlign = 'left';
      ctx.font = 'bold 14px "Microsoft YaHei", sans-serif';
      ctx.strokeStyle = '#0b0a14';
      ctx.lineWidth = 3;
      var hypeText = this.comboCount >= 8 ? ' 狠活!!' : (this.comboCount >= 4 ? ' 爽!' : '');
      var cStr = this.comboCount + ' HIT!' + hypeText;
      ctx.strokeText(cStr, 14, 62);
      ctx.fillStyle = this.comboCount >= 6 ? '#f472b6' : '#fde047';
      ctx.fillText(cStr, 14, 62);
    }

    // Classic Arcade Flashing "GO →" Arrow when zone cleared!
    if (this.goArrowTimer > 0 && Math.floor(this.tick / 12) % 2 === 0) {
      ctx.fillStyle = '#0b0a14';
      ctx.fillRect(OB.WIDTH - 76, 62, 64, 24);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(OB.WIDTH - 74, 64, 60, 20);
      ctx.fillStyle = '#0b0a14';
      ctx.font = 'bold 13px "Microsoft YaHei", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('GO ➔', OB.WIDTH - 44, 79);
    }

    // Boss HP Bar at bottom center!
    var boss = this.enemies.find(function (e) { return e.isBoss && e.hp > 0; });
    if (boss) {
      var bx = 90, by = OB.HEIGHT - 22, bw = 300;
      ctx.fillStyle = 'rgba(10, 6, 20, 0.85)';
      ctx.fillRect(bx - 4, by - 12, bw + 8, 24);
      ctx.strokeStyle = '#f43f5e';
      ctx.strokeRect(bx - 4, by - 12, bw + 8, 24);
      ctx.textAlign = 'left';
      ctx.font = 'bold 8px "Microsoft YaHei", sans-serif';
      ctx.fillStyle = '#fb7185';
      ctx.fillText('☠ BOSS · ' + boss.name, bx, by - 2);
      ctx.fillStyle = '#3f1d2e';
      ctx.fillRect(bx, by + 1, bw, 7);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(bx, by + 1, Math.round(bw * (boss.hp / boss.maxHp)), 7);
    }
  };

  Game.prototype._renderStageIntro = function (ctx) {
    ctx.fillStyle = 'rgba(7, 5, 18, 0.72)';
    ctx.fillRect(0, 88, OB.WIDTH, 76);
    ctx.fillStyle = this.stage.accent;
    ctx.fillRect(0, 88, OB.WIDTH, 2);
    ctx.fillRect(0, 162, OB.WIDTH, 2);

    ctx.textAlign = 'center';
    ctx.font = 'bold 9px monospace';
    ctx.fillStyle = this.stage.accent;
    ctx.fillText(this.stage.en, OB.WIDTH / 2, 108);

    ctx.font = 'bold 18px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(this.stage.name, OB.WIDTH / 2, 132);

    ctx.font = '8px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('WASD 走位 · J 拳/捡武器 · K 重击/扔充电宝 · L 防御弹反 · U 必杀', OB.WIDTH / 2, 152);
  };

  Game.prototype._renderPause = function (ctx) {
    var self = this;
    ctx.fillStyle = 'rgba(5, 4, 15, 0.72)';
    ctx.fillRect(0, 0, OB.WIDTH, OB.HEIGHT);

    ctx.fillStyle = '#141028';
    ctx.fillRect(150, 74, 180, 122);
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2;
    ctx.strokeRect(150, 74, 180, 122);

    ctx.textAlign = 'center';
    ctx.font = 'bold 14px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('⏸ 暂时停火', OB.WIDTH / 2, 98);

    var opts = ['继续开干', '重打本关', '返回主菜单'];
    for (var i = 0; i < opts.length; i++) {
      var by = 112 + i * 26;
      var sel = (i === this.pauseIdx);
      ctx.fillStyle = sel ? '#7c3aed' : '#221b40';
      ctx.fillRect(172, by, 136, 20);
      ctx.fillStyle = sel ? '#fef08a' : '#e2e8f0';
      ctx.font = 'bold 10px "Microsoft YaHei", sans-serif';
      ctx.fillText((sel ? '▶ ' : '') + opts[i], OB.WIDTH / 2, by + 13);

      (function (idx) {
        self.clickAreas.push({
          x: 172, y: by, w: 136, h: 20,
          onClick: function () {
            OB.sound.play('confirm');
            if (idx === 0) self.screen = 'playing';
            else if (idx === 1) self.loadStage(self.stageIdx);
            else { OB.sound.setMood('menu'); self.screen = 'title'; }
          }
        });
      })(i);
    }
  };

  Game.prototype._renderStageClear = function (ctx) {
    ctx.fillStyle = 'rgba(10, 8, 26, 0.72)';
    ctx.fillRect(0, 84, OB.WIDTH, 82);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(0, 84, OB.WIDTH, 2);
    ctx.fillRect(0, 164, OB.WIDTH, 2);

    ctx.textAlign = 'center';
    ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('★ 本街区清场完毕！★', OB.WIDTH / 2, 116);

    ctx.font = 'bold 10px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#67e8f9';
    ctx.fillText('过关奖励 +1000 分  |  最高连击 ' + this.bestCombo + ' HIT', OB.WIDTH / 2, 138);

    ctx.font = '8px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('按 Enter / 空格 前往下一片街区...', OB.WIDTH / 2, 154);
  };

  Game.prototype._renderVictory = function (ctx) {
    var self = this;
    ctx.fillStyle = 'rgba(8, 5, 22, 0.86)';
    ctx.fillRect(0, 0, OB.WIDTH, OB.HEIGHT);

    ctx.fillStyle = '#181234';
    ctx.fillRect(62, 36, 356, 196);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.strokeRect(62, 36, 356, 196);

    ctx.textAlign = 'center';
    ctx.font = 'bold 18px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('🏆 称霸 921 轨道空间站！🏆', OB.WIDTH / 2, 68);

    ctx.font = 'bold 10px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#67e8f9';
    ctx.fillText('连宿管阿芳都被你用拖把和铁头功打服了！', OB.WIDTH / 2, 90);

    var p1 = this.players[0];
    if (p1) {
      OB.drawPortrait(ctx, p1.charId, p1.palette, 'win', 216, 100, 48);
    }

    ctx.font = 'bold 11px "Microsoft YaHei", monospace';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('最终总分：' + this.score + '   |   击倒不良：' + this.koCount + ' 人   |   最高连击：' + this.bestCombo + ' HIT', OB.WIDTH / 2, 168);

    ctx.font = '9px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#f472b6';
    ctx.fillText('授予称号：【921 轨道传说级铁头老大】', OB.WIDTH / 2, 188);

    ctx.fillStyle = '#7c3aed';
    ctx.fillRect(172, 200, 136, 22);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 10px "Microsoft YaHei", sans-serif';
    ctx.fillText('返回主菜单 (Enter)', OB.WIDTH / 2, 214);
    this.clickAreas.push({
      x: 172, y: 200, w: 136, h: 22,
      onClick: function () { OB.sound.setMood('menu'); self.screen = 'title'; }
    });
  };

  Game.prototype._renderGameOver = function (ctx) {
    var self = this;
    ctx.fillStyle = 'rgba(12, 4, 14, 0.84)';
    ctx.fillRect(0, 0, OB.WIDTH, OB.HEIGHT);

    ctx.textAlign = 'center';
    ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#fb7185';
    ctx.fillText('💀 充电宝耗尽 · 挨揍倒地！', OB.WIDTH / 2, 96);

    ctx.font = '10px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('得分：' + this.score + '  |  击倒：' + this.koCount + '  |  最高连击：' + this.bestCombo + ' HIT', OB.WIDTH / 2, 124);

    // Retry button
    ctx.fillStyle = '#db2777';
    ctx.fillRect(130, 148, 102, 26);
    ctx.strokeStyle = '#fde047';
    ctx.strokeRect(130, 148, 102, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px "Microsoft YaHei", sans-serif';
    ctx.fillText('⚡ 满血重打 (Enter)', 181, 165);
    this.clickAreas.push({
      x: 130, y: 148, w: 102, h: 26,
      onClick: function () { OB.sound.play('confirm'); self.loadStage(self.stageIdx); }
    });

    // Menu button
    ctx.fillStyle = '#231c42';
    ctx.fillRect(248, 148, 102, 26);
    ctx.strokeStyle = '#64748b';
    ctx.strokeRect(248, 148, 102, 26);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('返回菜单 (ESC)', 299, 165);
    this.clickAreas.push({
      x: 248, y: 148, w: 102, h: 26,
      onClick: function () { OB.sound.setMood('menu'); self.screen = 'title'; }
    });
  };

  window.addEventListener('DOMContentLoaded', function () {
    OB.game = new Game();
  });
})(window.OrbitBancho);
