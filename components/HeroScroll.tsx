"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import Image from "next/image";
import { useImagePreloader } from "@/hooks/useImagePreloader";
import { MailPill } from "@/components/MailPill";
import { motion } from "framer-motion";

const FRAME_LERP = 0.08;
const PROGRESS_LERP = 0.07;
/** Virtual scroll delta (px) to go from progress 0 → 1 (full sequence). */
const SCROLL_SENSITIVITY = 600;
const END_THRESHOLD = 0.92;
const END_HIDE_THRESHOLD = 0.85;

function BlurRevealText({
  text,
  className,
  baseDelay = 0,
  charDelay = 0.03,
  duration = 0.5,
}: {
  text: string;
  className?: string;
  baseDelay?: number;
  charDelay?: number;
  duration?: number;
}) {
  const chars = text.split("");
  const ease = [0.22, 1, 0.36, 1] as const;
  return (
    <span className={className}>
      {chars.map((char, i) => (
        <motion.span
          key={i}
          className="inline-block"
          initial={{ filter: "blur(10px)", opacity: 0 }}
          animate={{ filter: "blur(0px)", opacity: 1 }}
          transition={{
            duration,
            delay: baseDelay + i * charDelay,
            ease,
          }}
        >
          {char === " " ? "\u00A0" : char}
        </motion.span>
      ))}
    </span>
  );
}

const SMOOTH_EASE = [0.25, 0.1, 0.25, 1] as const;
const BLUR_REVEAL_DURATION = 1.1;
const WORD_STAGGER = 0.14;

function BlurRevealWords({
  lines,
  className,
  baseDelay = 0,
  wordStagger = WORD_STAGGER,
  align = "left",
}: {
  lines: string[];
  className?: string;
  baseDelay?: number;
  wordStagger?: number;
  align?: "left" | "right";
}) {
  let wordIndex = 0;
  return (
    <span className={`block w-full ${align === "right" ? "text-right" : ""} ${className ?? ""}`}>
      {lines.map((line, lineIdx) => (
        <span key={lineIdx} className="block">
          {line.split(" ").map((word, i) => {
            const delay = baseDelay + wordIndex * wordStagger;
            wordIndex += 1;
            return (
              <motion.span
                key={`${lineIdx}-${i}`}
                className="inline-block mr-[0.25em]"
                initial={{ filter: "blur(8px)", opacity: 0 }}
                animate={{ filter: "blur(0px)", opacity: 1 }}
                transition={{
                  duration: BLUR_REVEAL_DURATION,
                  delay,
                  ease: SMOOTH_EASE,
                }}
              >
                {word}
              </motion.span>
            );
          })}
          {lineIdx < lines.length - 1 ? <br /> : null}
        </span>
      ))}
    </span>
  );
}

