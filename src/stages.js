window.OrbitBancho = window.OrbitBancho || {};

(function (OB) {
  function StageRenderer() {
    this.rain = [];
    for (var i = 0; i < 65; i++) {
      this.rain.push({
        x: Math.random() * OB.WIDTH,
        y: Math.random() * OB.HEIGHT,
        len: 5 + Math.random() * 6,
        spd: 3.5 + Math.random() * 2.5
      });
    }
    this.stars = [];
    for (var s = 0; s < 55; s++) {
      this.stars.push({
        x: Math.random() * OB.WIDTH,
        y: Math.random() * 115,
        phase: Math.random() * Math.PI * 2,
        size: Math.random() > 0.78 ? 2 : 1
      });
    }
    this.trainX = -260;
    this.trainWait = 120;
  }

  StageRenderer.prototype.update = function (stageId, tick) {
    if (stageId === 'station') {
      for (var i = 0; i < this.rain.length; i++) {
        var r = this.rain[i];
        r.x -= 1.1;
        r.y += r.spd;
        if (r.y > OB.HEIGHT) {
          r.y = -8;
          r.x = Math.random() * (OB.WIDTH + 50);
        }
        if (r.x < -10) r.x = OB.WIDTH + 10;
      }
      if (this.trainWait > 0) {
        this.trainWait--;
      } else {
        this.trainX += 7.5;
        if (this.trainX > OB.WIDTH + 320) {
          this.trainX = -320;
          this.trainWait = 320;
        }
      }
    }
  };

  StageRenderer.prototype.drawBackground = function (ctx, stage, camX, tick, hypeLevel) {
    if (stage.id === 'station') {
      this._drawStation(ctx, camX, tick);
    } else if (stage.id === 'ramen') {
      this._drawRamenAlley(ctx, camX, tick, hypeLevel);
    } else {
      this._drawRooftop(ctx, camX, tick);
    }
  };

  StageRenderer.prototype._drawStation = function (ctx, camX, tick) {
    // Deep twilight neon sky
    var grad = ctx.createLinearGradient(0, 0, 0, 165);
    grad.addColorStop(0, '#09071a');
    grad.addColorStop(0.55, '#19133a');
    grad.addColorStop(1, '#2b1847');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, OB.WIDTH, 165);

    // Distant megacity skyline (parallax 0.25)
    var p1 = -(camX * 0.25) % 240;
    for (var rep = -1; rep < 3; rep++) {
      var bx = Math.round(p1 + rep * 240);
      var towers = [
        { x: 0, w: 34, h: 98, c: '#110e26' },
        { x: 38, w: 28, h: 122, c: '#14102e' },
        { x: 72, w: 42, h: 86, c: '#100c24' },
        { x: 118, w: 32, h: 130, c: '#171236' },
        { x: 155, w: 46, h: 94, c: '#110e26' },
        { x: 205, w: 30, h: 112, c: '#151132' }
      ];
      for (var t = 0; t < towers.length; t++) {
        var tw = towers[t];
        ctx.fillStyle = tw.c;
        ctx.fillRect(bx + tw.x, 148 - tw.h, tw.w, tw.h);
        // Glowing pixel windows
        for (var wy = 148 - tw.h + 8; wy < 126; wy += 8) {
          for (var wx = bx + tw.x + 4; wx < bx + tw.x + tw.w - 4; wx += 7) {
            if ((wx + wy * 3) % 5 !== 0) {
              ctx.fillStyle = ((wx + wy) % 7 === 0) ? '#f472b6' : '#38bdf8';
              ctx.globalAlpha = 0.45;
              ctx.fillRect(wx, wy, 3, 3);
            }
          }
        }
        ctx.globalAlpha = 1;
      }
    }

    // Elevated maglev railway track & passing glowing train!
    ctx.fillStyle = '#0e0b1f';
    ctx.fillRect(0, 118, OB.WIDTH, 12);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(0, 121, OB.WIDTH, 1);

    if (this.trainWait === 0) {
      var tx = Math.round(this.trainX);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(tx, 96, 260, 22);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(tx, 112, 260, 3);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(tx + 252, 102, 8, 6);
      for (var w = 10; w < 245; w += 22) {
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(tx + w, 101, 14, 8);
      }
    }

    // Station canopy pillars & neon signs (world parallax 1.0)
    ctx.fillStyle = '#141129';
    ctx.fillRect(0, 130, OB.WIDTH, 32);
    ctx.fillStyle = '#312e81';
    ctx.fillRect(0, 158, OB.WIDTH, 4);

    var signTexts = ['第三轨道 09', '921 终电', '注意安全', '高专前站', '禁止斗殴'];
    for (var px = 40; px < 1560; px += 190) {
      var sx = Math.round(px - camX);
      if (sx < -80 || sx > OB.WIDTH + 80) continue;
      // Steel pillar
      ctx.fillStyle = '#1e1b3a';
      ctx.fillRect(sx, 36, 12, 126);
      ctx.fillStyle = '#3b336b';
      ctx.fillRect(sx + 2, 36, 3, 126);
      // Canopy roof bar
      ctx.fillStyle = '#16122e';
      ctx.fillRect(sx - 95, 28, 190, 10);
      // Glowing station signboard
      var label = signTexts[Math.floor(px / 190) % signTexts.length];
      ctx.fillStyle = '#09071a';
      ctx.fillRect(sx + 26, 134, 72, 18);
      ctx.strokeStyle = (Math.floor(px / 190) % 2 === 0) ? '#22d3ee' : '#f472b6';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx + 26.5, 134.5, 71, 17);
      ctx.fillStyle = '#e0f2fe';
      ctx.font = 'bold 8px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, sx + 62, 146);
    }

    // Walkable wet neon station floor (Y: 162..270)
    var floorGrad = ctx.createLinearGradient(0, 162, 0, OB.HEIGHT);
    floorGrad.addColorStop(0, '#1e1b38');
    floorGrad.addColorStop(0.5, '#17142c');
    floorGrad.addColorStop(1, '#100d20');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 162, OB.WIDTH, OB.HEIGHT - 162);

    // Yellow safety tactile strip
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(0, 164, OB.WIDTH, 4);
    ctx.fillStyle = '#fef08a';
    for (var tx2 = -((Math.round(camX)) % 16); tx2 < OB.WIDTH; tx2 += 16) {
      ctx.fillRect(tx2, 165, 8, 2);
    }

    // Wet neon puddle reflections & tile lines
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    for (var gx = -((Math.round(camX)) % 48); gx < OB.WIDTH; gx += 48) {
      ctx.fillRect(gx, 168, 1, OB.HEIGHT - 168);
    }
    for (var puddle = 80; puddle < 1500; puddle += 170) {
      var rx = Math.round(puddle - camX);
      if (rx < -60 || rx > OB.WIDTH + 60) continue;
      ctx.fillStyle = (puddle % 340 === 80) ? 'rgba(34, 211, 238, 0.16)' : 'rgba(244, 114, 182, 0.14)';
      ctx.fillRect(rx, 186 + (puddle % 30), 42, 7);
      ctx.fillRect(rx + 6, 193 + (puddle % 30), 28, 3);
    }
  };

  StageRenderer.prototype._drawRamenAlley = function (ctx, camX, tick, hypeLevel) {
    // Warm cyberpunk alley dusk
    var grad = ctx.createLinearGradient(0, 0, 0, 165);
    grad.addColorStop(0, '#13081f');
    grad.addColorStop(0.6, '#261138');
    grad.addColorStop(1, '#3b153f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, OB.WIDTH, 165);

    // Shopfront row along the back wall
    var shops = [
      { title: '量子拉面', color: '#facc15', wall: '#241838', awning: '#dc2626' },
      { title: '二手义肢', color: '#22d3ee', wall: '#1b1d3a', awning: '#0284c7' },
      { title: '921 网吧', color: '#f472b6', wall: '#28153b', awning: '#9333ea' },
      { title: '赛博卤蛋', color: '#4ade80', wall: '#1c2438', awning: '#16a34a' }
    ];

    for (var sxW = 0; sxW < 1640; sxW += 160) {
      var sx = Math.round(sxW - camX);
      if (sx < -170 || sx > OB.WIDTH + 40) continue;
      var shop = shops[(sxW / 160) % shops.length];

      // Building facade
      ctx.fillStyle = shop.wall;
      ctx.fillRect(sx + 4, 24, 152, 138);
      ctx.fillStyle = '#0e0a1c';
      ctx.fillRect(sx + 18, 86, 124, 76);

      // Warm lit interior window / ramen counter
      ctx.fillStyle = 'rgba(253, 224, 71, 0.16)';
      ctx.fillRect(sx + 24, 92, 112, 46);
      // Awning stripes
      for (var aw = 0; aw < 12; aw++) {
        ctx.fillStyle = aw % 2 === 0 ? shop.awning : '#f8fafc';
        ctx.fillRect(sx + 12 + aw * 11, 74, 11, 14);
      }

      // Glowing Neon Signboard!
      var flicker = ((tick + sxW) % 97 < 3) ? 0.45 : 1;
      ctx.globalAlpha = flicker;
      ctx.fillStyle = '#0b0817';
      ctx.fillRect(sx + 30, 34, 96, 26);
      ctx.strokeStyle = shop.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(sx + 31, 35, 94, 24);
      ctx.fillStyle = shop.color;
      ctx.font = 'bold 12px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(shop.title, sx + 78, 52);
      ctx.globalAlpha = 1;

      // Hanging glowing lantern
      var swing = Math.round(Math.sin(tick * 0.06 + sxW) * 1.5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(sx + 14 + swing, 90, 9, 13);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(sx + 16 + swing, 93, 5, 7);

      // Rising ramen steam
      var stY = 128 - ((tick + sxW) % 36);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(sx + 65 + Math.round(Math.sin(tick * 0.1) * 3), stY, 4, 4);
      ctx.fillRect(sx + 88 + Math.round(Math.cos(tick * 0.1) * 3), stY + 8, 3, 3);

      // Animated Pixel Spectators watching & cheering!
      if ((sxW / 160) % 2 === 0) {
        this._drawSpectator(ctx, sx + 56, 158, tick, hypeLevel, '#38bdf8');
        this._drawSpectator(ctx, sx + 102, 158, tick + 12, hypeLevel, '#f472b6');
      }
    }

    // Cobblestone / cyber alley street floor
    var floorGrad = ctx.createLinearGradient(0, 162, 0, OB.HEIGHT);
    floorGrad.addColorStop(0, '#2a1c36');
    floorGrad.addColorStop(1, '#160e21');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 162, OB.WIDTH, OB.HEIGHT - 162);

    ctx.fillStyle = '#581c87';
    ctx.fillRect(0, 162, OB.WIDTH, 3);
    // Warm neon pavement highlights
    for (var rx = -((Math.round(camX)) % 64); rx < OB.WIDTH; rx += 64) {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.09)';
      ctx.fillRect(rx + 8, 174, 34, 5);
      ctx.fillStyle = 'rgba(244, 114, 182, 0.08)';
      ctx.fillRect(rx + 20, 218, 40, 6);
    }
  };

  StageRenderer.prototype._drawSpectator = function (ctx, x, y, tick, hype, shirt) {
    var jump = hype > 0 ? Math.abs(Math.round(Math.sin(tick * 0.35) * 6)) : (Math.floor(tick / 20) % 2);
    var py = y - jump;
    ctx.fillStyle = '#0b0a14';
    ctx.fillRect(x - 6, py - 22, 12, 22);
    // Head
    ctx.fillStyle = '#ffd4a3';
    ctx.fillRect(x - 5, py - 21, 10, 9);
    // Hair
    ctx.fillStyle = '#1e1b2e';
    ctx.fillRect(x - 5, py - 23, 10, 4);
    // Eyes
    ctx.fillStyle = '#0b0a14';
    ctx.fillRect(x - 3, py - 17, 2, 2);
    ctx.fillRect(x + 1, py - 17, 2, 2);
    // Shirt
    ctx.fillStyle = shirt;
    ctx.fillRect(x - 5, py - 12, 10, 8);
    // Cheering hands up when hype!
    if (hype > 0) {
      ctx.fillStyle = '#ffd4a3';
      ctx.fillRect(x - 8, py - 18, 3, 6);
      ctx.fillRect(x + 5, py - 18, 3, 6);
    }
  };

  StageRenderer.prototype._drawRooftop = function (ctx, camX, tick) {
    // Deep cosmos night sky
    var grad = ctx.createLinearGradient(0, 0, 0, 165);
    grad.addColorStop(0, '#040514');
    grad.addColorStop(0.55, '#120d2e');
    grad.addColorStop(1, '#261447');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, OB.WIDTH, 165);

    // Twinkling stars
    for (var i = 0; i < this.stars.length; i++) {
      var st = this.stars[i];
      var a = 0.4 + 0.6 * Math.abs(Math.sin(tick * 0.04 + st.phase));
      ctx.fillStyle = '#e0f2fe';
      ctx.globalAlpha = a;
      ctx.fillRect(Math.round((st.x - camX * 0.05 + OB.WIDTH) % OB.WIDTH), Math.round(st.y), st.size, st.size);
    }
    ctx.globalAlpha = 1;

    // Giant ringed Saturn planet in background!
    var satX = Math.round(350 - camX * 0.08);
    var satY = 62;
    ctx.save();
    ctx.translate(satX, satY);
    // Back ring
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 62, 14, -0.22, Math.PI, Math.PI * 2);
    ctx.stroke();
    // Planet sphere
    ctx.fillStyle = '#a855f7';
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(-24, -10, 48, 5);
    ctx.fillStyle = '#7e22ce';
    ctx.fillRect(-25, 4, 50, 6);
    // Front ring
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 62, 14, -0.22, 0, Math.PI);
    ctx.stroke();
    ctx.restore();

    // Glowing cyan planet horizon curve
    ctx.fillStyle = 'rgba(34, 211, 238, 0.12)';
    ctx.beginPath();
    ctx.ellipse(OB.WIDTH / 2, 235, 340, 105, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // School rooftop chain-link fence (world scroll)
    ctx.fillStyle = '#1e1b38';
    ctx.fillRect(0, 144, OB.WIDTH, 18);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    var fStart = -((Math.round(camX)) % 12);
    for (var fx = fStart; fx < OB.WIDTH + 12; fx += 12) {
      ctx.beginPath();
      ctx.moveTo(fx, 104);
      ctx.lineTo(fx + 12, 144);
      ctx.moveTo(fx + 12, 104);
      ctx.lineTo(fx, 144);
      ctx.stroke();
    }
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 102, OB.WIDTH, 3);
    ctx.fillRect(0, 143, OB.WIDTH, 3);

    // Fence posts + 921 school graffiti boards!
    var boards = ['921 宇宙高专', '铁头参上!!', '禁止天台决斗', '宿管巡逻区'];
    for (var bx = 90; bx < 1560; bx += 220) {
      var sx = Math.round(bx - camX);
      if (sx < -100 || sx > OB.WIDTH + 100) continue;
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx, 98, 5, 64);
      // School roof graffiti panel
      ctx.fillStyle = '#141129';
      ctx.fillRect(sx + 24, 114, 88, 24);
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx + 24.5, 114.5, 87, 23);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 9px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(boards[Math.floor(bx / 220) % boards.length], sx + 68, 130);
    }

    // Rooftop concrete floor + hazard yellow-black stripes
    var floorGrad = ctx.createLinearGradient(0, 162, 0, OB.HEIGHT);
    floorGrad.addColorStop(0, '#2a2844');
    floorGrad.addColorStop(1, '#19172e');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 162, OB.WIDTH, OB.HEIGHT - 162);

    // Hazard stripe border at top of walkable rooftop
    for (var hx = -((Math.round(camX)) % 20); hx < OB.WIDTH + 20; hx += 20) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(hx, 162, 10, 4);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(hx + 10, 162, 10, 4);
    }
    // Concrete seam lines
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (var cx = -((Math.round(camX)) % 72); cx < OB.WIDTH; cx += 72) {
      ctx.fillRect(cx, 166, 2, OB.HEIGHT - 166);
    }
  };

  StageRenderer.prototype.drawForeground = function (ctx, stage) {
    if (stage.id === 'station') {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.34)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var i = 0; i < this.rain.length; i++) {
        var r = this.rain[i];
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - 2, r.y + r.len);
      }
      ctx.stroke();
    }
  };

  // Draw breakable roadside props (space vending machine & cyber trashcan)
  StageRenderer.prototype.drawProp = function (ctx, prop, camX, tick) {
    var sx = Math.round(prop.x - camX + (prop.shake > 0 ? (Math.random() - 0.5) * 4 : 0));
    var sy = Math.round(prop.z);
    if (sx < -40 || sx > OB.WIDTH + 40) return;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(sx - 14, sy - 3, 28, 6);

    if (prop.type === 'vending') {
      // Flickering Sci-Fi Vending Machine
      ctx.fillStyle = '#0b0a14';
      ctx.fillRect(sx - 14, sy - 42, 28, 42);
      ctx.fillStyle = prop.hp <= 1 ? '#7f1d1d' : '#1d4ed8';
      ctx.fillRect(sx - 13, sy - 41, 26, 40);
      // Display window
      var glitch = (tick % 43 < 3) || prop.hp <= 1;
      ctx.fillStyle = glitch ? '#f472b6' : '#67e8f9';
      ctx.fillRect(sx - 10, sy - 37, 20, 18);
      // Drink cans inside
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(sx - 8, sy - 33, 4, 5);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(sx - 2, sy - 33, 4, 5);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(sx + 4, sy - 33, 4, 5);
      // Dispenser slot
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(sx - 9, sy - 13, 18, 8);
      if (prop.hp < prop.maxHp) {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(sx - 6, sy - 26, 2, 10);
        ctx.fillRect(sx - 4, sy - 22, 6, 2);
      }
    } else {
      // Cyber Neon Trashcan
      ctx.fillStyle = '#0b0a14';
      ctx.fillRect(sx - 10, sy - 24, 20, 24);
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx - 9, sy - 23, 18, 22);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(sx - 8, sy - 18, 16, 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(sx - 11, sy - 26, 22, 4);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(sx - 6, sy - 12, 12, 8);
    }
  };

  // Draw pickable ground weapons & healing items
  StageRenderer.prototype.drawItem = function (ctx, item, camX, tick) {
    var sx = Math.round(item.x - camX);
    var sy = Math.round(item.z + (item.y || 0));
    if (sx < -30 || sx > OB.WIDTH + 30) return;

    var bob = Math.round(Math.sin(tick * 0.12 + item.x) * 2);
    // Glow ring under item
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(sx - 9, Math.round(item.z) - 2, 18, 4);
    ctx.fillStyle = item.def.color;
    ctx.globalAlpha = 0.35 + 0.25 * Math.sin(tick * 0.15);
    ctx.fillRect(sx - 11, Math.round(item.z) - 3, 22, 6);
    ctx.globalAlpha = 1;

    var iy = sy - 8 + bob;
    if (item.type === 'mop') {
      // Glowing Plasma Mop
      ctx.fillStyle = '#0b0a14';
      ctx.fillRect(sx - 12, iy, 24, 5);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(sx - 11, iy + 1, 16, 3);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(sx + 4, iy - 2, 8, 9);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx + 6, iy, 4, 5);
    } else if (item.type === 'wrench') {
      // Laser Wrench
      ctx.fillStyle = '#0b0a14';
      ctx.fillRect(sx - 10, iy, 20, 6);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(sx - 9, iy + 1, 14, 4);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(sx + 4, iy - 2, 6, 9);
      ctx.fillStyle = '#0b0a14';
      ctx.fillRect(sx + 7, iy + 1, 3, 3);
    } else if (item.type === 'battery') {
      // Swollen Danger Power Bank (pulsing red!)
      var warn = Math.floor(tick / 6) % 2 === 0;
      ctx.fillStyle = '#0b0a14';
      ctx.fillRect(sx - 7, iy - 2, 14, 10);
      ctx.fillStyle = warn ? '#fb7185' : '#f97316';
      ctx.fillRect(sx - 6, iy - 1, 12, 8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(sx - 2, iy + 1, 4, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(sx - 4, iy - 5, 8, 2);
    } else if (item.type === 'bowl') {
      // Iron Ramen Bowl Disc
      ctx.fillStyle = '#0b0a14';
      ctx.fillRect(sx - 8, iy, 16, 7);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(sx - 7, iy + 1, 14, 5);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(sx - 5, iy + 1, 10, 2);
    } else if (item.type === 'ramen') {
      // Steaming Quantum Ramen Bowl!
      ctx.fillStyle = '#0b0a14';
      ctx.fillRect(sx - 8, iy - 1, 16, 9);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(sx - 7, iy + 2, 14, 5);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(sx - 6, iy, 12, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 2, iy - 5 - (tick % 8) / 2, 2, 3);
      ctx.fillRect(sx + 2, iy - 4 - ((tick + 4) % 8) / 2, 2, 3);
    } else if (item.type === 'sausage') {
      // Electric Sausage Skewer
      ctx.fillStyle = '#0b0a14';
      ctx.fillRect(sx - 9, iy + 1, 18, 6);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(sx - 8, iy + 3, 5, 2);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(sx - 3, iy + 1, 11, 5);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(sx, iy + 2, 2, 2);
      ctx.fillRect(sx + 4, iy + 2, 2, 2);
    }

    // Small pixel label above item
    ctx.font = 'bold 7px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#0b0a14';
    ctx.lineWidth = 2;
    ctx.strokeText(item.def.name, sx, iy - 5);
    ctx.fillStyle = item.def.color;
    ctx.fillText(item.def.name, sx, iy - 5);
  };

  OB.stageRenderer = new StageRenderer();
})(window.OrbitBancho);
