"use client";

// src/components/sculptures/room-preview/RoomPreviewEditor.tsx
// "Voir chez moi": the visitor picks a photo of their room and places the
// sculpture's cut-out on it (drag, pinch, wheel, sliders). Optional real-size
// mode: they mark an object of known length on the photo and the sculpture is
// scaled to its true height. The photo never leaves the browser.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Download,
  FlipHorizontal2,
  ImagePlus,
  Loader2,
  RotateCw,
  Ruler,
  Scaling,
  Share2,
  ShieldCheck,
  Sun,
} from "lucide-react";

import { track } from "@/lib/analytics/track";
import { resolveHeightCm } from "@/lib/room-preview/dimensions";
import { cn } from "@/lib/utils";

import { composeRoomImage, shadowMetrics, type Placement } from "./compose";

type Props = {
  cutoutUrl: string;
  title: string;
  slug: string;
  dimensions: string | null;
  caption: string;
};

type Room = { url: string; img: HTMLImageElement; aspect: number };
type Point = { x: number; y: number };
type Tool = "size" | "rotation" | "light";

type Gesture =
  | { kind: "drag"; px: number; py: number; cx: number; cy: number }
  | {
      kind: "pinch";
      dist: number;
      angle: number;
      mx: number;
      my: number;
      h: number;
      rotation: number;
      cx: number;
      cy: number;
    };

const MIN_H = 0.03;
const MAX_H = 3;
const SLIDER_MAX_H = 1.5;

const DEFAULT_PLACEMENT: Placement = {
  cx: 0.5,
  cy: 0.55,
  h: 0.35,
  rotation: 0,
  flip: false,
  light: 1,
  shadow: true,
};

const REFERENCE_PRESETS = [
  { key: "door", cm: 204 },
  { key: "table", cm: 75 },
  { key: "a4", cm: 29.7 },
] as const;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const normalizeAngle = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

function loadImage(src: string, crossOrigin = false) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

function canShareImageFiles() {
  try {
    const probe = new File([new Blob(["x"], { type: "image/jpeg" })], "probe.jpg", {
      type: "image/jpeg",
    });
    return Boolean(navigator.canShare?.({ files: [probe] }));
  } catch {
    return false;
  }
}

function formatCm(value: number, locale: string, precise = false) {
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: precise || value < 10 ? 1 : 0,
  }).format(value);
}

