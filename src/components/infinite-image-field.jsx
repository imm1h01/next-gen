"use client";

import { useEffect, useMemo, useRef } from "react";

export const INFINITE_IMAGE_FIELD_IMAGES = [
  "https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=640&q=80",
  "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=640&q=80",
  "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=640&q=80",
  "https://images.unsplash.com/photo-1444703686981-a3abbc4d4fe3?auto=format&fit=crop&w=640&q=80",
  "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=640&q=80",
  "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=640&q=80",
  "https://images.unsplash.com/photo-1507413245164-6160d8298b31?auto=format&fit=crop&w=640&q=80",
  "https://images.unsplash.com/photo-1517976487492-5750f3195933?auto=format&fit=crop&w=640&q=80",
];

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function finiteNumber(value, fallback, min = -Infinity, max = Infinity) {
  if (!Number.isFinite(value)) return fallback;
  return clamp(value, min, max);
}

function positiveModulo(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}

function drawRoundedRect(context, x, y, width, height, radius) {
  const cornerRadius = Math.min(Math.max(radius, 0), width / 2, height / 2);

  context.beginPath();
  context.moveTo(x + cornerRadius, y);
  context.lineTo(x + width - cornerRadius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + cornerRadius);
  context.lineTo(x + width, y + height - cornerRadius);
  context.quadraticCurveTo(x + width, y + height, x + width - cornerRadius, y + height);
  context.lineTo(x + cornerRadius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - cornerRadius);
  context.lineTo(x, y + cornerRadius);
  context.quadraticCurveTo(x, y, x + cornerRadius, y);
  context.closePath();
}

function drawCoverImage(context, image, x, y, width, height) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;

  context.drawImage(
    image,
    x + (width - drawWidth) / 2,
    y + (height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  );
}

function drawPlaceholder(context, x, y, width, height) {
  const shimmer = context.createLinearGradient(x, y, x + width, y + height);
  shimmer.addColorStop(0, "rgba(255,255,255,0.12)");
  shimmer.addColorStop(0.5, "rgba(199,177,255,0.10)");
  shimmer.addColorStop(1, "rgba(255,255,255,0.04)");
  context.fillStyle = shimmer;
  context.fillRect(x, y, width, height);

  context.strokeStyle = "rgba(255,255,255,0.08)";
  context.lineWidth = 1;
  for (let offset = -height; offset < width; offset += 20) {
    context.beginPath();
    context.moveTo(x + offset, y + height);
    context.lineTo(x + offset + height, y);
    context.stroke();
  }
}

/**
 * A dependency-free, canvas-powered photo field. The image array can contain
 * remote or local URLs; failed URLs are simply omitted from the animated grid.
 */
