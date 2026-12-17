"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import {
  CalendarDays,
  ChevronRight,
  ClipboardCheck,
  Cog,
  Download,
  Factory,
  FileText,
  Fuel,
  Gauge,
  Leaf,
  Plus,
  Receipt,
  Search,
  Settings2,
  Share2,
  ShieldCheck,
  X,
  type LucideIcon,
} from "lucide-react";
import { shareVehicleReport } from "@/lib/reports/share";
import { IndicativeValueButton } from "@/components/vehicle/IndicativeValueButton";
import {
  buildVehicleCardData,
  VEHICLE_CARD_DISCLAIMER,
  type VehicleCardData,
  type VehicleCardStat,
  type VehicleCardStatKey,
} from "@/lib/vehicle/vehicle-card";
import { renderVehicleCardImage } from "@/lib/vehicle/vehicle-card-image";
import {
  formatIndicativeGbp,
  indicativeVehicleValue,
} from "@/lib/valuation/indicative-value";
import { plateFont } from "@/components/vehicle/plate-font";
import {
  hasVehicleColourSwatch,
  vehicleColourSwatchStyle,
} from "@/components/vehicle/VehicleColour";
import { VEHICLE_PLACEHOLDER_SRC } from "@/components/vehicle/VehicleImageFallback";
import type { VehicleRecord } from "@/types/vehicle";

const STAT_ICONS: Record<VehicleCardStatKey, LucideIcon> = {
  fuel: Fuel,
  engine: Cog,
  transmission: Settings2,
  mileage: Gauge,
  firstRegistered: CalendarDays,
  co2: Leaf,
  euro: ShieldCheck,
  mot: ClipboardCheck,
  tax: Receipt,
  year: Factory,
};

const STICKY_HEADER_OFFSET_PX = 72;

/** Breathing room kept above and below the detected vehicle, as a share of image height. */
const IMAGE_FRAME_PADDING = 0.035;
/** Widest frame allowed, so very low vehicles still get some height. */
const IMAGE_FRAME_MAX_ASPECT = 2;

type ImageFrame = { aspect: number; positionY: number };

/**
 * Finds the rows of a catalogue image that contain the vehicle (anything that is not
 * near-white or transparent). Returns null when pixels cannot be read, e.g. cross-origin.
 */
function measureImageContent(img: HTMLImageElement): { top: number; bottom: number } | null {
  if (!img.naturalWidth || !img.naturalHeight) return null;
  const width = 96;
  const height = Math.max(1, Math.round((width * img.naturalHeight) / img.naturalWidth));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(img, 0, 0, width, height);
  let data: Uint8ClampedArray;
  try {
    data = context.getImageData(0, 0, width, height).data;
  } catch {
    return null;
  }

  const rowHasContent = (y: number) => {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      if (data[i + 3] < 16) continue;
      if (765 - (data[i] + data[i + 1] + data[i + 2]) > 36) return true;
    }
    return false;
  };

  let top = 0;
  while (top < height && !rowHasContent(top)) top += 1;
  if (top >= height) return null;
  let bottom = height - 1;
  while (bottom > top && !rowHasContent(bottom)) bottom -= 1;
  return { top: top / height, bottom: (bottom + 1) / height };
}

function frameForImage(img: HTMLImageElement): ImageFrame | null {
  const content = measureImageContent(img);
  if (!content) return null;
  const naturalAspect = img.naturalWidth / img.naturalHeight;
  let top = Math.max(0, content.top - IMAGE_FRAME_PADDING);
  let bottom = Math.min(1, content.bottom + IMAGE_FRAME_PADDING);
  const minVisible = naturalAspect / IMAGE_FRAME_MAX_ASPECT;
  if (bottom - top < minVisible) {
    const centre = (top + bottom) / 2;
    top = Math.max(0, Math.min(1 - minVisible, centre - minVisible / 2));
    bottom = top + minVisible;
  }
  const visible = bottom - top;
  if (visible >= 0.999) return { aspect: naturalAspect, positionY: 50 };
  return {
    aspect: naturalAspect / visible,
    positionY: Math.min(100, Math.max(0, (top / (1 - visible)) * 100)),
  };
}

/** Longest the card waits for the image framing before opening with the plain 4:3 frame. */
const IMAGE_FRAME_WAIT_MS = 600;

/**
 * Loads and measures the card image ahead of opening, so the card renders at its final
 * size in its first frame. Preloads on mobile viewports, or on demand when `force` is set.
 */
