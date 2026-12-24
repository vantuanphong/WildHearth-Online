import { WeatherType } from './types';

export interface NightLightSource {
  x: number;
  y: number;
  radius: number;
  color: string;
  strength?: number;
}

export interface WeatherLightingParams {
  vw: number;
  vh: number;
  elapsed: number;
  evening: number;
  timeOfDay: number;
  weather: WeatherType;
  prevWeather: WeatherType;
  weatherBlend: number;
  heroScreenX: number;
  heroScreenY: number;
  petScreenX?: number;
  petScreenY?: number;
  lightSources?: NightLightSource[];
}

// Reusable offscreen darkness layer so we never allocate a canvas per frame.
let nightMaskCanvas: HTMLCanvasElement | null = null;
let nightMaskCtx: CanvasRenderingContext2D | null = null;

function getNightMask(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const tw = Math.max(1, Math.round(w));
  const th = Math.max(1, Math.round(h));
  if (!nightMaskCanvas || !nightMaskCtx) {
    nightMaskCanvas = document.createElement('canvas');
    nightMaskCtx = nightMaskCanvas.getContext('2d')!;
  }
  if (nightMaskCanvas.width !== tw || nightMaskCanvas.height !== th) {
    nightMaskCanvas.width = tw;
    nightMaskCanvas.height = th;
  }
  return { canvas: nightMaskCanvas, ctx: nightMaskCtx };
}

