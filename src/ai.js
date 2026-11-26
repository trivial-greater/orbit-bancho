window.OrbitBancho = window.OrbitBancho || {};

(function (OB) {
  // Smart 2.5D Beat 'em up Crowd & Boss AI
  OB.updateEnemyAI = function (enemies, players, diff, game) {
    var alivePlayers = players.filter(function (p) { return p.state !== 'dead'; });
    if (alivePlayers.length === 0) return;

    // Assign limited active attacker slots so mobs flank fairly like classic arcade beat-em-ups
    var activeCount = 0;
    var sorted = enemies.slice().sort(function (a, b) {
      var da = Math.abs(a.x - alivePlayers[0].x) + Math.abs(a.z - alivePlayers[0].z);
      var db = Math.abs(b.x - alivePlayers[0].x) + Math.abs(b.z - alivePlayers[0].z);
      return da - db;
    });

    for (var s = 0; s < sorted.length; s++) {
      var en = sorted[s];
      if (en.state === 'dead' || en.state === 'knockdown') {
        en.isActiveAttacker = false;
        continue;
      }
      if (en.isBoss || activeCount < diff.maxAttackers) {
        en.isActiveAttacker = true;
        if (!en.isBoss) activeCount++;
      } else {
        en.isActiveAttacker = false;
      }
    }

    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e.state === 'dead') {
        e.update(null, game);
        continue;
      }

      // Pick nearest alive player
      var target = alivePlayers[0];
      if (alivePlayers.length > 1) {
        var d0 = Math.abs(e.x - alivePlayers[0].x) + Math.abs(e.z - alivePlayers[0].z);
        var d1 = Math.abs(e.x - alivePlayers[1].x) + Math.abs(e.z - alivePlayers[1].z);
        if (d1 < d0) target = alivePlayers[1];
      }

      var input = {
        left: false, right: false, up: false, down: false,
        leftJust: false, rightJust: false,
        jumpJust: false, lightJust: false, heavyJust: false,
        guard: false, superJust: false, tauntJust: false
      };

      if (e.aiCooldown > 0) e.aiCooldown--;
      e.aiStrafeTimer--;
      if (e.aiStrafeTimer <= 0) {
        e.aiStrafeTimer = 40 + Math.floor(Math.random() * 50);
        e.aiStrafeDir = -e.aiStrafeDir;
      }

      var dx = target.x - e.x;
      var dz = target.z - e.z;
      var absX = Math.abs(dx);
      var absZ = Math.abs(dz);

      // Boss uses their hilarious Super Move when energy is full!
      if (e.isBoss && e.energy >= OB.MAX_ENERGY && absX < 140 && absZ < 35 && e.aiCooldown <= 0) {
        input.superJust = true;
        e.aiCooldown = 45;
        e.update(input, game);
        continue;
      }

      // Boss occasionally blocks incoming player attack
      if (e.isBoss && target.state === 'attack' && absX < 52 && absZ < 20 && Math.random() < diff.aggression * 0.45) {
        input.guard = true;
        e.facing = dx >= 0 ? 1 : -1;
        e.update(input, game);
        continue;
      }

      if (e.isActiveAttacker) {
        // Flank to left or right attack pocket
        var desiredDist = e.isBoss ? 32 : 28;
        if (absX > desiredDist + 6) {
          if (dx > 0) input.right = true;
          else input.left = true;
        } else if (absX < 18) {
          // Slightly step back if overlapping
          if (dx > 0) input.left = true;
          else input.right = true;
        } else {
          e.facing = dx >= 0 ? 1 : -1;
        }

        if (absZ > 10) {
          if (dz > 0) input.down = true;
          else input.up = true;
        }

        // Strike when lined up!
        if (absX <= desiredDist + 10 && absZ <= 14 && e.aiCooldown <= 0) {
          e.facing = dx >= 0 ? 1 : -1;
          if (Math.random() < diff.aggression) {
            if (e.isBoss && Math.random() < 0.35) {
              input.heavyJust = true;
            } else {
              input.lightJust = true;
            }
            e.aiCooldown = diff.reaction + Math.floor(Math.random() * 18);
          } else {
            e.aiCooldown = 14;
          }
        }
      } else {
        // Waiting street punks strut menacingly at mid-range and occasionally shout!
        var waitDist = 92;
        if (absX < waitDist - 16) {
          if (dx > 0) input.left = true;
          else input.right = true;
        } else if (absX > waitDist + 24) {
          if (dx > 0) input.right = true;
          else input.left = true;
        }
        if (e.aiStrafeDir > 0) input.down = true;
        else input.up = true;

        if (Math.random() < 0.0025 && Array.isArray(e.quotes)) {
          OB.effects.say(e, e.quotes[Math.floor(Math.random() * e.quotes.length)], 70);
        }
      }

      e.update(input, game);
    }
  };
})(window.OrbitBancho);
