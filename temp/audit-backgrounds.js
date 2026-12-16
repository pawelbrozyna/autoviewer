/**
 * Read-only background audit for public/cars/*.webp
 * Does not write or modify any image files.
 */
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const CARS = path.resolve("public/cars");
const OUT = path.resolve("temp/autoviewer-background-audit.md");
const OUT_JSON = path.resolve("temp/autoviewer-background-audit-data.json");

const W = 1000;
const H = 750;

/** Visually pure white on a white card (compression often lands at 253-255). */
const PURE = 250;
/** Soft contact shadow under tyres can sit around here; still OK if localized. */
const SOFT_SHADOW = 236;
/** Below this in edge/corner background → studio floor / tint. */
const TINT_AVG = 246;

function pix(data, x, y) {
  const i = (y * W + x) * 3;
  return [data[i], data[i + 1], data[i + 2]];
}

function avgRGB(r, g, b) {
  return (r + g + b) / 3;
}

function chroma(r, g, b) {
  return Math.max(r, g, b) - Math.min(r, g, b);
}

function isPureWhite(r, g, b) {
  return avgRGB(r, g, b) >= PURE && chroma(r, g, b) <= 6;
}

function isSoftNeutral(r, g, b) {
  const a = avgRGB(r, g, b);
  return a >= SOFT_SHADOW && chroma(r, g, b) <= 12;
}

function isStudioTint(r, g, b) {
  if (isPureWhite(r, g, b)) return false;
  const a = avgRGB(r, g, b);
  // Light grey / beige / blueish off-white that reads as a card block
  if (a < TINT_AVG && a >= 180 && chroma(r, g, b) <= 30) return true;
  if (a >= TINT_AVG && a < PURE && chroma(r, g, b) > 8) return true; // warm/cool off-white
  return false;
}

function patchStats(data, x0, y0, w, h, pred) {
  let hit = 0;
  let n = 0;
  let sum = 0;
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const [r, g, b] = pix(data, x, y);
      n++;
      sum += avgRGB(r, g, b);
      if (pred(r, g, b)) hit++;
    }
  }
  return { ratio: hit / n, mean: sum / n, n };
}