export function drawWeatherAndLightingOverlay(
  ctx: CanvasRenderingContext2D,
  p: WeatherLightingParams
): void {
  const {
    vw,
    vh,
    elapsed,
    evening,
    timeOfDay,
    weather,
    prevWeather,
    weatherBlend,
    heroScreenX,
    heroScreenY,
    petScreenX,
    petScreenY,
    lightSources = [],
  } = p;

  const drawWeatherLayer = (wType: WeatherType, alpha: number) => {
    if (alpha <= 0.01) return;
    if (wType === 'rain') {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(34, 54, 86, 0.16)';
      ctx.fillRect(0, 0, vw, vh);
      ctx.strokeStyle = 'rgba(186, 220, 255, 0.28)';
      ctx.lineWidth = 1.0;
      for (let i = 0; i < 42; i += 1) {
        const rx = ((i * 89 - elapsed * 145) % (vw + 120) + (vw + 120)) % (vw + 120) - 60;
        const ry = ((i * 113 + elapsed * 410) % (vh + 80)) - 40;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 6, ry + 13);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(216, 238, 255, 0.52)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 55; i += 1) {
        const rx = ((i * 73 - elapsed * 210) % (vw + 120) + (vw + 120)) % (vw + 120) - 60;
        const ry = ((i * 97 + elapsed * 560) % (vh + 80)) - 40;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 9, ry + 20);
        ctx.stroke();
      }
      ctx.restore();
    } else if (wType === 'snow') {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(206, 228, 252, 0.12)';
      ctx.fillRect(0, 0, vw, vh);
      ctx.fillStyle = 'rgba(244, 250, 255, 0.62)';
      for (let i = 0; i < 55; i += 1) {
        const sway = Math.sin(elapsed * 0.9 + i * 1.4) * 18;
        const sx = ((i * 67 + sway + elapsed * (12 + (i % 4) * 4)) % (vw + 80) + (vw + 80)) % (vw + 80) - 40;
        const sy = ((i * 83 + elapsed * (34 + (i % 3) * 10)) % (vh + 60)) - 30;
        const r = i % 3 === 0 ? 2.2 : 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (let i = 0; i < 28; i += 1) {
        const sway = Math.cos(elapsed * 1.2 + i * 2.1) * 26;
        const sx = ((i * 109 + sway + elapsed * (18 + (i % 5) * 5)) % (vw + 100) + (vw + 100)) % (vw + 100) - 50;
        const sy = ((i * 71 + elapsed * (54 + (i % 4) * 12)) % (vh + 80)) - 40;
        const r = i % 4 === 0 ? 4.2 : 3.0;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (wType === 'fog') {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = evening > 0.25 ? 'rgba(92, 110, 146, 0.26)' : 'rgba(206, 218, 224, 0.24)';
      ctx.fillRect(0, 0, vw, vh);
      for (let i = 0; i < 7; i += 1) {
        const speed = 14 + (i % 3) * 7;
        const fx = ((i * (vw * 0.28) + elapsed * speed) % (vw + 460)) - 230;
        const fy = vh * (0.14 + (i % 5) * 0.19) + Math.sin(elapsed * 0.35 + i) * 24;
        const rw = 260 + (i % 3) * 70;
        const rh = 96 + (i % 2) * 34;
        const g = ctx.createRadialGradient(fx, fy, 12, fx, fy, rw);
        g.addColorStop(0, evening > 0.25 ? 'rgba(170, 190, 222, 0.22)' : 'rgba(238, 244, 246, 0.3)');
        g.addColorStop(1, 'rgba(220, 232, 238, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(fx, fy, rw, rh, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (wType === 'autumn') {
      ctx.save();
      ctx.globalAlpha = alpha;
      const leafColors = ['#E86F38', '#F2A649', '#C9443A', '#FFD166'];
      for (let i = 0; i < 24; i += 1) {
        const lx = ((i * 83 + elapsed * (26 + (i % 4) * 6)) % (vw + 80)) - 40;
        const ly = ((i * 61 + elapsed * (20 + (i % 3) * 5) + Math.sin(elapsed * 1.8 + i) * 18) % (vh + 80)) - 40;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(elapsed * 2 + i);
        ctx.fillStyle = leafColors[i % leafColors.length];
        ctx.beginPath();
        ctx.ellipse(0, 0, 5, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  };

  if (weatherBlend < 1 && prevWeather !== weather) {
    drawWeatherLayer(prevWeather, 1 - weatherBlend);
    drawWeatherLayer(weather, weatherBlend);
  } else {
    drawWeatherLayer(weather, 1);
  }

  const clearSunWeather = weather === 'sunny' || weather === 'autumn';
  const t = ((timeOfDay % 1) + 1) % 1;
  const dawnWave = t >= 0.06 && t <= 0.28 ? Math.sin(((t - 0.06) / 0.22) * Math.PI) : 0;
  const sunsetWave = t >= 0.52 && t <= 0.78 ? Math.sin(((t - 0.52) / 0.26) * Math.PI) : 0;

  // Radiant golden sunlit god-rays (warm coral-gold tint during Sunset / Chiều Tà & Dawn!)
  if (evening < 0.52 && clearSunWeather) {
    const sunAlpha = (1 - evening * 1.75) * (0.12 + sunsetWave * 0.06 + dawnWave * 0.04);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rayGrad = ctx.createLinearGradient(0, 0, vw * 0.28, vh);
    if (sunsetWave > 0.15) {
      rayGrad.addColorStop(0, `rgba(255, 210, 132, ${sunAlpha * 1.4})`);
      rayGrad.addColorStop(0.55, `rgba(255, 152, 92, ${sunAlpha * 0.78})`);
      rayGrad.addColorStop(1, 'rgba(255, 120, 82, 0)');
    } else if (dawnWave > 0.15) {
      rayGrad.addColorStop(0, `rgba(255, 224, 182, ${sunAlpha * 1.3})`);
      rayGrad.addColorStop(0.55, `rgba(255, 186, 152, ${sunAlpha * 0.72})`);
      rayGrad.addColorStop(1, 'rgba(255, 165, 132, 0)');
    } else {
      rayGrad.addColorStop(0, `rgba(255, 246, 198, ${sunAlpha * 1.35})`);
      rayGrad.addColorStop(0.55, `rgba(255, 228, 152, ${sunAlpha * 0.76})`);
      rayGrad.addColorStop(1, 'rgba(255, 220, 140, 0)');
    }
    ctx.fillStyle = rayGrad;
    for (let i = 0; i < 4; i += 1) {
      const sway = Math.sin(elapsed * 0.4 + i * 1.6) * 26;
      const bx = vw * (0.04 + i * 0.28) + sway;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 150, 0);
      ctx.lineTo(bx - 125, vh);
      ctx.lineTo(bx - 275, vh);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Twinkling sunlit pollen & golden dust motes
  if (evening < 0.54 && clearSunWeather) {
    const moteFade = Math.max(0, 1 - evening * 1.65);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 24; i += 1) {
      const mx = ((i * 89 + elapsed * (8 + (i % 5) * 3)) % (vw + 60)) - 30;
      const my =
        ((i * 67 + Math.sin(elapsed * 0.9 + i * 1.3) * 24 - elapsed * (5 + (i % 3) * 2)) % (vh + 60) + (vh + 60)) %
          (vh + 60) -
        30;
      const twinkle = 0.25 + Math.pow(Math.abs(Math.sin(elapsed * (1.8 + (i % 4) * 0.45) + i * 1.9)), 2) * 0.75;
      const r = i % 5 === 0 ? 4.5 : i % 3 === 0 ? 3 : 2;
      ctx.fillStyle =
        i % 4 === 0
          ? `rgba(255, 255, 232, ${twinkle * 0.72 * moteFade})`
          : `rgba(255, 226, 128, ${twinkle * 0.56 * moteFade})`;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();
      if (i % 5 === 0 && twinkle > 0.6) {
        ctx.fillStyle = `rgba(255, 255, 255, ${twinkle * 0.6 * moteFade})`;
        ctx.fillRect(mx - 6, my - 0.7, 12, 1.4);
        ctx.fillRect(mx - 0.7, my - 6, 1.4, 12);
      }
    }
    ctx.restore();
  }

  const weatherAtten = clearSunWeather ? 1 : weather === 'fog' ? 0.58 : 0.42;

  if (evening <= 0.08 && clearSunWeather) {
    ctx.fillStyle = `rgba(255, 240, 178, ${(1 - evening / 0.08) * 0.055})`;
    ctx.fillRect(0, 0, vw, vh);
  }

  // Deep moonlit sapphire-indigo night (smooth lift from dawn -> clear day, no muddy brown!)
  if (evening > 0.005) {
    const darkness = Math.min(0.74, Math.pow(evening, 1.12) * 0.76);
    const { canvas: mask, ctx: mctx } = getNightMask(vw, vh);

    mctx.globalCompositeOperation = 'source-over';
    mctx.clearRect(0, 0, mask.width, mask.height);
    // Crisp cool sapphire-indigo night (only a subtle rose tint right at dusk/dawn)
    const roseMix = Math.max(dawnWave, sunsetWave) * 0.45;
    const mr = Math.round(8 + roseMix * 24);
    const mg = Math.round(14 + roseMix * 6);
    const mb = Math.round(42 + roseMix * 16);
    mctx.fillStyle = `rgba(${mr}, ${mg}, ${mb}, ${darkness})`;
    mctx.fillRect(0, 0, mask.width, mask.height);

    // Punch soft visibility cutouts for player, pet, lanterns, hearth, bonfire, and crystals
    mctx.globalCompositeOperation = 'destination-out';
    const punchLight = (lx: number, ly: number, lr: number, strength = 1) => {
      if (lx + lr < 0 || lx - lr > vw || ly + lr < 0 || ly - lr > vh) return;
      const g = mctx.createRadialGradient(lx, ly, lr * 0.08, lx, ly, lr);
      g.addColorStop(0, `rgba(0,0,0,${Math.min(0.95, 0.88 * strength)})`);
      g.addColorStop(0.45, `rgba(0,0,0,${Math.min(0.72, 0.52 * strength)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.arc(lx, ly, lr, 0, Math.PI * 2);
      mctx.fill();
    };

    punchLight(heroScreenX, heroScreenY, 184 + (1 - evening * 0.15) * 32, 0.96);
    if (petScreenX !== undefined && petScreenY !== undefined) {
      punchLight(petScreenX, petScreenY, 78, 0.65);
    }
    for (const ls of lightSources) {
      punchLight(ls.x, ls.y, ls.radius, ls.strength ?? 0.9);
    }

    ctx.drawImage(mask, 0, 0, vw, vh);

    // Luminous silver-blue moonlight shafts & warm lantern halos at night
    if (evening > 0.30) {
      const moonStrength = Math.min(1, (evening - 0.30) / 0.48);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      const skyMoon = ctx.createRadialGradient(vw * 0.86, vh * 0.08, 12, vw * 0.86, vh * 0.08, Math.max(vw, vh) * 0.56);
      skyMoon.addColorStop(0, `rgba(186, 220, 255, ${moonStrength * 0.24})`);
      skyMoon.addColorStop(0.35, `rgba(126, 174, 245, ${moonStrength * 0.12})`);
      skyMoon.addColorStop(1, 'rgba(70, 118, 210, 0)');
      ctx.fillStyle = skyMoon;
      ctx.fillRect(0, 0, vw, vh);

      const beamGrad = ctx.createLinearGradient(vw * 0.9, 0, vw * 0.45, vh);
      beamGrad.addColorStop(0, `rgba(202, 230, 255, ${moonStrength * 0.12})`);
      beamGrad.addColorStop(0.6, `rgba(142, 188, 248, ${moonStrength * 0.06})`);
      beamGrad.addColorStop(1, 'rgba(120, 168, 240, 0)');
      ctx.fillStyle = beamGrad;
      for (let i = 0; i < 3; i += 1) {
        const sway = Math.sin(elapsed * 0.28 + i * 2.1) * 18;
        const bx = vw * (0.34 + i * 0.26) + sway;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + 120, 0);
        ctx.lineTo(bx - 160, vh);
        ctx.lineTo(bx - 280, vh);
        ctx.closePath();
        ctx.fill();
      }

      const hTint = ctx.createRadialGradient(heroScreenX, heroScreenY, 8, heroScreenX, heroScreenY, 172);
      hTint.addColorStop(0, `rgba(255, 224, 152, ${moonStrength * 0.24})`);
      hTint.addColorStop(0.55, `rgba(255, 190, 110, ${moonStrength * 0.09})`);
      hTint.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hTint;
      ctx.beginPath();
      ctx.arc(heroScreenX, heroScreenY, 172, 0, Math.PI * 2);
      ctx.fill();

      for (const ls of lightSources) {
        if (ls.x + ls.radius < 0 || ls.x - ls.radius > vw || ls.y + ls.radius < 0 || ls.y - ls.radius > vh) continue;
        const lg = ctx.createRadialGradient(ls.x, ls.y, 4, ls.x, ls.y, ls.radius * 0.96);
        lg.addColorStop(0, `${ls.color}62`);
        lg.addColorStop(0.5, `${ls.color}22`);
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(ls.x, ls.y, ls.radius * 0.96, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < 22; i += 1) {
        const fx = ((i * 113 + Math.sin(elapsed * 0.7 + i * 1.7) * 32 + elapsed * (i % 2 === 0 ? 7 : -6)) % (vw + 40) + (vw + 40)) % (vw + 40) - 20;
        const fy = ((i * 79 + Math.cos(elapsed * 0.9 + i * 1.2) * 26) % (vh + 40) + (vh + 40)) % (vh + 40) - 20;
        const pulse = 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(elapsed * (1.9 + (i % 3) * 0.5) + i * 2.3)), 2);
        const isMoonBug = i % 3 === 0;
        ctx.fillStyle = isMoonBug
          ? `rgba(162, 224, 255, ${pulse * moonStrength * 0.75})`
          : `rgba(255, 228, 132, ${pulse * moonStrength * 0.82})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 2 + pulse * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Soft radiant Dawn / Bình Minh glow from the East
  if (dawnWave > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const dawnGlow = ctx.createRadialGradient(vw * 0.92, vh * 0.22, 20, vw * 0.78, vh * 0.35, Math.max(vw, vh) * 0.85);
    dawnGlow.addColorStop(0, `rgba(255, 222, 162, ${dawnWave * 0.32 * weatherAtten})`);
    dawnGlow.addColorStop(0.45, `rgba(255, 178, 148, ${dawnWave * 0.16 * weatherAtten})`);
    dawnGlow.addColorStop(1, 'rgba(255, 150, 130, 0)');
    ctx.fillStyle = dawnGlow;
    ctx.fillRect(0, 0, vw, vh);
    ctx.restore();
  }

  // Luminous golden-amber → coral Sunset / Chiều Tà glow radiating from the Western sea
  if (sunsetWave > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const westSun = ctx.createRadialGradient(vw * 0.05, vh * 0.32, 12, vw * 0.16, vh * 0.38, Math.max(vw, vh) * 0.65);
    westSun.addColorStop(0, `rgba(255, 226, 140, ${sunsetWave * 0.38 * weatherAtten})`);
    westSun.addColorStop(0.32, `rgba(255, 148, 86, ${sunsetWave * 0.22 * weatherAtten})`);
    westSun.addColorStop(0.68, `rgba(220, 102, 140, ${sunsetWave * 0.09 * weatherAtten})`);
    westSun.addColorStop(1, 'rgba(180, 90, 160, 0)');
    ctx.fillStyle = westSun;
    ctx.fillRect(0, 0, vw, vh);
    ctx.restore();
  }
}