export default function RoomPreviewEditor({ cutoutUrl, title, slug, dimensions, caption }: Props) {
  const t = useTranslations("RoomPreview");
  const locale = useLocale();

  // A distinct URL from any plain <img> of the same file, so a cached
  // response fetched without CORS can't taint the export canvas.
  const corsCutoutUrl = useMemo(
    () => `${cutoutUrl}${cutoutUrl.includes("?") ? "&" : "?"}rp=1`,
    [cutoutUrl]
  );

  const [cutout, setCutout] = useState<HTMLImageElement | null>(null);
  const [cutoutFailed, setCutoutFailed] = useState(false);
  const [room, setRoom] = useState<Room | null>(null);
  const [placement, setPlacement] = useState<Placement>(DEFAULT_PLACEMENT);
  const [tool, setTool] = useState<Tool>("size");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [exporting, setExporting] = useState<"download" | "share" | null>(null);
  // Client-only component (loaded with ssr: false), so navigator is there.
  const [canShareFiles] = useState(canShareImageFiles);

  // Real size: stage-height fraction per centimetre, once calibrated.
  const [unitsPerCm, setUnitsPerCm] = useState<number | null>(null);
  const [calibrating, setCalibrating] = useState(false);
  const [refPoints, setRefPoints] = useState<{ a: Point; b: Point }>({
    a: { x: 0.25, y: 0.3 },
    b: { x: 0.25, y: 0.75 },
  });
  const [refCm, setRefCm] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const areaRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [area, setArea] = useState({ w: 0, h: 0 });

  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture | null>(null);
  // Latest placement, read when a gesture starts (handlers outlive renders).
  const placementRef = useRef(placement);
  useEffect(() => {
    placementRef.current = placement;
  }, [placement]);

  const cutoutAspect = cutout ? cutout.naturalWidth / cutout.naturalHeight : 1;
  const heightCm = useMemo(
    () => (cutout ? resolveHeightCm(dimensions, 1 / cutoutAspect) : null),
    [cutout, cutoutAspect, dimensions]
  );

  // ---------------------------------------------------------------- loading

  useEffect(() => {
    let cancelled = false;
    loadImage(corsCutoutUrl, true)
      .then((img) => !cancelled && setCutout(img))
      .catch(() => !cancelled && setCutoutFailed(true));
    return () => {
      cancelled = true;
    };
  }, [corsCutoutUrl]);

  useEffect(() => {
    return () => {
      if (room) URL.revokeObjectURL(room.url);
    };
  }, [room]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // ------------------------------------------------------------ stage size

  useEffect(() => {
    const element = areaRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setArea({ w: width, h: height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [room]);

  const stage = useMemo(() => {
    if (!room || area.w === 0 || area.h === 0) return { w: 0, h: 0 };
    const w = Math.min(area.w, area.h * room.aspect);
    return { w, h: w / room.aspect };
  }, [area, room]);

  // ------------------------------------------------------------ photo input

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      setRoom({ url, img, aspect: img.naturalWidth / img.naturalHeight });
      setPlacement(DEFAULT_PLACEMENT);
      setUnitsPerCm(null);
      setCalibrating(false);
      track("room_preview_photo", { piece: slug });
    } catch {
      URL.revokeObjectURL(url);
      setError(t("errors.load"));
    }
  }

  // --------------------------------------------------------------- gestures

  const beginGesture = useCallback(() => {
    const points = [...pointers.current.values()];
    const current = placementRef.current;
    if (points.length === 1) {
      gesture.current = {
        kind: "drag",
        px: points[0].x,
        py: points[0].y,
        cx: current.cx,
        cy: current.cy,
      };
    } else if (points.length >= 2) {
      const [p, q] = points;
      gesture.current = {
        kind: "pinch",
        dist: Math.hypot(q.x - p.x, q.y - p.y) || 1,
        angle: Math.atan2(q.y - p.y, q.x - p.x),
        mx: (p.x + q.x) / 2,
        my: (p.y + q.y) / 2,
        h: current.h,
        rotation: current.rotation,
        cx: current.cx,
        cy: current.cy,
      };
    } else {
      gesture.current = null;
    }
  }, []);

  function onStagePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (calibrating || !cutout) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    beginGesture();
  }

  function onStagePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const g = gesture.current;
    if (!g || stage.w === 0) return;

    if (g.kind === "drag") {
      const dx = (event.clientX - g.px) / stage.w;
      const dy = (event.clientY - g.py) / stage.h;
      setPlacement((current) => ({
        ...current,
        cx: clamp(g.cx + dx, 0, 1),
        cy: clamp(g.cy + dy, 0, 1),
      }));
      return;
    }

    const [p, q] = [...pointers.current.values()];
    if (!p || !q) return;
    const dist = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const angle = Math.atan2(q.y - p.y, q.x - p.x);
    const mx = (p.x + q.x) / 2;
    const my = (p.y + q.y) / 2;
    setPlacement((current) => ({
      ...current,
      h: clamp((g.h * dist) / g.dist, MIN_H, MAX_H),
      rotation: normalizeAngle(g.rotation + ((angle - g.angle) * 180) / Math.PI),
      cx: clamp(g.cx + (mx - g.mx) / stage.w, 0, 1),
      cy: clamp(g.cy + (my - g.my) / stage.h, 0, 1),
    }));
  }

  function onStagePointerEnd(event: React.PointerEvent<HTMLDivElement>) {
    if (!pointers.current.delete(event.pointerId)) return;
    beginGesture();
  }

  // Wheel = resize. Needs a non-passive listener to stop the page scrolling.
  useEffect(() => {
    const element = stageRef.current;
    if (!element || calibrating) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * 0.0015);
      setPlacement((current) => ({ ...current, h: clamp(current.h * factor, MIN_H, MAX_H) }));
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [calibrating, room]);

  function onStageKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (calibrating) return;
    const step = event.shiftKey ? 0.05 : 0.01;
    const moves: Record<string, Partial<Placement> | ((p: Placement) => Partial<Placement>)> = {
      ArrowLeft: (p) => ({ cx: clamp(p.cx - step, 0, 1) }),
      ArrowRight: (p) => ({ cx: clamp(p.cx + step, 0, 1) }),
      ArrowUp: (p) => ({ cy: clamp(p.cy - step, 0, 1) }),
      ArrowDown: (p) => ({ cy: clamp(p.cy + step, 0, 1) }),
      "+": (p) => ({ h: clamp(p.h * 1.05, MIN_H, MAX_H) }),
      "=": (p) => ({ h: clamp(p.h * 1.05, MIN_H, MAX_H) }),
      "-": (p) => ({ h: clamp(p.h / 1.05, MIN_H, MAX_H) }),
      "[": (p) => ({ rotation: normalizeAngle(p.rotation - 2) }),
      "]": (p) => ({ rotation: normalizeAngle(p.rotation + 2) }),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    setPlacement((current) => ({
      ...current,
      ...(typeof move === "function" ? move(current) : move),
    }));
  }

  // ------------------------------------------------------------- real size

  function startCalibration() {
    setCalibrating(true);
    setTool("size");
  }

  function onHandlePointerDown(which: "a" | "b") {
    return (event: React.PointerEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      const move = (e: PointerEvent) => {
        const rect = stageRef.current?.getBoundingClientRect();
        if (!rect) return;
        setRefPoints((current) => ({
          ...current,
          [which]: {
            x: clamp((e.clientX - rect.left) / rect.width, 0, 1),
            y: clamp((e.clientY - rect.top) / rect.height, 0, 1),
          },
        }));
      };
      const target = event.currentTarget;
      const end = () => {
        target.removeEventListener("pointermove", move);
        target.removeEventListener("pointerup", end);
        target.removeEventListener("pointercancel", end);
      };
      target.addEventListener("pointermove", move);
      target.addEventListener("pointerup", end);
      target.addEventListener("pointercancel", end);
    };
  }

  const refCmValue = Number(refCm.replace(",", "."));
  const refCmValid = Number.isFinite(refCmValue) && refCmValue > 0 && refCmValue <= 2000;

  function applyCalibration() {
    if (!room || !heightCm || !refCmValid) return;
    const { a, b } = refPoints;
    // Length of the reference in stage-height units (the stage keeps the
    // photo's aspect ratio, so this doesn't depend on the screen size).
    const length = Math.hypot((b.x - a.x) * room.aspect, b.y - a.y);
    if (length < 0.01) return;
    const perCm = length / refCmValue;
    setUnitsPerCm(perCm);
    setPlacement((current) => ({ ...current, h: clamp(heightCm * perCm, MIN_H, MAX_H) }));
    setCalibrating(false);
    setNotice(t("calibrate.applied", { cm: formatCm(heightCm, locale, true) }));
    track("room_preview_real_size", { piece: slug });
  }

  function resetToRealSize() {
    if (!unitsPerCm || !heightCm) return;
    setPlacement((current) => ({ ...current, h: clamp(heightCm * unitsPerCm, MIN_H, MAX_H) }));
  }

  // ---------------------------------------------------------------- export

  async function exportImage(mode: "download" | "share") {
    if (!room || !cutout) return;
    setExporting(mode);
    setError(null);
    try {
      const blob = await composeRoomImage({ room: room.img, cutout, placement, caption });
      const fileName = `${slug}-chez-moi.jpg`;

      if (mode === "share") {
        const file = new File([blob], fileName, { type: "image/jpeg" });
        try {
          await navigator.share({
            files: [file],
            title,
            text: t("shareText", { title }),
          });
          track("room_preview_saved", { piece: slug, method: "share" });
        } catch (shareError) {
          // The visitor closing the share sheet is not an error.
          if ((shareError as DOMException)?.name !== "AbortError") throw shareError;
        }
        return;
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      track("room_preview_saved", { piece: slug, method: "download" });
    } catch {
      setError(t("errors.export"));
    } finally {
      setExporting(null);
    }
  }

  // ---------------------------------------------------------------- render

  const fileInput = (
    <input
      ref={fileInputRef}
      type="file"
      accept="image/*"
      className="sr-only"
      tabIndex={-1}
      onChange={(event) => {
        void handleFile(event.target.files?.[0]);
        event.target.value = "";
      }}
    />
  );

  if (cutoutFailed) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-white/70">
        {t("errors.cutout")}
      </div>
    );
  }

  if (!room) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-6 py-10">
        {fileInput}
        <div className="w-full max-w-md text-center text-white">
          {cutout ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={corsCutoutUrl}
              crossOrigin="anonymous"
              alt=""
              className="mx-auto mb-6 h-40 w-auto object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.45)]"
            />
          ) : (
            <div className="mx-auto mb-6 flex h-40 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-white/50" />
            </div>
          )}
          <h3 className="text-xl font-medium tracking-[-0.02em] md:text-2xl">{t("intro.title")}</h3>
          <ol className="mt-5 space-y-2.5 text-left text-sm leading-6 text-white/75">
            {(["photo", "adjust", "save"] as const).map((step, index) => (
              <li key={step} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-white">
                  {index + 1}
                </span>
                <span>{t(`intro.steps.${step}`)}</span>
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-gold-shimmer mt-8 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#d07a2d] px-6 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:bg-[#b9692a] sm:w-auto"
          >
            <ImagePlus className="h-4 w-4" />
            {t("intro.choose")}
          </button>
          <p className="mt-4 text-xs leading-5 text-white/55">{t("intro.tip")}</p>
          {error ? <p className="mt-4 text-sm text-red-300">{error}</p> : null}
          <p className="mt-6 inline-flex items-start gap-2 text-left text-xs leading-5 text-white/55">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {t("privacy")}
          </p>
        </div>
      </div>
    );
  }

  const sculptureH = placement.h * stage.h;
  const sculptureW = sculptureH * cutoutAspect;
  const shadow = shadowMetrics(sculptureH);
  const sizeLabel = unitsPerCm ? t("sizeValue", { cm: formatCm(placement.h / unitsPerCm, locale) }) : null;

  const toolButton = (key: Tool, icon: React.ReactNode, label: string) => (
    <button
      type="button"
      onClick={() => setTool(key)}
      aria-pressed={tool === key}
      className={cn(
        "flex min-w-[4.25rem] shrink-0 flex-col items-center gap-1 whitespace-nowrap rounded-xl px-2.5 py-2 text-[11px] font-medium transition",
        tool === key ? "bg-white/15 text-white" : "text-white/65 hover:bg-white/10 hover:text-white"
      )}
    >
      {icon}
      {label}
    </button>
  );

  const toggleButton = (active: boolean, onClick: () => void, icon: React.ReactNode, label: string) => (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex min-w-[4.25rem] shrink-0 flex-col items-center gap-1 whitespace-nowrap rounded-xl px-2.5 py-2 text-[11px] font-medium transition",
        active ? "text-[#f0a35e]" : "text-white/65 hover:bg-white/10 hover:text-white"
      )}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {fileInput}

      {/* Stage */}
      <div ref={areaRef} className="relative flex min-h-0 flex-1 items-center justify-center p-3 md:p-5">
        {stage.w > 0 ? (
          <div
            ref={stageRef}
            role="application"
            aria-label={t("stageLabel", { title })}
            tabIndex={0}
            onKeyDown={onStageKeyDown}
            onPointerDown={onStagePointerDown}
            onPointerMove={onStagePointerMove}
            onPointerUp={onStagePointerEnd}
            onPointerCancel={onStagePointerEnd}
            className={cn(
              "relative touch-none select-none overflow-hidden rounded-lg shadow-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#f0a35e]",
              calibrating ? "cursor-default" : "cursor-grab active:cursor-grabbing"
            )}
            style={{ width: stage.w, height: stage.h }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={room.url} alt="" draggable={false} className="pointer-events-none h-full w-full" />

            {cutout ? (
              <div
                className="pointer-events-none absolute"
                style={{
                  left: placement.cx * stage.w - sculptureW / 2,
                  top: placement.cy * stage.h - sculptureH / 2,
                  width: sculptureW,
                  height: sculptureH,
                  // On the unrotated wrapper, like the canvas export's shadow.
                  filter: placement.shadow
                    ? `drop-shadow(0 ${shadow.offsetY}px ${shadow.blur / 2}px ${shadow.color})`
                    : undefined,
                  opacity: calibrating ? 0.35 : 1,
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={corsCutoutUrl}
                  crossOrigin="anonymous"
                  alt={title}
                  draggable={false}
                  className="h-full w-full"
                  style={{
                    transform: `rotate(${placement.rotation}deg) scaleX(${placement.flip ? -1 : 1})`,
                    filter: placement.light !== 1 ? `brightness(${placement.light})` : undefined,
                  }}
                />
              </div>
            ) : null}

            {calibrating ? (
              <>
                <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
                  <line
                    x1={refPoints.a.x * stage.w}
                    y1={refPoints.a.y * stage.h}
                    x2={refPoints.b.x * stage.w}
                    y2={refPoints.b.y * stage.h}
                    stroke="#f0a35e"
                    strokeWidth={3}
                    strokeDasharray="8 6"
                  />
                </svg>
                {(["a", "b"] as const).map((which) => (
                  <button
                    key={which}
                    type="button"
                    aria-label={t(which === "a" ? "calibrate.pointA" : "calibrate.pointB")}
                    onPointerDown={onHandlePointerDown(which)}
                    className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center"
                    style={{ left: refPoints[which].x * stage.w, top: refPoints[which].y * stage.h }}
                  >
                    <span className="h-5 w-5 rounded-full border-[3px] border-white bg-[#d07a2d] shadow-[0_0_0_2px_rgba(0,0,0,0.35)]" />
                  </button>
                ))}
              </>
            ) : null}
          </div>
        ) : null}

        {notice ? (
          <div
            role="status"
            className="pointer-events-none absolute left-1/2 top-5 -translate-x-1/2 rounded-full bg-black/75 px-4 py-2 text-xs font-medium text-white shadow-lg backdrop-blur"
          >
            {notice}
          </div>
        ) : null}
      </div>

      {/* Controls */}
      <div className="border-t border-white/10 bg-neutral-900/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:px-5">
        {error ? <p className="mb-2 text-center text-xs text-red-300">{error}</p> : null}

        {calibrating ? (
          <div className="mx-auto w-full max-w-2xl space-y-3 text-white">
            <p className="text-sm leading-6 text-white/80">{t("calibrate.help")}</p>
            <div className="flex flex-wrap gap-2">
              {REFERENCE_PRESETS.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => setRefCm(String(preset.cm))}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs transition",
                    refCmValue === preset.cm
                      ? "border-[#f0a35e] bg-[#f0a35e]/15 text-white"
                      : "border-white/20 text-white/75 hover:border-white/40"
                  )}
                >
                  {t(`calibrate.presets.${preset.key}`, { cm: formatCm(preset.cm, locale, true) })}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1 text-xs text-white/65">
                {t("calibrate.length")}
                <input
                  type="number"
                  inputMode="decimal"
                  min={1}
                  step="any"
                  value={refCm}
                  onChange={(event) => setRefCm(event.target.value)}
                  className="w-32 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-[#f0a35e]"
                />
              </label>
              <div className="ml-auto flex gap-2">
                <button
                  type="button"
                  onClick={() => setCalibrating(false)}
                  className="rounded-full px-4 py-2 text-sm text-white/75 transition hover:bg-white/10 hover:text-white"
                >
                  {t("calibrate.cancel")}
                </button>
                <button
                  type="button"
                  onClick={applyCalibration}
                  disabled={!refCmValid}
                  className="rounded-full bg-[#d07a2d] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#b9692a] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {t("calibrate.apply")}
                </button>
              </div>
            </div>
            <p className="text-[11px] leading-5 text-white/50">{t("calibrate.depthNote")}</p>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-3xl space-y-3">
            {/* Active slider */}
            <div className="flex items-center gap-3 px-1 text-white">
              {tool === "size" ? (
                <>
                  <input
                    type="range"
                    aria-label={t("tools.size")}
                    min={MIN_H}
                    max={Math.max(SLIDER_MAX_H, placement.h)}
                    step={0.005}
                    value={placement.h}
                    onChange={(event) =>
                      setPlacement((current) => ({ ...current, h: Number(event.target.value) }))
                    }
                    className="h-1.5 flex-1 cursor-pointer accent-[#d07a2d]"
                  />
                  {sizeLabel ? (
                    <button
                      type="button"
                      onClick={resetToRealSize}
                      title={t("tools.backToRealSize")}
                      className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-xs tabular-nums text-white/85 hover:bg-white/15"
                    >
                      {sizeLabel}
                    </button>
                  ) : null}
                </>
              ) : tool === "rotation" ? (
                <>
                  <input
                    type="range"
                    aria-label={t("tools.rotation")}
                    min={-180}
                    max={180}
                    step={1}
                    value={placement.rotation}
                    onChange={(event) =>
                      setPlacement((current) => ({ ...current, rotation: Number(event.target.value) }))
                    }
                    className="h-1.5 flex-1 cursor-pointer accent-[#d07a2d]"
                  />
                  <button
                    type="button"
                    onClick={() => setPlacement((current) => ({ ...current, rotation: 0 }))}
                    className="w-14 shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-center text-xs tabular-nums text-white/85 hover:bg-white/15"
                  >
                    {Math.round(placement.rotation)}°
                  </button>
                </>
              ) : (
                <>
                  <input
                    type="range"
                    aria-label={t("tools.light")}
                    min={0.5}
                    max={1.5}
                    step={0.01}
                    value={placement.light}
                    onChange={(event) =>
                      setPlacement((current) => ({ ...current, light: Number(event.target.value) }))
                    }
                    className="h-1.5 flex-1 cursor-pointer accent-[#d07a2d]"
                  />
                  <button
                    type="button"
                    onClick={() => setPlacement((current) => ({ ...current, light: 1 }))}
                    className="w-14 shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-center text-xs tabular-nums text-white/85 hover:bg-white/15"
                  >
                    {Math.round(placement.light * 100)}%
                  </button>
                </>
              )}
            </div>

            {/* Tool bar */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none]">
              {toolButton("size", <Scaling className="h-5 w-5" />, t("tools.size"))}
              {toolButton("rotation", <RotateCw className="h-5 w-5" />, t("tools.rotation"))}
              {toolButton("light", <Sun className="h-5 w-5" />, t("tools.light"))}
              {toggleButton(
                placement.flip,
                () => setPlacement((current) => ({ ...current, flip: !current.flip })),
                <FlipHorizontal2 className="h-5 w-5" />,
                t("tools.flip")
              )}
              {toggleButton(
                placement.shadow,
                () => setPlacement((current) => ({ ...current, shadow: !current.shadow })),
                <span className="flex h-5 w-5 items-end justify-center">
                  <span className="mb-0.5 h-1.5 w-4 rounded-full bg-current opacity-80 blur-[1.5px]" />
                </span>,
                t("tools.shadow")
              )}
              {heightCm
                ? toggleButton(
                    Boolean(unitsPerCm),
                    startCalibration,
                    <Ruler className="h-5 w-5" />,
                    t("tools.realSize")
                  )
                : null}

              <div className="ml-auto flex shrink-0 items-center gap-1 pl-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-w-[4.25rem] flex-col items-center gap-1 rounded-xl px-2.5 py-2 text-[11px] font-medium text-white/65 transition hover:bg-white/10 hover:text-white"
                >
                  <ImagePlus className="h-5 w-5" />
                  {t("actions.changePhoto")}
                </button>
                {canShareFiles ? (
                  <button
                    type="button"
                    onClick={() => void exportImage("share")}
                    disabled={Boolean(exporting) || !cutout}
                    className="flex min-w-[4.25rem] flex-col items-center gap-1 rounded-xl px-2.5 py-2 text-[11px] font-medium text-white/65 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                  >
                    {exporting === "share" ? <Loader2 className="h-5 w-5 animate-spin" /> : <Share2 className="h-5 w-5" />}
                    {t("actions.share")}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => void exportImage("download")}
                  disabled={Boolean(exporting) || !cutout}
                  aria-label={t("actions.download")}
                  className="flex items-center gap-2 rounded-full bg-[#d07a2d] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#b9692a] disabled:opacity-50"
                >
                  {exporting === "download" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                  <span className="hidden sm:inline">{t("actions.download")}</span>
                </button>
              </div>
            </div>

            <p className="hidden text-center text-[11px] text-white/45 md:block">{t("gestureHint")}</p>
          </div>
        )}
      </div>
    </div>
  );
}
