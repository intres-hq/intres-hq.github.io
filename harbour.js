// The print is both the first frame and the texture atlas for the animation.
(() => {
  const panel = document.querySelector(".panorama");
  const print = panel.querySelector("img");
  const canvas = panel.querySelector("canvas");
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
    // Use only the ink inside the irregular printed edge.
    const sun = layer(252, 252);
    sun.beginPath();
    sun.arc(126, 126, 126, 0, 2 * PI);
    sun.clip();
    sun.drawImage(print, 126 - 999, 126 - 169);
    day.drawImage(print, 0, 0);
    day.drawImage(print, 135, 20, 302, 298, 848, 18, 302, 298);

    const fleet = harbour(day);
    // Fade back to the repaired quay at the headline, so the stationary
    // ferry in the source image cannot show through the animated scene.
    const margin = layer(860, height);
    margin.drawImage(day.canvas, 0, 0);
    const fade = margin.createLinearGradient(560, 0, 860, 0);
    fade.addColorStop(0, "black");
    fade.addColorStop(1, "transparent");
    margin.globalCompositeOperation = "destination-in";
    margin.fillStyle = fade;
    margin.fillRect(0, 0, 860, height);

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
    cover.fillRect(0, 540, 621, height - 540);
    evening.putImageData(dusk, 0, 0);
    night.putImageData(dark, 0, 0);
    lights(night);
    return { day, evening, night, cover, sun, fleet, margin };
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

  // Lift the hulls from the print before rebuilding the quay behind them.
  function vessel(left, top, w, h, outline) {
    const boat = layer(w, h);
    boat.translate(-left, -top);
    boat.clip(new Path2D(outline));
    boat.drawImage(print, 0, 0);
    return boat.canvas;
  }

  function harbour(day) {
    const ferry = vessel(666, 546, 214, 83, `
      M668 601 L689 603 V592 H710 V583 L752 580 V549 H768 L770 578
      L774 577 V571 L790 570 V577 H795 V589 L816 588 V601
      L877 593 L866 628 L675 629 Z`);
    const yacht = vessel(1082, 610, 87, 19, `
      M1083 618 L1099 619 L1104 617 L1111 620 L1135 615 L1140 618
      L1168 616 L1165 626 L1150 628 L1087 628 Z`);

    // Continue the original rows of windows, stonework and water. All the
    // sampling comes from the same print so the grain survives at every hour.
    const patch = (x, y, w, h, source, sourceY = y) =>
      day.drawImage(print, source, sourceY, w, h, x, y, w, h);
    patch(812, 462, 19, 50, 789);
    patch(803, 511, 30, 25, 775);
    patch(692, 510, 6, 38, 699);
    for (let x = 666; x < 810; x += 48) patch(x, 548, 48, 57, 934, 543);
    patch(810, 536, 70, 67, 855);
    patch(810, 580, 40, 22, 882);
    patch(808, 515, 22, 23, 830);
    patch(827, 530, 13, 9, 840);
    for (let x = 662; x < 880; x += 55) patch(x, 602, 55, 27, 908);
    for (let x = 666; x < 882; x += 44) patch(x, 629, 44, 44, 930, 646);
    patch(1105, 510, 8, 29, 1095);
    patch(1092, 539, 50, 62, 1042);
    patch(1081, 601, 88, 27, 976);
    patch(1094, 628, 62, 90, 934, 656);
    return { ferry, yacht, deck: layer(214, 83) };
  }

  const waterView = new Path2D(`
    M620 435 H1208 L1199 493 L1205 508 L1192 522 L1197 561
    L1186 579 L1175 637 L1179 652 L1169 685 L1180 762 H620 Z`);
  const rigging = new Path2D(`
    M155 137 V0 M136 120 L155 22 L185 129`);
  const stays = new Path2D(`
    M29 129 V49 M4 138 L29 82 L45 119 M27 119 H47`);
  const yachtRig = new Path2D(`
    M26 155 V48 M7 155 L26 82 L42 155 M63 153 V75 M43 153 L63 125`);

  function boats(ctx, fleet, seconds, amber, blue) {
    const phase = seconds * PI / 18;
    const vesselLight = 1 - .25 * amber - .36 * blue;
    const ink = `rgb(${255 * vesselLight} ${224 * vesselLight} ${172 * vesselLight})`;
    ctx.save();
    ctx.clip(waterView);
    // The moored boat responds to two waves with different periods.
    const roll = .035 * sin(phase * 7) + .014 * sin(phase * 10);
    const sway = 2 * cos(phase * 5);
    const bob = 1.4 * sin(phase * 8 + .5);
    ctx.save();
    ctx.translate(1125 + sway, 626 + bob);
    ctx.rotate(roll);
    ctx.translate(-43, -162);
    ctx.strokeStyle = "#233e3e";
    ctx.lineWidth = 1.25;
    ctx.stroke(yachtRig);
    ctx.globalAlpha = vesselLight;
    ctx.drawImage(fleet.yacht, 0, 146);
    ctx.restore();
    for (let i = 0; i < 17; i++) {
      const wave = cos(phase * 10 + i * 18);
      ctx.globalAlpha = .85 - i / 21;
      ctx.fillStyle = i % 3 ? ink : "#f2ae54";
      const middle = 1125 + sway + wave * 4 + roll * i * 15;
      ctx.fillRect(middle - 11 + i / 2, 631 + i * 4 + bob, 20 - i + 3 * wave, 2);
    }
    ctx.globalAlpha = 1;

    // The ferry crosses the open water, disappearing behind the man's sleeve.
    const t = (seconds + 5) % 36 - 5;
    const x = t < 0 ? 621 + 45 * ((t + 5) / 5) ** 2 : 666 + t * 18;
    const y = 629 + 38 * ramp(0, 18, t) + 1.2 * sin(phase * 9);
    const pitch = .009 * sin(phase * 6) + .004 * sin(phase * 11);
    if (x < 1280) {
      const opacity = ramp(-5, -.8, t) * ramp(31, 29, t);
      const deck = fleet.deck;
      deck.clearRect(0, 0, 214, 83);
      deck.drawImage(fleet.ferry, 0, 0);
      deck.globalCompositeOperation = "source-atop";
      deck.fillStyle = `rgba(14, 43, 53, ${.15 * amber + .5 * blue})`;
      deck.fillRect(0, 0, 214, 83);
      if (blue) {
        deck.fillStyle = `rgba(255, 211, 128, ${blue})`;
        for (let i = 0; i < 10; i++) deck.fillRect(52 + 6.35 * i, 41 - i * .24, 3, 3.5);
      }
      deck.globalCompositeOperation = "source-over";

      // Broken bands of reflected hull follow its pitch and forward motion.
      ctx.save();
      ctx.translate(x + 106, y);
      ctx.rotate(pitch);
      for (let i = 0; i < 25; i++) {
        const wave = sin(phase * 9 + i * 11);
        const inset = i * 2 + 5 * wave + 12 * (1 + sin(i * 35 + phase * 7));
        const span = 196 - 2 * inset;
        ctx.globalAlpha = opacity * (.88 - i / 29) * (.8 + .2 * wave);
        ctx.drawImage(deck.canvas, 9 + inset, 76 - i * 2, span, 2,
          -99 + inset + wave * (5 + i * .6), 1 + i * 2.6, span, 1.5 + .52 * wave);
      }
      ctx.restore();
      ctx.fillStyle = ink;
      for (let i = 0; i < 16; i++) {
        const wake = (i * 43 + seconds * 20) % 120;
        ctx.globalAlpha = opacity * .68 * (1 - wake / 120);
        ctx.fillRect(x - wake, y - 2 + sin(i * 5) * (.8 + wake * .09), 16 + 9 * sin(i), 1.3);
      }
      ctx.globalAlpha = opacity;
      ctx.save();
      ctx.translate(x + 106, y);
      ctx.rotate(pitch);
      ctx.translate(-106, -164);
      ctx.strokeStyle = "#233c3c";
      ctx.lineWidth = 1.4;
      ctx.stroke(rigging);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.1;
      ctx.stroke(stays);
      ctx.drawImage(deck.canvas, 0, 81);
      ctx.restore();
    }
    ctx.restore();
  }

  function animate() {
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const { day, evening, night, cover, sun, fleet, margin } = prepare();
    const orbit = layer(286, 286);
    let radiusX, radiusY;

    // The panorama fills a responsive box. Compensate for its two scales
    // so the sun has the same radius in CSS pixels on both axes.
    function resizeSun() {
      const box = panel.getBoundingClientRect();
      const sx = box.width / width, sy = box.height / height;
      if (!sx || !sy) return;
      const radius = 133 * Math.min(sx, sy);
      radiusX = radius / sx;
      radiusY = radius / sy;
      paint(elapsed / 1000);
    }

    function paint(seconds) {
      // Start both arcs with the sun just breaking the eastern skyline.
      const compact = mobile.matches;
      const sunrise = compact ? 7.4 : 6.4;
      const time = (seconds + sunrise) % 36 - 18;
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
      if (!compact && amber) ctx.drawImage(margin.canvas, 0, 0);
      if (y < 685) {
        // Only composite the moving disc's bounding box.
        const left = Math.round(x) - 143, top = Math.round(y) - 143;
        orbit.clearRect(0, 0, 286, 286);
        orbit.drawImage(sun.canvas, x - radiusX - left, y - radiusY - top,
          2 * radiusX, 2 * radiusY);
        orbit.globalCompositeOperation = "destination-out";
        orbit.drawImage(cover.canvas, -left, -top);
        orbit.globalCompositeOperation = "source-over";
        ctx.drawImage(orbit.canvas, left, top);
      }
      if (blue < 1) reflection(ctx, x, seconds, (.42 + .58 * amber) * (1 - blue));
      if (blue) harbourLights(ctx, seconds, blue);
      boats(ctx, fleet, seconds, amber, blue);
    }

    let visible = false, frame, last, elapsed = 0;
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
      if (visible && !motion.matches && !document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    new ResizeObserver(resizeSun).observe(panel);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }).observe(panel);
    resizeSun();
    canvas.hidden = false;
  }

  // The unmodified illustration stays visible if decoding fails.
  print.decode().then(animate, () => {});
})();