/** Flood near-white from borders; returns visited mask + tinted-bg counts by region. */
function floodBg(data) {
  const visited = new Uint8Array(W * H);
  const q = new Int32Array(W * H);
  let qh = 0;
  let qt = 0;

  function seedOk(r, g, b) {
    return avgRGB(r, g, b) >= 248 && chroma(r, g, b) <= 10;
  }
  function expandOk(r, g, b) {
    // Stay in studio backdrop / soft floor; stop at body, tyres, glass, etc.
    const a = avgRGB(r, g, b);
    return a >= 220 && chroma(r, g, b) <= 24;
  }

  function push(x, y, seed) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const idx = y * W + x;
    if (visited[idx]) return;
    const [r, g, b] = pix(data, x, y);
    if (seed ? !seedOk(r, g, b) : !expandOk(r, g, b)) return;
    visited[idx] = 1;
    q[qt++] = idx;
  }

  for (let x = 0; x < W; x++) {
    push(x, 0, true);
    push(x, H - 1, true);
  }
  for (let y = 0; y < H; y++) {
    push(0, y, true);
    push(W - 1, y, true);
  }

  while (qh < qt) {
    const idx = q[qh++];
    const x = idx % W;
    const y = (idx / W) | 0;
    push(x + 1, y, false);
    push(x - 1, y, false);
    push(x, y + 1, false);
    push(x, y - 1, false);
  }

  let bg = 0;
  let tinted = 0;
  let soft = 0;
  let pure = 0;
  // Regional tint among flooded pixels only
  let botTint = 0;
  let botN = 0;
  let leftTint = 0;
  let leftN = 0;
  let rightTint = 0;
  let rightN = 0;
  let topTint = 0;
  let topN = 0;
  let blTint = 0;
  let blN = 0;
  let brTint = 0;
  let brN = 0;
  // Long downward studio glow: soft/grey in bottom gutters even when 1px corners stay white.
  let gutterSum = 0;
  let gutterN = 0;
  let gutterSoft = 0;
  let botSoft = 0;
  let botSoftN = 0;
  let glowRows = 0;

  let minX = W;
  let maxX = -1;
  let minY = H;
  let maxY = -1;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      if (!visited[idx]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        continue;
      }
      bg++;
      const [r, g, b] = pix(data, x, y);
      const a = avgRGB(r, g, b);
      if (isPureWhite(r, g, b)) pure++;
      else if (isStudioTint(r, g, b)) tinted++;
      else if (isSoftNeutral(r, g, b)) soft++;
      else if (a < PURE) tinted++; // residual off-white

      const tint = isStudioTint(r, g, b) || (a < TINT_AVG && chroma(r, g, b) <= 30);
      const notPure = a < PURE || chroma(r, g, b) > 6;

      if (y >= Math.floor(H * 0.85)) {
        botN++;
        if (tint) botTint++;
      }
      if (y >= Math.floor(H * 0.7)) {
        botSoftN++;
        if (notPure && a >= 200) botSoft++;
      }
      if (x < Math.floor(W * 0.1)) {
        leftN++;
        if (tint) leftTint++;
      }
      if (x >= Math.floor(W * 0.9)) {
        rightN++;
        if (tint) rightTint++;
      }
      if (y < Math.floor(H * 0.1)) {
        topN++;
        if (tint) topTint++;
      }
      if (x < 40 && y >= H - 40) {
        blN++;
        if (tint) blTint++;
      }
      if (x >= W - 40 && y >= H - 40) {
        brN++;
        if (tint) brTint++;
      }
      // Side gutters in lower 30%: long floor glow shows here (Trooper-style).
      if (y >= Math.floor(H * 0.7) && (x < 160 || x >= W - 160)) {
        gutterN++;
        gutterSum += a;
        if (notPure && a >= 200) gutterSoft++;
      }
    }
  }

  // How far up the soft glow rises in side gutters (rows with mean < 248).
  for (let y = H - 1; y >= Math.floor(H * 0.45); y--) {
    let s = 0;
    let n = 0;
    for (let x = 0; x < 160; x += 2) {
      if (!visited[y * W + x]) continue;
      s += avgRGB(...pix(data, x, y));
      n++;
    }
    for (let x = W - 160; x < W; x += 2) {
      if (!visited[y * W + x]) continue;
      s += avgRGB(...pix(data, x, y));
      n++;
    }
    if (n < 8) continue;
    if (s / n < 248) glowRows++;
    else if (glowRows > 0) break;
  }

  // Horizon: among flooded bottom half, detect vertical brightness step
  let horizon = false;
  const bandMeans = [];
  for (let band = 0; band < 8; band++) {
    const y0 = Math.floor(H * 0.5 + band * (H * 0.5) / 8);
    const y1 = Math.floor(H * 0.5 + (band + 1) * (H * 0.5) / 8);
    let s = 0;
    let n = 0;
    for (let y = y0; y < y1; y += 2) {
      for (let x = 0; x < W; x += 4) {
        if (!visited[y * W + x]) continue;
        s += avgRGB(...pix(data, x, y));
        n++;
      }
    }
    if (n > 20) bandMeans.push(s / n);
  }
  for (let i = 1; i < bandMeans.length; i++) {
    if (Math.abs(bandMeans[i] - bandMeans[i - 1]) > 5) horizon = true;
  }

  return {
    visited,
    bg,
    tinted,
    soft,
    pure,
    tintedRatio: bg ? tinted / bg : 0,
    softRatio: bg ? soft / bg : 0,
    pureRatio: bg ? pure / bg : 0,
    botTintRatio: botN ? botTint / botN : 0,
    leftTintRatio: leftN ? leftTint / leftN : 0,
    rightTintRatio: rightN ? rightTint / rightN : 0,
    topTintRatio: topN ? topTint / topN : 0,
    blTintRatio: blN ? blTint / blN : 0,
    brTintRatio: brN ? brTint / brN : 0,
    gutterMean: gutterN ? gutterSum / gutterN : 255,
    gutterSoftRatio: gutterN ? gutterSoft / gutterN : 0,
    botSoftRatio: botSoftN ? botSoft / botSoftN : 0,
    glowRows,
    longGlow: glowRows >= 36 || (gutterN > 200 && gutterSum / gutterN < 247),
    horizon,
    vehicle:
      maxX >= minX
        ? {
            minX,
            maxX,
            minY,
            maxY,
            w: maxX - minX + 1,
            h: maxY - minY + 1,
            touchesL: minX <= 3,
            touchesR: maxX >= W - 4,
            touchesT: minY <= 3,
            touchesB: maxY >= H - 4,
          }
        : null,
  };
}

