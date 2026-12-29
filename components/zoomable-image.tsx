"use client";

import Image from "next/image";
import { useEffect, useId, useState } from "react";
import { X, ZoomIn } from "lucide-react";
import { useAnimatedPresence } from "@/lib/hooks/use-animated-presence";
import { useBodyScrollLock } from "@/lib/hooks/use-body-scroll-lock";
import { cn } from "@/lib/utils";

interface ZoomableImageProps {
  src: string;
  alt: string;
  title: string;
  subtitle?: string;
  width: number;
  height: number;
  buttonClassName?: string;
  imageClassName?: string;
  modalBgWhite?: boolean;
}

/**
 * Clickable image thumbnail that opens a full-resolution modal preview,
 * matching the asset image modal behavior in the borrowing checklist.
 */
export function ZoomableImage({
  src,
  alt,
  title,
  subtitle,
  width,
  height,
  buttonClassName,
  imageClassName,
  modalBgWhite = false,
}: ZoomableImageProps) {
  const [isOpen, setIsOpen] = useState(false);
  const titleId = useId();
  const { mounted, isClosing } = useAnimatedPresence(isOpen, 200);

  useBodyScrollLock(mounted);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Lihat gambar ${title}`}
        title="Klik untuk perbesar gambar"
        className={cn(
          "group relative overflow-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
          buttonClassName
        )}
      >
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          className={cn(
            "h-full w-full transition-opacity group-hover:opacity-85",
            imageClassName
          )}
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center bg-ink/35 text-surface opacity-0 transition-opacity group-hover:opacity-100"
        >
          <ZoomIn className="h-5 w-5" />
        </span>
      </button>

      {mounted && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={() => setIsOpen(false)}
          className={cn(
            "fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-4",
            isClosing
              ? "animate-backdrop-exit pointer-events-none"
              : "animate-backdrop-enter"
          )}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={cn(
              "w-full max-w-lg overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-xl",
              isClosing ? "animate-dialog-exit" : "animate-dialog-enter"
            )}
          >
            <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-5 py-3.5">
              <div className="min-w-0">
                <h3 id={titleId} className="truncate text-base font-bold text-ink">
                  {title}
                </h3>
                {subtitle && (
                  <p className="font-mono text-xs text-ink-secondary">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Tutup pratinjau gambar"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border-subtle text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div
              className={cn(
                "flex items-center justify-center p-4",
                modalBgWhite ? "bg-white" : "bg-surface-muted/50"
              )}
            >
              <Image
                src={src}
                alt={alt}
                width={900}
                height={700}
                className="max-h-[70dvh] w-auto rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
