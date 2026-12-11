(function (global) {
  'use strict';

  // 4-frame 3D PBR animated sprite strips (horizontal strip: 4 square frames side-by-side)
  const SPRITE_MANIFEST = {
    soldier: 'assets/sprites/soldier-3d.png',
    swarmer: 'assets/sprites/enemy-swarmer-3d.png',
    grunt: 'assets/sprites/enemy-grunt-3d.png',
    bomber: 'assets/sprites/enemy-bomber-3d.png',
    shield: 'assets/sprites/enemy-shield-3d.png',
    heavy: 'assets/sprites/enemy-heavy-3d.png',
    elite: 'assets/sprites/enemy-elite-3d.png',
    boss: 'assets/sprites/boss-3d.png'
  };

  function buildTintedCanvas(img, color) {
    try {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || img.width;
      c.height = img.naturalHeight || img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = color;
      g.fillRect(0, 0, c.width, c.height);
      return c;
    } catch (_) {
      return null;
    }
  }

  class AssetStore {
    constructor() {
      this.sprites = {};
      this.flashSprites = {};
      this.frostSprites = {};
      this.burnSprites = {};
      this.meta = {};
      this.ready = false;
    }

    loadAll() {
      const entries = Object.entries(SPRITE_MANIFEST);
      const promises = entries.map(([key, src]) => new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          const frames = Math.max(1, Math.round(w / Math.max(1, h)));
          this.sprites[key] = img;
          this.meta[key] = { frames, frameW: w / frames, frameH: h };
          this.flashSprites[key] = buildTintedCanvas(img, '#ffffff');
          this.frostSprites[key] = buildTintedCanvas(img, '#38bdf8');
          this.burnSprites[key] = buildTintedCanvas(img, '#fb923c');
          resolve();
        };
        img.onerror = () => {
          this.sprites[key] = null;
          this.meta[key] = null;
          this.flashSprites[key] = null;
          this.frostSprites[key] = null;
          this.burnSprites[key] = null;
          resolve();
        };
        img.src = src;
      }));

      return Promise.all(promises).then(() => {
        this.ready = true;
        return this;
      });
    }

    get(key) {
      return this.sprites[key] || null;
    }

    getMeta(key) {
      return this.meta[key] || null;
    }

    drawFrame(ctx, key, frameFloat, dx, dy, dw, dh, variant) {
      const meta = this.meta[key];
      let src = this.sprites[key];
      if (variant === 'flash') src = this.flashSprites[key];
      else if (variant === 'frost') src = this.frostSprites[key];
      else if (variant === 'burn') src = this.burnSprites[key];
      if (!src || !meta) return false;

      const idx = ((Math.floor(frameFloat) % meta.frames) + meta.frames) % meta.frames;
      ctx.drawImage(
        src,
        idx * meta.frameW,
        0,
        meta.frameW,
        meta.frameH,
        dx,
        dy,
        dw,
        dh
      );
      return true;
    }
  }

  global.MathGateAssets = new AssetStore();
})(window);