function bodyCoreStats(data, visited) {
  let sum = 0;
  let n = 0;
  let light = 0;
  const y0 = Math.floor(H * 0.28);
  const y1 = Math.floor(H * 0.72);
  const x0 = Math.floor(W * 0.22);
  const x1 = Math.floor(W * 0.78);
  for (let y = y0; y < y1; y += 2) {
    for (let x = x0; x < x1; x += 2) {
      if (visited[y * W + x]) continue;
      const [r, g, b] = pix(data, x, y);
      const a = avgRGB(r, g, b);
      sum += a;
      n++;
      if (a >= 190 && chroma(r, g, b) <= 20) light++;
    }
  }
  return {
    mean: n ? sum / n : 128,
    lightBody: n > 80 && sum / n >= 188,
    lightRatio: n ? light / n : 0,
  };
}

/** Tyre/ground contact: non-bg pixels in bottom band adjacent to tinted bg. */
function tyreEdgeRisk(data, visited) {
  let contact = 0;
  const y0 = Math.floor(H * 0.78);
  for (let y = y0; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const idx = y * W + x;
      if (visited[idx]) continue;
      // dark-ish tyre / lower body
      const [r, g, b] = pix(data, x, y);
      if (avgRGB(r, g, b) > 170) continue;
      for (const [dx, dy] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]) {
        const nx = x + dx;
        const ny = y + dy;
        if (!visited[ny * W + nx]) continue;
        const [rr, gg, bb] = pix(data, nx, ny);
        if (isStudioTint(rr, gg, bb) || avgRGB(rr, gg, bb) < TINT_AVG) {
          contact++;
          break;
        }
      }
    }
  }
  return contact > 120;
}

function antennaRisk(data, visited) {
  let hits = 0;
  for (let y = 0; y < Math.floor(H * 0.32); y++) {
    for (let x = 2; x < W - 2; x++) {
      if (visited[y * W + x]) continue;
      // thin: bg on both left and right within 3px
      let leftBg = false;
      let rightBg = false;
      for (let d = 1; d <= 3; d++) {
        if (visited[y * W + (x - d)]) leftBg = true;
        if (visited[y * W + (x + d)]) rightBg = true;
      }
      if (!(leftBg && rightBg)) continue;
      for (const d of [-1, 1]) {
        const nx = x + d;
        if (!visited[y * W + nx]) continue;
        const [r, g, b] = pix(data, nx, y);
        if (isStudioTint(r, g, b) || avgRGB(r, g, b) < TINT_AVG) {
          hits++;
          break;
        }
      }
    }
  }
  return hits > 40;
}

