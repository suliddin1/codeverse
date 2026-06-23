"use client";

import { useEffect, useRef } from "react";

type GlassPipeCanvasProps = {
  containerRef: React.RefObject<HTMLElement | null>;
  startRef: React.RefObject<HTMLElement | null>;
  endRef: React.RefObject<HTMLElement | null>;
  active: boolean;
  flowKey: number;
};

type Point = {
  x: number;
  y: number;
};

type PipeGeometry = {
  start: Point;
  mid: Point;
  end: Point;
  controlOne: Point;
  controlTwo: Point;
  controlThree: Point;
  controlFour: Point;
  terminalTop: number;
  terminalBottom: number;
};

type LiquidParticle = {
  age: number;
  delay: number;
  glow: number;
  hue: number;
  offset: number;
  progress: number;
  radius: number;
  speed: number;
  state: "pipe";
  vx: number;
  vy: number;
  x: number;
  y: number;
};

const cubicPoint = (a: Point, b: Point, c: Point, d: Point, t: number): Point => {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;

  return {
    x: mt2 * mt * a.x + 3 * mt2 * t * b.x + 3 * mt * t2 * c.x + t2 * t * d.x,
    y: mt2 * mt * a.y + 3 * mt2 * t * b.y + 3 * mt * t2 * c.y + t2 * t * d.y,
  };
};

const cubicTangent = (a: Point, b: Point, c: Point, d: Point, t: number): Point => {
  const mt = 1 - t;

  return {
    x: 3 * mt * mt * (b.x - a.x) + 6 * mt * t * (c.x - b.x) + 3 * t * t * (d.x - c.x),
    y: 3 * mt * mt * (b.y - a.y) + 6 * mt * t * (c.y - b.y) + 3 * t * t * (d.y - c.y),
  };
};

const routePoint = (geometry: PipeGeometry, t: number): Point => {
  if (t <= 0.5) {
    return cubicPoint(geometry.start, geometry.controlOne, geometry.controlTwo, geometry.mid, t * 2);
  }

  return cubicPoint(geometry.mid, geometry.controlThree, geometry.controlFour, geometry.end, (t - 0.5) * 2);
};

const routeTangent = (geometry: PipeGeometry, t: number): Point => {
  if (t <= 0.5) {
    return cubicTangent(geometry.start, geometry.controlOne, geometry.controlTwo, geometry.mid, t * 2);
  }

  return cubicTangent(geometry.mid, geometry.controlThree, geometry.controlFour, geometry.end, (t - 0.5) * 2);
};

const pipePath = (context: CanvasRenderingContext2D, geometry: PipeGeometry) => {
  context.beginPath();
  context.moveTo(geometry.start.x, geometry.start.y);
  context.bezierCurveTo(
    geometry.controlOne.x,
    geometry.controlOne.y,
    geometry.controlTwo.x,
    geometry.controlTwo.y,
    geometry.mid.x,
    geometry.mid.y,
  );
  context.bezierCurveTo(
    geometry.controlThree.x,
    geometry.controlThree.y,
    geometry.controlFour.x,
    geometry.controlFour.y,
    geometry.end.x,
    geometry.end.y,
  );
};

const createParticle = (delay = 0): LiquidParticle => ({
  age: 0,
  delay,
  glow: 0.82 + Math.random() * 0.18,
  hue: [158, 185, 198, 286, 320][Math.floor(Math.random() * 5)],
  offset: (Math.random() - 0.5) * 4.5,
  progress: Math.random() * -0.04,
  radius: 3.4 + Math.random() * 3.2,
  speed: 0.78 + Math.random() * 0.38,
  state: "pipe",
  vx: 0,
  vy: 0,
  x: 0,
  y: 0,
});