export function InfiniteImageField({
  className = "",
  style,
  images = INFINITE_IMAGE_FIELD_IMAGES,
  imageWidth = 200,
  imageHeight = 280,
  gap = 28,
  maxSpeed = 5,
  smoothing = 0.07,
  borderRadius = 18,
  ...rest
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const loadedImagesRef = useRef([]);
  const dimensionsRef = useRef({ width: 0, height: 0, dpr: 1 });
  const cameraRef = useRef({ x: 0, y: 0 });
  const velocityRef = useRef({ x: 0, y: 0 });
  const pointerRef = useRef({ x: 0.5, y: 0.5, inside: false });

  // A source key keeps the loading effect stable if a parent recreates an
  // equivalent image array during a render.
  const imageSourceKey = JSON.stringify(
    Array.from(
      new Set(
        (Array.isArray(images) ? images : [])
          .filter((source) => typeof source === "string")
          .map((source) => source.trim())
          .filter(Boolean),
      ),
    ),
  );

  const imageSources = useMemo(() => JSON.parse(imageSourceKey), [imageSourceKey]);
  const cardWidth = finiteNumber(imageWidth, 200, 24, 1600);
  const cardHeight = finiteNumber(imageHeight, 280, 24, 1600);
  const cardGap = finiteNumber(gap, 28, 0, 400);
  const speed = finiteNumber(maxSpeed, 5, 0, 60);
  const easing = finiteNumber(smoothing, 0.07, 0, 1);
  const radius = finiteNumber(borderRadius, 18, 0, 800);

  useEffect(() => {
    let disposed = false;
    const records = new Array(imageSources.length);
    const createdImages = [];

    loadedImagesRef.current = [];

    imageSources.forEach((source, index) => {
      const image = new Image();
      let settled = false;
      createdImages.push(image);
      image.decoding = "async";

      const settle = (hasLoaded) => {
        if (settled) return;
        settled = true;
        image.onload = null;
        image.onerror = null;

        if (disposed || !hasLoaded) return;

        records[index] = image;
        loadedImagesRef.current = records.filter(Boolean);
      };

      image.onload = () => settle(image.naturalWidth > 0 && image.naturalHeight > 0);
      image.onerror = () => settle(false);
      image.src = source;

      // Cached images may complete before a load listener can run.
      if (image.complete) {
        settle(image.naturalWidth > 0 && image.naturalHeight > 0);
      }
    });

    return () => {
      disposed = true;
      loadedImagesRef.current = [];
      createdImages.forEach((image) => {
        image.onload = null;
        image.onerror = null;
      });
    };
  }, [imageSources]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const context = canvas.getContext("2d");
    if (!context) return undefined;

    let animationFrame = 0;
    let lastFrameTime = 0;
    let active = true;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(0, rect.width);
      const height = Math.max(0, rect.height);
      // Retaining a higher resolution for retina screens makes the cards and
      // their rounded borders remain crisp without unbounded canvas memory use.
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.round(width * dpr);
      const pixelHeight = Math.round(height * dpr);

      dimensionsRef.current = { width, height, dpr };
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    };

    const updatePointer = (event) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      pointerRef.current.x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
      pointerRef.current.y = clamp((event.clientY - rect.top) / rect.height, 0, 1);
      pointerRef.current.inside = true;
    };

    const clearPointer = () => {
      pointerRef.current.inside = false;
    };

    const render = (time) => {
      animationFrame = 0;
      if (!active || document.hidden) return;

      const { width, height, dpr } = dimensionsRef.current;
      if (width > 0 && height > 0) {
        const frameScale = lastFrameTime
          ? Math.min((time - lastFrameTime) / (1000 / 60), 2.5)
          : 1;
        lastFrameTime = time;

        const pointer = pointerRef.current;
        const targetX = pointer.inside ? (pointer.x - 0.5) * 2 * speed : 0;
        const targetY = pointer.inside ? (pointer.y - 0.5) * 2 * speed : 0;
        const interpolation = 1 - Math.pow(1 - easing, frameScale);

        velocityRef.current.x += (targetX - velocityRef.current.x) * interpolation;
        velocityRef.current.y += (targetY - velocityRef.current.y) * interpolation;
        cameraRef.current.x += velocityRef.current.x * frameScale;
        cameraRef.current.y += velocityRef.current.y * frameScale;

        context.setTransform(dpr, 0, 0, dpr, 0, 0);
        context.clearRect(0, 0, width, height);

        const cellWidth = cardWidth + cardGap;
        const cellHeight = cardHeight + cardGap;
        const cameraX = cameraRef.current.x;
        const cameraY = cameraRef.current.y;
        const columnStart = Math.floor((cameraX - width / 2) / cellWidth) - 1;
        const columnEnd = Math.ceil((cameraX + width / 2) / cellWidth) + 1;
        const rowStart = Math.floor((cameraY - height / 2) / cellHeight) - 1;
        const rowEnd = Math.ceil((cameraY + height / 2) / cellHeight) + 1;
        const availableImages = loadedImagesRef.current;

        for (let row = rowStart; row <= rowEnd; row += 1) {
          for (let column = columnStart; column <= columnEnd; column += 1) {
            const x = column * cellWidth - cameraX + width / 2 - cardWidth / 2;
            const y = row * cellHeight - cameraY + height / 2 - cardHeight / 2;
            const imageCount = availableImages.length;
            const imageIndex = imageCount
              ? positiveModulo(column * 73856093 + row * 19349663, imageCount)
              : -1;
            const image = imageIndex >= 0 ? availableImages[imageIndex] : null;

            context.save();
            drawRoundedRect(context, x, y, cardWidth, cardHeight, radius);
            context.clip();

            if (image && image.complete && image.naturalWidth > 0 && image.naturalHeight > 0) {
              drawCoverImage(context, image, x, y, cardWidth, cardHeight);
            } else {
              drawPlaceholder(context, x, y, cardWidth, cardHeight);
            }
            context.restore();

            context.save();
            drawRoundedRect(context, x, y, cardWidth, cardHeight, radius);
            context.strokeStyle = "rgba(255,255,255,0.18)";
            context.lineWidth = 1;
            context.stroke();
            context.restore();
          }
        }
      }

      if (active) animationFrame = window.requestAnimationFrame(render);
    };

    const resume = () => {
      if (!active || document.hidden || animationFrame) return;
      lastFrameTime = 0;
      animationFrame = window.requestAnimationFrame(render);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (animationFrame) window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
        lastFrameTime = 0;
      } else {
        resume();
      }
    };

    resize();
    const resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
    resizeObserver?.observe(container);

    canvas.addEventListener("pointermove", updatePointer, { passive: true });
    canvas.addEventListener("pointerenter", updatePointer, { passive: true });
    canvas.addEventListener("pointerleave", clearPointer, { passive: true });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibilityChange);
    resume();

    return () => {
      active = false;
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      resizeObserver?.disconnect();
      canvas.removeEventListener("pointermove", updatePointer);
      canvas.removeEventListener("pointerenter", updatePointer);
      canvas.removeEventListener("pointerleave", clearPointer);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [cardGap, cardHeight, cardWidth, easing, radius, speed]);

  return (
    <div
      {...rest}
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden ${className}`.trim()}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        ...style,
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          background: "transparent",
        }}
      />
    </div>
  );
}

export default InfiniteImageField;
