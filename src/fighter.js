window.OrbitBancho = window.OrbitBancho || {};

(function (OB) {
  function pick(arr) {
    if (!arr || !arr.length) return '';
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function Fighter(opts) {
    this.team = opts.team || 'player'; // 'player' | 'enemy'
    this.playerIndex = opts.playerIndex || 0; // 0 for 1P, 1 for 2P
    this.isBoss = !!opts.isBoss;
    this.charId = opts.charId || null;
    this.mobType = opts.mobType || null;
    this.name = opts.name;
    this.superName = opts.superName || '';
    this.palette = opts.palette;
    this.quotes = opts.quotes || {};
    this.scale = opts.scale || (this.isBoss ? 1.12 : 1.0);
    this.scoreValue = opts.score || (this.isBoss ? 1200 : 180);

    this.x = opts.x || 100;
    this.z = opts.z || 205;
    this.y = 0; // altitude <= 0
    this.vx = 0;
    this.vz = 0;
    this.vy = 0;
    this.facing = opts.facing || 1;

    this.maxHp = Math.round(opts.maxHp || 100);
    this.hp = this.maxHp;
    this.energy = opts.startEnergy || 0;
    this.speedX = opts.speedX || 2.1;
    this.speedZ = opts.speedZ || 1.3;
    this.jumpPower = opts.jumpPower || -8.2;
    this.power = opts.power || 1.0;

    this.state = 'idle';
    this.stateTimer = 0;
    this.invuln = opts.invuln || 0;
    this.parryWindow = 0;
    this.flashWhite = 0;

    // Attack & combo fields
    this.comboStep = 0;
    this.comboResetTimer = 0;
    this.attackType = 'light';
    this.attackDuration = 16;
    this.attackProgress = 0;
    this.attackData = null;
    this.hitTargets = [];
    this.queuedAttack = null;

    // Weapon held: { type, uses, def }
    this.weapon = null;

    // Bowling launch flag: flying knocked-down enemy can knock over other enemies!
    this.bowlingActive = false;
    this.bowlingHits = [];

    // Double-tap dash detection
    this.lastTapDir = 0;
    this.lastTapTimer = 0;

    // Super move tracking
    this.superPhase = 0;
    this.superHits = 0;

    // AI state
    this.aiCooldown = 20 + Math.floor(Math.random() * 25);
    this.aiStrafeDir = Math.random() > 0.5 ? 1 : -1;
    this.aiStrafeTimer = 30;
    this.isActiveAttacker = false;

    this.deadTimer = 0;
    this.removeMe = false;
    this.hurtExprTimer = 0;
  }

  Fighter.prototype.getExpression = function () {
    if (this.state === 'dead') return 'dizzy';
    if (this.state === 'knockdown') return this.y < -2 ? 'fly' : 'dizzy';
    if (this.state === 'hurt' || this.hurtExprTimer > 0) return 'shock';
    if (this.state === 'attack' || this.state === 'airAttack' || this.state === 'super') return 'effort';
    if (this.state === 'taunt') return 'taunt';
    return 'smug';
  };

  Fighter.prototype.gainEnergy = function (amount) {
    this.energy = Math.min(OB.MAX_ENERGY, Math.max(0, this.energy + amount));
  };

  Fighter.prototype.tryPickup = function (items) {
    if (this.team !== 'player') return false;
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      if (Math.abs(this.x - it.x) < 28 && Math.abs(this.z - it.z) < 20) {
        if (it.def.kind === 'heal') {
          var healed = Math.min(this.maxHp - this.hp, it.def.heal);
          this.hp = Math.min(this.maxHp, this.hp + it.def.heal);
          OB.sound.play('eat');
          OB.effects.spawnPopup(this.x, this.z - 42, '+' + it.def.heal + ' HP!', '#4ade80', 1.15);
          OB.effects.say(this, pick(this.quotes.eat) || '真香！', 70);
          items.splice(i, 1);
          return true;
        } else if (it.def.kind === 'weapon') {
          // Drop current weapon if holding one
          if (this.weapon) {
            items.push({
              type: this.weapon.type,
              def: this.weapon.def,
              uses: this.weapon.uses,
              x: this.x - this.facing * 12,
              z: this.z,
              y: 0
            });
          }
          this.weapon = { type: it.type, def: it.def, uses: it.uses != null ? it.uses : it.def.uses };
          OB.sound.play('pickup');
          OB.effects.spawnPopup(this.x, this.z - 42, '装备: ' + it.def.name, it.def.color, 1.0);
          OB.effects.say(this, pick(this.quotes.pickup) || '好家伙，趁手！', 65);
          items.splice(i, 1);
          return true;
        }
      }
    }
    return false;
  };

  Fighter.prototype.startAttack = function (kind, game) {
    // Throw weapon on Heavy if holding throwable (or always throw battery/bowl on K; throw melee weapon if holding forward? Better: K throws battery/bowl, J/K swings mop/wrench, and K while dashing throws any weapon!)
    if (kind === 'heavy' && this.weapon && (this.weapon.def.throwable || this.state === 'dash')) {
      this._throwWeapon(game);
      return;
    }

    if (this.y < -2) {
      if (this.state !== 'airAttack') {
        this.state = 'airAttack';
        this.attackType = 'kick';
        this.stateTimer = 22;
        this.attackDuration = 22;
        this.hitTargets = [];
        this.attackData = {
          damage: Math.round(13 * this.power),
          range: 34,
          knockbackX: 4.5,
          knockbackY: -3.5,
          knockdown: true,
          heavy: false,
          sfx: 'hitLight',
          onomatopoeia: '踹!'
        };
        OB.sound.play('whoosh');
      }
      return;
    }

    if (kind === 'light') {
      if (this.comboResetTimer > 0) {
        this.comboStep = (this.comboStep + 1) % 3;
      } else {
        this.comboStep = 0;
      }
      this.comboResetTimer = 28;
      this.state = 'attack';
      this.hitTargets = [];

      if (this.weapon && !this.weapon.def.throwable) {
        var wd = this.weapon.def;
        this.attackType = 'weapon';
        this.stateTimer = 17;
        this.attackDuration = 17;
        this.attackData = {
          damage: Math.round(wd.damage * this.power),
          range: wd.range,
          knockbackX: wd.knockback,
          knockbackY: this.comboStep === 2 ? -4.2 : 0,
          knockdown: this.comboStep === 2,
          heavy: this.comboStep === 2,
          sfx: wd.id === 'mop' ? 'slap' : 'hitHeavy',
          onomatopoeia: wd.id === 'mop' ? '滋啦!' : '咣!',
          usesWeapon: true
        };
      } else if (this.comboStep === 0) {
        this.attackType = 'light';
        this.stateTimer = 13;
        this.attackDuration = 13;
        this.attackData = {
          damage: Math.round(8 * this.power),
          range: 34,
          knockbackX: 2.0,
          knockbackY: 0,
          knockdown: false,
          heavy: false,
          sfx: 'hitLight',
          onomatopoeia: '啪!'
        };
      } else if (this.comboStep === 1) {
        this.attackType = 'light';
        this.stateTimer = 14;
        this.attackDuration = 14;
        this.attackData = {
          damage: Math.round(10 * this.power),
          range: 36,
          knockbackX: 2.4,
          knockbackY: 0,
          knockdown: false,
          heavy: false,
          sfx: 'slap',
          onomatopoeia: '叭唧!'
        };
      } else {
        // 3rd hit finisher: flying kick / slap launch!
        this.attackType = 'kick';
        this.stateTimer = 20;
        this.attackDuration = 20;
        this.attackData = {
          damage: Math.round(15 * this.power),
          range: 40,
          knockbackX: 6.2,
          knockbackY: -4.8,
          knockdown: true,
          heavy: true,
          sfx: 'hitHeavy',
          onomatopoeia: '起飞!'
        };
      }
      this.vx = this.facing * 1.4;
      OB.sound.play('whoosh');
    } else {
      // Heavy knockback / guard breaker!
      this.state = 'attack';
      this.attackType = 'heavy';
      this.stateTimer = 24;
      this.attackDuration = 24;
      this.hitTargets = [];
      var bonusRange = (this.weapon && !this.weapon.def.throwable) ? this.weapon.def.range + 4 : 42;
      var bonusDmg = (this.weapon && !this.weapon.def.throwable) ? this.weapon.def.damage + 6 : 19;
      this.attackData = {
        damage: Math.round(bonusDmg * this.power),
        range: bonusRange,
        knockbackX: 7.4,
        knockbackY: -5.4,
        knockdown: true,
        heavy: true,
        guardBreak: true,
        sfx: 'hitHeavy',
        onomatopoeia: this.charId === 'auntie' ? '扫地!' : '暴击!',
        usesWeapon: !!(this.weapon && !this.weapon.def.throwable)
      };
      this.vx = this.facing * 2.4;
      OB.sound.play('whoosh');
    }
  };

  Fighter.prototype._throwWeapon = function (game) {
    var w = this.weapon;
    this.weapon = null;
    this.state = 'attack';
    this.attackType = 'light';
    this.stateTimer = 15;
    this.attackDuration = 15;
    this.attackData = null;
    OB.sound.play('whoosh');

    OB.effects.spawnProjectile({
      owner: this,
      team: this.team,
      kind: w.type === 'battery' ? 'battery' : 'bowl',
      explosive: !!w.def.explosive,
      x: this.x + this.facing * 14,
      z: this.z,
      y: -20,
      vx: this.facing * (w.def.explosive ? 5.6 : 7.0),
      vy: w.def.explosive ? -2.2 : 0,
      gravity: w.def.explosive ? 0.14 : 0,
      damage: Math.round(w.def.damage * this.power),
      knockback: w.def.knockback,
      rot: 0,
      life: 65,
      hitTargets: []
    });
    OB.effects.spawnPopup(this.x, this.z - 42, w.def.explosive ? '小心充电宝!' : '吃我飞盘!', w.def.color, 1.0);
  };

  Fighter.prototype.startSuper = function (game) {
    if (this.energy < OB.MAX_ENERGY) return false;
    this.energy = 0;
    this.state = 'super';
    this.invuln = 62;
    this.superPhase = 0;
    this.superHits = 0;
    this.hitTargets = [];
    this.vx = 0;
    this.vz = 0;

    if (this.charId === 'ringo') this.stateTimer = 54;
    else if (this.charId === 'goro') this.stateTimer = 58;
    else if (this.charId === 'masaru') this.stateTimer = 56;
    else this.stateTimer = 60;

    OB.sound.play('superStart');
    OB.effects.showSuperBanner(this);
    OB.effects.say(this, pick(this.quotes.super) || '看我必杀！', 95);
    game.hitstop = 14;
    game.hypeTimer = 90;
    return true;
  };

  Fighter.prototype.startTaunt = function () {
    this.state = 'taunt';
    this.stateTimer = 34;
    this.vx = 0;
    this.vz = 0;
    this.gainEnergy(14);
    OB.sound.play('taunt');
    OB.effects.say(this, pick(this.quotes.taunt) || '来打我呀！', 75);
    OB.effects.spawnPopup(this.x, this.z - 44, '+14 能量', '#fde047', 0.9);
  };

  Fighter.prototype.takeHit = function (attacker, dmg, kbX, kbY, knockdown, heavy, guardBreak, game) {
    if (this.state === 'dead' || this.invuln > 0) return 'missed';

    // Check Just-Parry!
    if (this.state === 'guard' && this.parryWindow > 0 && !guardBreak) {
      OB.sound.play('parry');
      OB.effects.spawnHitSparks(this.x + this.facing * 8, this.z - 22, '#22d3ee', 18, true);
      OB.effects.spawnPopup(this.x, this.z - 46, '⚡ 精准弹反!', '#22d3ee', 1.3);
      OB.effects.flash('#67e8f9', 0.35);
      OB.effects.shake(4, 10);
      this.gainEnergy(30);
      this.invuln = 18;
      game.hitstop = 8;
      if (attacker && attacker.state !== 'super') {
        attacker.state = 'hurt';
        attacker.stateTimer = 26;
        attacker.hurtExprTimer = 26;
        attacker.vx = -attacker.facing * 4.5;
      }
      return 'parried';
    }

    // Normal Guard
    if (this.state === 'guard' && !guardBreak) {
      var chip = Math.max(1, Math.round(dmg * 0.22));
      this.hp = Math.max(1, this.hp - chip);
      this.vx = (attacker ? Math.sign(this.x - attacker.x) || 1 : -this.facing) * 2.2;
      this.gainEnergy(6);
      OB.sound.play('guard');
      OB.effects.spawnHitSparks(this.x + this.facing * 6, this.z - 22, '#94a3b8', 6, false);
      OB.effects.spawnPopup(this.x, this.z - 40, '格挡', '#cbd5e1', 0.9);
      return 'guarded';
    }

    if (this.state === 'guard' && guardBreak) {
      OB.effects.spawnPopup(this.x, this.z - 48, '破防!!', '#fb7185', 1.25);
    }

    // Apply damage
    this.hp = Math.max(0, this.hp - dmg);
    this.hurtExprTimer = 22;
    this.gainEnergy(this.team === 'player' ? 10 : 7);
    if (attacker && attacker.gainEnergy) {
      attacker.gainEnergy(heavy ? 12 : 7);
    }

    var dir = attacker ? (this.x >= attacker.x ? 1 : -1) : -this.facing;
    this.facing = -dir;

    if (this.hp <= 0) {
      this.state = 'knockdown';
      this.y = -4;
      this.vx = dir * Math.max(5.5, kbX);
      this.vy = -6.0;
      this.stateTimer = 46;
      this.bowlingActive = (this.team === 'enemy');
      this.bowlingHits = [];
      OB.sound.play('ko');
      OB.effects.shake(6, 14);
      if (this.team === 'player' && this.quotes.lose) {
        OB.effects.say(this, pick(this.quotes.lose), 90);
      } else if (this.isBoss && this.quotes.lose) {
        OB.effects.say(this, pick(this.quotes.lose), 100);
      }
      return 'ko';
    }

    if (knockdown || this.y < -2) {
      this.state = 'knockdown';
      this.y = Math.min(this.y, -3);
      this.vx = dir * kbX;
      this.vy = kbY || -4.8;
      this.stateTimer = 38;
      this.bowlingActive = (this.team === 'enemy' && Math.abs(kbX) >= 5.2);
      this.bowlingHits = [];
    } else {
      this.state = 'hurt';
      this.stateTimer = heavy ? 18 : 13;
      this.vx = dir * kbX;
    }

    // Occasional funny hurt quote
    if (Math.random() < (this.team === 'player' ? 0.22 : 0.25)) {
      var q = Array.isArray(this.quotes) ? pick(this.quotes) : pick(this.quotes.hit);
      if (q) OB.effects.say(this, q, 65);
    }
    return 'hit';
  };

  Fighter.prototype.update = function (input, game) {
    if (this.invuln > 0) this.invuln--;
    if (this.parryWindow > 0) this.parryWindow--;
    if (this.comboResetTimer > 0) this.comboResetTimer--;
    if (this.lastTapTimer > 0) this.lastTapTimer--;
    if (this.hurtExprTimer > 0) this.hurtExprTimer--;

    if (this.state === 'dead') {
      this.deadTimer++;
      if (this.team === 'enemy' && this.deadTimer > 42) {
        this.removeMe = true;
      }
      return;
    }

    // Vertical gravity physics
    if (this.y < 0 || this.vy < 0) {
      this.y += this.vy;
      this.vy += OB.GRAVITY;
      if (this.y >= 0) {
        this.y = 0;
        this.vy = 0;
        if (this.state === 'jump' || this.state === 'airAttack') {
          this.state = 'idle';
          this.attackData = null;
          OB.effects.spawnDust(this.x, this.z, 0);
        } else if (this.state === 'knockdown') {
          // Ground bounce!
          OB.effects.spawnDust(this.x, this.z, 0);
          if (Math.abs(this.vx) > 2.2) {
            this.vy = -2.2;
            this.vx *= 0.55;
            OB.sound.play('hitLight');
          } else {
            this.vx *= 0.4;
            this.bowlingActive = false;
          }
        }
      }
    }

    // State updates
    if (this.state === 'hurt') {
      this.stateTimer--;
      this.vx *= 0.82;
      if (this.stateTimer <= 0) this.state = 'idle';
    } else if (this.state === 'knockdown') {
      this.vx *= (this.y < 0) ? 0.96 : 0.78;
      // Bowling collision! Flying knocked-down enemy knocks over other enemies!
      if (this.bowlingActive && Math.abs(this.vx) > 2.6) {
        for (var bi = 0; bi < game.enemies.length; bi++) {
          var other = game.enemies[bi];
          if (other === this || other.state === 'dead' || other.state === 'knockdown') continue;
          if (this.bowlingHits.indexOf(other) !== -1) continue;
          if (Math.abs(this.x - other.x) < 22 && Math.abs(this.z - other.z) < 18) {
            this.bowlingHits.push(other);
            other.takeHit(this, 10, 4.2, -4.0, true, false, false, game);
            OB.sound.play('slap');
            OB.effects.spawnHitSparks(other.x, other.z - 18, '#facc15', 8, false);
            OB.effects.spawnPopup(other.x, other.z - 42, '保龄球!!', '#facc15', 1.15);
            game.addScore(80);
          }
        }
      }

      if (this.y === 0) {
        this.stateTimer--;
        if (this.stateTimer <= 0) {
          if (this.hp <= 0) {
            this.state = 'dead';
            this.deadTimer = 0;
          } else {
            this.state = 'idle';
            this.invuln = 28;
            this.bowlingActive = false;
          }
        }
      }
    } else if (this.state === 'taunt') {
      this.stateTimer--;
      if (this.stateTimer <= 0) this.state = 'idle';
    } else if (this.state === 'super') {
      this._updateSuper(game);
    } else if (this.state === 'attack' || this.state === 'airAttack') {
      this.stateTimer--;
      this.attackProgress = 1 - (this.stateTimer / Math.max(1, this.attackDuration));
      if (this.state === 'attack') this.vx *= 0.8;

      // Active hit frames!
      if (this.attackData && this.attackProgress >= 0.22 && this.attackProgress <= 0.68) {
        this._checkMeleeHits(game);
      }

      // Allow combo cancel input on players
      if (input && this.state === 'attack' && this.stateTimer < 7) {
        if (input.lightJust) this.queuedAttack = 'light';
        else if (input.heavyJust) this.queuedAttack = 'heavy';
      }

      if (this.stateTimer <= 0) {
        this.attackData = null;
        if (this.queuedAttack && this.y === 0) {
          var nextA = this.queuedAttack;
          this.queuedAttack = null;
          this.startAttack(nextA, game);
        } else {
          this.state = this.y < 0 ? 'jump' : 'idle';
        }
      }
    } else {
      // Controllable states: idle, walk, dash, jump, guard
      this._handleMovement(input, game);
    }

    // Integrate position & clamp to current camera/zone boundaries!
    this.x += this.vx;
    this.z += this.vz;
    this.z = Math.max(OB.LANE_MIN_Z, Math.min(OB.LANE_MAX_Z, this.z));

    var minX = game.getMinX(this);
    var maxX = game.getMaxX(this);
    if (this.x < minX) {
      this.x = minX;
      if (this.state === 'knockdown' && Math.abs(this.vx) > 3.5) {
        this.vx = Math.abs(this.vx) * 0.55;
        OB.sound.play('hitHeavy');
        OB.effects.spawnPopup(this.x + 10, this.z - 36, '撞墙!', '#fb7185', 1.1);
      }
    } else if (this.x > maxX) {
      this.x = maxX;
      if (this.state === 'knockdown' && Math.abs(this.vx) > 3.5) {
        this.vx = -Math.abs(this.vx) * 0.55;
        OB.sound.play('hitHeavy');
        OB.effects.spawnPopup(this.x - 10, this.z - 36, '撞墙!', '#fb7185', 1.1);
      }
    }
  };

  Fighter.prototype._handleMovement = function (input, game) {
    if (!input) {
      this.vx *= 0.7;
      this.vz = 0;
      if (this.y === 0 && this.state !== 'idle') this.state = 'idle';
      return;
    }

    // Super move trigger!
    if (input.superJust && this.y === 0 && this.energy >= OB.MAX_ENERGY) {
      this.startSuper(game);
      return;
    }

    // Taunt
    if (input.tauntJust && this.y === 0 && this.state !== 'guard') {
      this.startTaunt();
      return;
    }

    // Guard & Just-Parry
    if (input.guard && this.y === 0) {
      if (this.state !== 'guard') {
        this.state = 'guard';
        this.parryWindow = 10;
      }
      this.vx *= 0.6;
      this.vz = 0;
      return;
    } else if (this.state === 'guard') {
      this.state = 'idle';
    }

    // Light Attack (also tries item pickup first!)
    if (input.lightJust) {
      if (this.y === 0 && this.tryPickup(game.items)) return;
      this.startAttack('light', game);
      return;
    }

    // Heavy Attack (or Throw weapon)
    if (input.heavyJust) {
      this.startAttack('heavy', game);
      return;
    }

    // Jump
    if (input.jumpJust && this.y === 0) {
      this.vy = this.jumpPower;
      this.y = -1;
      this.state = 'jump';
      OB.sound.play('jump');
      OB.effects.spawnDust(this.x, this.z, 0);
    }

    // Horizontal & Z-depth movement + Double-tap jet dash!
    var mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    var mz = (input.down ? 1 : 0) - (input.up ? 1 : 0);

    if (input.leftJust || input.rightJust) {
      var tapDir = input.rightJust ? 1 : -1;
      if (this.lastTapDir === tapDir && this.lastTapTimer > 0 && this.y === 0) {
        this.state = 'dash';
        this.stateTimer = 16;
        this.facing = tapDir;
        OB.sound.play('dash');
        OB.effects.spawnDust(this.x, this.z, tapDir);
      }
      this.lastTapDir = tapDir;
      this.lastTapTimer = 14;
    }

    if (this.state === 'dash') {
      this.stateTimer--;
      this.vx = this.facing * (this.speedX * 2.05);
      this.vz = mz * this.speedZ * 0.8;
      if (this.stateTimer % 3 === 0) {
        OB.effects.spawnFlame(this.x - this.facing * 10, this.z - 14, -this.facing * 1.4, '#22d3ee');
      }
      if (this.stateTimer <= 0 || mx === -this.facing) {
        this.state = 'idle';
      }
      return;
    }

    if (mx !== 0) {
      this.facing = mx;
      this.vx = mx * this.speedX;
    } else {
      this.vx *= 0.65;
      if (Math.abs(this.vx) < 0.1) this.vx = 0;
    }
    this.vz = mz * this.speedZ;

    if (this.y === 0) {
      this.state = (mx !== 0 || mz !== 0) ? 'walk' : 'idle';
    }
  };

  Fighter.prototype._checkMeleeHits = function (game) {
    var d = this.attackData;
    var targets = this.team === 'player' ? game.enemies : game.players;
    var hitAnything = false;

    for (var i = 0; i < targets.length; i++) {
      var t = targets[i];
      if (t.state === 'dead' || this.hitTargets.indexOf(t) !== -1) continue;
      var dx = (t.x - this.x) * this.facing;
      var dz = Math.abs(t.z - this.z);
      var dy = Math.abs(t.y - this.y);
      if (dx >= -10 && dx <= d.range && dz <= OB.Z_HIT_TOLERANCE && dy <= 30) {
        this.hitTargets.push(t);
        var res = t.takeHit(this, d.damage, d.knockbackX, d.knockbackY, d.knockdown, d.heavy, d.guardBreak, game);
        if (res === 'hit' || res === 'ko') {
          hitAnything = true;
          OB.sound.play(d.sfx || 'hitLight');
          OB.effects.spawnHitSparks(t.x, t.z + t.y - 22, d.heavy ? '#f472b6' : '#fde047', d.heavy ? 14 : 8, d.heavy);
          OB.effects.spawnPopup(t.x, t.z + t.y - 42, d.onomatopoeia || '啪!', d.heavy ? '#fb7185' : '#fde047', d.heavy ? 1.25 : 1.0);
          OB.effects.shake(d.heavy ? 5 : 2, d.heavy ? 10 : 5);
          game.hitstop = Math.max(game.hitstop, d.heavy ? 6 : 3);
          if (this.team === 'player') {
            game.registerPlayerHit(t, res === 'ko');
          }
        }
      }
    }

    // Players can also smash roadside props (vending machine / trashcan)!
    if (this.team === 'player') {
      for (var p = game.props.length - 1; p >= 0; p--) {
        var prop = game.props[p];
        if (this.hitTargets.indexOf(prop) !== -1) continue;
        var pdx = (prop.x - this.x) * this.facing;
        var pdz = Math.abs(prop.z - this.z);
        if (pdx >= -8 && pdx <= d.range + 6 && pdz <= 22) {
          this.hitTargets.push(prop);
          hitAnything = true;
          prop.hp--;
          prop.shake = 10;
          OB.sound.play('hitHeavy');
          OB.effects.spawnHitSparks(prop.x, prop.z - 20, '#67e8f9', 10, false);
          if (prop.hp <= 0) {
            OB.effects.spawnExplosion(prop.x, prop.z - 18, '#38bdf8');
            OB.sound.play('boom');
            OB.effects.spawnPopup(prop.x, prop.z - 40, '砸开啦!', '#4ade80', 1.15);
            game.spawnItem(prop.drop, prop.x, prop.z + 8);
            game.props.splice(p, 1);
          }
        }
      }
    }

    // Consume weapon durability once per swing that hits
    if (hitAnything && d.usesWeapon && this.weapon) {
      d.usesWeapon = false;
      this.weapon.uses--;
      if (this.weapon.uses <= 0) {
        OB.effects.spawnPopup(this.x, this.z - 44, this.weapon.def.name + '报废了!', '#94a3b8', 0.9);
        this.weapon = null;
      }
    }
  };

  Fighter.prototype._updateSuper = function (game) {
    this.stateTimer--;
    var targets = this.team === 'player' ? game.enemies : game.players;

    if (this.charId === 'ringo') {
      // 《超频飞机头冲撞》: Human rocket charge!
      if (this.stateTimer > 12) {
        this.vx = this.facing * 6.5;
        OB.effects.spawnFlame(this.x - this.facing * 14, this.z - 18, -this.facing * 2.5);
        for (var i = 0; i < targets.length; i++) {
          var t = targets[i];
          if (t.state === 'dead' || this.hitTargets.indexOf(t) !== -1) continue;
          if (Math.abs(t.x - this.x) < 34 && Math.abs(t.z - this.z) < 28) {
            this.hitTargets.push(t);
            var res = t.takeHit(this, Math.round(36 * this.power), 8.2, -6.2, true, true, true, game);
            OB.sound.play('hitHeavy');
            OB.effects.spawnHitSparks(t.x, t.z - 22, '#f472b6', 18, true);
            OB.effects.spawnPopup(t.x, t.z - 46, '铁头暴撞!!', '#f472b6', 1.35);
            OB.effects.shake(6, 12);
            if (this.team === 'player') game.registerPlayerHit(t, res === 'ko');
          }
        }
      } else {
        this.vx *= 0.72;
        if (this.stateTimer === 11) {
          OB.effects.spawnPopup(this.x, this.z - 48, '哎呀头发着火了!', '#facc15', 0.95);
        }
      }
    } else if (this.charId === 'goro') {
      // 《十万流明光头闪》: Blinding flash + windmill slaps!
      if (this.stateTimer === 46) {
        OB.effects.flash('#fef08a', 0.85);
        OB.effects.shake(5, 14);
        OB.sound.play('boom');
        OB.effects.spawnPopup(this.x, this.z - 52, '十万流明!!', '#fef08a', 1.35);
        // Stun all visible enemies!
        for (var j = 0; j < targets.length; j++) {
          var e = targets[j];
          if (e.state !== 'dead' && Math.abs(e.x - this.x) < 220) {
            e.takeHit(this, 8, 1.0, 0, false, false, true, game);
            e.stateTimer = 38;
            e.hurtExprTimer = 38;
          }
        }
      } else if (this.stateTimer < 40 && this.stateTimer > 8 && this.stateTimer % 7 === 0) {
        this.vx = this.facing * 2.2;
        OB.sound.play('slap');
        for (var j2 = 0; j2 < targets.length; j2++) {
          var e2 = targets[j2];
          if (e2.state === 'dead') continue;
          if (Math.abs(e2.x - this.x) < 76 && Math.abs(e2.z - this.z) < 36) {
            var isFinal = this.stateTimer <= 15;
            var r2 = e2.takeHit(this, Math.round((isFinal ? 16 : 8) * this.power), isFinal ? 7.5 : 1.5, isFinal ? -5.6 : 0, isFinal, isFinal, true, game);
            OB.effects.spawnHitSparks(e2.x, e2.z - 22, '#fef08a', 10, isFinal);
            OB.effects.spawnPopup(e2.x, e2.z - 42, isFinal ? '飞吧!!' : '啪!', '#fde047', isFinal ? 1.3 : 1.05);
            if (this.team === 'player') game.registerPlayerHit(e2, r2 === 'ko');
          }
        }
      } else {
        this.vx *= 0.7;
      }
    } else if (this.charId === 'masaru') {
      // 《蓝屏死机领域》: BSOD freeze + drone drops beige PC towers!
      if (this.stateTimer === 46) {
        OB.effects.bsodTimer = 36;
        var primary = targets.find(function (t) { return t.state !== 'dead'; });
        OB.effects.bsodTargetX = primary ? primary.x : this.x + this.facing * 90;
        OB.effects.bsodTargetY = primary ? primary.z : this.z;
        OB.effects.flash('#38bdf8', 0.4);
        for (var m = 0; m < targets.length; m++) {
          var mt = targets[m];
          if (mt.state !== 'dead' && Math.abs(mt.x - this.x) < 200) {
            mt.state = 'hurt';
            mt.stateTimer = 34;
            mt.hurtExprTimer = 34;
            mt.vx = 0;
          }
        }
      }
      if (this.stateTimer === 32 || this.stateTimer === 20) {
        var alive = targets.filter(function (t) { return t.state !== 'dead'; });
        var dropTarget = alive.length > 0 ? alive[Math.floor(Math.random() * alive.length)] : null;
        var dx = dropTarget ? dropTarget.x : this.x + this.facing * 85;
        var dz = dropTarget ? dropTarget.z : this.z;
        OB.effects.spawnProjectile({
          owner: this,
          team: this.team,
          kind: 'pctower',
          explosive: true,
          x: dx,
          z: dz,
          y: -150,
          vx: 0,
          vy: 7.5,
          gravity: 0.35,
          damage: Math.round(28 * this.power),
          knockback: 7.2,
          life: 40,
          hitTargets: []
        });
      }
    } else {
      // Auntie-Bot X: 《宿舍断电大扫除》 Blackout + Plasma Mop Tornado!
      if (this.stateTimer === 58) {
        OB.effects.darknessTimer = 54;
        OB.effects.shake(4, 10);
      }
      if (this.stateTimer > 8) {
        this.vx = this.facing * 2.8;
        if (this.stateTimer % 4 === 0) {
          OB.effects.spawnHitSparks(this.x, this.z - 16, '#2dd4bf', 5, false);
        }
        if (this.stateTimer % 8 === 0) {
          OB.sound.play('slap');
          for (var a = 0; a < targets.length; a++) {
            var at = targets[a];
            if (at.state === 'dead') continue;
            if (Math.abs(at.x - this.x) < 64 && Math.abs(at.z - this.z) < 34) {
              var last = this.stateTimer <= 16;
              var ra = at.takeHit(this, Math.round((last ? 16 : 9) * this.power), last ? 8.0 : 2.2, last ? -5.8 : -1.5, last, last, true, game);
              OB.effects.spawnHitSparks(at.x, at.z - 20, '#2dd4bf', 10, last);
              OB.effects.spawnPopup(at.x, at.z - 42, last ? '清场!!' : '滋啦!', '#2dd4bf', last ? 1.3 : 1.0);
              if (this.team === 'player') game.registerPlayerHit(at, ra === 'ko');
            }
          }
        }
      } else {
        this.vx *= 0.7;
      }
    }

    if (this.stateTimer <= 0) {
      this.state = 'idle';
      this.vx = 0;
    }
  };

  OB.Fighter = Fighter;
})(window.OrbitBancho);