function analyze(data, filename) {
  // Outer edge lines (true card bleed)
  const edgeBottom = patchStats(data, 0, H - 1, W, 1, (r, g, b) => !isPureWhite(r, g, b));
  const edgeTop = patchStats(data, 0, 0, W, 1, (r, g, b) => !isPureWhite(r, g, b));
  const edgeLeft = patchStats(data, 0, 0, 1, H, (r, g, b) => !isPureWhite(r, g, b));
  const edgeRight = patchStats(data, W - 1, 0, 1, H, (r, g, b) => !isPureWhite(r, g, b));

  const cTL = patchStats(data, 0, 0, 28, 28, isStudioTint);
  const cTR = patchStats(data, W - 28, 0, 28, 28, isStudioTint);
  const cBL = patchStats(data, 0, H - 28, 28, 28, isStudioTint);
  const cBR = patchStats(data, W - 28, H - 28, 28, 28, isStudioTint);

  // Corner mean darkness (studio floor often drops mean even without hard tint flag)
  const cornerFloor =
    (cBL.mean < 248 && cBL.ratio > 0.05) ||
    (cBR.mean < 248 && cBR.ratio > 0.05) ||
    cBL.ratio > 0.12 ||
    cBR.ratio > 0.12;

  const flood = floodBg(data);
  const body = bodyCoreStats(data, flood.visited);
  const tyreRisk = tyreEdgeRisk(data, flood.visited);
  const antRisk = antennaRisk(data, flood.visited);

  // Localized soft shadow under car: soft flooded pixels concentrated mid-bottom, corners pure
  const cornersWhite =
    cTL.ratio < 0.08 &&
    cTR.ratio < 0.08 &&
    cBL.ratio < 0.1 &&
    cBR.ratio < 0.1 &&
    cBL.mean >= 247 &&
    cBR.mean >= 247 &&
    cTL.mean >= 247 &&
    cTR.mean >= 247;

  const edgesWhite =
    edgeBottom.ratio < 0.08 &&
    edgeTop.ratio < 0.08 &&
    edgeLeft.ratio < 0.08 &&
    edgeRight.ratio < 0.08;

  // Trooper-style: long soft downward glow in side gutters even when corners stay #FFFFFF.
  const longGlow =
    flood.longGlow || flood.gutterSoftRatio > 0.28 || flood.botSoftRatio > 0.35;

  const broadFloor =
    flood.botTintRatio > 0.22 ||
    (flood.blTintRatio > 0.18 && flood.brTintRatio > 0.18) ||
    cornerFloor ||
    longGlow;

  const sideTint =
    flood.leftTintRatio > 0.18 ||
    flood.rightTintRatio > 0.18 ||
    edgeLeft.ratio > 0.15 ||
    edgeRight.ratio > 0.15;

  const gradient =
    flood.tintedRatio > 0.14 ||
    (flood.horizon && flood.botTintRatio > 0.1) ||
    flood.topTintRatio > 0.15 ||
    longGlow;

  // Tiny tyre contact shadow OK. Long gutter glow is NOT OK despite white edges.
  const okSoftShadow =
    cornersWhite &&
    edgesWhite &&
    !sideTint &&
    !longGlow &&
    flood.leftTintRatio < 0.1 &&
    flood.rightTintRatio < 0.1 &&
    flood.blTintRatio < 0.12 &&
    flood.brTintRatio < 0.12 &&
    flood.tintedRatio < 0.08 &&
    flood.botSoftRatio < 0.18 &&
    flood.gutterSoftRatio < 0.15 &&
    flood.gutterMean >= 249 &&
    flood.glowRows < 20;

  const needsCleanup =
    !okSoftShadow &&
    (broadFloor || sideTint || gradient || !cornersWhite || !edgesWhite || longGlow);

  const reasons = [];
  if (longGlow) reasons.push("long soft studio glow / downward shading");
  if (broadFloor && !longGlow) reasons.push("grey bottom floor");
  if (flood.botTintRatio > 0.22 && !longGlow) reasons.push("grey bottom floor");
  if (flood.horizon && flood.botTintRatio > 0.12) reasons.push("visible horizon");
  if (sideTint) reasons.push("off-white left/right edges");
  if (cBL.ratio > 0.1 || cBR.ratio > 0.1 || cTL.ratio > 0.1 || cTR.ratio > 0.1) {
    reasons.push("tinted corners");
  }
  if (flood.tintedRatio > 0.14) reasons.push("visible studio gradient");
  if (flood.horizon && flood.tintedRatio > 0.08) reasons.push("visible studio sweep");

  let group = "A";
  if (okSoftShadow) {
    group = "A";
    reasons.length = 0;
  } else if (!needsCleanup) {
    group = "A";
    reasons.length = 0;
  } else {
    const v = flood.vehicle;
    const fills =
      v &&
      v.w > W * 0.94 &&
      v.h > H * 0.9 &&
      (v.touchesL || v.touchesR) &&
      (v.touchesT || v.touchesB);

    if (fills || flood.bg < W * H * 0.15) {
      group = "D";
      reasons.push("background integral / vehicle fills frame");
    } else if (body.lightBody && (broadFloor || longGlow || flood.tintedRatio > 0.1)) {
      group = "C";
      reasons.push("cleanup risks white bodywork");
    } else if (body.lightRatio > 0.4 && (longGlow || flood.tintedRatio > 0.1)) {
      group = "C";
      reasons.push("cleanup risks chrome");
    } else if (antRisk) {
      group = "C";
      reasons.push("antenna intersects non-white background");
    } else if (tyreRisk && (broadFloor || longGlow)) {
      group = "C";
      reasons.push("cleanup risks tyre edge");
    } else if (
      v &&
      (v.touchesL || v.touchesR) &&
      sideTint &&
      (flood.leftTintRatio > 0.35 || flood.rightTintRatio > 0.35)
    ) {
      group = "C";
      reasons.push("cleanup risks body edges at frame");
    } else {
      group = "B";
      if (!reasons.length) reasons.push("off-white studio floor/edges");
    }
  }

  return {
    filename,
    group,
    reasons: [...new Set(reasons)],
    metrics: {
      edges: {
        bottom: +edgeBottom.ratio.toFixed(3),
        top: +edgeTop.ratio.toFixed(3),
        left: +edgeLeft.ratio.toFixed(3),
        right: +edgeRight.ratio.toFixed(3),
      },
      corners: {
        tl: +cTL.ratio.toFixed(3),
        tr: +cTR.ratio.toFixed(3),
        bl: +cBL.ratio.toFixed(3),
        br: +cBR.ratio.toFixed(3),
        blMean: +cBL.mean.toFixed(1),
        brMean: +cBR.mean.toFixed(1),
      },
      flood: {
        tinted: +flood.tintedRatio.toFixed(3),
        soft: +flood.softRatio.toFixed(3),
        bot: +flood.botTintRatio.toFixed(3),
        left: +flood.leftTintRatio.toFixed(3),
        right: +flood.rightTintRatio.toFixed(3),
        bl: +flood.blTintRatio.toFixed(3),
        br: +flood.brTintRatio.toFixed(3),
        gutterMean: +flood.gutterMean.toFixed(1),
        gutterSoft: +flood.gutterSoftRatio.toFixed(3),
        botSoft: +flood.botSoftRatio.toFixed(3),
        glowRows: flood.glowRows,
        longGlow: flood.longGlow,
        horizon: flood.horizon,
      },
      bodyMean: +body.mean.toFixed(1),
      lightBody: body.lightBody,
    },
  };
}

