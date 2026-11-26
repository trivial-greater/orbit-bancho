window.OrbitBancho = window.OrbitBancho || {};

(function (OB) {
  var OL = '#0b0a14'; // Crisp dark pixel outline

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Draw Kunio-kun / Ringo Ishikawa inspired 2.5-head-tall comical pixel character!
  OB.drawCharacter = function (ctx, f, camX, tick) {
    var sx = Math.round(f.x - camX);
    var sy = Math.round(f.z + f.y);
    var scale = f.scale || 1;
    var p = f.palette;
    var state = f.state;

    // Ground ellipse shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
    var shadowW = Math.round(Math.max(12, (24 - Math.abs(f.y) * 0.2)) * scale);
    ctx.fillRect(sx - shadowW / 2, Math.round(f.z) - 3, shadowW, 5);

    // Boss golden aura ring on ground
    if (f.isBoss && state !== 'dead') {
      ctx.strokeStyle = (Math.floor(tick / 6) % 2 === 0) ? '#facc15' : '#f472b6';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx - 14 * scale, Math.round(f.z) - 4, 28 * scale, 7);
    }

    // Invincibility blink
    if (f.invuln > 0 && Math.floor(f.invuln / 3) % 2 === 1 && state !== 'super') {
      ctx.globalAlpha = 0.45;
    }

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(f.facing * scale, scale);

    // Hit flash / squash-and-stretch comedy deformation!
    var squashX = 1;
    var squashY = 1;
    var rot = 0;
    if (state === 'hurt') {
      squashX = 0.86;
      squashY = 1.12;
      rot = -0.18;
    } else if (state === 'knockdown') {
      if (f.y < -2) {
        // Spinning like a comical fish in midair!
        rot = -0.9 - (tick * 0.25);
      } else {
        // Flat on the ground, legs & head comical!
        ctx.translate(0, -6);
        rot = -Math.PI / 2;
      }
    } else if (state === 'dash') {
      rot = 0.16;
      squashX = 1.12;
      squashY = 0.92;
    } else if (state === 'super' && f.charId === 'ringo') {
      // Human missile pompadour charge!
      ctx.translate(0, -18);
      rot = 1.35;
    } else if (state === 'super' && f.charId === 'auntie') {
      // Plasma mop tornado spin!
      squashX = (Math.floor(tick / 2) % 2 === 0) ? 1.18 : -1.18;
    }
    ctx.rotate(rot);
    ctx.scale(squashX, squashY);

    var walkPhase = (state === 'walk' || state === 'dash') ? Math.sin(tick * (state === 'dash' ? 0.55 : 0.34)) : 0;
    var bob = (state === 'idle') ? Math.round(Math.sin(tick * 0.12) * 1) : (state === 'walk' ? Math.abs(Math.round(walkPhase * 2)) : 0);
    var crouch = (state === 'guard') ? 4 : 0;
    var by = -bob + crouch;

    // 1. LEGS (compact stubby Kunio-kun swagger legs)
    var legL = Math.round(walkPhase * 5);
    var legR = -legL;
    if (state === 'jump' || f.y < -2) {
      legL = -4; legR = 5;
    }
    // Back leg
    px(ctx, -6 + legL, -11, 6, 9, OL);
    px(ctx, -5 + legL, -10, 4, 6, p.pants);
    px(ctx, -5 + legL, -4, 6, 3, p.shoe);
    // Front leg
    px(ctx, 1 + legR, -11, 6, 9, OL);
    px(ctx, 2 + legR, -10, 4, 6, p.pants);
    px(ctx, 2 + legR, -4, 6, 3, p.shoe);

    // 2. TORSO / JACKET (Gakuran / Cyber Vest / Apron)
    var torsoW = (f.charId === 'goro' || f.mobType === 'bruiser') ? 20 : 16;
    var tx = -Math.floor(torsoW / 2);
    px(ctx, tx - 1, -27 + by, torsoW + 2, 18, OL);
    px(ctx, tx, -26 + by, torsoW, 16, p.jacket);
    // Shirt V-neck / stripe
    px(ctx, 0, -26 + by, 4, 9, p.shirt);
    // Gold/Neon jacket trim & belt
    px(ctx, tx, -26 + by, 2, 16, p.jacketTrim);
    px(ctx, tx + torsoW - 2, -26 + by, 2, 16, p.jacketTrim);
    px(ctx, tx, -13 + by, torsoW, 2, p.accent);

    // Character-specific torso accessories!
    if (f.charId === 'auntie') {
      // Floral cyber apron + 2 tiny extra mechanical helper arms!
      px(ctx, -5, -22 + by, 11, 13, '#fdf2f8');
      px(ctx, -3, -19 + by, 3, 3, '#f472b6');
      px(ctx, 2, -15 + by, 3, 3, '#2dd4bf');
      var miniWave = Math.round(Math.sin(tick * 0.25) * 2);
      px(ctx, -13, -22 + by + miniWave, 6, 3, '#94a3b8');
      px(ctx, -14, -23 + by + miniWave, 3, 4, '#2dd4bf');
    } else if (f.charId === 'masaru') {
      // Trailing glowing RGB ethernet cable scarf!
      var scarfY = Math.round(Math.sin(tick * 0.22) * 2);
      px(ctx, -16, -24 + by + scarfY, 9, 4, OL);
      px(ctx, -15, -23 + by + scarfY, 8, 2, (Math.floor(tick / 8) % 2 === 0) ? '#38bdf8' : '#f43f5e');
      px(ctx, -19, -22 + by - scarfY, 5, 3, '#a855f7');
    } else if (f.mobType === 'courier') {
      // Yellow sci-fi delivery backpack box!
      px(ctx, -15, -27 + by, 9, 12, OL);
      px(ctx, -14, -26 + by, 7, 10, '#facc15');
      px(ctx, -13, -23 + by, 5, 2, '#0284c7');
    }

    // 3. BACK ARM (and cyber props)
    if (state === 'guard') {
      // Hugging head defensively!
      px(ctx, 4, -34 + by, 6, 12, OL);
      px(ctx, 5, -33 + by, 4, 10, p.jacket);
      px(ctx, 5, -35 + by, 5, 4, p.skin);
    } else if (state === 'idle' || state === 'walk') {
      // Classic Ringo Ishikawa hands-in-pockets cool swagger!
      px(ctx, -6, -22 + by, 5, 9, OL);
      px(ctx, -5, -21 + by, 3, 7, p.jacket);
    }

    // 4. HUGE EXPRESSIVE KUNIO-KUN HEAD (17x16 px!)
    var hx = -8;
    var hy = -44 + by;
    if (state === 'taunt') hy -= Math.abs(Math.round(Math.sin(tick * 0.3) * 2));

    px(ctx, hx - 1, hy - 1, 18, 18, OL);
    px(ctx, hx, hy, 16, 16, p.skin);
    // Cheek shading
    px(ctx, hx, hy + 12, 16, 4, p.skinShadow);
    // Ear
    px(ctx, hx - 2, hy + 6, 3, 5, OL);
    px(ctx, hx - 1, hy + 7, 2, 3, p.skinShadow);

    // 5. EXPRESSIONS (6 distinct comical pixel faces!)
    var expr = f.getExpression ? f.getExpression() : 'smug';
    OB._drawFace(ctx, f, hx, hy, expr, tick);

    // 6. ICONIC HAIR / HEADGEAR (silhouette comedy!)
    OB._drawHeadgear(ctx, f, hx, hy, expr, tick);

    // 7. FRONT ARM + ATTACK MOTION + HELD WEAPON!
    var atkExtend = 0;
    var armY = -22 + by;
    var isCyberArm = (f.charId === 'ringo');
    var armColor = isCyberArm ? '#cbd5e1' : p.jacket;
    var fistColor = isCyberArm ? '#22d3ee' : p.skin;

    if (state === 'attack' || state === 'airAttack') {
      var prog = f.attackProgress || 0.5;
      var active = prog > 0.2 && prog < 0.78;
      atkExtend = active ? (f.attackType === 'heavy' ? 16 : 12) : 4;
      if (f.attackType === 'kick' || state === 'airAttack') {
        // High flying dropkick leg!
        px(ctx, 4, -14 + by, 16, 7, OL);
        px(ctx, 5, -13 + by, 11, 5, p.pants);
        px(ctx, 14, -14 + by, 6, 6, p.shoe);
      } else {
        // Punch / Slap / Weapon swing
        px(ctx, 3, armY - 1, 8 + atkExtend, 6, OL);
        px(ctx, 4, armY, 5 + atkExtend, 4, armColor);
        // Oversized cartoon punch/slap fist!
        px(ctx, 8 + atkExtend, armY - 2, 7, 7, OL);
        px(ctx, 9 + atkExtend, armY - 1, 5, 5, fistColor);
        if (active) {
          // Motion smear streak
          ctx.fillStyle = p.accent;
          ctx.globalAlpha = 0.65;
          px(ctx, 15 + atkExtend, armY - 1, 6, 4, p.accent);
          ctx.globalAlpha = 1;
        }
      }
    } else if (state === 'super') {
      // Wild comical super pose!
      var flurry = Math.round(Math.sin(tick * 1.1) * 7);
      px(ctx, 4, armY - 3, 14 + flurry, 6, OL);
      px(ctx, 5, armY - 2, 12 + flurry, 4, armColor);
      px(ctx, 16 + flurry, armY - 4, 7, 7, fistColor);
      if (f.charId === 'goro') {
        // Double windmill slaps!
        px(ctx, 4, armY + 3, 14 - flurry, 6, OL);
        px(ctx, 16 - flurry, armY + 2, 6, 6, p.skin);
      }
    } else if (state === 'taunt') {
      // Holding up glowing comb / wiping bald head / flexing!
      px(ctx, 4, -34 + by, 5, 11, OL);
      px(ctx, 5, -33 + by, 3, 9, armColor);
      px(ctx, 6, -37 + by, 5, 4, '#fde047');
    } else if (state !== 'guard') {
      // Relaxed swagger arm (Ringo's secondhand cyber arm sparks randomly!)
      px(ctx, 1, -21 + by, 6, 10, OL);
      px(ctx, 2, -20 + by, 4, 7, armColor);
      px(ctx, 2, -14 + by, 4, 3, fistColor);
      if (isCyberArm && tick % 37 < 3) {
        px(ctx, 5, -18 + by, 3, 2, '#67e8f9');
        px(ctx, 7, -16 + by, 2, 2, '#ffffff');
      }
    }

    // Draw held weapon if carrying one!
    if (f.weapon && state !== 'knockdown' && state !== 'dead') {
      OB._drawHeldWeapon(ctx, f.weapon, 9 + atkExtend, armY, state === 'attack', tick);
    }

    // Auntie-Bot's signature Plasma Mop during super even without pickup
    if (f.charId === 'auntie' && (state === 'super' || (state === 'attack' && f.attackType === 'heavy'))) {
      OB._drawHeldWeapon(ctx, { type: 'mop' }, 10 + atkExtend, armY, true, tick);
    }

    // Ringo Jetpack flame during super!
    if (f.charId === 'ringo' && state === 'super') {
      px(ctx, -14, -22 + by, 6, 10, '#475569');
      px(ctx, -22 - (tick % 6), -20 + by, 9, 6, '#f97316');
      px(ctx, -18 - (tick % 4), -19 + by, 6, 4, '#fef08a');
    }

    // Dizzy orbiting pixel stars/mini-satellites!
    if (expr === 'dizzy' && state !== 'dead') {
      for (var st = 0; st < 3; st++) {
        var ang = tick * 0.16 + st * 2.1;
        var ox = Math.round(Math.cos(ang) * 11);
        var oy = Math.round(Math.sin(ang) * 3) - 49 + by;
        px(ctx, ox - 1, oy - 1, 3, 3, st % 2 === 0 ? '#fde047' : '#67e8f9');
      }
    }

    ctx.restore();
    ctx.globalAlpha = 1;

    // Small overhead HP bar for enemies
    if (f.team === 'enemy' && f.hp > 0 && !f.isBoss) {
      var bw = 26;
      var bx = sx - bw / 2;
      var barY = sy - Math.round(52 * scale);
      ctx.fillStyle = '#0b0a14';
      ctx.fillRect(bx - 1, barY - 1, bw + 2, 5);
      ctx.fillStyle = '#3f1d2e';
      ctx.fillRect(bx, barY, bw, 3);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(bx, barY, Math.max(1, Math.round(bw * (f.hp / f.maxHp))), 3);
    }
  };

  OB._drawFace = function (ctx, f, hx, hy, expr, tick) {
    // Masaru has an iconic VR Visor showing live pixel emoticons!
    if (f.charId === 'masaru') {
      px(ctx, hx + 1, hy + 3, 16, 9, OL);
      px(ctx, hx + 2, hy + 4, 14, 7, '#e2e8f0');
      px(ctx, hx + 3, hy + 5, 12, 5, '#0f172a');
      var emo = '-_-';
      var emoCol = '#38bdf8';
      if (expr === 'effort') { emo = '>_<'; emoCol = '#facc15'; }
      else if (expr === 'shock') { emo = 'O_O'; emoCol = '#fb7185'; }
      else if (expr === 'fly') { emo = '@_@'; emoCol = '#fb7185'; }
      else if (expr === 'dizzy') { emo = 'X_X'; emoCol = '#f43f5e'; }
      else if (expr === 'win' || expr === 'taunt') { emo = '^o^'; emoCol = '#4ade80'; }
      ctx.fillStyle = emoCol;
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(emo, hx + 9, hy + 10);
      // Small mouth below visor
      px(ctx, hx + 7, hy + 13, expr === 'shock' ? 4 : 3, expr === 'shock' ? 2 : 1, OL);
      return;
    }

    // Standard hilarious Kunio-kun pixel facial expressions!
    if (expr === 'shock' || expr === 'fly') {
      // HUGE bug-eyed shock face!
      px(ctx, hx + 2, hy + 4, 5, 6, OL);
      px(ctx, hx + 3, hy + 5, 3, 4, '#ffffff');
      px(ctx, hx + 4, hy + 6, 1, 2, OL);

      px(ctx, hx + 10, hy + 4, 5, 6, OL);
      px(ctx, hx + 11, hy + 5, 3, 4, '#ffffff');
      px(ctx, hx + 12, hy + 6, 1, 2, OL);

      // Wide comical O-mouth!
      px(ctx, hx + 6, hy + 11, 5, 4, OL);
      px(ctx, hx + 7, hy + 12, 3, 2, '#f43f5e');
      // Blue sweat drop on cheek
      px(ctx, hx + 1, hy + 10, 2, 3, '#38bdf8');
    } else if (expr === 'dizzy') {
      // X X eyes + sticking-out tongue!
      px(ctx, hx + 3, hy + 5, 3, 1, OL);
      px(ctx, hx + 4, hy + 6, 1, 1, OL);
      px(ctx, hx + 3, hy + 7, 3, 1, OL);

      px(ctx, hx + 10, hy + 5, 3, 1, OL);
      px(ctx, hx + 11, hy + 6, 1, 1, OL);
      px(ctx, hx + 10, hy + 7, 3, 1, OL);

      px(ctx, hx + 6, hy + 11, 5, 2, OL);
      px(ctx, hx + 8, hy + 12, 3, 3, '#fb7185'); // tongue!
    } else if (expr === 'effort') {
      // Angry furrowed brows + gritted white teeth + anger vein!
      px(ctx, hx + 2, hy + 4, 5, 2, OL);
      px(ctx, hx + 10, hy + 4, 5, 2, OL);
      px(ctx, hx + 4, hy + 6, 2, 2, OL);
      px(ctx, hx + 11, hy + 6, 2, 2, OL);
      // Gritted teeth!
      px(ctx, hx + 5, hy + 11, 7, 3, OL);
      px(ctx, hx + 6, hy + 12, 5, 1, '#ffffff');
      // Red anime anger vein on temple
      px(ctx, hx + 1, hy + 2, 3, 1, '#ef4444');
      px(ctx, hx + 2, hy + 1, 1, 3, '#ef4444');
    } else {
      // 'smug' / 'win' / 'taunt' — cool cocky Ringo Ishikawa face!
      // Thick eyebrows
      px(ctx, hx + 2, hy + 5, 5, 1, OL);
      px(ctx, hx + 10, hy + 4, 5, 2, OL);
      // Eyes (half-lidded cool dots)
      px(ctx, hx + 4, hy + 7, 2, 2, OL);
      px(ctx, hx + 11, hy + 7, 2, 2, OL);

      if (f.charId === 'goro') {
        // Crooked neon green pixel shades!
        px(ctx, hx + 2, hy + 5, 6, 4, OL);
        px(ctx, hx + 9, hy + 6, 6, 4, OL);
        px(ctx, hx + 3, hy + 6, 4, 2, '#4ade80');
        px(ctx, hx + 10, hy + 7, 4, 2, '#4ade80');
        px(ctx, hx + 8, hy + 7, 2, 1, OL);
      } else if (f.mobType === 'nerd') {
        // Giant glowing cyan thick glasses
        px(ctx, hx + 2, hy + 5, 5, 5, '#38bdf8');
        px(ctx, hx + 10, hy + 5, 5, 5, '#38bdf8');
        px(ctx, hx + 3, hy + 6, 3, 3, '#e0f2fe');
        px(ctx, hx + 11, hy + 6, 3, 3, '#e0f2fe');
        px(ctx, hx + 4, hy + 7, 1, 1, OL);
        px(ctx, hx + 12, hy + 7, 1, 1, OL);
      }

      // Cocky smirk
      px(ctx, hx + 6, hy + 12, 5, 1, OL);
      px(ctx, hx + 10, hy + 11, 2, 1, OL);

      // Ringo's glowing cyan quantum lollipop bobbing in mouth!
      if (f.charId === 'ringo') {
        var popBob = Math.floor(tick / 12) % 2;
        px(ctx, hx + 11, hy + 12 + popBob, 6, 1, '#e2e8f0');
        px(ctx, hx + 16, hy + 11 + popBob, 3, 3, '#22d3ee');
      }
      // Sparkle glint on win/taunt!
      if ((expr === 'win' || expr === 'taunt') && Math.floor(tick / 6) % 2 === 0) {
        px(ctx, hx + 14, hy + 1, 3, 1, '#fef08a');
        px(ctx, hx + 15, hy, 1, 3, '#fef08a');
      }
    }
  };

  OB._drawHeadgear = function (ctx, f, hx, hy, expr, tick) {
    var p = f.palette;
    if (f.charId === 'ringo') {
      // MASSIVE NEON GLOWING POMPADOUR (飞机头!)
      var overcharge = (f.state === 'super');
      var hMain = overcharge ? '#facc15' : p.hair;
      var hGlow = overcharge ? '#ffffff' : p.hairGlow;
      px(ctx, hx - 3, hy - 8, 25, 10, OL);
      px(ctx, hx - 2, hy - 7, 23, 8, hMain);
      // Jutting spaceship prow front!
      px(ctx, hx + 14, hy - 9, 10, 8, OL);
      px(ctx, hx + 15, hy - 8, 8, 6, hMain);
      // Animated neon scanline sheen across pompadour
      var shineX = hx + 2 + ((Math.floor(tick / 3)) % 14);
      px(ctx, shineX, hy - 6, 4, 2, hGlow);
      px(ctx, hx - 2, hy - 1, 4, 6, p.hairDark);
    } else if (f.charId === 'goro') {
      // Gleaming shiny bald head + Wi-Fi Antenna!!
      var gleam = (f.state === 'super' || Math.floor(tick / 10) % 2 === 0);
      px(ctx, hx + 2, hy - 2, 12, 3, p.skin);
      px(ctx, hx + 4, hy - 1, 4, 2, gleam ? '#ffffff' : '#fef08a');
      // Wi-Fi antenna bolted on crown!
      var sway = (expr === 'shock') ? 3 : Math.round(Math.sin(tick * 0.15));
      px(ctx, hx + 7, hy - 9, 2, 8, '#94a3b8');
      px(ctx, hx + 6 + sway, hy - 12, 4, 4, OL);
      px(ctx, hx + 7 + sway, hy - 11, 2, 2, (Math.floor(tick / 6) % 2 === 0) ? '#ef4444' : '#4ade80');
      if (f.state === 'super') {
        // Blinding 100,000-lumen bald glow!
        ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
        ctx.beginPath();
        ctx.arc(hx + 8, hy + 2, 16 + (tick % 6), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (f.charId === 'masaru') {
      // Messy spiky gamer hair over bulky VR helmet strap
      px(ctx, hx - 2, hy - 5, 19, 7, OL);
      px(ctx, hx - 1, hy - 4, 17, 5, p.hair);
      px(ctx, hx + 2, hy - 7, 4, 3, p.hair);
      px(ctx, hx + 9, hy - 7, 5, 3, p.hair);
      px(ctx, hx - 2, hy + 4, 3, 4, '#38bdf8');
    } else if (f.charId === 'auntie') {
      // 6 GLOWING ROCKET HAIR CURLERS (赛博卷发筒!)
      px(ctx, hx - 3, hy - 7, 22, 9, OL);
      px(ctx, hx - 2, hy - 6, 20, 7, p.hair);
      var glow = (f.state === 'super' || Math.floor(tick / 8) % 2 === 0) ? '#fb7185' : '#facc15';
      for (var c = 0; c < 4; c++) {
        px(ctx, hx - 2 + c * 5, hy - 9, 4, 6, OL);
        px(ctx, hx - 1 + c * 5, hy - 8, 2, 4, glow);
      }
    } else if (f.mobType === 'punk') {
      // Crooked green cyber-mohawk + bent antenna!
      px(ctx, hx + 2, hy - 8, 12, 9, OL);
      px(ctx, hx + 3, hy - 7, 10, 7, p.hair);
      px(ctx, hx + 5, hy - 6, 6, 2, p.hairGlow);
      px(ctx, hx + 12, hy - 11, 2, 5, '#facc15');
    } else if (f.mobType === 'courier') {
      // Tilted yellow delivery helmet with little blue visor
      px(ctx, hx - 2, hy - 6, 20, 9, OL);
      px(ctx, hx - 1, hy - 5, 18, 7, '#eab308');
      px(ctx, hx + 8, hy - 3, 9, 4, '#38bdf8');
      px(ctx, hx + 6, hy - 8, 4, 3, '#ef4444');
    } else if (f.mobType === 'bruiser') {
      // Angry red flattop + steel forehead plate
      px(ctx, hx - 1, hy - 6, 18, 7, OL);
      px(ctx, hx, hy - 5, 16, 5, '#ef4444');
      px(ctx, hx + 1, hy - 1, 14, 3, '#94a3b8');
    } else {
      // Nerd cyan bowl cut
      px(ctx, hx - 2, hy - 5, 20, 7, OL);
      px(ctx, hx - 1, hy - 4, 18, 5, '#0284c7');
      px(ctx, hx + 3, hy - 3, 10, 2, '#bae6fd');
    }
  };

  OB._drawHeldWeapon = function (ctx, weapon, x, y, swinging, tick) {
    ctx.save();
    ctx.translate(x + 2, y + 1);
    if (swinging) ctx.rotate(0.75);
    else ctx.rotate(-0.35);

    if (weapon.type === 'mop') {
      // Long glowing Plasma Mop!
      px(ctx, -4, -2, 26, 4, OL);
      px(ctx, -3, -1, 18, 2, '#cbd5e1');
      px(ctx, 14, -6, 10, 12, OL);
      px(ctx, 15, -5, 8, 10, (Math.floor(tick / 4) % 2 === 0) ? '#22d3ee' : '#a5f3fc');
      px(ctx, 17, -3, 4, 6, '#ffffff');
    } else if (weapon.type === 'wrench') {
      px(ctx, -2, -2, 20, 5, OL);
      px(ctx, -1, -1, 14, 3, '#facc15');
      px(ctx, 12, -5, 8, 11, OL);
      px(ctx, 13, -4, 6, 9, '#fef08a');
      px(ctx, 16, -1, 3, 3, OL);
    } else if (weapon.type === 'battery') {
      px(ctx, -1, -5, 12, 9, OL);
      px(ctx, 0, -4, 10, 7, (Math.floor(tick / 5) % 2 === 0) ? '#fb7185' : '#f97316');
      px(ctx, 3, -2, 4, 3, '#fef08a');
    } else if (weapon.type === 'bowl') {
      px(ctx, -1, -4, 13, 7, OL);
      px(ctx, 0, -3, 11, 5, '#fb923c');
      px(ctx, 2, -3, 7, 2, '#fde047');
    }
    ctx.restore();
  };

  // Live reactive HUD pixel portrait!
  OB.drawPortrait = function (ctx, charId, palette, expr, x, y, size) {
    ctx.save();
    // Clip to portrait square
    ctx.beginPath();
    ctx.rect(x, y, size, size);
    ctx.clip();

    ctx.fillStyle = '#14102b';
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = palette.accent;
    ctx.globalAlpha = 0.2;
    ctx.fillRect(x, y + size * 0.55, size, size * 0.45);
    ctx.globalAlpha = 1;

    var scale = size / 28;
    ctx.translate(x + size / 2 - 1, y + size + 12 * scale);
    ctx.scale(scale, scale);

    var dummy = {
      charId: charId,
      palette: palette,
      state: expr === 'effort' ? 'attack' : 'idle'
    };
    var hx = -8;
    var hy = -34;
    // Shoulders
    px(ctx, -9, -18, 18, 12, OL);
    px(ctx, -8, -17, 16, 10, palette.jacket);
    px(ctx, -1, -17, 4, 6, palette.shirt);
    // Head
    px(ctx, hx - 1, hy - 1, 18, 18, OL);
    px(ctx, hx, hy, 16, 16, palette.skin);
    px(ctx, hx, hy + 12, 16, 4, palette.skinShadow);
    OB._drawFace(ctx, dummy, hx, hy, expr || 'smug', Date.now() / 40);
    OB._drawHeadgear(ctx, dummy, hx, hy, expr || 'smug', Date.now() / 40);

    ctx.restore();
    // Crisp border
    ctx.strokeStyle = palette.accent || '#67e8f9';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
  };
})(window.OrbitBancho);
