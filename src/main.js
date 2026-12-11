(function (global) {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const hud = document.getElementById('hud');
  const hudCount = document.getElementById('hudCount');
  const hudPierce = document.getElementById('hudPierce');
  const hudPower = document.getElementById('hudPower');
  const hudProgress = document.getElementById('hudProgress');
  const hudStageLabel = document.getElementById('hudStageLabel');
  const hudTraits = document.getElementById('hudTraits');
  const bossBar = document.getElementById('bossBar');
  const bossName = document.getElementById('bossName');
  const bossHpText = document.getElementById('bossHpText');
  const bossHpFill = document.getElementById('bossHpFill');
  const bossBanner = document.getElementById('bossBanner');
  const bossBannerText = document.getElementById('bossBannerText');
  const swipeHint = document.getElementById('swipeHint');

  const startOverlay = document.getElementById('startOverlay');
  const modeNote = document.getElementById('modeNote');
  const btnStart = document.getElementById('btnStart');

  const resultOverlay = document.getElementById('resultOverlay');
  const resultPanel = document.getElementById('resultPanel');
  const resultTitle = document.getElementById('resultTitle');
  const resultDesc = document.getElementById('resultDesc');
  const statSquad = document.getElementById('statSquad');
  const statPierce = document.getElementById('statPierce');
  const statKills = document.getElementById('statKills');
  const statTime = document.getElementById('statTime');
  const routeList = document.getElementById('routeList');
  const routeDelta = document.getElementById('routeDelta');
  const btnRestart = document.getElementById('btnRestart');

  const btnMute = document.getElementById('btnMute');
  const btnQuickRestart = document.getElementById('btnQuickRestart');

  const difficultyInputsStart = Array.from(document.querySelectorAll('input[name="difficulty"]'));
  const difficultyInputsResult = Array.from(document.querySelectorAll('input[name="difficultyResult"]'));

  let currentDifficulty = 'easy';
  let runNumber = 0;
  let lastRouteSignature = '';
  let swipeHintDismissed = false;
  let swipeHintTimer = 0;

  function syncDifficultyUI(diff) {
    currentDifficulty = diff;
    difficultyInputsStart.forEach((el) => { el.checked = el.value === diff; });
    difficultyInputsResult.forEach((el) => { el.checked = el.value === diff; });
    const levelCfg = global.MathGateLevels[diff];
    if (levelCfg) {
      modeNote.textContent = levelCfg.note;
    }
    game.setDifficulty(diff);
  }

  let lastTraitsSig = '';

  function updateHud(snap) {
    hudCount.textContent = String(snap.count);
    hudPierce.textContent = `×${snap.pierce}`;
    hudPower.textContent = `${snap.powerPct}%`;
    hudProgress.style.width = `${Math.round(snap.progress * 100)}%`;
    hudStageLabel.textContent = snap.stageLabel;

    // Render active elemental/spread traits only when changed
    const traits = snap.traits || [];
    const traitsSig = traits.map((t) => `${t.key}:${t.label}`).join('|');
    if (traitsSig !== lastTraitsSig) {
      lastTraitsSig = traitsSig;
      hudTraits.innerHTML = '';
      if (traits.length === 0) {
        hudTraits.hidden = true;
      } else {
        hudTraits.hidden = false;
        traits.forEach((t) => {
          const span = document.createElement('span');
          span.className = `trait-tag trait-${t.key}`;
          span.textContent = t.label;
          hudTraits.appendChild(span);
        });
      }
    }

    bossBanner.hidden = !snap.bannerVisible;
    if (snap.bannerVisible && snap.bannerText) {
      bossBannerText.textContent = snap.bannerText;
    }

    if (snap.boss) {
      bossBar.hidden = false;
      bossName.textContent = snap.boss.name;
      bossHpText.textContent = `${snap.boss.hp} / ${snap.boss.maxHp}`;
      bossHpFill.style.width = `${Math.max(0, (snap.boss.hp / snap.boss.maxHp) * 100)}%`;
    } else {
      bossBar.hidden = true;
    }
  }

  function showResult(summary) {
    hud.hidden = true;
    bossBanner.hidden = true;
    swipeHint.hidden = true;
    resultOverlay.hidden = false;

    resultPanel.classList.toggle('is-victory', summary.victory);
    resultPanel.classList.toggle('is-defeat', !summary.victory);

    resultTitle.textContent = summary.victory ? '通关成功！' : '队伍全灭';
    resultDesc.textContent = summary.victory
      ? '顺利击破关底首领！试试换另一扇门看看火力变化。'
      : '差一点就过了，换另一侧运算门试试不同打法！';

    statSquad.textContent = `${summary.remainingSquad} 人`;
    statPierce.textContent = `×${summary.pierce}`;
    statKills.textContent = String(summary.kills);
    statTime.textContent = `${summary.runTime.toFixed(1)}s`;

    // Render gate choices made in this run
    routeList.innerHTML = '';
    const sig = summary.choices.map((c) => `${c.pairIndex}:${c.side}`).join('|');

    if (summary.choices.length === 0) {
      const li = document.createElement('li');
      li.className = 'route-empty';
      li.textContent = '本局尚未穿过运算门';
      routeList.appendChild(li);
    } else {
      summary.choices.forEach((choice) => {
        const li = document.createElement('li');
        li.className = `route-item kind-${choice.theme}`;
        const sideLabel = choice.side === 'left' ? '左' : '右';
        li.textContent = `${choice.pairIndex}.${sideLabel} ${choice.title}`;
        routeList.appendChild(li);
      });
    }

    if (runNumber > 1 && lastRouteSignature) {
      routeDelta.textContent = sig !== lastRouteSignature
        ? `第 ${runNumber} 局 · 尝试了新路线`
        : `第 ${runNumber} 局 · 与上局相同路线`;
    } else {
      routeDelta.textContent = `第 ${runNumber} 局`;
    }
    lastRouteSignature = sig;

    btnRestart.textContent = summary.victory ? '换条路线再来一局' : '立即重开再试一次';
  }

  function beginPlay() {
    global.MathGateAudio.unlock();
    runNumber += 1;
    startOverlay.hidden = true;
    resultOverlay.hidden = true;
    hud.hidden = false;
    swipeHintDismissed = false;
    swipeHintTimer = 3.6;
    swipeHint.hidden = false;

    game.startRun(currentDifficulty);
    updateHud(game.getHudSnapshot());
  }

  function dismissSwipeHint() {
    if (!swipeHintDismissed) {
      swipeHintDismissed = true;
      swipeHint.hidden = true;
    }
  }

  const game = new global.MathGateGame(
    canvas,
    global.MathGateAssets,
    global.MathGateAudio,
    {
      onStateChange: (_state, snap) => updateHud(snap),
      onHudUpdate: (snap) => updateHud(snap),
      onFinish: (summary) => showResult(summary)
    }
  );

  // Expose handle cleanly for debugging & automated verification
  global.__mathGateGame = game;

  // Difficulty radio synchronization
  difficultyInputsStart.forEach((el) => {
    el.addEventListener('change', () => {
      if (el.checked) syncDifficultyUI(el.value);
    });
  });

  difficultyInputsResult.forEach((el) => {
    el.addEventListener('change', () => {
      if (el.checked) syncDifficultyUI(el.value);
    });
  });

  btnStart.addEventListener('click', beginPlay);
  btnRestart.addEventListener('click', beginPlay);
  btnQuickRestart.addEventListener('click', beginPlay);

  btnMute.addEventListener('click', () => {
    const muted = global.MathGateAudio.toggleMute();
    btnMute.querySelectorAll('.sound-wave').forEach((el) => { el.hidden = muted; });
    btnMute.querySelectorAll('.sound-off').forEach((el) => { el.hidden = !muted; });
  });

  // One-finger touch & mouse horizontal relative drag
  let activePointerId = null;
  let dragStartClientX = 0;
  let dragStartSquadX = 0;

  function clientDeltaToLogical(dxPx) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return 0;
    return (dxPx / rect.width) * global.MathGateGame.LOGICAL_W * 1.16;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (game.state !== 'playing') return;
    global.MathGateAudio.unlock();
    activePointerId = e.pointerId;
    dragStartClientX = e.clientX;
    dragStartSquadX = game.getTargetX();
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activePointerId || game.state !== 'playing') return;
    const dxPx = e.clientX - dragStartClientX;
    if (Math.abs(dxPx) > 12) dismissSwipeHint();
    game.setTargetX(dragStartSquadX + clientDeltaToLogical(dxPx));
  });

  function endPointer(e) {
    if (e.pointerId === activePointerId) {
      activePointerId = null;
    }
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  // Keyboard support for effortless desktop testing
  const keys = { left: false, right: false };
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      keys.left = true;
      dismissSwipeHint();
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      keys.right = true;
      dismissSwipeHint();
    } else if ((e.key === ' ' || e.key === 'Enter') && game.state !== 'playing' && game.state !== 'victory_delay') {
      e.preventDefault();
      beginPlay();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      keys.left = false;
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      keys.right = false;
    }
  });

  window.addEventListener('resize', () => game.resize());

  // Main 60fps animation loop
  let lastTs = performance.now();
  function frame(now) {
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;

    if (game.state === 'playing') {
      const moveSpeed = 340;
      if (keys.left && !keys.right) game.moveTargetBy(-moveSpeed * dt);
      if (keys.right && !keys.left) game.moveTargetBy(moveSpeed * dt);

      if (!swipeHintDismissed) {
        swipeHintTimer -= dt;
        if (swipeHintTimer <= 0) dismissSwipeHint();
      }
    }

    game.step(dt);
    game.render();
    requestAnimationFrame(frame);
  }

  // Load sprites and immediately start live render loop
  global.MathGateAssets.loadAll().then(() => {
    game.render();
  });
  requestAnimationFrame(frame);
})(window);
