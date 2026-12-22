"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Eraser } from "lucide-react";
import { cn } from "@/lib/utils";

interface SignaturePadProps {
  onChangeFile: (file: File | null) => void;
  error?: string;
}

/**
 * Touch- and mouse-friendly HTML5 canvas signature pad that exports a white-backed JPEG File.
 * Preserves strokes and pointer coordinate alignment across viewport resizes and orientation changes.
 */
export function SignaturePad({ onChangeFile, error }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const hasStrokesRef = useRef(false);
  const [hasStrokes, setHasStrokes] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    function configureContext(ctx: CanvasRenderingContext2D, ratio: number) {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = "#141413";
    }

    function syncCanvasSize() {
      const target = canvasRef.current;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      const nextWidth = Math.floor(rect.width * ratio);
      const nextHeight = Math.floor(rect.height * ratio);

      if (target.width === nextWidth && target.height === nextHeight) return;

      let snapshot: HTMLCanvasElement | null = null;
      if (hasStrokesRef.current && target.width > 0 && target.height > 0) {
        snapshot = document.createElement("canvas");
        snapshot.width = target.width;
        snapshot.height = target.height;
        const snapshotCtx = snapshot.getContext("2d");
        snapshotCtx?.drawImage(target, 0, 0);
      }

      target.width = nextWidth;
      target.height = nextHeight;

      const ctx = target.getContext("2d");
      if (!ctx) return;

      configureContext(ctx, ratio);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, rect.width, rect.height);

      if (snapshot) {
        ctx.drawImage(snapshot, 0, 0, rect.width, rect.height);
      }
    }

    syncCanvasSize();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      syncCanvasSize();
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  function getPoint(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  function handlePointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    canvas.setPointerCapture(event.pointerId);
    isDrawingRef.current = true;
    const { x, y } = getPoint(event);
    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawingRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPoint(event);
    ctx.lineTo(x, y);
    ctx.stroke();
    if (!hasStrokesRef.current) {
      hasStrokesRef.current = true;
      setHasStrokes(true);
    }
  }

  function finishStroke() {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], "borrower-signature.jpg", {
          type: "image/jpeg",
        });
        onChangeFile(file);
      },
      "image/jpeg",
      0.92
    );
  }

  function handleClear() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, rect.width, rect.height);
    hasStrokesRef.current = false;
    setHasStrokes(false);
    onChangeFile(null);
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className="block text-sm font-semibold text-ink">
          Tanda Tangan Peminjam <span className="text-danger">*</span>
        </span>
        <button
          type="button"
          onClick={handleClear}
          disabled={!hasStrokes}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:opacity-40"
        >
          <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Hapus TTD</span>
        </button>
      </div>

      <div
        className={cn(
          "relative mt-2 overflow-hidden rounded-lg border bg-surface",
          error ? "border-danger" : "border-border-strong"
        )}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          className="h-40 w-full touch-none cursor-crosshair bg-white"
        />
        {!hasStrokes && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-ink-secondary/60">
            Tanda tangan di sini
          </span>
        )}
      </div>

      {error && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-danger">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
