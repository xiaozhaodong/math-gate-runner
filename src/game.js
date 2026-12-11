(function (global) {
  'use strict';

  const LOGICAL_W = 450;
  const LOGICAL_H = 800;
  const CENTER_X = LOGICAL_W * 0.5;

  // 3D World & Perspective Camera Constants
  const ROAD_HALF_W = 168;       // World X spans [-168, +168] (total 336 world units)
  const CAM_Y = 430;             // Camera height above asphalt
  const CAM_Z = -400;            // Camera distance behind squad (squad stands at relZ = 0)
  const FOCAL = 480;             // Perspective focal length
  const HORIZON_Y = 148;         // Vanishing horizon line Y on 450x800 screen
  const MAX_VIEW_Z = 1850;       // Horizon draw distance
  const MIN_VIEW_Z = -90;        // Bottom screen clip behind squad
  const GATE_WORLD_H = 136;      // Tall upright 3D portal archway height
  const CENTER_PILLAR_HALF_W = 14; // Solid 3D center divider post separating Left and Right doorways
  const MAX_BULLET_Z = 1320;     // Max forward firing range in world Z

  const LEGACY_ROAD_CENTER = 225;
  const LEGACY_HALF_SPAN = 187;

  const MAX_VISUAL_SOLDIERS = 48;
  const MAX_PARTICLES = 240;
  const MAX_RINGS = 28;
  const MAX_ARCS = 30;
  const MAX_FLOATERS = 24;
  const GOLDEN_ANGLE = 2.399963229728653;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function backOut(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const x = clamp(t, 0, 1) - 1;
    return 1 + c3 * x * x * x + c1 * x * x;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function project(wx, wy, relZ) {
    const dz = relZ - CAM_Z;
    if (dz <= 20) return null;
    const scale = FOCAL / dz;
    return {
      x: CENTER_X + wx * scale,
      y: HORIZON_Y + (CAM_Y - wy) * scale,
      scale
    };
  }

  const SQUAD_SCALE = FOCAL / (0 - CAM_Z); // 1.20

  const GATE_THEMES = {
    squad: {
      glassTop: 'rgba(14, 165, 233, 0.72)',
      glassBot: 'rgba(37, 99, 235, 0.42)',
      headerTop: 'rgba(14, 165, 233, 0.94)',
      headerBot: 'rgba(29, 78, 216, 0.96)',
      rail: '#bae6fd',
      particle: '#38bdf8',
      textStroke: '#0c2461'
    },
    power: {
      glassTop: 'rgba(251, 191, 36, 0.74)',
      glassBot: 'rgba(217, 119, 6, 0.42)',
      headerTop: 'rgba(251, 191, 36, 0.95)',
      headerBot: 'rgba(180, 83, 9, 0.96)',
      rail: '#fef08a',
      particle: '#fbbf24',
      textStroke: '#5c2400'
    },
    frost: {
      glassTop: 'rgba(34, 211, 238, 0.74)',
      glassBot: 'rgba(3, 105, 161, 0.44)',
      headerTop: 'rgba(34, 211, 238, 0.95)',
      headerBot: 'rgba(3, 105, 161, 0.96)',
      rail: '#cffafe',
      particle: '#67e8f9',
      textStroke: '#083344'
    },
    fire: {
      glassTop: 'rgba(251, 146, 60, 0.76)',
      glassBot: 'rgba(220, 38, 38, 0.44)',
      headerTop: 'rgba(249, 115, 22, 0.95)',
      headerBot: 'rgba(185, 28, 28, 0.96)',
      rail: '#fed7aa',
      particle: '#fb923c',
      textStroke: '#450a0a'
    },
    lightning: {
      glassTop: 'rgba(167, 139, 250, 0.76)',
      glassBot: 'rgba(79, 70, 229, 0.44)',
      headerTop: 'rgba(139, 92, 246, 0.95)',
      headerBot: 'rgba(67, 56, 202, 0.96)',
      rail: '#ede9fe',
      particle: '#c4b5fd',
      textStroke: '#2e1065'
    },
    spread: {
      glassTop: 'rgba(52, 211, 153, 0.74)',
      glassBot: 'rgba(4, 120, 87, 0.44)',
      headerTop: 'rgba(16, 185, 129, 0.95)',
      headerBot: 'rgba(4, 120, 87, 0.96)',
      rail: '#d1fae5',
      particle: '#34d399',
      textStroke: '#022c22'
    },
    danger: {
      glassTop: 'rgba(248, 113, 113, 0.76)',
      glassBot: 'rgba(153, 27, 27, 0.48)',
      headerTop: 'rgba(239, 68, 68, 0.95)',
      headerBot: 'rgba(153, 27, 27, 0.97)',
      rail: '#fecaca',
      particle: '#f87171',
      textStroke: '#4c0519'
    }
  };

  // World-space sizes and natural 4-frame stride speeds (FPS)
  const ENEMY_SPECS = {
    swarmer: { radius: 15, worldSize: 44, contactCost: 1, walkFps: 13.5, burstColor: '#f97316', hpBarColor: '#fb923c' },
    grunt: { radius: 19, worldSize: 56, contactCost: 1, walkFps: 9.5, burstColor: '#ef4444', hpBarColor: '#f87171' },
    bomber: { radius: 22, worldSize: 64, contactCost: 2, walkFps: 7.2, burstColor: '#f59e0b', hpBarColor: '#fbbf24' },
    shield: { radius: 24, worldSize: 70, contactCost: 2, walkFps: 6.8, burstColor: '#e11d48', hpBarColor: '#fb7185' },
    heavy: { radius: 26, worldSize: 76, contactCost: 2, walkFps: 6.4, burstColor: '#a855f7', hpBarColor: '#c084fc' },
    elite: { radius: 38, worldSize: 118, contactCost: 3, walkFps: 8.5, burstColor: '#d946ef', hpBarColor: '#f472b6' }
  };

  function legacyXToWorld(x) {
    return ((x - LEGACY_ROAD_CENTER) / LEGACY_HALF_SPAN) * ROAD_HALF_W;
  }

  function legacySpanToWorld(span) {
    return (span / (LEGACY_HALF_SPAN * 2)) * (ROAD_HALF_W * 2);
  }

  class MathGateGame {
    constructor(canvas, assets, audio, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.assets = assets;
      this.audio = audio;
      this.callbacks = callbacks || {};

      this.dpr = 1;
      this.difficulty = 'easy';
      this.level = global.MathGateLevels.easy;
      this.state = 'title';

      this.time = 0;
      this.runTime = 0;
      this.distance = 0;
      this.scrollSpeed = 88;
      this.shakeTime = 0;
      this.shakeAmp = 0;
      this.endDelayTimer = 0;
      this.volleyCounter = 0;

      this.nextEnemyId = 1;
      this.hudTimer = 0;

      this.squad = null;
      this.gates = [];
      this.pendingEnemies = [];
      this.enemies = [];
      this.boss = null;
      this.bossSpawned = false;
      this.bossWarningPlayed = false;
      this.midWarningPlayed = false;
      this.bannerTimer = 0;
      this.bannerText = '';

      this.bullets = [];
      this.particles = [];
      this.rings = [];
      this.arcs = [];
      this.floaters = [];
      this.muzzleFlashes = [];
      this.runLog = { choices: [], kills: 0 };

      this.resize();
      this.initPreview('easy');
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      this.dpr = dpr;
      this.canvas.width = Math.round(LOGICAL_W * dpr);
      this.canvas.height = Math.round(LOGICAL_H * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.displayRect = rect;
    }

    setDifficulty(diff) {
      if (!global.MathGateLevels[diff]) return;
      this.difficulty = diff;
      this.level = global.MathGateLevels[diff];
      if (this.state === 'title') {
        this.initPreview(diff);
      }
    }

    initPreview(diff) {
      this.difficulty = diff || this.difficulty;
      this.level = global.MathGateLevels[this.difficulty];
      this.state = 'title';
      this.distance = 0;
      this.scrollSpeed = 86;
      this.gates = [];
      this.pendingEnemies = [];
      this.enemies = [];
      this.boss = null;
      this.bossSpawned = false;
      this.bossWarningPlayed = false;
      this.midWarningPlayed = false;
      this.bannerTimer = 0;
      this.bannerText = '';
      this.bullets = [];
      this.particles = [];
      this.rings = [];
      this.arcs = [];
      this.floaters = [];
      this.muzzleFlashes = [];
      this.resetSquad(this.level.startSquad);
    }

    startRun(diff) {
      if (diff && global.MathGateLevels[diff]) {
        this.difficulty = diff;
      }
      this.level = global.MathGateLevels[this.difficulty];
      this.state = 'playing';
      this.runTime = 0;
      this.distance = 0;
      this.scrollSpeed = this.level.scrollSpeed * 1.06;
      this.shakeTime = 0;
      this.shakeAmp = 0;
      this.endDelayTimer = 0;
      this.volleyCounter = 0;
      this.boss = null;
      this.bossSpawned = false;
      this.bossWarningPlayed = false;
      this.midWarningPlayed = false;
      this.bannerTimer = 0;
      this.bannerText = '';

      this.bullets = [];
      this.particles = [];
      this.rings = [];
      this.arcs = [];
      this.floaters = [];
      this.muzzleFlashes = [];
      this.enemies = [];
      this.runLog = {
        difficulty: this.difficulty,
        levelId: this.level.id,
        choices: [],
        kills: 0
      };

      this.resetSquad(this.level.startSquad);
      this.buildLevelEntities();

      if (this.callbacks.onStateChange) {
        this.callbacks.onStateChange('playing', this.getHudSnapshot());
      }
    }

    resetSquad(cfg) {
      this.squad = {
        wx: 0,
        targetWx: 0,
        vx: 0,
        lastSide: 'left',
        count: cfg.count,
        baseDamage: cfg.damage,
        damage: cfg.damage,
        baseFireRate: cfg.fireRate,
        fireRate: cfg.fireRate,
        pierce: cfg.pierce,
        frost: 0,
        fire: 0,
        lightning: 0,
        multishot: 0,
        fireCooldown: 0.1,
        badgePop: 0,
        hurtFlash: 0,
        members: []
      };
      this.syncVisualMembers(true);
    }

    syncVisualMembers(instant) {
      const targetVisual = Math.min(Math.max(this.squad.count, 0), MAX_VISUAL_SOLDIERS);
      const members = this.squad.members;

      while (members.length < targetVisual) {
        const idx = members.length;
        const slot = this.computeSlotOffset(idx, targetVisual);
        members.push({
          owx: instant ? slot.owx : slot.owx * 0.4,
          oz: instant ? slot.oz : slot.oz * 0.4,
          animFrame: (idx * 0.93) % 4,
          pop: instant ? 1 : 0.05
        });
      }
      if (members.length > targetVisual) {
        members.length = targetVisual;
      }
    }

    computeSlotOffset(index, total) {
      if (index === 0) return { owx: 0, oz: 0 };
      const spacing = total > 26 ? 15 : total > 14 ? 17 : 19.5;
      const radius = spacing * Math.sqrt(index);
      const angle = index * GOLDEN_ANGLE;
      return {
        owx: Math.cos(angle) * radius * 1.15,
        oz: Math.sin(angle) * radius * 0.85
      };
    }

    buildLevelEntities() {
      this.gates = this.level.gatePairs.map((pair, idx) => ({
        id: pair.id,
        index: idx + 1,
        z: pair.z,
        left: Object.assign({}, pair.left),
        right: Object.assign({}, pair.right),
        resolved: false,
        chosenSide: null,
        flashTimer: 0
      }));

      const pending = [];
      this.level.waves.forEach((wave) => {
        if (wave.pattern === 'phalanx') {
          const centerWx = typeof wave.centerX === 'number' ? legacyXToWorld(wave.centerX) : 0;
          const colSpanW = legacySpanToWorld(wave.colSpan || 320);
          const rowSpacing = (wave.rowSpacing || 40) * 1.18;
          wave.rows.forEach((rowUnits, rIdx) => {
            const rowZ = wave.z + rIdx * rowSpacing;
            const cols = rowUnits.length;
            for (let c = 0; c < cols; c++) {
              const unit = rowUnits[c];
              const t = cols === 1 ? 0.5 : c / (cols - 1);
              const wx = clamp(centerWx - colSpanW * 0.5 + t * colSpanW, -ROAD_HALF_W + 16, ROAD_HALF_W - 16);
              const bp = this.createEnemyBlueprint(unit.type, wx, rowZ, unit.hp, wave.marchSpeed);
              bp.phase = rIdx * 0.65;
              bp.inPhalanx = true;
              pending.push(bp);
            }
          });
        } else if (wave.pattern === 'spread') {
          const colSpanW = legacySpanToWorld(wave.colSpan || 290);
          for (let r = 0; r < wave.rows; r++) {
            const rowZ = wave.z + r * wave.rowSpacing * 1.15;
            for (let c = 0; c < wave.cols; c++) {
              const t = wave.cols === 1 ? 0.5 : c / (wave.cols - 1);
              const wx = clamp(-colSpanW * 0.5 + t * colSpanW, -ROAD_HALF_W + 18, ROAD_HALF_W - 18);
              pending.push(this.createEnemyBlueprint(wave.enemyType, wx, rowZ, wave.hp, wave.marchSpeed));
            }
          }
        }
      });

      pending.sort((a, b) => a.spawnZ - b.spawnZ);
      this.pendingEnemies = pending;
    }

    createEnemyBlueprint(type, wx, spawnZ, hp, marchSpeed) {
      const spec = ENEMY_SPECS[type] || ENEMY_SPECS.grunt;
      return {
        id: this.nextEnemyId++,
        type,
        wx,
        z: spawnZ,
        spawnZ,
        hp,
        maxHp: hp,
        marchSpeed,
        radius: spec.radius,
        worldSize: spec.worldSize,
        walkFps: spec.walkFps,
        contactCost: spec.contactCost,
        burstColor: spec.burstColor,
        hpBarColor: spec.hpBarColor,
        hitFlash: 0,
        frostTimer: 0,
        burnTimer: 0,
        burnDps: 0,
        burnTick: 0,
        phase: Math.random() * 4,
        animFrame: Math.random() * 4,
        dead: false
      };
    }

    // Keep external API compatible with main.js (accepts logical 0..450 X and maps to 3D worldX)
    setTargetX(logicalX) {
      if (!this.squad) return;
      const wx = ((logicalX - CENTER_X) / (ROAD_HALF_W * SQUAD_SCALE)) * ROAD_HALF_W;
      this.squad.targetWx = clamp(wx, -ROAD_HALF_W + 24, ROAD_HALF_W - 24);
    }

    moveTargetBy(dxLogical) {
      if (!this.squad) return;
      const dwx = dxLogical / SQUAD_SCALE;
      this.squad.targetWx = clamp(this.squad.targetWx + dwx, -ROAD_HALF_W + 24, ROAD_HALF_W - 24);
    }

    getTargetX() {
      if (!this.squad) return CENTER_X;
      return CENTER_X + this.squad.targetWx * SQUAD_SCALE;
    }

    getSquadPowerPercent() {
      if (!this.squad) return 100;
      const dmgMult = this.squad.damage / this.squad.baseDamage;
      const rateMult = this.squad.fireRate / this.squad.baseFireRate;
      const elemMult = 1 + (this.squad.frost + this.squad.fire + this.squad.lightning + this.squad.multishot) * 0.15;
      return Math.round(dmgMult * rateMult * elemMult * 100);
    }

    getActiveElements() {
      const sq = this.squad;
      if (!sq) return [];
      const list = [];
      if (sq.frost > 0) list.push('frost');
      if (sq.fire > 0) list.push('fire');
      if (sq.lightning > 0) list.push('lightning');
      return list;
    }

    getHudSnapshot() {
      const progress = clamp(this.distance / this.level.bossZ, 0, 1);
      const sq = this.squad;
      const traits = [];
      if (sq) {
        if (sq.frost > 0) traits.push({ key: 'frost', label: `冰霜 Lv${sq.frost}` });
        if (sq.fire > 0) traits.push({ key: 'fire', label: `烈焰 Lv${sq.fire}` });
        if (sq.lightning > 0) traits.push({ key: 'lightning', label: `雷电 Lv${sq.lightning}` });
        if (sq.multishot > 0) traits.push({ key: 'spread', label: `散射 Lv${sq.multishot}` });
      }
      return {
        state: this.state,
        count: sq ? sq.count : 0,
        pierce: sq ? sq.pierce : 1,
        powerPct: this.getSquadPowerPercent(),
        traits,
        progress,
        stageLabel: this.level.label,
        boss: this.boss ? {
          name: this.boss.name,
          hp: Math.max(0, Math.ceil(this.boss.hp)),
          maxHp: this.boss.maxHp
        } : null,
        bannerVisible: this.bannerTimer > 0,
        bannerText: this.bannerText
      };
    }

    step(dt) {
      const safeDt = Math.min(dt, 0.05);
      this.time += safeDt;

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - safeDt);
      }

      if (this.state === 'title') {
        this.distance += this.scrollSpeed * safeDt;
        this.updateSquad(safeDt, false);
        return;
      }

      if (this.state === 'victory_delay') {
        this.distance += 24 * safeDt;
        this.updateSquad(safeDt, false);
        this.updateParticles(safeDt);
        this.updateRings(safeDt);
        this.updateArcs(safeDt);
        this.updateFloaters(safeDt);
        this.endDelayTimer -= safeDt;
        if (this.endDelayTimer <= 0) {
          this.state = 'victory';
          if (this.callbacks.onFinish) {
            this.callbacks.onFinish(this.buildResultSummary(true));
          }
        }
        return;
      }

      if (this.state !== 'playing') {
        this.updateParticles(safeDt);
        this.updateRings(safeDt);
        this.updateArcs(safeDt);
        this.updateFloaters(safeDt);
        return;
      }

      this.runTime += safeDt;

      const targetSpeed = this.bossSpawned
        ? this.level.bossScrollSpeed
        : this.level.scrollSpeed * 1.06;
      this.scrollSpeed = lerp(this.scrollSpeed, targetSpeed, 1 - Math.exp(-4.5 * safeDt));

      this.distance += this.scrollSpeed * safeDt;

      if (this.bannerTimer > 0) {
        this.bannerTimer = Math.max(0, this.bannerTimer - safeDt);
      }

      this.updateSquad(safeDt, true);
      this.updateGates(safeDt);
      this.spawnPendingEnemies();
      this.checkStageEvents();
      this.updateBullets(safeDt);
      this.updateEnemies(safeDt);
      this.updateBoss(safeDt);
      this.updateParticles(safeDt);
      this.updateRings(safeDt);
      this.updateArcs(safeDt);
      this.updateFloaters(safeDt);
      this.updateMuzzleFlashes(safeDt);

      this.hudTimer += safeDt;
      if (this.hudTimer >= 0.05) {
        this.hudTimer = 0;
        if (this.callbacks.onHudUpdate) {
          this.callbacks.onHudUpdate(this.getHudSnapshot());
        }
      }
    }

    getCommittedSide() {
      const sq = this.squad;
      if (!sq) return 'left';
      if (sq.targetWx < -6) return 'left';
      if (sq.targetWx > 6) return 'right';
      if (sq.wx < -4) return 'left';
      if (sq.wx > 4) return 'right';
      return sq.lastSide || 'left';
    }

    findGateNearSquad() {
      for (let i = 0; i < this.gates.length; i++) {
        const g = this.gates[i];
        const rz = g.z - this.distance;
        if (rz >= -55 && rz <= 135) return g;
      }
      return null;
    }

    updateSquad(dt, allowFire) {
      const sq = this.squad;
      const prevWx = sq.wx;

      // Track player's latest intentional lane lean with hysteresis
      if (sq.targetWx < -6) sq.lastSide = 'left';
      else if (sq.targetWx > 6) sq.lastSide = 'right';

      // Physical center-divider pillar deflection when passing through a gate archway
      const nearGate = this.state === 'playing' ? this.findGateNearSquad() : null;
      let effectiveTargetWx = sq.targetWx;
      let lockedDoorSide = null;

      if (nearGate) {
        const rz = nearGate.z - this.distance;
        const minCenterClear = 36;
        if (nearGate.resolved) {
          // Once past the threshold, keep squad on its chosen side until clear of the center pillar
          lockedDoorSide = nearGate.chosenSide;
          if (rz >= -38) {
            if (lockedDoorSide === 'left' && effectiveTargetWx > -minCenterClear) {
              effectiveTargetWx = -minCenterClear;
            } else if (lockedDoorSide === 'right' && effectiveTargetWx < minCenterClear) {
              effectiveTargetWx = minCenterClear;
            }
          }
        } else if (rz <= 115 && rz >= -10) {
          // Before crossing: allow free Left<->Right switching, but deflect away from the dead-center pillar!
          lockedDoorSide = this.getCommittedSide();
          if (Math.abs(effectiveTargetWx) < minCenterClear) {
            effectiveTargetWx = lockedDoorSide === 'left' ? -minCenterClear : minCenterClear;
          }
          // When entering the doorway frame (rz <= 36), commit targetWx cleanly outside the center pillar
          if (rz <= 36 && Math.abs(sq.targetWx) < minCenterClear) {
            sq.targetWx = lockedDoorSide === 'left' ? -minCenterClear : minCenterClear;
          }
        }
      }

      sq.wx = lerp(sq.wx, effectiveTargetWx, 1 - Math.exp(-26 * dt));
      sq.vx = (sq.wx - prevWx) / Math.max(dt, 0.001);

      if (sq.badgePop > 0) sq.badgePop = Math.max(0, sq.badgePop - dt * 3.8);
      if (sq.hurtFlash > 0) sq.hurtFlash = Math.max(0, sq.hurtFlash - dt * 4.2);

      const total = sq.members.length;
      const slots = new Array(total);
      let maxLeft = 1;
      let maxRight = 1;
      for (let i = 0; i < total; i++) {
        const slot = this.computeSlotOffset(i, total);
        slots[i] = slot;
        if (slot.owx < 0 && -slot.owx > maxLeft) maxLeft = -slot.owx;
        if (slot.owx > 0 && slot.owx > maxRight) maxRight = slot.owx;
      }

      // Funnel all soldiers strictly inside ONE single doorway when passing a gate (never straddling both!)
      let leftWall = -ROAD_HALF_W + 18;
      let rightWall = ROAD_HALF_W - 18;
      if (nearGate && lockedDoorSide) {
        const rz = nearGate.z - this.distance;
        if (rz <= 115 && rz >= -48) {
          if (lockedDoorSide === 'left') {
            rightWall = -(CENTER_PILLAR_HALF_W + 8);
          } else {
            leftWall = CENTER_PILLAR_HALF_W + 8;
          }
        }
      }

      const availLeft = Math.max(8, sq.wx - leftWall);
      const availRight = Math.max(8, rightWall - sq.wx);
      const scaleLeft = Math.min(1, availLeft / maxLeft);
      const scaleRight = Math.min(1, availRight / maxRight);

      const runFps = this.state === 'title' ? 7.2 : clamp(this.scrollSpeed * 0.072, 7.5, 11.5);
      for (let i = 0; i < total; i++) {
        const m = sq.members[i];
        const slot = slots[i];
        const compressedOwx = slot.owx < 0 ? slot.owx * scaleLeft : slot.owx * scaleRight;
        m.owx = lerp(m.owx, compressedOwx, 1 - Math.exp(-16 * dt));
        m.oz = lerp(m.oz, slot.oz, 1 - Math.exp(-14 * dt));
        m.animFrame = (m.animFrame + runFps * dt) % 4;
        if (m.pop < 1) {
          m.pop = Math.min(1, m.pop + dt * 3.8);
        }
      }

      if (allowFire && sq.count > 0) {
        sq.fireCooldown -= dt;
        if (sq.fireCooldown <= 0) {
          sq.fireCooldown += 1 / sq.fireRate;
          if (sq.fireCooldown < 0) sq.fireCooldown = 0;
          this.fireSquadVolley();
        }
      }
    }

    fireSquadVolley() {
      const sq = this.squad;
      const count = sq.count;
      if (count <= 0) return;

      this.volleyCounter += 1;
      const activeElements = this.getActiveElements();
      const visualMembers = sq.members;

      const baseBolts = count <= 14
        ? count
        : Math.min(24, 14 + Math.floor((count - 14) * 0.35));

      const dmgPerBolt = (count * sq.damage) / baseBolts;

      const pickElement = (idx) => {
        if (activeElements.length === 0) return 'normal';
        return activeElements[(idx + this.volleyCounter) % activeElements.length];
      };

      if (baseBolts <= visualMembers.length) {
        const stride = visualMembers.length / baseBolts;
        for (let i = 0; i < baseBolts; i++) {
          const m = visualMembers[Math.floor(i * stride)];
          const bwx = clamp(sq.wx + m.owx - 6, -ROAD_HALF_W + 10, ROAD_HALF_W - 10);
          const brelZ = m.oz + 26;
          const elem = pickElement(i);
          this.spawnBullet(bwx, brelZ, 0, dmgPerBolt, sq.pierce, elem);
          if (this.muzzleFlashes.length < 32) {
            this.muzzleFlashes.push({ wx: bwx, wy: 26, relZ: brelZ, life: 0.055, maxLife: 0.055, element: elem, pierce: sq.pierce });
          }
        }
      } else {
        for (let i = 0; i < baseBolts; i++) {
          const t = baseBolts === 1 ? 0.5 : i / (baseBolts - 1);
          const spread = Math.min(125, 24 + count * 2.8);
          const bwx = clamp(sq.wx - spread * 0.5 + t * spread, -ROAD_HALF_W + 12, ROAD_HALF_W - 12);
          this.spawnBullet(bwx, 24, 0, dmgPerBolt, sq.pierce, pickElement(i));
        }
      }

      // Multishot / Fan Spread wing projectiles sweeping across 3D highway lanes
      if (sq.multishot > 0) {
        const pairs = Math.min(3, sq.multishot + 1);
        const wingDmg = dmgPerBolt * 0.72;
        for (let p = 1; p <= pairs; p++) {
          const vwx = 145 + p * 85;
          this.spawnBullet(clamp(sq.wx - 14, -ROAD_HALF_W + 12, ROAD_HALF_W - 12), 26, -vwx, wingDmg, sq.pierce, pickElement(p * 2));
          this.spawnBullet(clamp(sq.wx + 14, -ROAD_HALF_W + 12, ROAD_HALF_W - 12), 26, vwx, wingDmg, sq.pierce, pickElement(p * 2 + 1));
        }
      }

      const soundElem = activeElements.length > 0
        ? activeElements[this.volleyCounter % activeElements.length]
        : 'normal';
      this.audio.playShot(soundElem, sq.pierce);
    }

    spawnBullet(wx, relZ, vwx, damage, pierce, element) {
      const vz = element === 'lightning' ? 1280 : pierce > 1 ? 1220 : 1120;
      this.bullets.push({
        wx,
        wy: 24,
        relZ,
        vwx,
        vz,
        damage,
        pierce,
        pierceLeft: pierce,
        element,
        hits: 0,
        hitIds: new Set()
      });
    }

    updateGates(dt) {
      for (let i = 0; i < this.gates.length; i++) {
        const pair = this.gates[i];
        if (pair.flashTimer > 0) {
          pair.flashTimer = Math.max(0, pair.flashTimer - dt);
        }

        const relZ = pair.z - this.distance;
        if (!pair.resolved && relZ <= 12) {
          const side = this.squad.wx < 0 ? 'left' : this.squad.wx > 0 ? 'right' : this.getCommittedSide();
          this.resolveGate(pair, side);
        }
      }
    }

    resolveGate(pair, side) {
      pair.resolved = true;
      pair.chosenSide = side;
      pair.flashTimer = 0.28;

      const gate = pair[side];
      const other = pair[side === 'left' ? 'right' : 'left'];
      const sq = this.squad;
      const beforeCount = sq.count;
      let callout = gate.title;

      switch (gate.op) {
        case 'add_units':
          sq.count += gate.value;
          callout = `+${gate.value} 队员!`;
          break;
        case 'sub_units':
          sq.count = Math.max(this.difficulty === 'easy' ? 1 : 0, sq.count - gate.value);
          callout = `-${gate.value} 队员`;
          break;
        case 'mul_units':
          sq.count = Math.max(1, Math.round(sq.count * gate.value));
          callout = `队伍 ×${gate.value}!`;
          break;
        case 'div_units':
          sq.count = Math.max(1, Math.floor(sq.count / gate.value));
          callout = `队伍 ÷${gate.value}`;
          break;
        case 'add_pierce':
          sq.pierce += gate.value;
          callout = `穿透 +${gate.value}!`;
          break;
        case 'mul_rate':
          sq.fireRate = Number((sq.fireRate * gate.value).toFixed(2));
          callout = `射速 ×${gate.value}!`;
          break;
        case 'mul_damage':
          sq.damage = sq.damage * gate.value;
          callout = `火力 ×${gate.value}!`;
          break;
        case 'add_frost':
          sq.frost += gate.value;
          callout = sq.frost > 1 ? `极寒冰环 Lv${sq.frost}!` : '解锁 冰霜弹!';
          break;
        case 'add_fire':
          sq.fire += gate.value;
          callout = sq.fire > 1 ? `爆燃烈焰 Lv${sq.fire}!` : '解锁 烈焰弹!';
          break;
        case 'add_lightning':
          sq.lightning += gate.value;
          callout = sq.lightning > 1 ? `雷电强化 Lv${sq.lightning}!` : '解锁 连锁闪电!';
          break;
        case 'add_spread':
          sq.multishot += gate.value;
          callout = `扇形散射 Lv${sq.multishot}!`;
          break;
        case 'combo_lightning_dmg':
          sq.lightning += 1;
          sq.damage = sq.damage * gate.value;
          callout = '雷霆过载! 雷电+火力↑';
          break;
      }

      this.syncVisualMembers(false);
      sq.badgePop = 1;
      if (gate.theme === 'danger') {
        sq.hurtFlash = 1;
        this.triggerShake(0.22, 6);
      } else {
        this.triggerShake(0.14, 3);
      }

      this.runLog.choices.push({
        pairIndex: pair.index,
        side,
        title: gate.title,
        theme: gate.theme,
        otherTitle: other.title,
        beforeCount,
        afterCount: sq.count
      });

      const gateCenterWx = side === 'left' ? -ROAD_HALF_W * 0.5 : ROAD_HALF_W * 0.5;
      const theme = GATE_THEMES[gate.theme] || GATE_THEMES.squad;

      this.spawnBurst(gateCenterWx, 48, 22, theme.particle, 24, 240);
      this.spawnRing(gateCenterWx, 20, 74, theme.particle, 0.36);

      const calloutColors = {
        danger: '#fca5a5',
        frost: '#a5f3fc',
        fire: '#fdba74',
        lightning: '#ddd6fe',
        spread: '#6ee7b7',
        power: '#fde047',
        squad: '#7dd3fc'
      };
      this.pushFloater(
        clamp(sq.wx, -95, 95),
        138,
        18,
        callout,
        calloutColors[gate.theme] || '#7dd3fc',
        1.18,
        1.05
      );

      this.audio.playGate(gate.theme);

      if (this.callbacks.onHudUpdate) {
        this.callbacks.onHudUpdate(this.getHudSnapshot());
      }

      if (sq.count <= 0) {
        this.triggerDefeat();
      }
    }

    spawnPendingEnemies() {
      // Spawn well out at the 3D horizon so entire phalanx blocks emerge smoothly from horizon mist!
      while (this.pendingEnemies.length > 0 && this.pendingEnemies[0].spawnZ - this.distance <= MAX_VIEW_Z) {
        const bp = this.pendingEnemies.shift();
        bp.z = bp.spawnZ;
        this.enemies.push(bp);
      }
    }

    checkStageEvents() {
      if (!this.midWarningPlayed && this.level.midWarningZ && this.distance >= this.level.midWarningZ - 260) {
        this.midWarningPlayed = true;
        this.bannerText = this.level.midWarningText || '精英军团压境！';
        this.bannerTimer = 1.65;
        this.audio.playBossWarning();
        if (this.callbacks.onHudUpdate) {
          this.callbacks.onHudUpdate(this.getHudSnapshot());
        }
      }

      if (this.bossSpawned) return;

      if (this.distance >= this.level.bossZ - 520 && !this.bossWarningPlayed) {
        this.bossWarningPlayed = true;
        this.bannerText = '关底首领 · 铁甲巨兽压境！';
        this.bannerTimer = 1.85;
        this.audio.playBossWarning();
        if (this.callbacks.onHudUpdate) {
          this.callbacks.onHudUpdate(this.getHudSnapshot());
        }
      }

      if (this.distance >= this.level.bossZ) {
        this.bossSpawned = true;
        const cfg = this.level.boss;
        const startRelZ = 1480;
        this.boss = {
          id: this.nextEnemyId++,
          name: cfg.name,
          wx: 0,
          relZ: startRelZ,
          targetEnterZ: 820,
          entering: true,
          hp: cfg.hp,
          maxHp: cfg.hp,
          marchSpeed: cfg.marchSpeed,
          radius: cfg.radius,
          hitFlash: 0,
          frostTimer: 0,
          burnTimer: 0,
          burnDps: 0,
          burnTick: 0,
          contactTimer: 0,
          swayPhase: 0,
          animFrame: 0,
          reinforced: false,
          dead: false
        };

        cfg.escorts.forEach((esc) => {
          const ewx = clamp((esc.offsetX / LEGACY_HALF_SPAN) * ROAD_HALF_W, -ROAD_HALF_W + 18, ROAD_HALF_W - 18);
          const eRelZ = startRelZ - esc.offsetY * 1.45;
          const e = this.createEnemyBlueprint(esc.enemyType, ewx, this.distance + eRelZ, esc.hp, cfg.marchSpeed);
          e.z = this.distance + eRelZ;
          e.isBossEscort = true;
          e.inPhalanx = true;
          this.enemies.push(e);
        });

        if (this.callbacks.onHudUpdate) {
          this.callbacks.onHudUpdate(this.getHudSnapshot());
        }
      }
    }

    updateBullets(dt) {
      const bullets = this.bullets;
      const enemies = this.enemies;
      const boss = this.boss;

      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.wx += b.vwx * dt;
        b.relZ += b.vz * dt;

        if (b.relZ > MAX_BULLET_Z || b.wx < -ROAD_HALF_W - 18 || b.wx > ROAD_HALF_W + 18) {
          bullets.splice(i, 1);
          continue;
        }

        let removeBullet = false;

        for (let j = 0; j < enemies.length; j++) {
          const e = enemies[j];
          if (e.dead || b.hitIds.has(e.id)) continue;
          const eRelZ = e.z - this.distance;
          if (eRelZ < -10 || eRelZ > MAX_BULLET_Z) continue;
          const dx = b.wx - e.wx;
          const dz = (b.relZ - eRelZ) * 0.62;
          const hitR = e.radius + (b.pierce > 1 || b.element !== 'normal' ? 8 : 5);
          if (dx * dx + dz * dz <= hitR * hitR) {
            b.hitIds.add(e.id);
            b.hits += 1;
            b.pierceLeft -= 1;

            this.handleBulletHitEnemy(b, e, eRelZ, b.hits >= 2);

            if (b.pierceLeft <= 0) {
              removeBullet = true;
              break;
            }
          }
        }

        if (!removeBullet && boss && !boss.dead && !b.hitIds.has(boss.id)) {
          const dx = b.wx - boss.wx;
          const dz = (b.relZ - boss.relZ) * 0.58;
          const hitR = boss.radius + 10;
          if (dx * dx + dz * dz <= hitR * hitR) {
            b.hitIds.add(boss.id);
            this.handleBulletHitBoss(b, boss);
            removeBullet = true;
          }
        }

        if (removeBullet) {
          bullets.splice(i, 1);
        }
      }
    }

    handleBulletHitEnemy(bullet, enemy, eRelZ, isPierceFollowup) {
      const sq = this.squad;
      let dmg = bullet.damage;

      if (enemy.type === 'shield' && bullet.element === 'normal' && bullet.pierce <= 1) {
        dmg *= 0.72;
      }

      let triggeredMelt = false;
      if ((bullet.element === 'fire' && enemy.frostTimer > 0) || (bullet.element === 'frost' && enemy.burnTimer > 0)) {
        dmg *= 1.35;
        triggeredMelt = true;
        this.spawnRing(enemy.wx, eRelZ, 48, '#fde047', 0.24);
        if (Math.random() < 0.26) {
          this.pushFloater(enemy.wx, enemy.worldSize + 10, eRelZ, '冰火融爆!', '#fde047', 0.9, 0.62);
        }
      }

      if (bullet.element === 'frost') {
        enemy.frostTimer = 2.6 + sq.frost * 0.45;
        this.spawnBurst(enemy.wx, enemy.worldSize * 0.45, eRelZ, '#67e8f9', 4, 110);
        if (sq.frost >= 2 && Math.random() < 0.34) {
          const novaR = 68 + sq.frost * 12;
          this.spawnRing(enemy.wx, eRelZ, novaR, '#38bdf8', 0.32);
          this.applyAreaEffect(enemy.wx, eRelZ, novaR, dmg * 0.38, 'frost', enemy.id);
        }
      } else if (bullet.element === 'fire') {
        enemy.burnTimer = 2.4;
        enemy.burnDps = Math.max(enemy.burnDps, sq.damage * (0.45 + sq.fire * 0.25));
        const splashR = 52 + sq.fire * 16;
        if (Math.random() < 0.55 || triggeredMelt) {
          this.spawnRing(enemy.wx, eRelZ, splashR, '#fb923c', 0.25);
        }
        this.applyAreaEffect(enemy.wx, eRelZ, splashR, dmg * (0.42 + sq.fire * 0.1), 'fire', enemy.id);
      } else if (bullet.element === 'lightning') {
        const extraBounces = enemy.frostTimer > 0 ? 1 : 0;
        this.triggerChainLightning(enemy, eRelZ, dmg * 0.62, 2 + sq.lightning + extraBounces);
      }

      this.damageEnemy(enemy, dmg, isPierceFollowup, bullet.element);
    }

    handleBulletHitBoss(bullet, boss) {
      const sq = this.squad;
      const armorPierceBonus = bullet.pierce > 1 ? 1 + 0.32 * (bullet.pierce - 1) : 1;
      let dmg = bullet.damage * armorPierceBonus;

      if ((bullet.element === 'fire' && boss.frostTimer > 0) || (bullet.element === 'frost' && boss.burnTimer > 0)) {
        dmg *= 1.3;
        this.spawnRing(boss.wx + (Math.random() - 0.5) * 40, boss.relZ, 60, '#fde047', 0.24);
      }

      if (bullet.element === 'frost') {
        boss.frostTimer = 2.0;
      } else if (bullet.element === 'fire') {
        boss.burnTimer = 2.4;
        boss.burnDps = Math.max(boss.burnDps, sq.damage * (0.6 + sq.fire * 0.3));
        if (Math.random() < 0.35) {
          this.spawnRing(boss.wx + (Math.random() - 0.5) * 48, boss.relZ, 54 + sq.fire * 12, '#fb923c', 0.22);
        }
        this.applyAreaEffect(boss.wx, boss.relZ, 82, dmg * 0.35, 'fire', boss.id);
      } else if (bullet.element === 'lightning') {
        this.triggerChainLightning(boss, boss.relZ, dmg * 0.48, 2 + sq.lightning);
      }

      this.damageBoss(dmg, bullet.element, bullet.pierce > 1);
    }

    applyAreaEffect(cwx, cRelZ, radius, splashDmg, element, excludeId) {
      const r2 = radius * radius;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.dead || e.id === excludeId) continue;
        const eRelZ = e.z - this.distance;
        const dx = e.wx - cwx;
        const dz = (eRelZ - cRelZ) * 0.78;
        if (dx * dx + dz * dz <= r2) {
          if (element === 'frost') {
            e.frostTimer = Math.max(e.frostTimer, 2.2);
          } else if (element === 'fire') {
            e.burnTimer = Math.max(e.burnTimer, 1.8);
            e.burnDps = Math.max(e.burnDps, this.squad.damage * 0.4);
          }
          this.damageEnemy(e, splashDmg, false, element);
        }
      }
    }

    triggerChainLightning(originTarget, originRelZ, shockDmg, maxJumps) {
      let curWx = originTarget.wx;
      let curRelZ = originRelZ;
      let curWy = originTarget === this.boss ? 76 : (originTarget.worldSize || 50) * 0.52;
      const visited = new Set([originTarget.id]);
      const jumpRange2 = 148 * 148;
      let jumped = false;

      for (let step = 0; step < maxJumps; step++) {
        let best = null;
        let bestRelZ = 0;
        let bestDist2 = jumpRange2;

        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (e.dead || visited.has(e.id)) continue;
          const eRelZ = e.z - this.distance;
          if (eRelZ < 0 || eRelZ > MAX_BULLET_Z) continue;
          const dx = e.wx - curWx;
          const dz = (eRelZ - curRelZ) * 0.75;
          const d2 = dx * dx + dz * dz;
          if (d2 < bestDist2) {
            bestDist2 = d2;
            best = e;
            bestRelZ = eRelZ;
          }
        }

        if (!best && this.boss && !this.boss.dead && !visited.has(this.boss.id)) {
          const dx = this.boss.wx - curWx;
          const dz = (this.boss.relZ - curRelZ) * 0.75;
          if (dx * dx + dz * dz < jumpRange2 * 1.5) {
            best = this.boss;
            bestRelZ = this.boss.relZ;
          }
        }

        if (!best) break;
        visited.add(best.id);
        jumped = true;

        const nextWy = best === this.boss ? 76 : (best.worldSize || 50) * 0.52;
        if (this.arcs.length < MAX_ARCS) {
          this.arcs.push({
            wx1: curWx, wy1: curWy, relZ1: curRelZ,
            wx2: best.wx, wy2: nextWy, relZ2: bestRelZ,
            life: 0.16,
            maxLife: 0.16
          });
        }

        if (best === this.boss) {
          this.damageBoss(shockDmg, 'lightning', false);
        } else {
          this.damageEnemy(best, shockDmg, false, 'lightning');
        }
        curWx = best.wx;
        curWy = nextWy;
        curRelZ = bestRelZ;
      }

      if (jumped) {
        this.audio.playZap();
      }
    }

    damageEnemy(enemy, amount, isPierceFollowup, element) {
      if (enemy.dead) return;
      enemy.hp -= amount;
      enemy.hitFlash = 0.075;
      const eRelZ = enemy.z - this.distance;

      const sparkColor = element === 'frost'
        ? '#a5f3fc'
        : element === 'fire'
          ? '#fb923c'
          : element === 'lightning'
            ? '#ddd6fe'
            : isPierceFollowup ? '#fde047' : '#ffffff';

      if (Math.random() < 0.55) {
        this.spawnBurst(enemy.wx, enemy.worldSize * 0.45, eRelZ, sparkColor, 3, 120);
      }

      if (enemy.hp <= 0) {
        enemy.dead = true;
        this.runLog.kills += 1;

        const deathColor = enemy.frostTimer > 0 ? '#67e8f9' : enemy.burstColor;
        const burstCount = enemy.type === 'elite' ? 28 : enemy.type === 'swarmer' ? 7 : 12;
        this.spawnBurst(enemy.wx, enemy.worldSize * 0.45, eRelZ, deathColor, burstCount, enemy.type === 'elite' ? 250 : 175);
        this.audio.playHit(true);

        if (enemy.type === 'bomber') {
          this.triggerBomberExplosion(enemy, eRelZ);
        } else if (enemy.type === 'elite') {
          this.triggerShake(0.28, 7);
          this.spawnRing(enemy.wx, eRelZ, 110, '#f472b6', 0.42);
          this.pushFloater(enemy.wx, enemy.worldSize + 18, eRelZ, '精英击破!', '#f9a8d4', 1.25, 0.95);
        } else if (isPierceFollowup && Math.random() < 0.32) {
          this.pushFloater(enemy.wx, enemy.worldSize + 6, eRelZ, '穿透!', '#fde047', 0.84, 0.48);
        }
      } else {
        this.audio.playHit(false);
      }
    }

    triggerBomberExplosion(bomber, bRelZ) {
      const blastRadius = 104;
      const blastDmg = this.difficulty === 'easy' ? 72 : 88;
      this.spawnRing(bomber.wx, bRelZ, blastRadius, '#f97316', 0.36);
      this.spawnRing(bomber.wx, bRelZ, blastRadius * 0.58, '#fde047', 0.25);
      this.spawnBurst(bomber.wx, 28, bRelZ, '#fb923c', 18, 240);
      this.triggerShake(0.16, 4.5);
      this.audio.playExplosion();
      this.pushFloater(bomber.wx, bomber.worldSize + 14, bRelZ, '连环爆破!', '#fdba74', 1.0, 0.72);

      const r2 = blastRadius * blastRadius;
      for (let i = 0; i < this.enemies.length; i++) {
        const other = this.enemies[i];
        if (other.dead || other.id === bomber.id) continue;
        const oRelZ = other.z - this.distance;
        const dx = other.wx - bomber.wx;
        const dz = (oRelZ - bRelZ) * 0.78;
        if (dx * dx + dz * dz <= r2) {
          other.burnTimer = Math.max(other.burnTimer, 1.8);
          this.damageEnemy(other, blastDmg, false, 'fire');
        }
      }

      if (this.boss && !this.boss.dead) {
        const dx = this.boss.wx - bomber.wx;
        const dz = (this.boss.relZ - bRelZ) * 0.78;
        if (dx * dx + dz * dz <= (blastRadius + this.boss.radius) * (blastRadius + this.boss.radius)) {
          this.damageBoss(blastDmg * 1.4, 'fire', false);
        }
      }
    }

    damageBoss(amount, element, isPierce) {
      const boss = this.boss;
      if (!boss || boss.dead) return;
      boss.hp -= amount;
      boss.hitFlash = 0.065;

      if (Math.random() < 0.42) {
        const col = element === 'frost' ? '#67e8f9' : element === 'lightning' ? '#ddd6fe' : isPierce ? '#fde047' : '#fb923c';
        this.spawnBurst(
          boss.wx + (Math.random() - 0.5) * 56,
          65 + (Math.random() - 0.5) * 40,
          boss.relZ,
          col,
          4,
          165
        );
      }

      this.audio.playHit(false);

      const reinforce = this.level.boss.phaseReinforce;
      if (reinforce && !boss.reinforced && boss.hp > 0 && boss.hp / boss.maxHp <= reinforce.hpRatio) {
        boss.reinforced = true;
        this.pushFloater(0, 175, boss.relZ, '首领召唤军阵!', '#fca5a5', 1.18, 1.15);
        this.spawnRing(boss.wx, boss.relZ, 128, '#ef4444', 0.44);
        const rows = reinforce.rows || 2;
        const cols = reinforce.cols || 9;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const frac = cols === 1 ? 0.5 : c / (cols - 1);
            const rwx = -ROAD_HALF_W + 20 + frac * (ROAD_HALF_W * 2 - 40);
            const rRelZ = Math.max(140, boss.relZ - 65 - r * 48);
            const sw = this.createEnemyBlueprint(reinforce.enemyType, rwx, this.distance + rRelZ, reinforce.hp, 38);
            sw.z = this.distance + rRelZ;
            sw.phase = r * 0.65;
            sw.inPhalanx = true;
            sw.isBossEscort = true;
            this.enemies.push(sw);
          }
        }
      }

      if (boss.hp <= 0) {
        boss.hp = 0;
        boss.dead = true;
        this.runLog.kills += 1;
        this.triggerBossVictory();
      }
    }

    updateEnemies(dt) {
      const sq = this.squad;

      // Exact visual squad horizontal footprint in worldX for fair corridor-carving collision
      let squadMinWx = sq.wx - 15;
      let squadMaxWx = sq.wx + 15;
      for (let mIdx = 0; mIdx < sq.members.length; mIdx++) {
        const mx = sq.wx + sq.members[mIdx].owx;
        if (mx - 11 < squadMinWx) squadMinWx = mx - 11;
        if (mx + 11 > squadMaxWx) squadMaxWx = mx + 11;
      }

      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.dead) {
          this.enemies.splice(i, 1);
          continue;
        }

        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.frostTimer > 0) e.frostTimer = Math.max(0, e.frostTimer - dt);

        if (e.burnTimer > 0) {
          e.burnTimer = Math.max(0, e.burnTimer - dt);
          e.burnTick += dt;
          if (e.burnTick >= 0.24) {
            e.burnTick -= 0.24;
            this.damageEnemy(e, e.burnDps * 0.24, false, 'fire');
            if (e.dead) {
              this.enemies.splice(i, 1);
              continue;
            }
            const eRelZ = e.z - this.distance;
            if (Math.random() < 0.45 && this.particles.length < MAX_PARTICLES && eRelZ > 0) {
              this.particles.push({
                wx: e.wx + (Math.random() - 0.5) * 18,
                wy: e.worldSize * 0.45,
                relZ: eRelZ,
                vwx: (Math.random() - 0.5) * 24,
                vwy: 85 + Math.random() * 45,
                vrz: 0,
                size: 4.5 + Math.random() * 3,
                color: Math.random() < 0.5 ? '#fb923c' : '#fde047',
                life: 0.3,
                maxLife: 0.3,
                gravity: 40
              });
            }
          }
        }

        const slowMult = e.frostTimer > 0 ? 0.44 : 1.0;
        // Advance true 4-frame stride cycle synced to march speed (slows smoothly when frozen!)
        e.animFrame = (e.animFrame + (e.walkFps || 8.5) * slowMult * dt) % 4;

        if (e.isBossEscort && this.boss && this.boss.entering) {
          e.z -= 280 * dt * slowMult;
        } else if (e.isBossEscort) {
          const bossAdvance = this.level.boss.marchSpeed + (e.type === 'swarmer' ? 42 : 16);
          e.z -= bossAdvance * dt * slowMult;
        } else {
          // Enemies march forward toward player along world Z; chilled enemies slow relative to the approach too!
          if (e.frostTimer > 0) {
            // Pull back slightly relative to road scroll so frozen enemies visibly stall in place!
            e.z += (this.scrollSpeed * 0.48 - e.marchSpeed * 0.44) * dt;
          } else {
            e.z -= e.marchSpeed * dt;
          }
        }

        const relZ = e.z - this.distance;

        // Collision check right at the squad plane (relZ ≈ 0)
        const hitX = e.wx + e.radius >= squadMinWx && e.wx - e.radius <= squadMaxWx;
        if (relZ <= 24 && relZ >= -26 && hitX) {
          this.applySquadLoss(e.contactCost, e.wx, relZ);
          this.spawnBurst(e.wx, 24, Math.max(0, relZ), e.burstColor, 10, 165);
          this.enemies.splice(i, 1);
          if (sq.count <= 0) return;
          continue;
        }

        if (relZ < MIN_VIEW_Z) {
          this.enemies.splice(i, 1);
        }
      }
    }

    updateBoss(dt) {
      const boss = this.boss;
      if (!boss || boss.dead) return;

      if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);
      if (boss.frostTimer > 0) boss.frostTimer = Math.max(0, boss.frostTimer - dt);

      if (boss.burnTimer > 0) {
        boss.burnTimer = Math.max(0, boss.burnTimer - dt);
        boss.burnTick += dt;
        if (boss.burnTick >= 0.25) {
          boss.burnTick -= 0.25;
          this.damageBoss(boss.burnDps * 0.25, 'fire', false);
          if (boss.dead) return;
        }
      }

      const slowMult = boss.frostTimer > 0 ? 0.72 : 1.0;
      boss.swayPhase += dt * 1.35 * slowMult;
      boss.animFrame = (boss.animFrame + (boss.entering ? 7.6 : 5.6) * slowMult * dt) % 4;

      if (boss.entering) {
        boss.relZ -= 330 * dt;
        if (boss.relZ <= boss.targetEnterZ) {
          boss.relZ = boss.targetEnterZ;
          boss.entering = false;
        }
      } else {
        boss.relZ -= (this.scrollSpeed + boss.marchSpeed) * dt * slowMult;
        boss.wx = Math.sin(boss.swayPhase) * 44;
      }

      if (boss.relZ <= 58) {
        boss.relZ = 58;
        boss.contactTimer -= dt;
        if (boss.contactTimer <= 0) {
          boss.contactTimer = 0.34;
          this.applySquadLoss(2, this.squad.wx, 18);
        }
      }
    }

    applySquadLoss(amount, fxWx, fxRelZ) {
      const sq = this.squad;
      sq.count = Math.max(0, sq.count - amount);
      sq.hurtFlash = 1;
      sq.badgePop = 1;
      this.syncVisualMembers(false);
      this.triggerShake(0.18, 6);
      this.audio.playHurt();

      this.pushFloater(fxWx, 58, Math.max(0, fxRelZ), `-${amount}`, '#fca5a5', 1.05, 0.72);

      if (this.callbacks.onHudUpdate) {
        this.callbacks.onHudUpdate(this.getHudSnapshot());
      }

      if (sq.count <= 0) {
        this.triggerDefeat();
      }
    }

    triggerBossVictory() {
      this.state = 'victory_delay';
      this.endDelayTimer = 1.15;
      this.enemies = [];
      this.bullets = [];
      this.triggerShake(0.45, 11);
      this.audio.playExplosion();
      this.audio.playVictory();

      const bwx = this.boss ? this.boss.wx : 0;
      const bRelZ = this.boss ? this.boss.relZ : 320;
      this.spawnRing(bwx, bRelZ, 165, '#fde047', 0.58);
      this.spawnRing(bwx, bRelZ, 108, '#38bdf8', 0.44);
      this.spawnBurst(bwx, 85, bRelZ, '#fbbf24', 42, 320);
      this.spawnBurst(bwx, 70, bRelZ, '#f97316', 32, 260);
      this.spawnBurst(bwx, 60, bRelZ, '#38bdf8', 24, 270);

      this.pushFloater(0, 140, Math.max(180, bRelZ), '首领击破!', '#fde047', 1.5, 1.25);

      if (this.callbacks.onHudUpdate) {
        this.callbacks.onHudUpdate(this.getHudSnapshot());
      }
    }

    triggerDefeat() {
      this.state = 'defeat';
      this.bullets = [];
      this.audio.playDefeat();
      if (this.callbacks.onFinish) {
        this.callbacks.onFinish(this.buildResultSummary(false));
      }
    }

    buildResultSummary(victory) {
      return {
        victory,
        difficulty: this.difficulty,
        levelLabel: this.level.label,
        remainingSquad: this.squad.count,
        pierce: this.squad.pierce,
        powerPct: this.getSquadPowerPercent(),
        kills: this.runLog.kills,
        runTime: this.runTime,
        choices: this.runLog.choices.slice()
      };
    }

    triggerShake(duration, amp) {
      this.shakeTime = Math.max(this.shakeTime, duration);
      this.shakeAmp = Math.max(this.shakeAmp, amp);
    }

    spawnBurst(wx, wy, relZ, color, count, speed) {
      for (let i = 0; i < count; i++) {
        if (this.particles.length >= MAX_PARTICLES) break;
        const ang = Math.random() * Math.PI * 2;
        const spd = speed * (0.25 + Math.random() * 0.78);
        this.particles.push({
          wx,
          wy,
          relZ,
          vwx: Math.cos(ang) * spd,
          vwy: 70 + Math.random() * spd * 0.75,
          vrz: Math.sin(ang) * spd * 0.65,
          size: 3.5 + Math.random() * 4.5,
          color,
          life: 0.3 + Math.random() * 0.34,
          maxLife: 0.64,
          gravity: 460
        });
      }
    }

    spawnRing(wx, relZ, maxRadius, color, duration) {
      if (this.rings.length >= MAX_RINGS) this.rings.shift();
      this.rings.push({ wx, relZ, maxRadius, color, life: duration, maxLife: duration });
    }

    pushFloater(wx, wy, relZ, text, color, scale, life) {
      if (this.floaters.length >= MAX_FLOATERS) this.floaters.shift();
      this.floaters.push({ wx, wy, relZ, text, color, scale, life, maxLife: life });
    }

    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.wx += p.vwx * dt;
        p.wy += p.vwy * dt;
        p.relZ += p.vrz * dt - this.scrollSpeed * 0.35 * dt;
        p.vwy -= (p.gravity || 420) * dt;
        if (p.wy < 0) {
          p.wy = 0;
          p.vwy *= -0.35;
          p.vwx *= 0.7;
        }
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
    }

    updateRings(dt) {
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.relZ -= this.scrollSpeed * 0.4 * dt;
        r.life -= dt;
        if (r.life <= 0) this.rings.splice(i, 1);
      }
    }

    updateArcs(dt) {
      for (let i = this.arcs.length - 1; i >= 0; i--) {
        this.arcs[i].life -= dt;
        if (this.arcs[i].life <= 0) this.arcs.splice(i, 1);
      }
    }

    updateFloaters(dt) {
      for (let i = this.floaters.length - 1; i >= 0; i--) {
        const f = this.floaters[i];
        f.wy += 78 * dt;
        f.life -= dt;
        if (f.life <= 0) this.floaters.splice(i, 1);
      }
    }

    updateMuzzleFlashes(dt) {
      for (let i = this.muzzleFlashes.length - 1; i >= 0; i--) {
        this.muzzleFlashes[i].life -= dt;
        if (this.muzzleFlashes[i].life <= 0) this.muzzleFlashes.splice(i, 1);
      }
    }

    // ==================== TRUE 3D PERSPECTIVE RENDERING ====================
    render() {
      const ctx = this.ctx;
      ctx.save();

      if (this.shakeTime > 0) {
        const mag = this.shakeAmp * (this.shakeTime / 0.25);
        ctx.translate(
          (Math.random() - 0.5) * mag * 2,
          (Math.random() - 0.5) * mag * 2
        );
      }

      this.renderSkyAndHorizon(ctx);
      this.render3DBridge(ctx);
      this.render3DRings(ctx);
      this.render3DPainterScene(ctx);
      this.render3DArcs(ctx);
      this.render3DParticles(ctx);
      this.render3DFloaters(ctx);

      ctx.restore();
    }

    renderSkyAndHorizon(ctx) {
      // Sunlit sky dome receding to glowing horizon
      const skyGrad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 85);
      skyGrad.addColorStop(0, '#173b6e');
      skyGrad.addColorStop(0.45, '#3b82c4');
      skyGrad.addColorStop(0.84, '#9dd0f6');
      skyGrad.addColorStop(1, '#dcefff');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, LOGICAL_W, HORIZON_Y + 85);

      // Soft sun glow behind vanishing point
      const sunGrad = ctx.createRadialGradient(CENTER_X, HORIZON_Y + 26, 8, CENTER_X, HORIZON_Y + 26, 175);
      sunGrad.addColorStop(0, 'rgba(255, 251, 235, 0.72)');
      sunGrad.addColorStop(0.45, 'rgba(186, 230, 253, 0.28)');
      sunGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, LOGICAL_W, HORIZON_Y + 120);

      // Distant stylized mountain range & bridge skyline along horizon
      const horizonBase = HORIZON_Y + 95;
      ctx.fillStyle = 'rgba(71, 118, 172, 0.45)';
      ctx.beginPath();
      ctx.moveTo(0, horizonBase);
      ctx.lineTo(0, HORIZON_Y + 38);
      ctx.lineTo(62, HORIZON_Y + 12);
      ctx.lineTo(128, HORIZON_Y + 42);
      ctx.lineTo(186, HORIZON_Y + 26);
      ctx.lineTo(264, HORIZON_Y + 26);
      ctx.lineTo(324, HORIZON_Y + 42);
      ctx.lineTo(392, HORIZON_Y + 10);
      ctx.lineTo(LOGICAL_W, HORIZON_Y + 36);
      ctx.lineTo(LOGICAL_W, horizonBase);
      ctx.closePath();
      ctx.fill();

      // Sunlit ocean / canyon water plane below the elevated 3D highway bridge
      const seaGrad = ctx.createLinearGradient(0, HORIZON_Y + 88, 0, LOGICAL_H);
      seaGrad.addColorStop(0, '#5a9ad4');
      seaGrad.addColorStop(0.35, '#2f6ea8');
      seaGrad.addColorStop(1, '#1a4370');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, HORIZON_Y + 88, LOGICAL_W, LOGICAL_H - (HORIZON_Y + 88));

      // Perspective shimmering water bands moving toward camera
      const waterStep = 140;
      const waterStart = Math.floor(this.distance / waterStep) * waterStep;
      for (let wz = waterStart + MAX_VIEW_Z; wz >= waterStart; wz -= waterStep) {
        const rz = wz - this.distance;
        if (rz < 30 || rz > MAX_VIEW_Z) continue;
        const pL = project(-ROAD_HALF_W - 220, -45, rz);
        const pR = project(ROAD_HALF_W + 220, -45, rz);
        if (!pL || !pR) continue;
        const fog = clamp(1 - rz / MAX_VIEW_Z, 0, 1);
        ctx.fillStyle = `rgba(186, 230, 253, ${0.18 * fog})`;
        ctx.fillRect(0, pL.y, LOGICAL_W, Math.max(1.5, 4 * pL.scale));
      }
    }

    render3DBridge(ctx) {
      const segLen = 90;
      const startWorldZ = Math.floor((this.distance + MIN_VIEW_Z) / segLen) * segLen;
      const endWorldZ = this.distance + MAX_VIEW_Z;
      const wallThick = 14;
      const wallHeight = 20;

      // Render road strips back-to-front so near strips overlap cleanly
      for (let wz = Math.ceil(endWorldZ / segLen) * segLen; wz >= startWorldZ; wz -= segLen) {
        const zFar = wz - this.distance;
        const zNear = (wz - segLen) - this.distance;
        if (zFar < MIN_VIEW_Z || zNear > MAX_VIEW_Z) continue;

        const rzFar = Math.min(zFar, MAX_VIEW_Z);
        const rzNear = Math.max(zNear, MIN_VIEW_Z);
        if (rzFar <= rzNear) continue;

        const segIndex = Math.floor(wz / segLen);
        const isAlt = (segIndex & 1) === 0;

        const fL = project(-ROAD_HALF_W, 0, rzFar);
        const fR = project(ROAD_HALF_W, 0, rzFar);
        const nL = project(-ROAD_HALF_W, 0, rzNear);
        const nR = project(ROAD_HALF_W, 0, rzNear);
        if (!fL || !fR || !nL || !nR) continue;

        // 1. Bridge Under-Deck Outer Skirt (3D slab thickness!)
        const fOL = project(-ROAD_HALF_W - wallThick, -34, rzFar);
        const nOL = project(-ROAD_HALF_W - wallThick, -34, rzNear);
        const fOR = project(ROAD_HALF_W + wallThick, -34, rzFar);
        const nOR = project(ROAD_HALF_W + wallThick, -34, rzNear);
        const fTopOL = project(-ROAD_HALF_W - wallThick, wallHeight, rzFar);
        const nTopOL = project(-ROAD_HALF_W - wallThick, wallHeight, rzNear);
        const fTopOR = project(ROAD_HALF_W + wallThick, wallHeight, rzFar);
        const nTopOR = project(ROAD_HALF_W + wallThick, wallHeight, rzNear);

        ctx.fillStyle = isAlt ? '#334155' : '#283548';
        ctx.beginPath();
        ctx.moveTo(fTopOL.x, fTopOL.y);
        ctx.lineTo(nTopOL.x, nTopOL.y);
        ctx.lineTo(nOL.x, nOL.y);
        ctx.lineTo(fOL.x, fOL.y);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(fTopOR.x, fTopOR.y);
        ctx.lineTo(nTopOR.x, nTopOR.y);
        ctx.lineTo(nOR.x, nOR.y);
        ctx.lineTo(fOR.x, fOR.y);
        ctx.closePath();
        ctx.fill();

        // 2. Main Bright Tactical Asphalt Surface
        ctx.fillStyle = isAlt ? '#d7e0eb' : '#cbd6e4';
        ctx.beginPath();
        ctx.moveTo(fL.x, fL.y);
        ctx.lineTo(fR.x, fR.y);
        ctx.lineTo(nR.x, nR.y);
        ctx.lineTo(nL.x, nL.y);
        ctx.closePath();
        ctx.fill();

        // 3. Center Dashed Lane Divider (separates Left vs Right gates in crisp 3D!)
        if (isAlt) {
          const cfL = project(-3.8, 0.5, rzFar);
          const cfR = project(3.8, 0.5, rzFar);
          const cnL = project(-3.8, 0.5, rzNear);
          const cnR = project(3.8, 0.5, rzNear);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
          ctx.beginPath();
          ctx.moveTo(cfL.x, cfL.y);
          ctx.lineTo(cfR.x, cfR.y);
          ctx.lineTo(cnR.x, cnR.y);
          ctx.lineTo(cnL.x, cnL.y);
          ctx.closePath();
          ctx.fill();
        }

        // Edge road guide stripes
        const edgeW = 4;
        const drawRoadStripe = (wx0, wx1, col) => {
          const a = project(wx0, 0.4, rzFar);
          const b = project(wx1, 0.4, rzFar);
          const c = project(wx1, 0.4, rzNear);
          const d = project(wx0, 0.4, rzNear);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.lineTo(c.x, c.y);
          ctx.lineTo(d.x, d.y);
          ctx.closePath();
          ctx.fill();
        };
        drawRoadStripe(-ROAD_HALF_W + 7, -ROAD_HALF_W + 7 + edgeW, 'rgba(255, 255, 255, 0.65)');
        drawRoadStripe(ROAD_HALF_W - 7 - edgeW, ROAD_HALF_W - 7, 'rgba(255, 255, 255, 0.65)');

        // 4. 3D Extruded Concrete Side Curbs (Inner face + Top Bevel!)
        const fTopIL = project(-ROAD_HALF_W, wallHeight, rzFar);
        const nTopIL = project(-ROAD_HALF_W, wallHeight, rzNear);
        const fTopIR = project(ROAD_HALF_W, wallHeight, rzFar);
        const nTopIR = project(ROAD_HALF_W, wallHeight, rzNear);

        // Inner vertical faces
        ctx.fillStyle = isAlt ? '#64748b' : '#475569';
        ctx.beginPath();
        ctx.moveTo(fTopIL.x, fTopIL.y);
        ctx.lineTo(nTopIL.x, nTopIL.y);
        ctx.lineTo(nL.x, nL.y);
        ctx.lineTo(fL.x, fL.y);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(fTopIR.x, fTopIR.y);
        ctx.lineTo(nTopIR.x, nTopIR.y);
        ctx.lineTo(nR.x, nR.y);
        ctx.lineTo(fR.x, fR.y);
        ctx.closePath();
        ctx.fill();

        // Top curb bevels (alternating bright white / steel-navy high-speed blocks!)
        ctx.fillStyle = isAlt ? '#f8fafc' : '#334155';
        ctx.beginPath();
        ctx.moveTo(fTopOL.x, fTopOL.y);
        ctx.lineTo(fTopIL.x, fTopIL.y);
        ctx.lineTo(nTopIL.x, nTopIL.y);
        ctx.lineTo(nTopOL.x, nTopOL.y);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(fTopIR.x, fTopIR.y);
        ctx.lineTo(fTopOR.x, fTopOR.y);
        ctx.lineTo(nTopOR.x, nTopOR.y);
        ctx.lineTo(nTopIR.x, nTopIR.y);
        ctx.closePath();
        ctx.fill();

        // 5. Roadside 3D Speed Pylons / Light Posts rushing past every 4 segments!
        if (segIndex % 4 === 0 && rzFar > 10 && rzFar < MAX_VIEW_Z - 60) {
          this.renderBridgePylon(ctx, -ROAD_HALF_W - 10, rzFar);
          this.renderBridgePylon(ctx, ROAD_HALF_W + 10, rzFar);
        }
      }

      // Boss Arena Checkered 3D Finish Strip
      const bossLineRelZ = (this.level.bossZ - 260) - this.distance;
      if (bossLineRelZ > MIN_VIEW_Z && bossLineRelZ < MAX_VIEW_Z) {
        const cols = 12;
        const cellW = (ROAD_HALF_W * 2) / cols;
        for (let r = 0; r < 2; r++) {
          const z0 = bossLineRelZ + r * 26;
          const z1 = z0 + 26;
          for (let c = 0; c < cols; c++) {
            const x0 = -ROAD_HALF_W + c * cellW;
            const x1 = x0 + cellW;
            const p0 = project(x0, 1, z1);
            const p1 = project(x1, 1, z1);
            const p2 = project(x1, 1, z0);
            const p3 = project(x0, 1, z0);
            if (!p0 || !p1 || !p2 || !p3) continue;
            ctx.fillStyle = (r + c) % 2 === 0 ? '#1e293b' : '#f8fafc';
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.lineTo(p3.x, p3.y);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Soft Atmospheric Horizon Fog blending far bridge edge smoothly into the bright sky!
      const farPt = project(0, 0, MAX_VIEW_Z);
      if (farPt) {
        const fogGrad = ctx.createLinearGradient(0, farPt.y - 16, 0, farPt.y + 76);
        fogGrad.addColorStop(0, 'rgba(208, 233, 252, 0.92)');
        fogGrad.addColorStop(0.55, 'rgba(208, 233, 252, 0.34)');
        fogGrad.addColorStop(1, 'rgba(208, 233, 252, 0)');
        ctx.fillStyle = fogGrad;
        ctx.fillRect(0, farPt.y - 16, LOGICAL_W, 92);
      }

      // Subtle Aiming Lane Floor Guide leading from squad to nearest upcoming gate
      const nearestGate = this.findNearestUnresolvedGate();
      if (nearestGate && this.state === 'playing') {
        const gRelZ = nearestGate.z - this.distance;
        const isLeft = this.getCommittedSide() === 'left';
        const x0 = isLeft ? -ROAD_HALF_W + 10 : CENTER_PILLAR_HALF_W + 2;
        const x1 = isLeft ? -(CENTER_PILLAR_HALF_W + 2) : ROAD_HALF_W - 10;
        const a = project(x0, 1, Math.min(gRelZ, 900));
        const b = project(x1, 1, Math.min(gRelZ, 900));
        const c = project(x1, 1, 20);
        const d = project(x0, 1, 20);
        if (a && b && c && d) {
          const gTheme = GATE_THEMES[isLeft ? nearestGate.left.theme : nearestGate.right.theme] || GATE_THEMES.squad;
          ctx.save();
          ctx.globalAlpha = 0.14;
          ctx.fillStyle = gTheme.particle;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.lineTo(c.x, c.y);
          ctx.lineTo(d.x, d.y);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }

    renderBridgePylon(ctx, wx, relZ) {
      const base = project(wx, 18, relZ);
      const top = project(wx, 138, relZ);
      const arm = project(wx > 0 ? wx - 24 : wx + 24, 132, relZ);
      if (!base || !top || !arm) return;
      const w = Math.max(1.5, 5.5 * base.scale);

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.lineTo(top.x, top.y);
      ctx.lineTo(arm.x, arm.y);
      ctx.stroke();

      // Tiny cyan highway lamp glow
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(arm.x, arm.y, Math.max(1.5, 3.6 * base.scale), 0, Math.PI * 2);
      ctx.fill();
    }

    render3DRings(ctx) {
      for (let i = 0; i < this.rings.length; i++) {
        const r = this.rings[i];
        if (r.relZ < MIN_VIEW_Z || r.relZ > MAX_VIEW_Z) continue;
        const p = project(r.wx, 1.5, r.relZ);
        if (!p) continue;
        const t = 1 - r.life / r.maxLife;
        const rx = (12 + t * r.maxRadius) * p.scale;
        const ry = rx * 0.36; // Perspective-flattened ring lying right on the 3D asphalt!
        const alpha = clamp(1 - t, 0, 1);

        ctx.save();
        ctx.globalAlpha = alpha * 0.78;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = Math.max(1.5, 4.5 * p.scale * (1 - t * 0.6));
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.2;
        ctx.fillStyle = r.color;
        ctx.fill();
        ctx.restore();
      }
    }

    findNearestUnresolvedGate() {
      let nearest = null;
      let minZ = Infinity;
      for (let i = 0; i < this.gates.length; i++) {
        const g = this.gates[i];
        if (g.resolved) continue;
        const rz = g.z - this.distance;
        if (rz > 0 && rz < MAX_VIEW_Z && rz < minZ) {
          minZ = rz;
          nearest = g;
        }
      }
      return nearest;
    }

    // Unified Painter's-Algorithm 3D Render Queue (sorted strictly far -> near by relZ!)
    render3DPainterScene(ctx) {
      const items = [];
      const nearestGate = this.findNearestUnresolvedGate();

      // 1. 3D Upright Standing Gates
      for (let i = 0; i < this.gates.length; i++) {
        const g = this.gates[i];
        const relZ = g.z - this.distance;
        if (relZ < MIN_VIEW_Z || relZ > MAX_VIEW_Z) continue;
        items.push({ kind: 'gate', relZ, data: g, isNearest: g === nearestGate });
      }

      // 2. Enemies
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.dead) continue;
        const relZ = e.z - this.distance;
        if (relZ < MIN_VIEW_Z || relZ > MAX_VIEW_Z) continue;
        items.push({ kind: 'enemy', relZ, data: e });
      }

      // 3. Boss
      if (this.boss && !this.boss.dead && this.boss.relZ < MAX_VIEW_Z && this.boss.relZ > MIN_VIEW_Z) {
        items.push({ kind: 'boss', relZ: this.boss.relZ, data: this.boss });
      }

      // 4. 3D Perspective Bullets
      for (let i = 0; i < this.bullets.length; i++) {
        const b = this.bullets[i];
        if (b.relZ < -30 || b.relZ > MAX_VIEW_Z) continue;
        items.push({ kind: 'bullet', relZ: b.relZ, data: b });
      }

      // 5. Squad Aura + Soldiers (each soldier sorted by its exact 3D oz!)
      if (this.squad && this.squad.count > 0) {
        items.push({ kind: 'squad_aura', relZ: 28 });
        const sq = this.squad;
        for (let i = 0; i < sq.members.length; i++) {
          const m = sq.members[i];
          items.push({ kind: 'soldier', relZ: m.oz, data: m });
        }
      }

      // 6. Muzzle flashes
      for (let i = 0; i < this.muzzleFlashes.length; i++) {
        const mf = this.muzzleFlashes[i];
        items.push({ kind: 'muzzle', relZ: mf.relZ, data: mf });
      }

      // Sort strictly far-to-near (largest relZ first)
      items.sort((a, b) => b.relZ - a.relZ);

      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        switch (it.kind) {
          case 'gate':
            this.draw3DGate(ctx, it.data, it.relZ, it.isNearest);
            break;
          case 'enemy':
            this.draw3DEnemy(ctx, it.data, it.relZ);
            break;
          case 'boss':
            this.draw3DBoss(ctx, it.data);
            break;
          case 'bullet':
            this.draw3DBullet(ctx, it.data);
            break;
          case 'squad_aura':
            this.draw3DSquadAura(ctx);
            break;
          case 'soldier':
            this.draw3DSoldier(ctx, it.data);
            break;
          case 'squad_badge':
            this.draw3DSquadBadge(ctx);
            break;
          case 'muzzle':
            this.draw3DMuzzle(ctx, it.data);
            break;
        }
      }

      // Always draw squad count badge crisp on top of the entire platoon
      if (this.squad && this.squad.count > 0) {
        this.draw3DSquadBadge(ctx);
      }
    }

    draw3DGate(ctx, pair, relZ, isNearest) {
      const pBaseL = project(-ROAD_HALF_W + 4, 0, relZ);
      const pBaseCL = project(-CENTER_PILLAR_HALF_W, 0, relZ);
      const pBaseC = project(0, 0, relZ);
      const pBaseCR = project(CENTER_PILLAR_HALF_W, 0, relZ);
      const pBaseR = project(ROAD_HALF_W - 4, 0, relZ);
      const pTopL = project(-ROAD_HALF_W + 4, GATE_WORLD_H, relZ);
      const pTopCL = project(-CENTER_PILLAR_HALF_W, GATE_WORLD_H, relZ);
      const pTopC = project(0, GATE_WORLD_H, relZ);
      const pTopCR = project(CENTER_PILLAR_HALF_W, GATE_WORLD_H, relZ);
      const pTopR = project(ROAD_HALF_W - 4, GATE_WORLD_H, relZ);
      if (!pBaseL || !pBaseCL || !pBaseC || !pBaseCR || !pBaseR || !pTopL || !pTopCL || !pTopC || !pTopCR || !pTopR) return;

      const scale = pBaseC.scale;
      const fogAlpha = clamp(1 - Math.max(0, relZ - 1200) / 700, 0.15, 1);
      const aimedSide = this.getCommittedSide();

      ctx.save();
      ctx.globalAlpha = fogAlpha;

      // Ground contact shadow strip beneath upright portal
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.fillRect(pBaseL.x, pBaseL.y - 3 * scale, pBaseR.x - pBaseL.x, Math.max(2, 7 * scale));

      const drawPortalHalf = (gate, x0, x1, yTop, yBot, isAimed, wasChosen) => {
        const theme = GATE_THEMES[gate.theme] || GATE_THEMES.squad;
        const w = x1 - x0;
        const h = yBot - yTop;
        if (w < 6 || h < 6) return;

        ctx.save();
        if (pair.resolved) {
          if (wasChosen) {
            // Chosen doorway bursts bright and shatters open!
            if (pair.flashTimer <= 0) {
              ctx.restore();
              return;
            }
            ctx.globalAlpha = fogAlpha * Math.min(1, pair.flashTimer * 3.4);
          } else {
            // Unchosen doorway stays visibly standing as a darkened LOCKED shutter!
            ctx.globalAlpha = fogAlpha * 0.88;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
            ctx.fillRect(x0, yTop, w, h);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
            ctx.lineWidth = Math.max(1.5, 2.5 * scale);
            ctx.strokeRect(x0 + 1, yTop + 1, w - 2, h - 2);
            // Crossed shutter bars showing this gate was NOT taken
            ctx.strokeStyle = 'rgba(100, 116, 139, 0.42)';
            ctx.beginPath();
            ctx.moveTo(x0 + 4, yTop + 4);
            ctx.lineTo(x1 - 4, yBot - 4);
            ctx.moveTo(x1 - 4, yTop + 4);
            ctx.lineTo(x0 + 4, yBot - 4);
            ctx.stroke();

            if (w > 34) {
              const lockPx = clamp(Math.round(18 * scale), 10, 22);
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.font = `800 ${lockPx}px "PingFang SC", "HarmonyOS Sans SC", system-ui, sans-serif`;
              ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
              ctx.fillText('未选择', (x0 + x1) * 0.5, yTop + h * 0.48, w - 8);
            }
            ctx.restore();
            return;
          }
        } else if (isNearest && !isAimed) {
          // Slightly dim the non-aimed lane on the nearest gate to emphasize the committed choice
          ctx.globalAlpha = fogAlpha * 0.76;
        }

        // Translucent lower energy glass doorway (monsters visibly emerge through it!)
        const glassGrad = ctx.createLinearGradient(x0, yTop, x0, yBot);
        glassGrad.addColorStop(0, theme.glassTop);
        glassGrad.addColorStop(1, theme.glassBot);
        ctx.fillStyle = glassGrad;
        ctx.fillRect(x0, yTop, w, h);

        // Crisp elevated top holographic header band (sits above monster heads!)
        const headerH = h * 0.56;
        const headGrad = ctx.createLinearGradient(x0, yTop, x0, yTop + headerH);
        headGrad.addColorStop(0, theme.headerTop);
        headGrad.addColorStop(1, theme.headerBot);
        ctx.fillStyle = headGrad;
        ctx.fillRect(x0, yTop, w, headerH);

        // Animated elemental inner glint
        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, yTop, w, h);
        ctx.clip();
        if (gate.theme === 'frost') {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
          for (let k = 0; k < 4; k++) {
            const fx = x0 + ((k + 0.5) / 4) * w;
            const fy = yTop + ((this.time * 36 + k * 23) % Math.max(12, h));
            const r = Math.max(1.5, 4 * scale);
            ctx.beginPath();
            ctx.moveTo(fx, fy - r);
            ctx.lineTo(fx + r * 0.8, fy);
            ctx.lineTo(fx, fy + r);
            ctx.lineTo(fx - r * 0.8, fy);
            ctx.closePath();
            ctx.fill();
          }
        } else if (gate.theme === 'fire') {
          ctx.fillStyle = 'rgba(254, 240, 138, 0.34)';
          for (let k = 0; k < 4; k++) {
            const fx = x0 + ((k + 0.5) / 4) * w;
            const fy = yBot - ((this.time * 48 + k * 21) % Math.max(12, h));
            ctx.beginPath();
            ctx.arc(fx, fy, Math.max(1.5, 3.8 * scale), 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (gate.theme === 'lightning') {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
          ctx.lineWidth = Math.max(1, 2.2 * scale);
          const lx = x0 + w * 0.14;
          const rx = x1 - w * 0.14;
          [lx, rx].forEach((bx, idx) => {
            const jit = Math.sin(this.time * 24 + idx * 3) * 4 * scale;
            ctx.beginPath();
            ctx.moveTo(bx, yTop + 4);
            ctx.lineTo(bx + jit, yTop + h * 0.45);
            ctx.lineTo(bx - jit, yBot - 4);
            ctx.stroke();
          });
        }
        ctx.restore();

        // Top & floor glowing laser rails
        ctx.fillStyle = theme.rail;
        ctx.fillRect(x0, yTop, w, Math.max(2, 4.5 * scale));
        ctx.fillRect(x0, yBot - Math.max(1.5, 3.5 * scale), w, Math.max(1.5, 3.5 * scale));

        // Bright aiming highlight frame on nearest gate
        if (isAimed && !pair.resolved) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(2, 3.5 * scale);
          ctx.strokeRect(x0 + 1, yTop + 1, w - 2, h - 2);
        }

        // Flash burst when triggered
        if (pair.resolved && wasChosen && pair.flashTimer > 0) {
          ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.88, pair.flashTimer * 2.2)})`;
          ctx.fillRect(x0, yTop, w, h);
        }

        // Perspective-scaled crisp Gate Title & Subtitle on upper arch band
        if (w > 26) {
          const titlePx = clamp(Math.round(31 * scale), 10, 34);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `900 ${titlePx}px "PingFang SC", "HarmonyOS Sans SC", system-ui, sans-serif`;
          ctx.lineWidth = Math.max(2, 5 * scale);
          ctx.strokeStyle = theme.textStroke;
          ctx.strokeText(gate.title, (x0 + x1) * 0.5, yTop + headerH * 0.44, w - 8);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(gate.title, (x0 + x1) * 0.5, yTop + headerH * 0.44, w - 8);

          if (w > 54) {
            const subPx = clamp(Math.round(13.5 * scale), 9, 15);
            ctx.font = `700 ${subPx}px "PingFang SC", "HarmonyOS Sans SC", system-ui, sans-serif`;
            const pillW = Math.min(w - 10, 146 * scale);
            const pillH = Math.max(12, 21 * scale);
            const pillY = yTop + headerH * 0.78 - pillH * 0.5;
            drawRoundedRect(ctx, (x0 + x1 - pillW) * 0.5, pillY, pillW, pillH, pillH * 0.45);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.fillText(gate.subtitle, (x0 + x1) * 0.5, pillY + pillH * 0.52, pillW - 6);
          }
        }

        ctx.restore();
      };

      const gap = Math.max(1.5, 3 * scale);
      drawPortalHalf(pair.left, pBaseL.x + gap, pBaseCL.x - gap * 0.5, pTopL.y, pBaseL.y, isNearest && aimedSide === 'left', pair.chosenSide === 'left');
      drawPortalHalf(pair.right, pBaseCR.x + gap * 0.5, pBaseR.x - gap, pTopR.y, pBaseR.y, isNearest && aimedSide === 'right', pair.chosenSide === 'right');

      // Outer Steel Arch Pillars (Left & Right)
      const pillarW = Math.max(2.5, 8.5 * scale);
      const drawPillar = (px, topY, botY) => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(px - pillarW * 0.5, topY - 3 * scale, pillarW, botY - topY + 4 * scale);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(px - pillarW * 0.25, topY - 2 * scale, pillarW * 0.35, botY - topY + 2 * scale);
      };
      drawPillar(pBaseL.x, pTopL.y, pBaseL.y);
      drawPillar(pBaseR.x, pTopR.y, pBaseR.y);

      // Thick 3D Solid Center Divider Pillar with Yellow-Black Hazard Stripes (physically blocks straddling!)
      const cX0 = pBaseCL.x;
      const cW = Math.max(5, pBaseCR.x - pBaseCL.x);
      const cTopY = pTopC.y - 3 * scale;
      const cH = pBaseC.y - cTopY + 3 * scale;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cX0, cTopY, cW, cH);

      // Caution yellow hazard bands along lower center divider barrier
      ctx.save();
      ctx.beginPath();
      ctx.rect(cX0 + 1, cTopY + cH * 0.38, Math.max(1, cW - 2), cH * 0.6);
      ctx.clip();
      ctx.fillStyle = '#facc15';
      const stripeH = Math.max(4, 14 * scale);
      for (let sy = cTopY + cH * 0.35; sy < cTopY + cH + stripeH; sy += stripeH * 2) {
        ctx.fillRect(cX0, sy, cW, stripeH);
      }
      ctx.restore();

      // Metallic highlight bevel on center pillar
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(cX0 + 1, cTopY, Math.max(1, cW * 0.22), cH);

      // Top dark titanium arch beam
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(pBaseL.x - pillarW * 0.5, pTopL.y - Math.max(2.5, 6 * scale), pBaseR.x - pBaseL.x + pillarW, Math.max(2.5, 6 * scale));

      ctx.restore();
    }

    draw3DEnemy(ctx, e, relZ) {
      // Grounded walkers keep feet planted on the 3D road (NO pogo-stick hopping); flying winged elite hovers smoothly
      const hoverWorldY = e.type === 'elite'
        ? 14 + Math.sin(this.time * 5.5 + e.phase) * 5.5
        : 0;
      const foot = project(e.wx, 0, relZ);
      const body = project(e.wx, hoverWorldY, relZ);
      if (!foot || !body) return;

      const size = e.worldSize * body.scale;
      if (size < 4) return;
      const fogAlpha = clamp(1 - Math.max(0, relZ - 1250) / 620, 0.2, 1);

      ctx.save();
      ctx.globalAlpha = fogAlpha;

      // Grounded contact shadow subtly breathes with stride
      const shadowPulse = 1 + Math.sin(e.animFrame * Math.PI * 0.5) * 0.05;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
      ctx.beginPath();
      ctx.ellipse(foot.x, foot.y, size * 0.34 * shadowPulse, size * 0.12 * shadowPulse, 0, 0, Math.PI * 2);
      ctx.fill();

      if (e.type === 'elite') {
        ctx.strokeStyle = 'rgba(217, 70, 239, 0.65)';
        ctx.lineWidth = Math.max(1.5, 3 * foot.scale);
        ctx.beginPath();
        ctx.ellipse(foot.x, foot.y, size * 0.45, size * 0.16, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.type === 'bomber') {
        const pulse = 0.2 + Math.sin(this.time * 11 + e.phase) * 0.1;
        ctx.fillStyle = `rgba(249, 115, 22, ${pulse})`;
        ctx.beginPath();
        ctx.arc(body.x, body.y - size * 0.44, size * 0.48, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw animated 4-frame 3D billboard anchored cleanly at the feet!
      const drawX = body.x - size * 0.5;
      const drawY = body.y - size * 0.94;
      const drawn = this.assets.drawFrame(ctx, e.type, e.animFrame, drawX, drawY, size, size, 'normal');
      if (drawn) {
        if (e.frostTimer > 0) {
          ctx.save();
          ctx.globalAlpha = fogAlpha * 0.46;
          this.assets.drawFrame(ctx, e.type, e.animFrame, drawX, drawY, size, size, 'frost');
          ctx.restore();
        } else if (e.burnTimer > 0) {
          ctx.save();
          ctx.globalAlpha = fogAlpha * (0.28 + Math.sin(this.time * 18) * 0.1);
          this.assets.drawFrame(ctx, e.type, e.animFrame, drawX, drawY, size, size, 'burn');
          ctx.restore();
        }

        if (e.hitFlash > 0) {
          ctx.save();
          ctx.globalAlpha = fogAlpha * 0.72;
          this.assets.drawFrame(ctx, e.type, e.animFrame, drawX, drawY, size, size, 'flash');
          ctx.restore();
        }
      } else {
        ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.burstColor;
        ctx.beginPath();
        ctx.arc(body.x, body.y - size * 0.45, size * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ice crystal glint on chilled monsters
      if (e.frostTimer > 0 && size > 18) {
        ctx.fillStyle = '#a5f3fc';
        ctx.beginPath();
        ctx.moveTo(body.x - size * 0.34, drawY + size * 0.42);
        ctx.lineTo(body.x - size * 0.24, drawY + size * 0.30);
        ctx.lineTo(body.x - size * 0.20, drawY + size * 0.48);
        ctx.closePath();
        ctx.fill();
      }

      // Crisp perspective HP Bar above head
      const alwaysBar = e.type === 'elite' || e.type === 'heavy' || e.type === 'shield';
      if ((alwaysBar || e.hp < e.maxHp) && size > 16) {
        const barW = Math.max(16, (e.type === 'elite' ? 88 : alwaysBar ? 48 : 34) * body.scale);
        const barH = Math.max(2.5, (e.type === 'elite' ? 7.5 : 4.8) * body.scale);
        const bx = body.x - barW * 0.5;
        const by = drawY - barH - 3;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
        ctx.fillStyle = e.frostTimer > 0 ? '#38bdf8' : e.hpBarColor;
        ctx.fillRect(bx, by, barW * clamp(e.hp / e.maxHp, 0, 1), barH);
      }

      ctx.restore();
    }

    draw3DBoss(ctx, boss) {
      const foot = project(boss.wx, 0, boss.relZ);
      if (!foot) return;

      const size = 216 * foot.scale;
      const shadowPulse = 1 + Math.sin(boss.animFrame * Math.PI * 0.5) * 0.05;

      // Grounded heavy titan shadow + command ring
      ctx.fillStyle = 'rgba(15, 23, 42, 0.40)';
      ctx.beginPath();
      ctx.ellipse(foot.x, foot.y, size * 0.43 * shadowPulse, size * 0.14 * shadowPulse, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = boss.frostTimer > 0 ? 'rgba(56, 189, 248, 0.72)' : 'rgba(239, 68, 68, 0.62)';
      ctx.lineWidth = Math.max(2, 4 * foot.scale);
      ctx.beginPath();
      ctx.ellipse(foot.x, foot.y, size * 0.49, size * 0.17, 0, 0, Math.PI * 2);
      ctx.stroke();

      const drawX = foot.x - size * 0.5;
      const drawY = foot.y - size * 0.94;
      const drawn = this.assets.drawFrame(ctx, 'boss', boss.animFrame, drawX, drawY, size, size, 'normal');
      if (drawn) {
        if (boss.frostTimer > 0) {
          ctx.save();
          ctx.globalAlpha = 0.36;
          this.assets.drawFrame(ctx, 'boss', boss.animFrame, drawX, drawY, size, size, 'frost');
          ctx.restore();
        }
        if (boss.hitFlash > 0) {
          ctx.save();
          ctx.globalAlpha = 0.65;
          this.assets.drawFrame(ctx, 'boss', boss.animFrame, drawX, drawY, size, size, 'flash');
          ctx.restore();
        }
      } else {
        ctx.fillStyle = boss.hitFlash > 0 ? '#ffffff' : '#b91c1c';
        ctx.beginPath();
        ctx.arc(foot.x, foot.y - size * 0.45, size * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    draw3DBullet(ctx, b) {
      const tailLenZ = b.pierce >= 3 ? 86 : b.pierce === 2 ? 68 : b.element !== 'normal' ? 60 : 44;
      const head = project(b.wx, b.wy, b.relZ);
      const tail = project(b.wx - b.vwx * (tailLenZ / b.vz), b.wy, Math.max(-60, b.relZ - tailLenZ));
      if (!head || !tail) return;

      const s = head.scale;
      ctx.save();
      ctx.lineCap = 'round';

      if (b.element === 'frost') {
        const g = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
        g.addColorStop(0, '#ecfeff');
        g.addColorStop(0.4, '#22d3ee');
        g.addColorStop(1, 'rgba(6, 182, 212, 0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = Math.max(2, 8.5 * s);
        ctx.beginPath();
        ctx.moveTo(head.x, head.y);
        ctx.lineTo(tail.x, tail.y);
        ctx.stroke();

        // Sparkling icy diamond head
        const r = Math.max(2, 5.2 * s);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(head.x, head.y - r);
        ctx.lineTo(head.x + r * 0.7, head.y);
        ctx.lineTo(head.x, head.y + r);
        ctx.lineTo(head.x - r * 0.7, head.y);
        ctx.closePath();
        ctx.fill();
      } else if (b.element === 'fire') {
        const g = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
        g.addColorStop(0, '#fef08a');
        g.addColorStop(0.45, '#f97316');
        g.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = Math.max(2.2, 9.5 * s);
        ctx.beginPath();
        ctx.moveTo(head.x, head.y);
        ctx.lineTo(tail.x, tail.y);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(head.x, head.y, Math.max(1.8, 3.8 * s), 0, Math.PI * 2);
        ctx.fill();
      } else if (b.element === 'lightning') {
        const mx = (head.x + tail.x) * 0.5 + (Math.random() - 0.5) * 8 * s;
        const my = (head.y + tail.y) * 0.5;
        ctx.strokeStyle = '#8b5cf6';
        ctx.lineWidth = Math.max(2, 7.5 * s);
        ctx.beginPath();
        ctx.moveTo(head.x, head.y);
        ctx.lineTo(mx, my);
        ctx.lineTo(tail.x, tail.y);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, 2.8 * s);
        ctx.stroke();
      } else if (b.pierce >= 2) {
        const g = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
        g.addColorStop(0, '#fef08a');
        g.addColorStop(0.5, '#f59e0b');
        g.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = Math.max(2, (b.pierce >= 3 ? 9.5 : 7.5) * s);
        ctx.beginPath();
        ctx.moveTo(head.x, head.y);
        ctx.lineTo(tail.x, tail.y);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, 3 * s);
        ctx.beginPath();
        ctx.moveTo(head.x, head.y);
        ctx.lineTo((head.x + tail.x) * 0.5, (head.y + tail.y) * 0.5);
        ctx.stroke();
      } else {
        const g = ctx.createLinearGradient(head.x, head.y, tail.x, tail.y);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.35, '#38bdf8');
        g.addColorStop(1, 'rgba(2, 132, 199, 0.15)');
        ctx.strokeStyle = g;
        ctx.lineWidth = Math.max(1.8, 6.2 * s);
        ctx.beginPath();
        ctx.moveTo(head.x, head.y);
        ctx.lineTo(tail.x, tail.y);
        ctx.stroke();
      }

      ctx.restore();
    }

    draw3DSquadAura(ctx) {
      const sq = this.squad;
      let minWx = sq.wx;
      let maxWx = sq.wx;
      for (let i = 0; i < sq.members.length; i++) {
        const mx = sq.wx + sq.members[i].owx;
        if (mx < minWx) minWx = mx;
        if (mx > maxWx) maxWx = mx;
      }
      const auraCx = (minWx + maxWx) * 0.5;
      const p = project(auraCx, 1, 0);
      if (!p) return;
      const rx = Math.min(ROAD_HALF_W * 0.94, (maxWx - minWx) * 0.5 + 24) * p.scale;
      const ry = rx * 0.34;

      ctx.save();
      ctx.fillStyle = sq.hurtFlash > 0
        ? `rgba(239, 68, 68, ${0.24 + sq.hurtFlash * 0.25})`
        : sq.fire > 0 && sq.frost > 0
          ? 'rgba(251, 191, 36, 0.22)'
          : sq.fire > 0
            ? 'rgba(249, 115, 22, 0.22)'
            : sq.frost > 0
              ? 'rgba(34, 211, 238, 0.24)'
              : sq.lightning > 0
                ? 'rgba(168, 85, 247, 0.22)'
                : 'rgba(56, 189, 248, 0.22)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    draw3DSoldier(ctx, m) {
      const sq = this.squad;
      const wx = sq.wx + m.owx;
      const relZ = m.oz;
      // Feet stay planted firmly on the 3D asphalt while the 4-frame sculpted running cycle strides forward!
      const foot = project(wx, 0, relZ);
      if (!foot) return;

      const baseWorldSize = sq.count > 24 ? 44 : 50;
      const popScale = m.pop < 1 ? backOut(m.pop) : 1;
      const size = baseWorldSize * foot.scale * popScale;
      const tilt = clamp(sq.vx * 0.00055, -0.16, 0.16);

      // Grounded contact shadow right under running boots
      ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
      ctx.beginPath();
      ctx.ellipse(foot.x, foot.y, size * 0.27, size * 0.095, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(foot.x, foot.y);
      ctx.rotate(tilt);
      const drawn = this.assets.drawFrame(ctx, 'soldier', m.animFrame, -size * 0.5, -size * 0.94, size, size, 'normal');
      if (!drawn) {
        ctx.fillStyle = '#2563eb';
        ctx.beginPath();
        ctx.arc(0, -size * 0.45, size * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    draw3DSquadBadge(ctx) {
      // Draw squad count badge cleanly right below the nearest soldier row
      const sq = this.squad;
      let backOz = -38;
      for (let i = 0; i < sq.members.length; i++) {
        if (sq.members[i].oz < backOz) backOz = sq.members[i].oz;
      }
      const p = project(sq.wx, 0, Math.max(-72, backOz - 16));
      if (!p) return;
      const popScale = 1 + sq.badgePop * 0.24;
      const badgeX = clamp(p.x, 48, LOGICAL_W - 48);
      const badgeY = clamp(p.y + 10, 680, LOGICAL_H - 22);

      ctx.save();
      ctx.translate(badgeX, badgeY);
      ctx.scale(popScale, popScale);

      const label = `${sq.count} 人`;
      ctx.font = '800 16px "PingFang SC", "HarmonyOS Sans SC", system-ui, sans-serif';
      const w = Math.max(60, ctx.measureText(label).width + 22);
      const h = 28;
      drawRoundedRect(ctx, -w * 0.5, -h * 0.5, w, h, 14);
      ctx.fillStyle = sq.hurtFlash > 0 ? '#dc2626' : '#1d4ed8';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 1);
      ctx.restore();
    }

    draw3DMuzzle(ctx, m) {
      const p = project(m.wx, m.wy, m.relZ);
      if (!p) return;
      const a = m.life / m.maxLife;
      let fill = `rgba(186, 230, 253, ${a})`;
      if (m.element === 'frost') fill = `rgba(165, 243, 252, ${a})`;
      else if (m.element === 'fire') fill = `rgba(253, 186, 116, ${a})`;
      else if (m.element === 'lightning') fill = `rgba(221, 214, 254, ${a})`;
      else if (m.pierce > 1) fill = `rgba(254, 240, 138, ${a})`;
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (4 + a * 3) * p.scale, 0, Math.PI * 2);
      ctx.fill();
    }

    render3DArcs(ctx) {
      for (let i = 0; i < this.arcs.length; i++) {
        const a = this.arcs[i];
        const p1 = project(a.wx1, a.wy1, a.relZ1);
        const p2 = project(a.wx2, a.wy2, a.relZ2);
        if (!p1 || !p2) continue;
        const alpha = clamp(a.life / a.maxLife, 0, 1);
        const s = (p1.scale + p2.scale) * 0.5;
        const mx1 = lerp(p1.x, p2.x, 0.33) + (Math.random() - 0.5) * 20 * s;
        const my1 = lerp(p1.y, p2.y, 0.33) + (Math.random() - 0.5) * 18 * s;
        const mx2 = lerp(p1.x, p2.x, 0.67) + (Math.random() - 0.5) * 20 * s;
        const my2 = lerp(p1.y, p2.y, 0.67) + (Math.random() - 0.5) * 18 * s;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = Math.max(2, 6 * s);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(mx1, my1);
        ctx.lineTo(mx2, my2);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        ctx.strokeStyle = '#f5f3ff';
        ctx.lineWidth = Math.max(1, 2.4 * s);
        ctx.stroke();
        ctx.restore();
      }
    }

    render3DParticles(ctx) {
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        if (pt.relZ < MIN_VIEW_Z || pt.relZ > MAX_VIEW_Z) continue;
        const p = project(pt.wx, pt.wy, pt.relZ);
        if (!p) continue;
        ctx.save();
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.2, pt.size * 0.55 * p.scale), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    render3DFloaters(ctx) {
      for (let i = 0; i < this.floaters.length; i++) {
        const f = this.floaters[i];
        const p = project(f.wx, f.wy, Math.max(0, f.relZ));
        if (!p) continue;
        const alpha = clamp(f.life / (f.maxLife * 0.45), 0, 1);
        const fontPx = clamp(Math.round(21 * f.scale * Math.min(1.15, p.scale * 1.15)), 12, 32);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `900 ${fontPx}px "PingFang SC", "HarmonyOS Sans SC", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.88)';
        const fx = clamp(p.x, 66, LOGICAL_W - 66);
        const fy = clamp(p.y, 110, LOGICAL_H - 40);
        ctx.strokeText(f.text, fx, fy);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, fx, fy);
        ctx.restore();
      }
    }
  }

  MathGateGame.LOGICAL_W = LOGICAL_W;
  MathGateGame.LOGICAL_H = LOGICAL_H;
  global.MathGateGame = MathGateGame;
})(window);
