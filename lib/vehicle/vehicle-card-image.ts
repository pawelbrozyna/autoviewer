import {
  isMulticolourVehicleColour,
  knownVehicleColourSwatch,
} from "@/components/vehicle/VehicleColour";
import {
  VEHICLE_CARD_DISCLAIMER,
  type VehicleCardData,
  type VehicleCardStatKey,
} from "@/lib/vehicle/vehicle-card";

/** Crop of the catalogue image that holds the vehicle, as used by the on-screen card. */
export type VehicleCardImageFrame = { aspect: number; positionY: number };

/** 1 CSS pixel on the 420px card becomes 2 pixels in the PNG. */
const S = 2;
const CARD_W = 420 * S;

const NAVY = "#071a3d";
const MUTED = "#64748b";
const VARIANT = "#53627a";
const TILE_BG = "#f4f8fd";
const TILE_BORDER = "#dde7f3";
const GREEN = "#10b981";

function s(px: number): number {
  return Math.round(px * S);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

function svgToImage(svg: string): Promise<HTMLImageElement> {
  return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
}

async function loadPlateFont(): Promise<string | null> {
  const family = "AutoViewer Plate";
  try {
    const existing = [...document.fonts].find((font) => font.family === family);
    if (existing) {
      await existing.load();
      return family;
    }
    const face = new FontFace(family, "url(/fonts/BarlowCondensed-SemiBold.ttf)", { weight: "600" });
    await face.load();
    document.fonts.add(face);
    return family;
  } catch {
    return null;
  }
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | number[],
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function setLetterSpacing(ctx: CanvasRenderingContext2D, value: string) {
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = value;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !line) {
      line = next;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = truncate(ctx, lines.slice(maxLines - 1).join(" "), maxWidth);
  return kept;
}

function truncate(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

function drawColourSwatch(ctx: CanvasRenderingContext2D, colour: string, x: number, y: number, size: number) {
  const show =
    isMulticolourVehicleColour(colour) || knownVehicleColourSwatch(colour) != null;
  if (!show) return 0;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.clip();
  if (isMulticolourVehicleColour(colour)) {
    const slices = ["#DC2626", "#FACC15", "#16803A", "#2563EB"];
    slices.forEach((fill, index) => {
      ctx.beginPath();
      ctx.moveTo(x + size / 2, y + size / 2);
      ctx.arc(
        x + size / 2,
        y + size / 2,
        size / 2,
        -Math.PI / 2 + index * (Math.PI / 2),
        -Math.PI / 2 + (index + 1) * (Math.PI / 2),
      );
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    });
  } else {
    ctx.fillStyle = knownVehicleColourSwatch(colour) ?? "#CBD5E1";
    ctx.fillRect(x, y, size, size);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2 - 0.5, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(148, 163, 184, 0.7)";
  ctx.lineWidth = 1;
  ctx.stroke();
  return size;
}

/**
 * Renders the Vehicle Card as a PNG in the same order and proportions as the on-screen card:
 * logo, large photo, disclaimer, title, plate, facts, indicative value.
 * `icons` holds the tile icon SVG markup by stat key, taken from the rendered card.
 */
export async function renderVehicleCardImage({
  card,
  frame,
  icons,
  indicative,
  indicativeIcon,
  fontFamily,
}: {
  card: VehicleCardData;
  frame: VehicleCardImageFrame | null;
  icons: Partial<Record<VehicleCardStatKey, string>>;
  indicative: { amount: string | null; tolerance: string | null };
  indicativeIcon: string | null;
  fontFamily: string;
}): Promise<Blob> {
  await document.fonts?.ready;
  const plateFamily = await loadPlateFont();
  const font = (weight: number, cssPx: number) => `${weight} ${s(cssPx)}px ${fontFamily}`;
  const plateFont = plateFamily
    ? `600 ${s(17)}px "${plateFamily}", ${fontFamily}`
    : font(600, 17);

  const measureHost = document.createElement("canvas").getContext("2d");
  if (!measureHost) throw new Error("Canvas is not available");

  const titleWidth = s(420 - 32);
  measureHost.font = font(800, 24);
  const titleLines = wrapLines(measureHost, card.title, titleWidth, 3);
  measureHost.font = font(500, 14);
  const variantLine = card.variant ? truncate(measureHost, card.variant, titleWidth) : null;

  const [logo, photo, iconImages, valueIcon] = await Promise.all([
    loadImage("/autoviewer-mark-optimized.png"),
    loadImage(card.imageSrc ?? "/placeholders/vehicle-placeholder.webp").catch(() => null),
    Promise.all(
      card.stats.map((item) => {
        const svg = icons[item.key];
        return svg ? svgToImage(svg).catch(() => null) : Promise.resolve(null);
      }),
    ),
    indicativeIcon ? svgToImage(indicativeIcon).catch(() => null) : Promise.resolve(null),
  ]);

  const margin = s(16);
  const imageW = Math.round(CARD_W * 0.88);
  const imageH = Math.round(imageW / (frame?.aspect ?? 4 / 3));
  const rows = Math.ceil(card.stats.length / 3);
  const tileH = s(52);
  const tileGap = s(6);
  const gridH = rows > 0 ? rows * tileH + (rows - 1) * tileGap : 0;

  const headerH = s(10) + s(36);
  let body = headerH + s(4) + imageH;
  body += s(14);
  if (card.colour) body += s(2) + s(14);
  body += s(8) + titleLines.length * s(27);
  if (variantLine) body += s(4) + s(16);
  body += s(6) + s(24);
  if (rows > 0) body += s(8) + gridH;
  body += s(8) + s(58) + s(12);

  const width = CARD_W + margin * 2;
  const height = body + margin * 2;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");

  ctx.fillStyle = "#eef3fa";
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.shadowColor = "rgba(7, 26, 61, 0.14)";
  ctx.shadowBlur = s(18);
  ctx.shadowOffsetY = s(8);
  roundedRect(ctx, margin, margin, CARD_W, body, s(24));
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();
  roundedRect(ctx, margin, margin, CARD_W, body, s(24));
  ctx.lineWidth = s(1.5);
  ctx.strokeStyle = "#bfd2ec";
  ctx.stroke();

  const cardX = margin;
  const cardY = margin;
  const logoH = s(21);
  const logoW = (logo.naturalWidth / logo.naturalHeight) * logoH;
  ctx.drawImage(logo, cardX + s(16), cardY + s(10) + (s(36) - logoH) / 2, logoW, logoH);

  const imageX = cardX + Math.round((CARD_W - imageW) / 2);
  const imageY = cardY + headerH + s(4);
  if (photo) {
    const nw = photo.naturalWidth;
    const nh = photo.naturalHeight;
    if (frame) {
      const visible = Math.min(1, nw / nh / frame.aspect);
      const sh = visible * nh;
      const sy = (frame.positionY / 100) * (nh - sh);
      ctx.drawImage(photo, 0, sy, nw, sh, imageX, imageY, imageW, imageH);
    } else {
      const scale = Math.min(imageW / nw, imageH / nh);
      const dw = nw * scale;
      const dh = nh * scale;
      ctx.drawImage(photo, imageX + (imageW - dw) / 2, imageY + (imageH - dh) / 2, dw, dh);
    }
  }

  let y = imageY + imageH;
  const textRight = cardX + CARD_W - s(20);
  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.font = font(400, 11);
  ctx.fillStyle = MUTED;
  y += s(14);
  ctx.fillText(VEHICLE_CARD_DISCLAIMER, textRight, y);
  if (card.colour) {
    y += s(2) + s(14);
    ctx.font = font(700, 12.5);
    const colourWidth = ctx.measureText(card.colour).width;
    ctx.font = font(400, 12.5);
    const prefix = "Registered colour:";
    const prefixWidth = ctx.measureText(prefix).width;
    const swatchSize = s(12);
    const gap = s(6);
    const hasSwatch = isMulticolourVehicleColour(card.colour) || knownVehicleColourSwatch(card.colour) != null;
    const swatchBlock = hasSwatch ? gap + swatchSize : 0;
    const groupW = prefixWidth + gap + swatchBlock + colourWidth;
    const groupX = textRight - groupW;
    ctx.fillStyle = "#3b4a63";
    ctx.textAlign = "left";
    ctx.fillText(prefix, groupX, y);
    if (hasSwatch) {
      drawColourSwatch(ctx, card.colour, groupX + prefixWidth + gap, y - swatchSize + s(3), swatchSize);
    }
    ctx.font = font(700, 12.5);
    ctx.fillStyle = NAVY;
    ctx.fillText(card.colour, groupX + prefixWidth + gap + swatchBlock, y);
  }

  const textLeft = cardX + s(16);
  y += s(8);
  ctx.textAlign = "left";
  ctx.font = font(800, 24);
  ctx.fillStyle = NAVY;
  for (const line of titleLines) {
    y += s(27);
    ctx.fillText(line, textLeft, y - s(4));
  }
  if (variantLine) {
    y += s(4) + s(16);
    ctx.font = font(500, 14);
    ctx.fillStyle = VARIANT;
    ctx.fillText(variantLine, textLeft, y);
  }

  y += s(6);
  ctx.font = plateFont;
  setLetterSpacing(ctx, `${s(17) * 0.04}px`);
  const plateText = card.registration;
  const plateW = ctx.measureText(plateText).width + s(16);
  const plateH = s(24);
  roundedRect(ctx, textLeft, y, plateW, plateH, s(4));
  ctx.fillStyle = "#fac023";
  ctx.fill();
  ctx.lineWidth = Math.max(1, s(1));
  ctx.strokeStyle = "rgba(0, 0, 0, 0.8)";
  ctx.stroke();
  ctx.fillStyle = "#000000";
  ctx.textBaseline = "middle";
  ctx.fillText(plateText, textLeft + s(8), y + plateH / 2 + s(0.5));
  setLetterSpacing(ctx, "0px");
  ctx.textBaseline = "alphabetic";
  y += plateH;

  if (rows > 0) {
    y += s(8);
    const statsLeft = cardX + s(12);
    const statsW = CARD_W - s(24);
    const tileW = (statsW - tileGap * 2) / 3;
    card.stats.forEach((item, index) => {
      const x = statsLeft + (index % 3) * (tileW + tileGap);
      const top = y + Math.floor(index / 3) * (tileH + tileGap);
      roundedRect(ctx, x, top, tileW, tileH, s(12));
      ctx.fillStyle = TILE_BG;
      ctx.fill();
      ctx.lineWidth = Math.max(1, s(1));
      ctx.strokeStyle = TILE_BORDER;
      ctx.stroke();

      roundedRect(ctx, x + s(10), top, s(16), s(2), [0, 0, s(2), s(2)]);
      ctx.fillStyle = "rgba(23, 105, 224, 0.35)";
      ctx.fill();

      if (item.key === "mot" && item.value === "Valid") {
        ctx.beginPath();
        ctx.arc(x + tileW - s(8), top + s(8), s(5), 0, Math.PI * 2);
        ctx.fillStyle = "rgba(16, 185, 129, 0.2)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + tileW - s(8), top + s(8), s(3), 0, Math.PI * 2);
        ctx.fillStyle = GREEN;
        ctx.fill();
      }

      const icon = iconImages[index];
      const iconSize = s(18);
      const iconLeft = x + s(8);
      if (icon) ctx.drawImage(icon, iconLeft, top + (tileH - iconSize) / 2, iconSize, iconSize);

      const labelLeft = iconLeft + iconSize + s(6);
      const labelW = x + tileW - s(8) - labelLeft;
      ctx.font = font(600, 9);
      setLetterSpacing(ctx, `${s(9) * 0.08}px`);
      ctx.fillStyle = MUTED;
      ctx.fillText(truncate(ctx, item.label.toUpperCase(), labelW), labelLeft, top + s(22));
      setLetterSpacing(ctx, "0px");
      ctx.font = font(800, 13.5);
      ctx.fillStyle = NAVY;
      ctx.fillText(truncate(ctx, item.value, labelW), labelLeft, top + s(38));
    });
    y += gridH;
  }

  y += s(8);
  const valueX = cardX + s(12);
  const valueW = CARD_W - s(24);
  const valueH = s(58);
  roundedRect(ctx, valueX, y, valueW, valueH, s(12));
  ctx.fillStyle = "#f3faf6";
  ctx.fill();
  ctx.lineWidth = Math.max(1, s(1));
  ctx.strokeStyle = "#c5e3d1";
  ctx.stroke();
  roundedRect(ctx, valueX + s(10), y, s(16), s(2), [0, 0, s(2), s(2)]);
  ctx.fillStyle = "#1b7a43";
  ctx.fill();

  const valueIconSize = s(18);
  const valueIconLeft = valueX + s(12);
  if (valueIcon) {
    ctx.drawImage(valueIcon, valueIconLeft, y + (valueH - valueIconSize) / 2, valueIconSize, valueIconSize);
  }
  const valueTextLeft = valueIconLeft + valueIconSize + s(10);
  ctx.textBaseline = "middle";
  ctx.textAlign = "right";
  ctx.font = font(600, 13);
  ctx.fillStyle = "#3e6b50";
  const tolerance = indicative.amount ? indicative.tolerance : null;
  if (tolerance) ctx.fillText(tolerance, valueX + valueW - s(12), y + valueH / 2);
  const toleranceWidth = tolerance ? ctx.measureText(tolerance).width + s(12) : 0;
  const valueTextWidth = valueX + valueW - s(12) - toleranceWidth - valueTextLeft;
  ctx.textAlign = "left";
  ctx.font = font(600, 11);
  setLetterSpacing(ctx, `${s(11) * 0.08}px`);
  ctx.fillText("INDICATIVE VALUE", valueTextLeft, y + valueH / 2 - s(12));
  setLetterSpacing(ctx, "0px");
  ctx.font = font(800, indicative.amount ? 22 : 14);
  ctx.fillStyle = indicative.amount ? "#143026" : "#3e6b50";
  ctx.fillText(truncate(ctx, indicative.amount ?? "Not available", valueTextWidth), valueTextLeft, y + valueH / 2 + s(10));

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG export failed"))), "image/png");
  });
}