export function HeroScroll() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { imagesRef, maxLoadedIndexRef, isReady, totalFrames, error } =
    useImagePreloader();
  const currentFrameRef = useRef(0);
  const targetFrameRef = useRef(0);
  const lastDrawnFrameRef = useRef<number>(-1);
  const targetProgressRef = useRef(0);
  const progressRef = useRef(0);
  const touchStartYRef = useRef(0);
  const showEndRef = useRef(false);
  const [showEndContent, setShowEndContent] = useState(false);

  const draw = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      canvas: HTMLCanvasElement,
      index: number,
    ) => {
      const maxLoaded = maxLoadedIndexRef.current;
      const imgs = imagesRef.current;
      const safeIndex =
        maxLoaded >= 0 && imgs.length > 0 ? Math.min(index, maxLoaded) : 0;
      const img = imgs[safeIndex];
      if (!img) return;
      ctx.imageSmoothingEnabled = true;
      (ctx as CanvasRenderingContext2D & { imageSmoothingQuality?: string }).imageSmoothingQuality = "high";
      const scale = Math.min(
        canvas.width / img.width,
        canvas.height / img.height,
      );
      const w = img.width * scale;
      const h = img.height * scale;
      const x = (canvas.width - w) / 2;
      const y = (canvas.height - h) / 2;
      ctx.drawImage(img, x, y, w, h);
    },
    [],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isReady || totalFrames === 0) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio ?? 1, 2);

    const setSize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const frame = Math.round(currentFrameRef.current);
      draw(ctx, canvas, frame);
      lastDrawnFrameRef.current = frame;
    };

    setSize();
    const resizeObserver = new ResizeObserver(setSize);
    resizeObserver.observe(canvas);

    let rafId = 0;

    const loop = () => {
      const targetP = targetProgressRef.current;
      let p = progressRef.current;
      p += (targetP - p) * PROGRESS_LERP;
      if (Math.abs(targetP - p) < 0.001) p = targetP;
      progressRef.current = p;

      if (p >= END_THRESHOLD && !showEndRef.current) {
        showEndRef.current = true;
        setShowEndContent(true);
      } else if (p < END_HIDE_THRESHOLD && showEndRef.current) {
        showEndRef.current = false;
        setShowEndContent(false);
      }

      if (totalFrames > 0) {
        targetFrameRef.current = Math.min(
          Math.floor(p * (totalFrames - 1)),
          totalFrames - 1,
        );
      }

      let current = currentFrameRef.current;
      const target = targetFrameRef.current;
      current += (target - current) * FRAME_LERP;
      if (Math.abs(target - current) < 0.5) current = target;
      currentFrameRef.current = current;

      const frameToDraw = Math.round(current);
      if (frameToDraw !== lastDrawnFrameRef.current) {
        lastDrawnFrameRef.current = frameToDraw;
        draw(ctx, canvas, frameToDraw);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      resizeObserver.disconnect();
      cancelAnimationFrame(rafId);
    };
  }, [isReady, totalFrames, draw]);

  // Capture wheel/touch and drive sequence like a video — no actual page scroll
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY / SCROLL_SENSITIVITY;
      targetProgressRef.current = Math.max(
        0,
        Math.min(1, targetProgressRef.current + delta),
      );
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartYRef.current = e.touches[0].clientY;
    };

    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0].clientY;
      const delta = (touchStartYRef.current - y) / SCROLL_SENSITIVITY;
      touchStartYRef.current = y;
      targetProgressRef.current = Math.max(
        0,
        Math.min(1, targetProgressRef.current + delta),
      );
      e.preventDefault();
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });

    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-dvh flex items-center justify-center overflow-hidden bg-black"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full object-cover will-change-transform"
        style={{
          display: isReady ? "block" : "none",
        }}
        aria-hidden="true"
        data-testid="hero-canvas"
      />
      {isReady && (
        <>
          <div
            className="absolute inset-0 pointer-events-none z-[1]"
            style={{ background: "rgba(0, 0, 0, 0.49)" }}
          />
          <div
            className="absolute inset-x-0 top-0 h-[28%] max-h-[280px] pointer-events-none z-[1]"
            style={{
              background:
                "linear-gradient(to bottom, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.35) 45%, transparent 100%)",
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-[28%] max-h-[280px] pointer-events-none z-[1]"
            style={{
              background:
                "linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.35) 45%, transparent 100%)",
            }}
          />
        </>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-10">
          <p className="font-inter font-medium text-red-400 text-sm text-center px-4">
            {error}
          </p>
        </div>
      )}
      <div className="relative z-[2] w-full h-dvh pointer-events-none">
        <motion.div
          className="absolute flex flex-col justify-center font-bai font-semibold text-white break-words"
          style={{
            left: "4.9%",
            top: "8.75%",
            fontSize: "clamp(1.75rem, 4.9vw, 5.25rem)",
            lineHeight: 1.15,
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.2, ease: SMOOTH_EASE }}
        >
          <BlurRevealWords lines={["Redefining", "Space"]} baseDelay={0.35} />
        </motion.div>
        <motion.div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[min(90vw,48vw)]"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{
            opacity: showEndContent ? 0 : 1,
            scale: showEndContent ? 0.98 : 1,
          }}
          transition={{
            duration: showEndContent ? 0.35 : 0.8,
            delay: showEndContent ? 0 : 0.5,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <Image
            src="/stardour-logo.png"
            alt="STARDOUR"
            width={860}
            height={230}
            className="w-full h-auto object-contain"
            priority
          />
        </motion.div>
        <motion.div
          className="absolute flex flex-col justify-end items-end text-right font-bai font-semibold text-white break-words"
          style={{
            right: "4.9%",
            bottom: "8.75%",
            fontSize: "clamp(1.75rem, 4.9vw, 5.25rem)",
            lineHeight: 1.15,
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.5, ease: SMOOTH_EASE }}
        >
          <BlurRevealWords
            lines={["One Space", "at a time."]}
            baseDelay={0.55}
            wordStagger={0.16}
            align="right"
          />
        </motion.div>
      </div>
      {showEndContent && (
        <motion.div
          className="absolute inset-0 z-[3] flex flex-col items-center justify-center gap-8 sm:gap-10 px-4 bg-black/40 backdrop-blur-[2px] pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          <motion.p
            className="font-bai font-semibold text-white text-center text-xl sm:text-2xl md:text-3xl tracking-tight pointer-events-none animate-subtle-pulse"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.7,
              delay: 0.12,
              ease: [0.25, 0.1, 0.25, 1],
            }}
          >
            The Lucas OTV is coming soon!
          </motion.p>
          <motion.div
            className="flex flex-col items-center gap-3 pointer-events-auto"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.6,
              delay: 0.32,
              ease: [0.25, 0.1, 0.25, 1],
            }}
          >
            <p className="font-inter text-white/90 text-center text-base sm:text-lg">
              Talk to us
            </p>
            <MailPill />
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
