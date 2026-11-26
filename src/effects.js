window.OrbitBancho = window.OrbitBancho || {};

(function (OB) {
  function EffectsManager() {
    this.particles = [];
    this.popups = [];
    this.bubbles = [];
    this.projectiles = [];
    this.flashAlpha = 0;
    this.flashColor = '#ffffff';
    this.darknessTimer = 0; // Auntie blackout super
    this.bsodTimer = 0;     // Masaru BSOD overlay
    this.bsodTargetX = 240;
    this.bsodTargetY = 160;
    this.shakeTimer = 0;
    this.shakeMag = 0;
    this.superBanner = null; // { name, superName, color, charId, timer, maxTimer }
  }

  EffectsManager.prototype.reset = function () {
    this.particles = [];
    this.popups = [];
    this.bubbles = [];
    this.projectiles = [];
    this.flashAlpha = 0;
    this.darknessTimer = 0;
    this.bsodTimer = 0;
    this.shakeTimer = 0;
    this.shakeMag = 0;
    this.superBanner = null;
  };

  EffectsManager.prototype.shake = function (mag, frames) {
    if (mag >= this.shakeMag || this.shakeTimer <= 0) {
      this.shakeMag = mag;
      this.shakeTimer = Math.max(this.shakeTimer, frames);
    }
  };

  EffectsManager.prototype.flash = function (color, alpha) {
    this.flashColor = color || '#ffffff';
    this.flashAlpha = Math.max(this.flashAlpha, alpha || 0.7);
  };

  EffectsManager.prototype.showSuperBanner = function (fighter) {
    this.superBanner = {
      name: fighter.name,
      superName: fighter.superName || '轨道必杀技',
      color: fighter.palette.accent || '#22d3ee',
      hairGlow: fighter.palette.hairGlow || '#f472b6',
      charId: fighter.charId,
      palette: fighter.palette,
      timer: 42,
      maxTimer: 42
    };
  };

  EffectsManager.prototype.spawnHitSparks = function (wx, wy, color, count, heavy) {
    var n = count || 10;
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = (heavy ? 2.4 : 1.5) + Math.random() * (heavy ? 3.5 : 2.2);
      this.particles.push({
        kind: i % 4 === 0 ? 'bolt' : 'spark',
        x: wx,
        y: wy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.0,
        size: heavy ? (2 + Math.floor(Math.random() * 2)) : 2,
        color: i % 3 === 0 ? '#ffffff' : (color || '#fde047'),
        life: 14 + Math.floor(Math.random() * 14),
        maxLife: 28,
        gravity: 0.14
      });
    }
    // Comical flying sweat drops on hit!
    for (var s = 0; s < (heavy ? 4 : 2); s++) {
      this.particles.push({
        kind: 'sweat',
        x: wx + (Math.random() - 0.5) * 10,
        y: wy - 10,
        vx: (Math.random() - 0.5) * 3.2,
        vy: -2.2 - Math.random() * 2.0,
        size: 2,
        color: '#67e8f9',
        life: 20 + Math.floor(Math.random() * 10),
        maxLife: 30,
        gravity: 0.18
      });
    }
    // Expanding impact ring
    this.particles.push({
      kind: 'ring',
      x: wx,
      y: wy,
      r: 3,
      maxR: heavy ? 28 : 16,
      color: color || '#fde047',
      life: 10,
      maxLife: 10
    });
  };

  EffectsManager.prototype.spawnExplosion = function (wx, wy, color) {
    this.shake(6, 16);
    this.flash('#fef08a', 0.45);
    this.spawnHitSparks(wx, wy, color || '#fb7185', 22, true);
    this.particles.push({
      kind: 'ring',
      x: wx,
      y: wy,
      r: 6,
      maxR: 52,
      color: '#f97316',
      life: 16,
      maxLife: 16
    });
    for (var i = 0; i < 8; i++) {
      var a = (Math.PI * 2 * i) / 8;
      this.particles.push({
        kind: 'smoke',
        x: wx + Math.cos(a) * 6,
        y: wy + Math.sin(a) * 6,
        vx: Math.cos(a) * 1.4,
        vy: Math.sin(a) * 1.2 - 0.8,
        size: 5 + Math.floor(Math.random() * 4),
        color: i % 2 === 0 ? '#facc15' : '#fb7185',
        life: 22,
        maxLife: 22,
        gravity: -0.04
      });
    }
  };

  EffectsManager.prototype.spawnDust = function (wx, wy, dir) {
    for (var i = 0; i < 4; i++) {
      this.particles.push({
        kind: 'smoke',
        x: wx + (Math.random() - 0.5) * 8,
        y: wy,
        vx: -(dir || 0) * (0.6 + Math.random() * 0.9) + (Math.random() - 0.5) * 0.6,
        vy: -0.4 - Math.random() * 0.6,
        size: 3,
        color: '#94a3b8',
        life: 14,
        maxLife: 14,
        gravity: -0.02
      });
    }
  };

  EffectsManager.prototype.spawnFlame = function (wx, wy, vx, color) {
    this.particles.push({
      kind: 'spark',
      x: wx + (Math.random() - 0.5) * 4,
      y: wy + (Math.random() - 0.5) * 4,
      vx: vx || (Math.random() - 0.5) * 1.5,
      vy: -0.6 - Math.random() * 1.2,
      size: 2 + Math.floor(Math.random() * 2),
      color: color || (Math.random() > 0.5 ? '#f97316' : '#facc15'),
      life: 12,
      maxLife: 12,
      gravity: -0.05
    });
  };

  EffectsManager.prototype.spawnPopup = function (wx, wy, text, color, scale) {
    this.popups.push({
      x: wx + (Math.random() - 0.5) * 10,
      y: wy,
      vy: -0.9,
      text: text,
      color: color || '#fde047',
      scale: scale || 1,
      life: 32,
      maxLife: 32
    });
  };

  EffectsManager.prototype.say = function (entity, text, duration) {
    if (!text) return;
    // Replace existing bubble for same entity
    for (var i = this.bubbles.length - 1; i >= 0; i--) {
      if (this.bubbles[i].entity === entity) {
        this.bubbles.splice(i, 1);
      }
    }
    this.bubbles.push({
      entity: entity,
      text: text,
      life: duration || 95,
      maxLife: duration || 95
    });
  };

  EffectsManager.prototype.spawnProjectile = function (proj) {
    this.projectiles.push(proj);
  };

  EffectsManager.prototype.update = function () {
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - 0.045);
    }
    if (this.darknessTimer > 0) this.darknessTimer--;
    if (this.bsodTimer > 0) this.bsodTimer--;
    if (this.shakeTimer > 0) {
      this.shakeTimer--;
      if (this.shakeTimer === 0) this.shakeMag = 0;
    }
    if (this.superBanner) {
      this.superBanner.timer--;
      if (this.superBanner.timer <= 0) this.superBanner = null;
    }

    for (var i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.life--;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'ring') {
        p.r += (p.maxR - p.r) * 0.32;
      } else {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity || 0;
      }
    }

    for (var j = this.popups.length - 1; j >= 0; j--) {
      var pop = this.popups[j];
      pop.life--;
      pop.y += pop.vy;
      pop.vy *= 0.93;
      if (pop.life <= 0) this.popups.splice(j, 1);
    }

    for (var k = this.bubbles.length - 1; k >= 0; k--) {
      var b = this.bubbles[k];
      b.life--;
      if (b.life <= 0 || !b.entity || b.entity.removeMe) {
        this.bubbles.splice(k, 1);
      }
    }
  };

  EffectsManager.prototype.getShakeOffset = function () {
    if (this.shakeTimer <= 0 || this.shakeMag <= 0) return { x: 0, y: 0 };
    return {
      x: Math.round((Math.random() - 0.5) * 2 * this.shakeMag),
      y: Math.round((Math.random() - 0.5) * 2 * this.shakeMag)
    };
  };

  EffectsManager.prototype.drawWorld = function (ctx, camX) {
    // Projectiles (thrown battery, flying ramen bowl, drone PC tower!)
    for (var pr = 0; pr < this.projectiles.length; pr++) {
      var o = this.projectiles[pr];
      var sx = Math.round(o.x - camX);
      var sy = Math.round(o.z + o.y);
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(sx - 6, Math.round(o.z) - 2, 12, 4);

      ctx.save();
      ctx.translate(sx, sy);
      if (o.kind === 'battery') {
        ctx.rotate(o.rot || 0);
        ctx.fillStyle = '#0b0a14';
        ctx.fillRect(-6, -4, 12, 8);
        ctx.fillStyle = (Math.floor(o.life / 3) % 2 === 0) ? '#fb7185' : '#facc15';
        ctx.fillRect(-5, -3, 10, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-3, -1, 4, 2);
      } else if (o.kind === 'bowl') {
        ctx.rotate(o.rot || 0);
        ctx.fillStyle = '#0b0a14';
        ctx.fillRect(-7, -3, 14, 6);
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(-6, -2, 12, 4);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-4, -2, 8, 2);
      } else if (o.kind === 'pctower') {
        // Retro beige PC tower falling from drone!
        ctx.fillStyle = '#0b0a14';
        ctx.fillRect(-10, -14, 20, 24);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-9, -13, 18, 22);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(-7, -11, 14, 3);
        ctx.fillRect(-7, -6, 14, 3);
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(3, 3, 3, 2);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-6, 3, 2, 2);
      }
      ctx.restore();
    }

    // Particles
    for (var i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      var px = Math.round(p.x - camX);
      var py = Math.round(p.y);
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'sweat') {
        ctx.fillStyle = '#0b0a14';
        ctx.fillRect(px - 1, py - 1, 4, 5);
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, 2, 3);
      } else if (p.kind === 'bolt') {
        ctx.fillStyle = '#0b0a14';
        ctx.fillRect(px - 1, py - 1, 4, 4);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(px, py, 2, 2);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;

    // Floating hit onomatopoeia
    ctx.textAlign = 'center';
    for (var j = 0; j < this.popups.length; j++) {
      var pop = this.popups[j];
      var fx = Math.round(pop.x - camX);
      var fy = Math.round(pop.y);
      ctx.globalAlpha = Math.min(1, pop.life / 10);
      ctx.font = 'bold ' + Math.round(10 * pop.scale) + 'px "Microsoft YaHei", monospace';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0b0a14';
      ctx.strokeText(pop.text, fx, fy);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, fx, fy);
    }
    ctx.globalAlpha = 1;

    // Speech bubbles
    ctx.font = 'bold 8px "Microsoft YaHei", sans-serif';
    for (var k = 0; k < this.bubbles.length; k++) {
      var b = this.bubbles[k];
      var e = b.entity;
      var bx = Math.round(e.x - camX);
      var by = Math.round(e.z + e.y - 54 * (e.scale || 1));
      var tw = Math.ceil(ctx.measureText(b.text).width) + 10;
      bx = Math.max(tw / 2 + 6, Math.min(OB.WIDTH - tw / 2 - 6, bx));
      by = Math.max(46, by);

      ctx.globalAlpha = Math.min(1, b.life / 14);
      ctx.fillStyle = '#0b0a14';
      ctx.fillRect(bx - tw / 2 - 1, by - 12, tw + 2, 15);
      ctx.fillStyle = '#fefce8';
      ctx.fillRect(bx - tw / 2, by - 11, tw, 13);
      // Bubble tail
      ctx.fillStyle = '#0b0a14';
      ctx.fillRect(bx - 2, by + 3, 5, 3);
      ctx.fillStyle = '#fefce8';
      ctx.fillRect(bx - 1, by + 2, 3, 3);

      ctx.fillStyle = '#111827';
      ctx.textAlign = 'center';
      ctx.fillText(b.text, bx, by - 2);
    }
    ctx.globalAlpha = 1;
  };

  EffectsManager.prototype.drawScreenOverlays = function (ctx, camX) {
    // Auntie blackout super darkness!
    if (this.darknessTimer > 0) {
      ctx.fillStyle = 'rgba(4, 2, 12, 0.78)';
      ctx.fillRect(0, 0, OB.WIDTH, OB.HEIGHT);
    }

    // Masaru BSOD super overlay!
    if (this.bsodTimer > 0) {
      var sx = Math.max(55, Math.min(OB.WIDTH - 55, Math.round(this.bsodTargetX - camX)));
      var sy = Math.max(60, Math.min(OB.HEIGHT - 60, Math.round(this.bsodTargetY - 24)));
      ctx.fillStyle = 'rgba(0, 88, 224, 0.92)';
      ctx.fillRect(sx - 46, sy - 26, 92, 52);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx - 46, sy - 26, 92, 52);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(':(', sx - 40, sy - 10);
      ctx.font = 'bold 7px "Microsoft YaHei", monospace';
      ctx.fillText('SYSTEM CRASH!', sx - 40, sy + 2);
      ctx.fillText('ERR_404_NO_SKILL', sx - 40, sy + 12);
      ctx.fillText('正在空投机箱...', sx - 40, sy + 21);
    }

    // Screen flash
    if (this.flashAlpha > 0) {
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillRect(0, 0, OB.WIDTH, OB.HEIGHT);
      ctx.globalAlpha = 1;
    }

    // Comic Super Move cut-in strip!
    if (this.superBanner) {
      var sb = this.superBanner;
      var t = sb.timer / sb.maxTimer;
      var slide = t > 0.8 ? (1 - t) / 0.2 : (t < 0.2 ? t / 0.2 : 1);
      var h = Math.round(42 * slide);
      var cy = 112;

      ctx.fillStyle = 'rgba(8, 5, 22, 0.9)';
      ctx.fillRect(0, cy - h / 2, OB.WIDTH, h);
      ctx.fillStyle = sb.color;
      ctx.fillRect(0, cy - h / 2, OB.WIDTH, 2);
      ctx.fillRect(0, cy + h / 2 - 2, OB.WIDTH, 2);

      if (slide > 0.65) {
        // Speed lines
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        for (var sl = 0; sl < 6; sl++) {
          var lx = ((sb.timer * 24 + sl * 90) % (OB.WIDTH + 80)) - 80;
          ctx.fillRect(lx, cy - 14 + sl * 5, 58, 2);
        }

        // Portrait on left
        if (OB.drawPortrait) {
          OB.drawPortrait(ctx, sb.charId, sb.palette, 'effort', 48, cy - 16, 32);
        }

        ctx.textAlign = 'left';
        ctx.font = 'bold 9px "Microsoft YaHei", sans-serif';
        ctx.fillStyle = sb.hairGlow;
        ctx.fillText(sb.name + ' · 超级必杀', 92, cy - 5);

        ctx.font = 'bold 16px "Microsoft YaHei", sans-serif';
        ctx.strokeStyle = '#0b0a14';
        ctx.lineWidth = 3;
        ctx.strokeText('★ ' + sb.superName + ' ★', 92, cy + 13);
        ctx.fillStyle = '#fef08a';
        ctx.fillText('★ ' + sb.superName + ' ★', 92, cy + 13);
      }
    }
  };

  OB.effects = new EffectsManager();
})(window.OrbitBancho);
