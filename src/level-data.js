(function (global) {
  'use strict';

  /**
   * Level 1: Relentless Marching Phalanx & Mid-Horde Embedded Gates Edition.
   * - Enemies march in tight shoulder-to-shoulder ranks (phalanx blocks) with
   *   synchronized march speed so rows stay razor-straight and menacing.
   * - Gates are embedded directly inside monster formations at organic, irregular
   *   intervals so players fight through front ranks to claim the gate they want.
   */

  function makeRow(count, type, hp) {
    const units = [];
    for (let i = 0; i < count; i++) units.push({ type, hp });
    return units;
  }

  function makePatternRow(types, hpTable) {
    return types.map((t) => ({ type: t, hp: hpTable[t] || 20 }));
  }

  const LEVELS = {
    easy: {
      id: 'level-1-phalanx-easy',
      label: '第 1 关 · 怪潮压境',
      note: '成排严密军团压境，8 组元素与数学门直接穿插在怪群中，边杀开血路边选门！',
      scrollSpeed: 136,
      bossScrollSpeed: 42,
      bossZ: 9150,
      midWarningZ: 4050,
      midWarningText: '暗影先锋军团压境！',
      startSquad: {
        count: 6,
        damage: 14,
        fireRate: 3.0,
        pierce: 1
      },
      // Irregular gate positions embedded right inside active marching formations!
      gatePairs: [
        {
          // Embedded RIGHT BETWEEN Wave 1 front 3 bug ranks and back 2 grunt ranks!
          id: 'g1',
          z: 740,
          left: { op: 'add_units', value: 8, title: '+8 人', subtitle: '拓宽火力破墙', theme: 'squad' },
          right: { op: 'add_frost', value: 1, title: '冰霜弹', subtitle: '冰冻减速军团', theme: 'frost' }
        },
        {
          // Embedded in the heart of Wave 2 Split Siege (bugs+bombers left vs shields+heavies right)
          id: 'g2',
          z: 1780,
          left: { op: 'add_fire', value: 1, title: '烈焰弹', subtitle: '爆燃溅射整排', theme: 'fire' },
          right: { op: 'add_pierce', value: 1, title: '穿透 +1', subtitle: '贯穿纵列重盾', theme: 'power' }
        },
        {
          // Quick double-gate surge: Gate 3 embedded mid-wall in Wave 3 mega phalanx
          id: 'g3',
          z: 2940,
          left: { op: 'mul_units', value: 2, title: '×2 人', subtitle: '队伍规模翻倍', theme: 'squad' },
          right: { op: 'add_lightning', value: 1, title: '连锁闪电', subtitle: '电弧横扫整排', theme: 'lightning' }
        },
        {
          // Irregular quick follow-up Gate 4 right behind the heavy core of Wave 3!
          id: 'g4',
          z: 3560,
          left: { op: 'add_spread', value: 1, title: '扇形散射', subtitle: '全宽弹幕清排', theme: 'spread' },
          right: { op: 'add_units', value: 12, title: '+12 人', subtitle: '强力扩编迎战', theme: 'squad' }
        },
        {
          // Embedded directly behind the mid-stage Winged Elite inside its marching legion
          id: 'g5',
          z: 4900,
          left: { op: 'add_frost', value: 1, title: '极寒冰环', subtitle: '冰环冻结整列', theme: 'frost' },
          right: { op: 'add_fire', value: 1, title: '爆燃烈焰', subtitle: '超大烈焰溅射', theme: 'fire' }
        },
        {
          // Embedded in the middle of the massive Wave 5 twin-wall crush (dodge left red hazard!)
          id: 'g6',
          z: 6460,
          left: { op: 'sub_units', value: 4, title: '-4 人', subtitle: '避开红色陷阱', theme: 'danger' },
          right: { op: 'mul_rate', value: 1.5, title: '射速 ×1.5', subtitle: '狂暴倾泻弹幕', theme: 'power' }
        },
        {
          // Embedded inside Wave 6 final gauntlet
          id: 'g7',
          z: 7920,
          left: { op: 'combo_lightning_dmg', value: 1.35, title: '雷霆过载', subtitle: '雷电强化 + 火力↑', theme: 'lightning' },
          right: { op: 'mul_units', value: 2, title: '×2 人', subtitle: '终极扩军决战', theme: 'squad' }
        },
        {
          // Clutch pre-boss gate embedded inside the Boss Vanguard Wall!
          id: 'g8',
          z: 8960,
          left: { op: 'add_pierce', value: 1, title: '穿透 +1', subtitle: '破盾直击首领', theme: 'power' },
          right: { op: 'mul_damage', value: 1.4, title: '火力 ×1.4', subtitle: '决战爆发增益', theme: 'power' }
        }
      ],
      waves: [
        // ===== WAVE 1 (z = 520..960) with Gate 1 embedded at z = 740 =====
        {
          id: 'w1-front-wall',
          pattern: 'phalanx',
          z: 520,
          colSpan: 320,
          rowSpacing: 40,
          marchSpeed: 18,
          rows: [
            makeRow(8, 'swarmer', 13),
            makeRow(8, 'swarmer', 13),
            makeRow(8, 'swarmer', 14)
          ]
        },
        {
          id: 'w1-rear-wall',
          pattern: 'phalanx',
          z: 820,
          colSpan: 316,
          rowSpacing: 44,
          marchSpeed: 18,
          rows: [
            makeRow(8, 'grunt', 20),
            makeRow(8, 'grunt', 20)
          ]
        },

        // ===== WAVE 2 Split Siege (z = 1480..2160) with Gate 2 embedded at z = 1780 =====
        // Left lane guarded by dense bug+bomber block; Right lane guarded by Shields+Heavies!
        {
          id: 'w2-left-block',
          pattern: 'phalanx',
          z: 1480,
          centerX: 132,
          colSpan: 138,
          rowSpacing: 42,
          marchSpeed: 18,
          rows: [
            makeRow(4, 'swarmer', 15),
            makePatternRow(['swarmer', 'bomber', 'bomber', 'swarmer'], { swarmer: 15, bomber: 28 }),
            makeRow(4, 'grunt', 22),
            makeRow(4, 'swarmer', 15)
          ]
        },
        {
          id: 'w2-right-block',
          pattern: 'phalanx',
          z: 1500,
          centerX: 318,
          colSpan: 136,
          rowSpacing: 48,
          marchSpeed: 16,
          rows: [
            makeRow(3, 'shield', 58),
            makeRow(3, 'heavy', 50),
            makeRow(4, 'grunt', 22)
          ]
        },
        // Full-width tight phalanx pressing right behind Gate 2
        {
          id: 'w2-post-gate-wall',
          pattern: 'phalanx',
          z: 1870,
          colSpan: 322,
          rowSpacing: 42,
          marchSpeed: 18,
          rows: [
            makePatternRow(['shield', 'grunt', 'grunt', 'shield', 'grunt', 'grunt', 'shield'], { shield: 62, grunt: 22 }),
            makePatternRow(['swarmer', 'swarmer', 'bomber', 'swarmer', 'swarmer', 'bomber', 'swarmer', 'swarmer'], { swarmer: 16, bomber: 30 }),
            makeRow(8, 'grunt', 24)
          ]
        },

        // ===== WAVE 3 Mega Double-Gate Surge (z = 2620..3740) with Gate 3 (2940) & Gate 4 (3560) =====
        {
          id: 'w3-vanguard',
          pattern: 'phalanx',
          z: 2620,
          colSpan: 326,
          rowSpacing: 38,
          marchSpeed: 22,
          rows: [
            makeRow(9, 'swarmer', 16),
            makeRow(9, 'swarmer', 16),
            makePatternRow(['swarmer', 'bomber', 'swarmer', 'swarmer', 'bomber', 'swarmer', 'swarmer', 'bomber', 'swarmer'], { swarmer: 16, bomber: 32 }),
            makeRow(9, 'swarmer', 18)
          ]
        },
        {
          id: 'w3-core-wall',
          pattern: 'phalanx',
          z: 3030,
          colSpan: 322,
          rowSpacing: 44,
          marchSpeed: 20,
          rows: [
            makeRow(6, 'shield', 68),
            makeRow(8, 'grunt', 26),
            makePatternRow(['grunt', 'bomber', 'grunt', 'heavy', 'heavy', 'grunt', 'bomber', 'grunt'], { grunt: 26, bomber: 34, heavy: 58 }),
            makeRow(8, 'grunt', 26),
            makeRow(9, 'swarmer', 18)
          ]
        },
        {
          id: 'w3-tail-press',
          pattern: 'phalanx',
          z: 3640,
          colSpan: 326,
          rowSpacing: 38,
          marchSpeed: 22,
          rows: [
            makeRow(9, 'swarmer', 18),
            makeRow(8, 'grunt', 26)
          ]
        },

        // ===== WAVE 4 Mid-Stage Winged Elite Legion (z = 4260..5320) with Gate 5 embedded at z = 4900 =====
        {
          id: 'w4-elite-front',
          pattern: 'phalanx',
          z: 4260,
          colSpan: 318,
          rowSpacing: 46,
          marchSpeed: 18,
          rows: [
            makeRow(6, 'shield', 74),
            makePatternRow(['heavy', 'grunt', 'bomber', 'grunt', 'bomber', 'grunt', 'heavy'], { heavy: 64, grunt: 28, bomber: 36 })
          ]
        },
        {
          id: 'w4-elite-boss',
          pattern: 'phalanx',
          z: 4460,
          colSpan: 240,
          rowSpacing: 60,
          marchSpeed: 18,
          rows: [
            makePatternRow(['heavy', 'elite', 'heavy'], { heavy: 72, elite: 480 })
          ]
        },
        {
          id: 'w4-elite-retinue',
          pattern: 'phalanx',
          z: 4600,
          colSpan: 326,
          rowSpacing: 38,
          marchSpeed: 18,
          rows: [
            makeRow(9, 'swarmer', 20),
            makeRow(9, 'swarmer', 20),
            makePatternRow(['grunt', 'grunt', 'bomber', 'grunt', 'grunt', 'bomber', 'grunt', 'grunt'], { grunt: 28, bomber: 36 })
          ]
        },
        // Post-Gate 5 heavy wall so Lv2 Frost/Fire upgrade explodes right on impact!
        {
          id: 'w4-post-gate',
          pattern: 'phalanx',
          z: 4980,
          colSpan: 322,
          rowSpacing: 44,
          marchSpeed: 20,
          rows: [
            makeRow(7, 'shield', 78),
            makeRow(8, 'grunt', 30),
            makePatternRow(['heavy', 'bomber', 'heavy', 'bomber', 'heavy', 'bomber', 'heavy'], { heavy: 68, bomber: 38 }),
            makeRow(9, 'swarmer', 20)
          ]
        },

        // ===== WAVE 5 Twin-Wall Mega Crush (z = 5920..7020) with Gate 6 (-4 vs Rate×1.5) at z = 6460 =====
        {
          id: 'w5-crush-front',
          pattern: 'phalanx',
          z: 5920,
          colSpan: 328,
          rowSpacing: 38,
          marchSpeed: 22,
          rows: [
            makeRow(9, 'swarmer', 22),
            makeRow(9, 'swarmer', 22),
            makePatternRow(['grunt', 'bomber', 'grunt', 'bomber', 'grunt', 'bomber', 'grunt', 'bomber'], { grunt: 32, bomber: 40 }),
            makeRow(8, 'grunt', 32),
            makeRow(9, 'swarmer', 22)
          ]
        },
        {
          id: 'w5-crush-rear',
          pattern: 'phalanx',
          z: 6550,
          colSpan: 324,
          rowSpacing: 44,
          marchSpeed: 20,
          rows: [
            makeRow(7, 'shield', 84),
            makeRow(7, 'heavy', 76),
            makePatternRow(['swarmer', 'bomber', 'swarmer', 'swarmer', 'bomber', 'swarmer', 'swarmer', 'bomber', 'swarmer'], { swarmer: 22, bomber: 40 }),
            makeRow(9, 'swarmer', 22)
          ]
        },

        // ===== WAVE 6 Final Gauntlet (z = 7540..8620) with Gate 7 embedded at z = 7920 =====
        {
          id: 'w6-gauntlet-front',
          pattern: 'phalanx',
          z: 7540,
          colSpan: 328,
          rowSpacing: 38,
          marchSpeed: 24,
          rows: [
            makeRow(9, 'swarmer', 24),
            makeRow(9, 'swarmer', 24),
            makePatternRow(['shield', 'bomber', 'grunt', 'bomber', 'grunt', 'bomber', 'shield'], { shield: 90, bomber: 42, grunt: 34 }),
            makeRow(9, 'swarmer', 24)
          ]
        },
        {
          id: 'w6-gauntlet-rear',
          pattern: 'phalanx',
          z: 8020,
          colSpan: 320,
          rowSpacing: 46,
          marchSpeed: 20,
          rows: [
            makeRow(7, 'shield', 92),
            makePatternRow(['heavy', 'grunt', 'elite', 'grunt', 'heavy'], { heavy: 84, grunt: 36, elite: 560 }),
            makePatternRow(['swarmer', 'bomber', 'swarmer', 'swarmer', 'bomber', 'swarmer', 'swarmer', 'bomber', 'swarmer'], { swarmer: 24, bomber: 42 }),
            makeRow(8, 'grunt', 36)
          ]
        },

        // ===== Boss Vanguard Wall (z = 8820..9080) surrounding Clutch Gate 8 at z = 8960 =====
        {
          id: 'w7-boss-vanguard',
          pattern: 'phalanx',
          z: 8820,
          colSpan: 324,
          rowSpacing: 42,
          marchSpeed: 20,
          rows: [
            makeRow(8, 'swarmer', 24),
            makePatternRow(['shield', 'bomber', 'shield', 'bomber', 'shield', 'bomber', 'shield'], { shield: 90, bomber: 42 })
          ]
        }
      ],
      boss: {
        name: '铁甲巨兽 · 军团统帅',
        hp: 5400,
        marchSpeed: 26,
        radius: 58,
        escorts: [
          // Tight 2-row locked boss escort wall right in front of the Boss!
          { offsetX: -140, offsetY: 98, enemyType: 'shield', hp: 90 },
          { offsetX: -84, offsetY: 98, enemyType: 'bomber', hp: 42 },
          { offsetX: -28, offsetY: 98, enemyType: 'shield', hp: 90 },
          { offsetX: 28, offsetY: 98, enemyType: 'shield', hp: 90 },
          { offsetX: 84, offsetY: 98, enemyType: 'bomber', hp: 42 },
          { offsetX: 140, offsetY: 98, enemyType: 'shield', hp: 90 },
          { offsetX: -144, offsetY: 138, enemyType: 'swarmer', hp: 24 },
          { offsetX: -108, offsetY: 138, enemyType: 'swarmer', hp: 24 },
          { offsetX: -72, offsetY: 138, enemyType: 'swarmer', hp: 24 },
          { offsetX: -36, offsetY: 138, enemyType: 'swarmer', hp: 24 },
          { offsetX: 0, offsetY: 138, enemyType: 'swarmer', hp: 24 },
          { offsetX: 36, offsetY: 138, enemyType: 'swarmer', hp: 24 },
          { offsetX: 72, offsetY: 138, enemyType: 'swarmer', hp: 24 },
          { offsetX: 108, offsetY: 138, enemyType: 'swarmer', hp: 24 },
          { offsetX: 144, offsetY: 138, enemyType: 'swarmer', hp: 24 }
        ],
        phaseReinforce: {
          hpRatio: 0.55,
          rows: 2,
          cols: 9,
          enemyType: 'swarmer',
          hp: 24
        }
      }
    },

    challenge: {
      id: 'level-1-phalanx-challenge',
      label: '第 1 关 · 铁壁狂潮',
      note: '进阶铁壁版：高血量满编重甲军阵、除法红门与双暗影精英，极致压迫感！',
      scrollSpeed: 142,
      bossScrollSpeed: 46,
      bossZ: 9250,
      midWarningZ: 4050,
      midWarningText: '双暗影精英铁壁压境！',
      startSquad: {
        count: 5,
        damage: 12.5,
        fireRate: 2.8,
        pierce: 1
      },
      gatePairs: [
        {
          id: 'g1',
          z: 740,
          left: { op: 'add_units', value: 6, title: '+6 人', subtitle: '扩编撕开防线', theme: 'squad' },
          right: { op: 'add_frost', value: 1, title: '冰霜弹', subtitle: '迟滞满编军阵', theme: 'frost' }
        },
        {
          id: 'g2',
          z: 1790,
          left: { op: 'add_fire', value: 1, title: '烈焰弹', subtitle: '爆燃炸穿整排', theme: 'fire' },
          right: { op: 'add_pierce', value: 1, title: '穿透 +1', subtitle: '洞穿护盾方阵', theme: 'power' }
        },
        {
          id: 'g3',
          z: 2960,
          left: { op: 'mul_units', value: 2, title: '×2 人', subtitle: '队伍规模翻倍', theme: 'squad' },
          right: { op: 'add_lightning', value: 1, title: '连锁闪电', subtitle: '高压电弧清排', theme: 'lightning' }
        },
        {
          id: 'g4',
          z: 3580,
          left: { op: 'add_spread', value: 1, title: '扇形散射', subtitle: '广角弹幕压制', theme: 'spread' },
          right: { op: 'add_units', value: 10, title: '+10 人', subtitle: '增援稳住阵线', theme: 'squad' }
        },
        {
          id: 'g5',
          z: 4920,
          left: { op: 'add_frost', value: 1, title: '极寒冰环', subtitle: '范围冻结控场', theme: 'frost' },
          right: { op: 'add_fire', value: 1, title: '爆燃烈焰', subtitle: '超大烈焰溅射', theme: 'fire' }
        },
        {
          id: 'g6',
          z: 6500,
          left: { op: 'div_units', value: 2, title: '÷2 人', subtitle: '危险！人数减半', theme: 'danger' },
          right: { op: 'mul_rate', value: 1.55, title: '射速 ×1.5', subtitle: '极限射速倾泻', theme: 'power' }
        },
        {
          id: 'g7',
          z: 7980,
          left: { op: 'combo_lightning_dmg', value: 1.45, title: '雷霆过载', subtitle: '雷电强化 + 火力↑', theme: 'lightning' },
          right: { op: 'mul_units', value: 2, title: '×2 人', subtitle: '终局翻倍冲阵', theme: 'squad' }
        },
        {
          id: 'g8',
          z: 9040,
          left: { op: 'add_pierce', value: 1, title: '穿透 +1', subtitle: '穿盾直伤首领', theme: 'power' },
          right: { op: 'mul_damage', value: 1.45, title: '火力 ×1.4', subtitle: '决战爆发增益', theme: 'power' }
        }
      ],
      waves: [
        {
          id: 'cw1-front',
          pattern: 'phalanx',
          z: 520,
          colSpan: 322,
          rowSpacing: 38,
          marchSpeed: 24,
          rows: [
            makeRow(9, 'swarmer', 20),
            makeRow(9, 'swarmer', 20),
            makeRow(9, 'swarmer', 22)
          ]
        },
        {
          id: 'cw1-rear',
          pattern: 'phalanx',
          z: 820,
          colSpan: 320,
          rowSpacing: 42,
          marchSpeed: 24,
          rows: [
            makeRow(8, 'grunt', 32),
            makeRow(8, 'grunt', 32)
          ]
        },
        {
          id: 'cw2-left',
          pattern: 'phalanx',
          z: 1490,
          centerX: 132,
          colSpan: 138,
          rowSpacing: 40,
          marchSpeed: 24,
          rows: [
            makeRow(4, 'swarmer', 24),
            makePatternRow(['swarmer', 'bomber', 'bomber', 'swarmer'], { swarmer: 24, bomber: 44 }),
            makeRow(4, 'grunt', 36),
            makeRow(4, 'swarmer', 24)
          ]
        },
        {
          id: 'cw2-right',
          pattern: 'phalanx',
          z: 1500,
          centerX: 318,
          colSpan: 136,
          rowSpacing: 46,
          marchSpeed: 22,
          rows: [
            makeRow(3, 'shield', 105),
            makeRow(3, 'heavy', 95),
            makeRow(4, 'grunt', 36)
          ]
        },
        {
          id: 'cw2-post',
          pattern: 'phalanx',
          z: 1880,
          colSpan: 324,
          rowSpacing: 42,
          marchSpeed: 24,
          rows: [
            makeRow(7, 'shield', 110),
            makePatternRow(['swarmer', 'bomber', 'swarmer', 'swarmer', 'bomber', 'swarmer', 'swarmer', 'bomber', 'swarmer'], { swarmer: 26, bomber: 48 }),
            makeRow(8, 'grunt', 38)
          ]
        },
        {
          id: 'cw3-vanguard',
          pattern: 'phalanx',
          z: 2620,
          colSpan: 328,
          rowSpacing: 36,
          marchSpeed: 26,
          rows: [
            makeRow(9, 'swarmer', 26),
            makeRow(9, 'swarmer', 26),
            makePatternRow(['swarmer', 'bomber', 'swarmer', 'swarmer', 'bomber', 'swarmer', 'swarmer', 'bomber', 'swarmer'], { swarmer: 26, bomber: 50 }),
            makeRow(9, 'swarmer', 28)
          ]
        },
        {
          id: 'cw3-core',
          pattern: 'phalanx',
          z: 3040,
          colSpan: 324,
          rowSpacing: 44,
          marchSpeed: 24,
          rows: [
            makeRow(7, 'shield', 120),
            makeRow(8, 'heavy', 105),
            makePatternRow(['grunt', 'bomber', 'grunt', 'heavy', 'heavy', 'grunt', 'bomber', 'grunt'], { grunt: 42, bomber: 54, heavy: 110 }),
            makeRow(9, 'swarmer', 28)
          ]
        },
        {
          id: 'cw4-elite-front',
          pattern: 'phalanx',
          z: 4260,
          colSpan: 322,
          rowSpacing: 44,
          marchSpeed: 22,
          rows: [
            makeRow(7, 'shield', 130),
            makePatternRow(['heavy', 'elite', 'bomber', 'elite', 'heavy'], { heavy: 118, elite: 780, bomber: 56 }),
            makeRow(9, 'swarmer', 30),
            makeRow(9, 'swarmer', 30)
          ]
        },
        {
          id: 'cw4-post',
          pattern: 'phalanx',
          z: 5000,
          colSpan: 324,
          rowSpacing: 42,
          marchSpeed: 24,
          rows: [
            makeRow(7, 'shield', 135),
            makeRow(7, 'heavy', 120),
            makePatternRow(['swarmer', 'bomber', 'swarmer', 'swarmer', 'bomber', 'swarmer', 'swarmer', 'bomber', 'swarmer'], { swarmer: 32, bomber: 58 }),
            makeRow(9, 'swarmer', 32)
          ]
        },
        {
          id: 'cw5-front',
          pattern: 'phalanx',
          z: 5940,
          colSpan: 328,
          rowSpacing: 36,
          marchSpeed: 26,
          rows: [
            makeRow(9, 'swarmer', 34),
            makeRow(9, 'swarmer', 34),
            makePatternRow(['grunt', 'bomber', 'grunt', 'bomber', 'grunt', 'bomber', 'grunt', 'bomber'], { grunt: 48, bomber: 62 }),
            makeRow(8, 'grunt', 48),
            makeRow(9, 'swarmer', 34)
          ]
        },
        {
          id: 'cw5-rear',
          pattern: 'phalanx',
          z: 6580,
          colSpan: 324,
          rowSpacing: 42,
          marchSpeed: 24,
          rows: [
            makeRow(7, 'shield', 148),
            makeRow(7, 'heavy', 135),
            makeRow(9, 'swarmer', 34)
          ]
        },
        {
          id: 'cw6-front',
          pattern: 'phalanx',
          z: 7580,
          colSpan: 328,
          rowSpacing: 36,
          marchSpeed: 28,
          rows: [
            makeRow(9, 'swarmer', 36),
            makeRow(9, 'swarmer', 36),
            makePatternRow(['shield', 'bomber', 'heavy', 'bomber', 'heavy', 'bomber', 'shield'], { shield: 155, bomber: 66, heavy: 140 }),
            makeRow(9, 'swarmer', 36)
          ]
        },
        {
          id: 'cw6-rear',
          pattern: 'phalanx',
          z: 8080,
          colSpan: 322,
          rowSpacing: 46,
          marchSpeed: 24,
          rows: [
            makeRow(7, 'shield', 160),
            makePatternRow(['heavy', 'elite', 'heavy', 'elite', 'heavy'], { heavy: 145, elite: 880 }),
            makeRow(9, 'swarmer', 36)
          ]
        },
        {
          id: 'cw7-boss-vanguard',
          pattern: 'phalanx',
          z: 8880,
          colSpan: 326,
          rowSpacing: 40,
          marchSpeed: 24,
          rows: [
            makeRow(9, 'swarmer', 38),
            makePatternRow(['shield', 'bomber', 'shield', 'bomber', 'shield', 'bomber', 'shield'], { shield: 160, bomber: 68 })
          ]
        }
      ],
      boss: {
        name: '铁甲巨兽 · 铁壁统帅',
        hp: 9800,
        marchSpeed: 32,
        radius: 60,
        escorts: [
          { offsetX: -140, offsetY: 98, enemyType: 'shield', hp: 165 },
          { offsetX: -84, offsetY: 98, enemyType: 'heavy', hp: 150 },
          { offsetX: -28, offsetY: 98, enemyType: 'bomber', hp: 70 },
          { offsetX: 28, offsetY: 98, enemyType: 'bomber', hp: 70 },
          { offsetX: 84, offsetY: 98, enemyType: 'heavy', hp: 150 },
          { offsetX: 140, offsetY: 98, enemyType: 'shield', hp: 165 },
          { offsetX: -144, offsetY: 138, enemyType: 'swarmer', hp: 38 },
          { offsetX: -108, offsetY: 138, enemyType: 'swarmer', hp: 38 },
          { offsetX: -72, offsetY: 138, enemyType: 'swarmer', hp: 38 },
          { offsetX: -36, offsetY: 138, enemyType: 'swarmer', hp: 38 },
          { offsetX: 0, offsetY: 138, enemyType: 'swarmer', hp: 38 },
          { offsetX: 36, offsetY: 138, enemyType: 'swarmer', hp: 38 },
          { offsetX: 72, offsetY: 138, enemyType: 'swarmer', hp: 38 },
          { offsetX: 108, offsetY: 138, enemyType: 'swarmer', hp: 38 },
          { offsetX: 144, offsetY: 138, enemyType: 'swarmer', hp: 38 }
        ],
        phaseReinforce: {
          hpRatio: 0.55,
          rows: 2,
          cols: 9,
          enemyType: 'swarmer',
          hp: 38
        }
      }
    }
  };

  global.MathGateLevels = LEVELS;
})(window);