export function GlassPipeCanvas({
  containerRef,
  startRef,
  endRef,
  active,
  flowKey,
}: GlassPipeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  const animationFrameRef = useRef(0);
  const burstQueueRef = useRef(0);
  const continuousFlowRef = useRef(0);
  const flowCompletedRef = useRef(false);
  const flowStartTimeRef = useRef(0);
  const lastFrameTimeRef = useRef(0);
  const particlesRef = useRef<LiquidParticle[]>([]);
  const requestDrawRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    activeRef.current = active;
    requestDrawRef.current?.();
  }, [active]);

  useEffect(() => {
    if (flowKey > 0) {
      flowCompletedRef.current = false;
      flowStartTimeRef.current = 0;
      particlesRef.current = [];
      burstQueueRef.current += 58;
      requestDrawRef.current?.();
    }
  }, [flowKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    const start = startRef.current;
    const end = endRef.current;

    if (!canvas || !container || !start || !end) {
      return;
    }

    const context = canvas.getContext("2d");

    if (!context) {
      return;
    }

    const getGeometry = (): { geometry: PipeGeometry; width: number; height: number } => {
      const containerRect = container.getBoundingClientRect();
      const startRect = start.getBoundingClientRect();
      const endRect = end.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const canvasWidth = Math.max(1, Math.floor(containerRect.width * dpr));
      const canvasHeight = Math.max(1, Math.floor(containerRect.height * dpr));

      if (canvas.width !== canvasWidth || canvas.height !== canvasHeight) {
        canvas.width = canvasWidth;
        canvas.height = canvasHeight;
        canvas.style.width = `${containerRect.width}px`;
        canvas.style.height = `${containerRect.height}px`;
      }

      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isHorizontal = endRect.left >= startRect.right - 4;
      const startX = isHorizontal
        ? startRect.right - containerRect.left - 5
        : startRect.left + startRect.width / 2 - containerRect.left;
      const startY = isHorizontal
        ? startRect.top + startRect.height * 0.48 - containerRect.top
        : startRect.bottom - containerRect.top - 5;
      const endX = isHorizontal
        ? endRect.left - containerRect.left + 5
        : endRect.left + endRect.width / 2 - containerRect.left;
      const endY = isHorizontal
        ? endRect.top + endRect.height * 0.5 - containerRect.top
        : endRect.top - containerRect.top + 5;
      const distanceX = endX - startX;
      const distanceY = endY - startY;
      const sway = isHorizontal
        ? Math.max(28, Math.min(90, Math.abs(distanceX) * 0.4))
        : Math.max(86, Math.min(165, startRect.width * 0.13));
      const mid = {
        x: startX + distanceX * 0.5,
        y: startY + distanceY * 0.5,
      };

      return {
        geometry: {
          start: { x: startX, y: startY },
          mid,
          end: { x: endX, y: endY },
          controlOne: {
            x: isHorizontal ? startX + sway : startX - sway,
            y: isHorizontal ? startY : startY + distanceY * 0.22,
          },
          controlTwo: {
            x: isHorizontal ? mid.x - sway * 0.35 : mid.x - sway,
            y: isHorizontal ? mid.y : startY + distanceY * 0.42,
          },
          controlThree: {
            x: isHorizontal ? mid.x + sway * 0.35 : mid.x + sway,
            y: isHorizontal ? mid.y : startY + distanceY * 0.58,
          },
          controlFour: {
            x: isHorizontal ? endX - sway : endX + sway,
            y: isHorizontal ? endY : startY + distanceY * 0.78,
          },
          terminalTop: endRect.top - containerRect.top,
          terminalBottom: endRect.bottom - containerRect.top,
        },
        height: containerRect.height,
        width: containerRect.width,
      };
    };

    const drawGlassPipe = (geometry: PipeGeometry) => {
      context.save();
      context.lineCap = "round";
      context.lineJoin = "round";

      const glowGradient = context.createLinearGradient(geometry.start.x, geometry.start.y, geometry.end.x, geometry.end.y);
      glowGradient.addColorStop(0, "rgba(103, 232, 249, 0.38)");
      glowGradient.addColorStop(0.5, activeRef.current ? "rgba(134, 239, 172, 0.45)" : "rgba(226, 232, 240, 0.24)");
      glowGradient.addColorStop(1, "rgba(167, 243, 208, 0.36)");

      context.shadowColor = activeRef.current ? "rgba(52, 211, 153, 0.62)" : "rgba(34, 211, 238, 0.4)";
      context.shadowBlur = activeRef.current ? 26 : 18;
      context.strokeStyle = glowGradient;
      context.lineWidth = 26;
      context.globalAlpha = 0.48;
      pipePath(context, geometry);
      context.stroke();

      const glassGradient = context.createLinearGradient(
        geometry.start.x,
        geometry.start.y - 18,
        geometry.end.x,
        geometry.end.y + 18,
      );
      glassGradient.addColorStop(0, "rgba(255, 255, 255, 0.7)");
      glassGradient.addColorStop(0.18, "rgba(125, 211, 252, 0.34)");
      glassGradient.addColorStop(0.5, "rgba(15, 23, 42, 0.12)");
      glassGradient.addColorStop(0.82, "rgba(148, 163, 184, 0.34)");
      glassGradient.addColorStop(1, "rgba(255, 255, 255, 0.62)");

      context.shadowBlur = 0;
      context.globalAlpha = 1;
      context.strokeStyle = glassGradient;
      context.lineWidth = 18;
      pipePath(context, geometry);
      context.stroke();

      context.strokeStyle = "rgba(255, 255, 255, 0.48)";
      context.lineWidth = 4;
      context.globalAlpha = 0.72;
      pipePath(context, {
        ...geometry,
        start: { x: geometry.start.x - 1, y: geometry.start.y - 7 },
        mid: { x: geometry.mid.x - 1, y: geometry.mid.y - 7 },
        end: { x: geometry.end.x - 1, y: geometry.end.y - 7 },
        controlOne: { x: geometry.controlOne.x, y: geometry.controlOne.y - 7 },
        controlTwo: { x: geometry.controlTwo.x, y: geometry.controlTwo.y - 7 },
        controlThree: { x: geometry.controlThree.x, y: geometry.controlThree.y - 7 },
        controlFour: { x: geometry.controlFour.x, y: geometry.controlFour.y - 7 },
      });
      context.stroke();

      context.restore();
    };

    const spawnBurst = () => {
      const queuedParticles = burstQueueRef.current;

      if (queuedParticles <= 0) {
        return;
      }

      const particles = particlesRef.current;

      for (let index = 0; index < queuedParticles; index += 1) {
        particles.push(createParticle(index * 0.006 + Math.random() * 0.035));
      }

      burstQueueRef.current = 0;
    };

    const strokePathSegment = (
      geometry: PipeGeometry,
      startProgress: number,
      endProgress: number,
      offset: number,
    ) => {
      const steps = 32;
      context.beginPath();

      for (let index = 0; index <= steps; index += 1) {
        const t = startProgress + ((endProgress - startProgress) * index) / steps;
        const point = routePoint(geometry, t);
        const tangent = routeTangent(geometry, t);
        const length = Math.hypot(tangent.x, tangent.y) || 1;
        const normal = { x: -tangent.y / length, y: tangent.x / length };
        const x = point.x + normal.x * offset;
        const y = point.y + normal.y * offset;

        if (index === 0) {
          context.moveTo(x, y);
        } else {
          context.lineTo(x, y);
        }
      }
    };

    const drawContinuousFluidTrail = (geometry: PipeGeometry, time: number, flowProgress: number) => {
      const hasPipeFlow =
        activeRef.current ||
        burstQueueRef.current > 0 ||
        particlesRef.current.some((particle) => particle.state === "pipe");

      if (!hasPipeFlow || flowProgress <= 0) {
        return;
      }

      const liquidGradient = context.createLinearGradient(geometry.start.x, geometry.start.y, geometry.end.x, geometry.end.y);
      liquidGradient.addColorStop(0, "rgba(34, 211, 238, 0.95)");
      liquidGradient.addColorStop(0.35, "rgba(45, 212, 191, 0.98)");
      liquidGradient.addColorStop(0.72, "rgba(52, 211, 153, 0.96)");
      liquidGradient.addColorStop(1, "rgba(125, 211, 252, 0.9)");

      context.save();
      context.globalCompositeOperation = "lighter";
      context.lineCap = "round";
      context.lineJoin = "round";
      context.shadowBlur = 24;
      context.shadowColor = "rgba(34, 211, 238, 0.94)";
      context.strokeStyle = liquidGradient;
      context.lineWidth = 14;
      strokePathSegment(geometry, 0, flowProgress, 0);
      context.stroke();

      context.shadowBlur = 18;
      context.shadowColor = "rgba(134, 239, 172, 0.86)";
      context.strokeStyle = "rgba(255, 255, 255, 0.86)";
      context.lineWidth = 5;
      strokePathSegment(geometry, 0, flowProgress, 0);
      context.stroke();

      for (let index = 0; index < 3; index += 1) {
        const head = flowProgress * ((time * 0.00062 + index * 0.25) % 1);
        const tail = Math.max(0, head - 0.2);
        const hue = [174, 188, 154][index];

        if (head <= 0.02) {
          continue;
        }

        context.shadowBlur = 20;
        context.shadowColor = `hsla(${hue}, 92%, 62%, 0.88)`;
        context.strokeStyle = `hsla(${hue}, 92%, 65%, 0.62)`;
        context.lineWidth = 8;
        strokePathSegment(geometry, tail, head, Math.sin(time * 0.004 + index) * 2.2);
        context.stroke();
      }

      context.restore();
    };

    const updateParticles = (deltaSeconds: number) => {
      if (activeRef.current) {
        continuousFlowRef.current += deltaSeconds;
      }

      while (activeRef.current && continuousFlowRef.current > 0.026 && particlesRef.current.length < 120) {
        particlesRef.current.push(createParticle(Math.random() * 0.018));
        continuousFlowRef.current -= 0.026;
      }

      particlesRef.current = particlesRef.current.filter((particle) => {
        particle.age += deltaSeconds;

        if (particle.age < particle.delay) {
          return true;
        }

        if (particle.state === "pipe") {
          particle.progress += particle.speed * deltaSeconds;

          if (particle.progress >= 1) {
            return false;
          }

          return true;
        }
      });
    };

    const renderFrame = (time = 0) => {
      const { geometry, height, width } = getGeometry();
      const previousTime = lastFrameTimeRef.current || time;
      const deltaSeconds = Math.min(0.04, Math.max(0, (time - previousTime) / 1000));
      const flowDurationMs = 3200;

      if (activeRef.current && flowStartTimeRef.current === 0) {
        flowStartTimeRef.current = time;
      }

      const elapsedMs = flowStartTimeRef.current > 0 ? time - flowStartTimeRef.current : 0;
      const flowProgress =
        flowStartTimeRef.current > 0
          ? Math.min(1, Math.max(0, elapsedMs / flowDurationMs))
          : 0;

      lastFrameTimeRef.current = time;
      context.clearRect(0, 0, width, height);
      drawGlassPipe(geometry);
      spawnBurst();
      updateParticles(deltaSeconds);
      drawContinuousFluidTrail(geometry, time, flowProgress);

      if (flowProgress >= 1 && !flowCompletedRef.current) {
        flowCompletedRef.current = true;
        particlesRef.current = [];
      }

      if (activeRef.current || particlesRef.current.length > 0 || burstQueueRef.current > 0) {
        animationFrameRef.current = window.requestAnimationFrame(renderFrame);
      } else {
        animationFrameRef.current = 0;
        lastFrameTimeRef.current = 0;
      }
    };

    const scheduleDraw = () => {
      if (animationFrameRef.current === 0) {
        animationFrameRef.current = window.requestAnimationFrame(renderFrame);
      }
    };

    requestDrawRef.current = scheduleDraw;

    const resizeObserver = new ResizeObserver(scheduleDraw);
    resizeObserver.observe(container);
    resizeObserver.observe(start);
    resizeObserver.observe(end);
    window.addEventListener("resize", scheduleDraw);
    scheduleDraw();
    const settlingDraws = [180, 420, 720].map((delay) => window.setTimeout(scheduleDraw, delay));

    return () => {
      requestDrawRef.current = null;
      window.cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = 0;
      settlingDraws.forEach((timer) => window.clearTimeout(timer));
      resizeObserver.disconnect();
      window.removeEventListener("resize", scheduleDraw);
    };
  }, [containerRef, endRef, startRef]);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 hidden min-[900px]:block" />;
}
