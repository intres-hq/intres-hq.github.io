// The print is both the first frame and the texture atlas for the animation.
(() => {
  const panel = document.querySelector(".panorama");
  const print = panel.querySelector("img");
  const canvas = panel.querySelector("canvas");
  const toggle = panel.querySelector("button");
  const mobile = matchMedia("(max-width: 760px)");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const width = 1860, height = 845;
  const { sin, cos, PI } = Math;
  const clamp = x => Math.max(0, Math.min(1, x));
  function ramp(a, b, x) {
    const u = clamp((x - a) / (b - a));
    return u * u * (3 - 2 * u);
  }

  function layer(w = width, h = height) {
    const el = document.createElement("canvas");
    el.width = w;
    el.height = h;
    return el.getContext("2d");
  }

  // The cathedral's light stone is the same colour as the paper.
  // Trace the domes separately from the dark tree line and rooftops.
  const cathedral = new Path2D(`
    M953 521 V475 L975 466 V441 L978 429 Q977 418 987 414
    L989 406 L991 414 Q1000 416 1000 430 L1002 440 H1017 V426 L1025 420
    V392 L1021 387 L1024 376 Q1025 355 1044 350 L1048 331 L1052 350
    Q1072 354 1072 383 L1075 387 V427 L1076 439 H1092 V430
    Q1092 420 1102 417 L1103 409 L1105 417 Q1114 418 1114 431
    L1117 460 L1141 474 V522 Z`);

  function prepare() {
    const day = layer(), evening = layer(), night = layer(), cover = layer();
    const sun = layer(286, 286);
    day.drawImage(print, 0, 0);
    // Lift the slightly irregular printed disc, including its speckled ink.
    sun.drawImage(print, -856, -26);
    const disc = sun.getImageData(0, 0, 286, 286);
    for (let i = 0; i < disc.data.length; i += 4) {
      disc.data[i + 3] = 255 * ramp(208, 112, disc.data[i + 1]);
    }
    sun.putImageData(disc, 0, 0);
    day.drawImage(print, 135, 20, 302, 298, 848, 18, 302, 298);

    cover.fill(cathedral);
    // Keep the roofs, collar and shirt out of the sky cutout.
    cover.fill(new Path2D(`
      M621 540 H690 L727 529 H786 L819 520 L882 510 H933 L954 500
      H1191 L1210 462 L1250 287 L1310 230 L1347 208 L1350 169
      L1438 177 L1457 207 L1554 305 V514 H1860 V845 H621 Z`));
    const mask = cover.getImageData(0, 0, width, height);
    const paper = day.getImageData(0, 0, width, height).data;
    const dusk = evening.createImageData(width, height);
    const dark = night.createImageData(width, height);

    // Separate the sky from the skyline once. Preserve the paper grain in
    // both additional palettes and keep the headline on the unprinted margin.
    for (let y = 0; y < height; y++) {
      const horizon = ramp(0, 530, y);
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const r = paper[i], g = paper[i + 1], b = paper[i + 2];
        const ink = Math.max(ramp(250, 140, r), ramp(218, 128, g));
        const sky = (1 - mask.data[i + 3] / 255) * (1 - ink);
        mask.data[i + 3] = 255 * (1 - sky);
        const grain = g - 228;
        const indoor = Math.max(ramp(1120, 1360, x) * ramp(1640, 1500, x), ramp(700, 820, y));
        const warm = .74 + .15 * indoor;
        // Warm light on the cathedral facade after sunset.
        const facade = x > 930 && x < 1160 && y > 320 && y < 530
          ? ramp(135, 218, g) * ramp(528, 500, y) : 0;
        const cool = .36 + .23 * indoor + .32 * facade;
        const city = 1 - sky;
        dusk.data[i]     = city * (r * warm + 10) + sky * (201 + 54 * horizon + grain);
        dusk.data[i + 1] = city * (g * warm)      + sky * (107 + 67 * horizon + grain);
        dusk.data[i + 2] = city * (b * warm + 5)  + sky * (85 + 14 * horizon + grain);
        dark.data[i]     = city * (r * cool)      + sky * (17 + 80 * horizon + grain);
        dark.data[i + 1] = city * (g * cool + 12) + sky * (46 + 61 * horizon + grain);
        dark.data[i + 2] = city * (b * cool + 21) + sky * (59 + 50 * horizon + grain);
        dusk.data[i + 3] = dark.data[i + 3] = 255;
      }
    }
    cover.putImageData(mask, 0, 0);
    evening.putImageData(dusk, 0, 0);
    night.putImageData(dark, 0, 0);
    lights(night);
    return { day, evening, night, cover, sun };
  }

  function lights(ctx) {
    // Fixed seed so the lights never move when the animation restarts.
    let seed = 1938;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    ctx.fillStyle = "#ffebbe";
    for (let n = 0; n < 75; n++) {
      const x = 720 + random() * 880, y = 10 + random() * 344;
      if ((x > 1300 && x < 1470) || (y > 202 && x > 1200)) continue;
      ctx.globalAlpha = .3 + random() * .65;
      ctx.beginPath();
      ctx.arc(x, y, .5 + random() * 1.3, 0, 2 * PI);
      ctx.fill();
    }
    // Window spacing follows the different facades on the quay.
    for (const [left, top, count, step] of [
      [830, 545, 8, 12.2], [996, 544, 12, 12.5], [1555, 544, 5, 12.7],
      [1674, 543, 14, 13.8]
    ]) {
      for (let j = 0; j < count; j++) {
        for (let k = 0; k < 3; k++) {
          if (random() > .33) continue;
          ctx.globalAlpha = .6 + .4 * random();
          ctx.fillStyle = random() < .5 ? "#ffb453" : "#ffdf92";
          ctx.fillRect(left + j * step, top + k * 20, 4, k === 1 ? 11 : 9);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // Short, broken strokes match the reflections already printed on the water.
  function reflection(ctx, x, seconds, strength) {
    ctx.fillStyle = "#ffad46";
    for (let i = 0; i < 40; i++) {
      const y = 632 + i * 3.8;
      const wave = seconds * PI / 2 + i * 35.1;
      const length = (30 + 24 * cos(wave)) * (1 - i / 55);
      const left = x + sin(i * 19) * 24 + 8 * sin(wave) - length / 2;
      const onBay = left >= 625 && left + length <= 1167;
      const byBlinds = left >= 1667 && left + length <= width && y < 662;
      if (!onBay && !byBlinds) continue;
      ctx.globalAlpha = strength * (.42 + .32 * sin(wave + .4));
      ctx.fillRect(left, y, length, 1 + .8 * cos(i * 8));
    }
    ctx.globalAlpha = 1;
  }

  function harbourLights(ctx, seconds, amount) {
    ctx.fillStyle = "#ffcc70";
    for (const x of [731, 898, 1026, 1128, 1575]) {
      for (let i = 0; i < 17; i++) {
        const wave = PI * seconds / 2 + i * 5 + x;
        const span = (9 + 7 * cos(wave)) * (1 - i / 22);
        ctx.globalAlpha = amount * (.45 + .3 * sin(wave));
        ctx.fillRect(x - span / 2 + sin(i * x) * 7, 632 + i * 5, span, 1.8);
      }
    }
    ctx.globalAlpha = 1;
  }

  // Draw a tapering ribbon along a rising stream of smoke. Older sections
  // remember the motion of the tip when they left it.
  function smoke(ctx, start, end, opacity, colour, position) {
    const points = [];
    for (let n = 0; n <= 44; n++) {
      const f = n / 44;
      const [x, y, radius] = position(start + (end - start) * f);
      points.push([x, y, radius * sin(PI * f) ** .65]);
    }
    ctx.globalAlpha = opacity;
    ctx.fillStyle = colour;
    ctx.beginPath();
    for (const [x, y, radius] of points) ctx.lineTo(x - radius, y);
    for (const [x, y, radius] of points.reverse()) ctx.lineTo(x + radius, y);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drag(t) {
    const phase = ((t % 12) + 12) % 12;
    return ramp(.2, 2.4, phase) * ramp(4.8, 2.9, phase);
  }

  function cigarette(ctx, seconds, darkness) {
    const t = seconds + 1.4;
    const inhale = drag(t);
    const angle = s => -.28 + .2 * drag(s) + .015 * sin(PI * s / 3);
    const lipX = 1324, lipY = 166, length = 57;
    const value = Math.round(darkness * 175);
    const ink = `rgb(${39 + value} ${68 + value} ${72 + value * .8})`;
    ctx.save();
    ctx.translate(lipX, lipY);
    ctx.rotate(angle(t));
    ctx.fillStyle = "#673f29";
    ctx.fillRect(-length, -3.4, length, 6.8);
    ctx.fillStyle = "#d08639";
    ctx.fillRect(-14, -2.6, 14, 5);
    ctx.fillStyle = "#fff4d8";
    ctx.fillRect(-length + 6, -2.6, length - 20, 4.7);
    ctx.fillStyle = "#504a41";
    ctx.fillRect(-length - 1, -3, 5, 6);
    ctx.translate(-length + 3, 0);
    ctx.fillStyle = "#ed4c16";
    ctx.fillRect(-1, -3.6, 4, 7.2);
    ctx.globalAlpha = .86 * inhale;
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 14);
    glow.addColorStop(0, "#ffbc44");
    glow.addColorStop(.33, "#ff6029bc");
    glow.addColorStop(1, "#fa471600");
    ctx.fillStyle = glow;
    ctx.fillRect(-14, -14, 28, 28);
    ctx.fillStyle = "#fff4b1";
    ctx.fillRect(-1, -3.5, 4.3, 7);
    ctx.restore();

    for (let i = 0; i < 2; i++) {
      smoke(ctx, 0, 1, i ? .14 : .34, ink, u => {
        const a = angle(t - 2.4 * u);
        const curl = sin(13 * u - t * PI / 3 + i * .8);
        const drift = cos(7 * u - t * PI / 6);
        return [
          lipX - length * cos(a) - u * (58 + 28 * curl + 25 * drift + i * 22),
          lipY - length * sin(a) - u * 169,
          1.8 + u * (6 + 3 * drift)
        ];
      });
    }

    // After each draw a wider, paler plume drifts out and disperses.
    const breath = (t % 12) - 3.5;
    if (breath < 0 || breath > 6) return;
    const fade = ramp(0, .85, breath) * ramp(6, 2.1, breath);
    for (let i = 0; i < 5; i++) {
      smoke(ctx, Math.max(0, breath - 2.7), breath, .065 * fade, ink, age => {
        const f = age / 6;
        return [
          lipX - 2 - 64 * (1 - Math.exp(-2 * age)) - 142 * f
            + 34 * f * sin(14 * f - breath + i * 1.7),
          lipY - 7 - 193 * f ** 1.1 + 26 * f * cos(15 * f + i),
          9 + 35 * f
        ];
      });
    }
  }

  function animate() {
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const { day, evening, night, cover, sun } = prepare();
    const orbit = layer(286, 286);

    function paint(seconds) {
      // Both paths start over the cathedral. On wide screens the sun
      // crosses behind the figure and sets through the far window.
      const compact = mobile.matches;
      const time = (seconds + (compact ? 18.4 : 14.4)) % 36 - 18;
      const u = sin((clamp(time / 29 + .5) - .5) * PI);
      const x = compact ? 989 + 230 * u : 1295 + 555 * sin(1.48 * u);
      const y = 160 + 528 * u * u * (compact ? 1 : .16 + .84 * u * u);
      const amber = ramp(210, 505, y);
      const blue = ramp(555, 686, y);
      if (amber < 1) ctx.drawImage(day.canvas, 0, 0);
      if (amber && blue < 1) {
        ctx.globalAlpha = amber;
        ctx.drawImage(evening.canvas, 0, 0);
      }
      if (blue) {
        ctx.globalAlpha = blue;
        ctx.drawImage(night.canvas, 0, 0);
      }
      ctx.globalAlpha = 1;
      if (y < 685) {
        // Only composite the moving disc's bounding box.
        const left = Math.round(x) - 143, top = Math.round(y) - 143;
        orbit.clearRect(0, 0, 286, 286);
        orbit.drawImage(sun.canvas, x - 143 - left, y - 143 - top);
        orbit.globalCompositeOperation = "destination-out";
        orbit.drawImage(cover.canvas, -left, -top);
        orbit.globalCompositeOperation = "source-over";
        ctx.drawImage(orbit.canvas, left, top);
      }
      if (blue < 1) reflection(ctx, x, seconds, (.42 + .58 * amber) * (1 - blue));
      if (blue) harbourLights(ctx, seconds, blue);
      cigarette(ctx, seconds, blue);
    }

    let visible = false, paused = motion.matches, frame, last, elapsed = 0;
    function tick(now) {
      if (now - last >= 1000 / 30 - 1) {
        elapsed += Math.min(now - last, 100);
        last = now;
        paint(elapsed / 1000);
      }
      frame = requestAnimationFrame(tick);
    }
    function update() {
      cancelAnimationFrame(frame);
      toggle.setAttribute("aria-label", paused ? "Play animation" : "Pause animation");
      toggle.classList.toggle("paused", paused);
      if (visible && !paused && !document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    mobile.addEventListener("change", () => paint(elapsed / 1000));
    motion.addEventListener("change", () => { paused = motion.matches; update(); });
    toggle.addEventListener("click", () => { paused = !paused; update(); });
    document.addEventListener("visibilitychange", update);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }).observe(panel);
    paint(0);
    canvas.hidden = toggle.hidden = false;
  }

  // The unmodified illustration stays visible if decoding fails.
  print.decode().then(animate, () => {});
})();