async function loadRaw(filePath) {
  const { data, info } = await sharp(filePath, { failOn: "error" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.width !== W || info.height !== H || info.channels < 3) {
    return { error: `${info.width}x${info.height} ch${info.channels}`, data: null };
  }
  return { error: null, data };
}

async function main() {
  const only = process.argv[2];
  const files = (
    only
      ? [only.replace(/^.*[\\/]/, "")]
      : fs.readdirSync(CARS).filter((f) => f.toLowerCase().endsWith(".webp"))
  ).sort();

  const results = [];
  let i = 0;
  for (const file of files) {
    i++;
    if (i % 100 === 0) process.stderr.write(`scanned ${i}/${files.length}\n`);
    try {
      const { error, data } = await loadRaw(path.join(CARS, file));
      if (error || !data) {
        results.push({
          filename: file,
          group: "D",
          reasons: [`unexpected size ${error}; do not auto-process`],
          metrics: null,
        });
        continue;
      }
      results.push(analyze(data, file));
    } catch (e) {
      results.push({
        filename: file,
        group: "D",
        reasons: [`unreadable: ${e.message}`],
        metrics: null,
      });
    }
  }

  const A = results.filter((r) => r.group === "A");
  const B = results.filter((r) => r.group === "B");
  const C = results.filter((r) => r.group === "C");
  const D = results.filter((r) => r.group === "D");
  const need = B.length + C.length + D.length;
  const pct = ((need / results.length) * 100).toFixed(1);

  const lines = [];
  lines.push("# AutoViewer vehicle image background audit");
  lines.push("");
  lines.push("Read-only. No images were modified, moved, renamed, resized, or recompressed.");
  lines.push("");
  lines.push("## Executive answers");
  lines.push("");
  lines.push(`- **How many images actually need changing?** ${need} (${pct}% of ${results.length})`);
  lines.push(`- **How many can be safely fixed automatically?** ${B.length} (group B)`);
  lines.push(`- **How many need manual review?** ${C.length} (group C)`);
  lines.push(
    `- **Is a batch cleanup technically safe without changing the vehicles themselves?** ${
      B.length > 0
        ? `Partially. A careful edge-flood white replacement limited to **group B only** (${B.length} files) should be able to remove studio floor/edge tint without editing vehicle pixels. **Do not** batch-process groups C (${C.length}) or D (${D.length}).`
        : "No: there are no group-B files suitable for automatic batch cleanup."
    }`,
  );
  lines.push("");
  lines.push("## Summary counts");
  lines.push("");
  lines.push("| Group | Meaning | Count |");
  lines.push("| --- | --- | ---: |");
  lines.push(`| A | Already OK | ${A.length} |`);
  lines.push(`| B | Safe to clean automatically | ${B.length} |`);
  lines.push(`| C | Manual review | ${C.length} |`);
  lines.push(`| D | Do not touch | ${D.length} |`);
  lines.push(`| **Total scanned** | | **${results.length}** |`);
  lines.push(`| Requiring cleanup (B+C+D) | | ${need} (${pct}%) |`);
  lines.push("");
  lines.push("## Method");
  lines.push("");
  lines.push(
    "Each 1000x750 WebP was decoded to raw RGB. Checks used: 1px outer edges; 28x28 corners; flood-fill from border through near-white studio tones to isolate background from the vehicle; tint ratios only on flooded background pixels in bottom 15%, left/right 10%, and bottom corner patches; vertical band means for horizon/sweep; non-flooded core brightness for light bodywork/chrome risk; dark lower-edge adjacency to tinted floor for tyre risk; thin top structures against tinted bg for antenna risk.",
  );
  lines.push("");
  lines.push(
    "Localized soft contact shadow under the car with pure-white corners and edges is treated as **A (OK)**. Broad grey floors, side edge tint, or tinted corners that would show as a rectangle on a white card are treated as needing change.",
  );
  lines.push("");

  function dumpGroup(label, title, rows) {
    lines.push(`## ${label} — ${title} (${rows.length})`);
    lines.push("");
    if (!rows.length) {
      lines.push("_None._");
      lines.push("");
      return;
    }
    for (const r of rows) {
      lines.push(`- \`${r.filename}\` — ${r.reasons.join("; ") || "background inconsistent"}`);
    }
    lines.push("");
  }

  dumpGroup("B", "Safe to clean automatically", B);
  dumpGroup("C", "Manual review", C);
  dumpGroup("D", "Do not touch", D);

  lines.push("## Group A");
  lines.push("");
  lines.push(
    `${A.length} images met the white-card standard (white outer edges and corners; only localized soft grounding shadow). Full A filename list omitted for length; see \`${path.basename(OUT_JSON)}\` field \`A_filenames\` if needed.`,
  );
  lines.push("");
  lines.push("## Manual-review notes");
  lines.push("");
  lines.push("- **C / white or light bodywork:** studio floor RGB overlaps paint and reflections; auto matte often eats edges or creates halos.");
  lines.push("- **C / tyre edge:** tread and sidewall sit inside grey floor; aggressive whitening clips or softens tyres.");
  lines.push("- **C / antenna:** thin roof antennas against tinted sweep are easy to erase.");
  lines.push("- **D:** vehicle fills the frame or background cannot be separated reliably from border flood.");
  lines.push("");
  lines.push(`Generated: ${new Date().toISOString()}`);
  lines.push("");

  fs.writeFileSync(OUT, lines.join("\n"), "utf8");
  fs.writeFileSync(
    OUT_JSON,
    JSON.stringify(
      {
        total: results.length,
        counts: { A: A.length, B: B.length, C: C.length, D: D.length, need },
        B,
        C,
        D,
        A_filenames: A.map((r) => r.filename),
      },
      null,
      2,
    ),
  );

  console.log("SUMMARY");
  console.log(`total=${results.length}`);
  console.log(`A_ok=${A.length}`);
  console.log(`B_safe_auto=${B.length}`);
  console.log(`C_manual=${C.length}`);
  console.log(`D_do_not_touch=${D.length}`);
  console.log(`need_changing=${need}`);
  console.log(`report=${OUT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