function useImageFrame(src: string | null, force: boolean) {
  const [state, setState] = useState<{ src: string; frame: ImageFrame | null } | null>(null);

  useEffect(() => {
    if (!src) return;
    if (!force && !window.matchMedia("(max-width: 767px)").matches) return;
    let cancelled = false;
    const img = new window.Image();
    const settle = (frame: ImageFrame | null) => {
      if (!cancelled) setState({ src, frame });
    };
    img.onload = () => settle(frameForImage(img));
    img.onerror = () => settle(null);
    img.src = src;
    return () => {
      cancelled = true;
      img.onload = null;
      img.onerror = null;
    };
  }, [src, force]);

  const current = state?.src === src ? state : null;
  return { settled: !src || current !== null, frame: current?.frame ?? null };
}

/**
 * Mobile-only side tab that opens the Vehicle Card. Place it inside a positioned,
 * horizontally centred wrapper: the tab offsets itself to sit flush with the viewport's
 * right edge and is vertically centred on that wrapper.
 */
export function MobileVehicleCard({
  vehicle,
  openOnArrival = false,
}: {
  vehicle: VehicleRecord;
  /** Open the card once on a phone after a real check. The side tab still reopens it. */
  openOnArrival?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pendingOpen, setPendingOpen] = useState(false);
  const [openFrame, setOpenFrame] = useState<ImageFrame | null>(null);
  const tabRef = useRef<HTMLButtonElement>(null);
  const openedArrival = useRef<string | null>(null);
  const card = useMemo(() => (open ? buildVehicleCardData(vehicle) : null), [open, vehicle]);
  const image = useImageFrame(vehicle.summary.imageSrc ?? VEHICLE_PLACEHOLDER_SRC, pendingOpen || openOnArrival);

  const openCard = useCallback((frame: ImageFrame | null) => {
    setPendingOpen(false);
    setOpenFrame(frame);
    setOpen(true);
  }, []);

  useEffect(() => {
    if (!pendingOpen) return;
    if (image.settled) {
      openCard(image.frame);
      return;
    }
    const timer = window.setTimeout(() => openCard(null), IMAGE_FRAME_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [pendingOpen, image.settled, image.frame, openCard]);

  const arrivalKey = vehicle.summary.registration;
  useEffect(() => {
    if (!openOnArrival || openedArrival.current === arrivalKey) return;
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    openedArrival.current = arrivalKey;
    if (image.settled) openCard(image.frame);
    else setPendingOpen(true);
  }, [openOnArrival, arrivalKey, image.settled, image.frame, openCard]);

  function requestOpen() {
    if (image.settled) openCard(image.frame);
    else setPendingOpen(true);
  }

  const close = useCallback(() => {
    setOpen(false);
    tabRef.current?.focus({ preventScroll: true });
  }, []);

  function viewReport() {
    setOpen(false);
    requestAnimationFrame(() => {
      const report = tabRef.current?.parentElement;
      if (!report) return;
      const top = report.getBoundingClientRect().top + window.scrollY - STICKY_HEADER_OFFSET_PX;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    });
  }

  return (
    <>
      <button
        ref={tabRef}
        type="button"
        onClick={requestOpen}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Open vehicle card"
        className="absolute right-[calc(50%-50vw)] top-[calc(50%+28px)] z-40 -translate-y-1/2 flex h-[70px] w-[82px] items-center justify-center rounded-l-[18px] rounded-r-none border border-r-0 border-[#d3deec] bg-white shadow-[-8px_10px_24px_rgba(7,26,61,0.16)] transition active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue md:hidden"
      >
        <span className="relative -ml-1 flex items-center" aria-hidden>
          <Search className="h-9 w-9 text-blue" strokeWidth={2.5} />
          <Plus className="absolute -right-3 -top-1 h-[18px] w-[18px] text-blue" strokeWidth={3.2} />
        </span>
      </button>

      {open && card
        ? createPortal(
            <VehicleCardDialog
              vehicle={vehicle}
              card={card}
              imageFrame={openFrame}
              onClose={close}
              onViewReport={viewReport}
            />,
            document.body,
          )
        : null}
    </>
  );
}

function VehicleCardDialog({
  vehicle,
  card,
  imageFrame,
  onClose,
  onViewReport,
}: {
  vehicle: VehicleRecord;
  card: VehicleCardData;
  imageFrame: ImageFrame | null;
  onClose: () => void;
  onViewReport: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [shareStatus, setShareStatus] = useState("");
  const [downloading, setDownloading] = useState(false);
  const showColourSwatch = hasVehicleColourSwatch(card.colour);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
        ),
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  async function share() {
    setShareStatus("");
    const outcome = await shareVehicleReport(vehicle);
    if (outcome === "copied") setShareStatus("Link copied");
    else if (outcome === "failed") setShareStatus("Unable to share");
  }

  async function downloadImage() {
    if (downloading || !dialogRef.current) return;
    setDownloading(true);
    const indicative = indicativeVehicleValue({
      make: vehicle.summary.make,
      model: `${vehicle.summary.model} ${vehicle.summary.modelTitle ?? ""}`,
      year: vehicle.summary.year,
      mileage: vehicle.summary.latestMileage,
      fuelType: vehicle.summary.fuelType,
      vehicleCategory: vehicle.summary.vehicleCategory,
    });
    const blob = await renderVehicleCardImage({
      card,
      frame: imageFrame,
      icons: collectStatIcons(dialogRef.current),
      indicativeIcon: collectIndicativeIcon(dialogRef.current),
      indicative: { amount: indicative ? formatIndicativeGbp(indicative.amountGbp) : null },
      fontFamily: getComputedStyle(dialogRef.current).fontFamily,
    }).catch(() => null);
    setDownloading(false);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `autoviewer-${card.registration.replace(/\s+/g, "").toLowerCase()}-vehicle-card.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-navy/55 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] min-[375px]:p-4 min-[375px]:pt-[max(1rem,env(safe-area-inset-top))] min-[375px]:pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="vehicle-card-title"
        className="relative flex max-h-[calc(100dvh-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px)-2rem)] w-full max-w-[420px] flex-col overflow-y-auto overscroll-contain rounded-[24px] border-[1.5px] border-[#bfd2ec] bg-white shadow-[0_0_0_4px_rgba(255,255,255,0.3),0_24px_60px_rgba(7,26,61,0.35)]"
      >
        <div className="sticky top-0 z-10 flex shrink-0 items-center justify-between bg-white px-4 pt-2.5">
          <span className="relative block h-[21px] w-[100px]">
            <Image
              src="/autoviewer-mark-optimized.png"
              alt="AutoViewer"
              fill
              sizes="100px"
              quality={100}
              className="object-contain object-left"
            />
          </span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close vehicle card"
            className="-mr-1 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#dbe3ee] bg-white text-navy shadow-[0_2px_8px_rgba(7,26,61,0.1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue"
          >
            <X className="h-[18px] w-[18px]" strokeWidth={2.4} aria-hidden />
          </button>
        </div>

        <VehicleCardImage
          src={card.imageSrc ?? VEHICLE_PLACEHOLDER_SRC}
          alt={card.imageSrc ? card.imageAlt : "Representative image unavailable"}
          frame={imageFrame}
        />

        <p className="px-5 text-right text-[11px] leading-snug text-muted">
          <span className="block">{VEHICLE_CARD_DISCLAIMER}</span>
          {card.colour ? (
            <span className="mt-0.5 flex items-center justify-end gap-1.5 text-[12.5px] text-[#3b4a63]">
              Registered colour:
              {showColourSwatch ? (
                <span
                  className="h-3 w-3 shrink-0 rounded-full border border-slate-400/70"
                  style={vehicleColourSwatchStyle(card.colour)}
                  aria-hidden
                />
              ) : null}
              <span className="font-bold text-navy">{card.colour}</span>
            </span>
          ) : null}
        </p>

        <div className="px-4 pt-2">
          <h2
            id="vehicle-card-title"
            className="text-[22px] font-extrabold leading-[1.12] tracking-tight text-navy [overflow-wrap:anywhere] min-[375px]:text-[24px]"
          >
            {card.title}
          </h2>
          {card.variant ? (
            <p className="mt-1 text-[14px] font-medium leading-snug text-[#53627a] [overflow-wrap:anywhere]">
              {card.variant}
            </p>
          ) : null}
          <span
            className={`${plateFont.className} mt-1.5 inline-flex h-[24px] items-center rounded-[4px] border border-black/80 bg-[#fac023] px-2 text-[17px] font-semibold leading-none tracking-[0.04em] text-black`}
          >
            {card.registration}
          </span>
        </div>

        {card.stats.length > 0 ? (
          <dl
            aria-label="Vehicle facts"
            className="mx-3 mt-2 grid grid-cols-3 gap-1.5"
          >
            {card.stats.map((item) => (
              <StatTile key={item.key} item={item} />
            ))}
          </dl>
        ) : null}

        <div className="px-3 pb-3 pt-2">
          <IndicativeValueButton vehicle={vehicle} />
          <button
            type="button"
            onClick={onViewReport}
            className="mt-2 flex min-h-[46px] w-full items-center gap-3 rounded-[14px] bg-blue px-4 text-left text-white shadow-[0_8px_18px_rgba(23,105,224,0.3)] transition hover:bg-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue focus-visible:ring-offset-2"
          >
            <FileText className="h-5 w-5 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block text-[15.5px] font-bold leading-tight">View full report</span>
              <span className="block truncate text-[11.5px] leading-tight text-white/80">
                MOT history, mileage, tax and more
              </span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0" aria-hidden />
          </button>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={share}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[12px] border border-[#cfdcee] bg-white px-3 text-[14px] font-semibold text-blue transition hover:bg-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue"
            >
              <Share2 className="h-4 w-4" aria-hidden />
              Share
            </button>
            <button
              type="button"
              onClick={downloadImage}
              disabled={downloading}
              aria-busy={downloading}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[12px] border border-[#cfdcee] bg-white px-2 text-[14px] font-semibold text-blue transition hover:bg-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue disabled:cursor-wait disabled:opacity-70"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden />
              <span className="whitespace-nowrap">{downloading ? "Creating…" : "Download image"}</span>
            </button>
          </div>
          <p
            className={shareStatus ? "mt-2 text-center text-[12px] font-medium text-muted" : "sr-only"}
            role="status"
            aria-live="polite"
          >
            {shareStatus}
          </p>
        </div>
      </div>
    </div>
  );
}

/** Tightly framed catalogue image: trims empty margin above and below, never the vehicle. */
function VehicleCardImage({
  src,
  alt,
  frame,
}: {
  src: string;
  alt: string;
  frame: ImageFrame | null;
}) {
  const [loaded, setLoaded] = useState(false);
  const style: CSSProperties = { aspectRatio: frame ? String(frame.aspect) : "4 / 3" };

  return (
    <div className="relative mt-1 w-[88%] shrink-0 self-center overflow-hidden" style={style}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 767px) 100vw, 420px"
        priority
        onLoad={() => setLoaded(true)}
        className={`transition-opacity duration-150 ${frame ? "object-cover" : "object-contain"} ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
        style={frame ? { objectPosition: `50% ${frame.positionY}%` } : undefined}
      />
    </div>
  );
}

/** Tile icon SVG markup from the rendered card, with colours inlined for the exported image. */
function collectStatIcons(root: HTMLElement): Partial<Record<VehicleCardStatKey, string>> {
  const icons: Partial<Record<VehicleCardStatKey, string>> = {};
  root.querySelectorAll<HTMLElement>("[data-stat-key]").forEach((tile) => {
    const svg = tile.querySelector("svg");
    if (!svg) return;
    const key = tile.dataset.statKey as VehicleCardStatKey;
    const clone = svg.cloneNode(true) as SVGElement;
    clone.removeAttribute("class");
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", "96");
    clone.setAttribute("height", "96");
    icons[key] = new XMLSerializer().serializeToString(clone).replaceAll("currentColor", "#1769e0");
  });
  return icons;
}

function collectIndicativeIcon(root: HTMLElement): string | null {
  const svg = root.querySelector<SVGElement>("[data-indicative-value] svg");
  if (!svg) return null;
  const clone = svg.cloneNode(true) as SVGElement;
  clone.removeAttribute("class");
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", "96");
  clone.setAttribute("height", "96");
  return new XMLSerializer().serializeToString(clone).replaceAll("currentColor", "#1b7a43");
}

function StatTile({ item }: { item: VehicleCardStat }) {
  const Icon = STAT_ICONS[item.key];
  const motValid = item.key === "mot" && item.value === "Valid";
  return (
    <div
      data-stat-key={item.key}
      className="relative flex min-h-[48px] min-w-0 items-center gap-1.5 overflow-hidden rounded-[12px] border border-[#dde7f3] bg-[#f4f8fd] px-2 py-1.5 min-[375px]:min-h-[52px] min-[375px]:gap-2"
    >
      <span
        className="absolute left-2 top-0 h-[2px] w-4 rounded-b-full bg-blue/35 min-[375px]:left-2.5"
        aria-hidden
      />
      {motValid ? (
        <span
          className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500 ring-[3px] ring-emerald-500/20"
          aria-hidden
        />
      ) : null}
      <Icon
        className="h-4 w-4 shrink-0 text-blue min-[375px]:h-[18px] min-[375px]:w-[18px]"
        strokeWidth={2}
        aria-hidden
      />
      <div className="min-w-0">
        <dt className="truncate text-[8.5px] font-semibold uppercase leading-tight tracking-[0.08em] text-muted min-[375px]:text-[9px]">
          {item.label}
        </dt>
        <dd
          title={item.value}
          className="line-clamp-2 text-[12.5px] font-extrabold leading-[1.15] tracking-tight text-navy [overflow-wrap:anywhere] min-[375px]:text-[13.5px]"
        >
          {item.value}
        </dd>
      </div>
    </div>
  );
}
