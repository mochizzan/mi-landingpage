import { useRef, useCallback } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

// ScrollTrigger sudah di-register global di index.tsx

const PARTICLE_SIZE = 12;
const MARGIN = 24;
const TRAIL_COUNT = 5;

export default function InteractiveParticle() {
  const containerRef = useRef<HTMLDivElement>(null);
  const particleRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const trailRefs = useRef<(HTMLDivElement | null)[]>([]);
  const burstPoolRef = useRef<HTMLDivElement>(null);

  const mouse = useRef({ x: -9999, y: -9999 });
  const isHovering = useRef(false);
  
  // Tracking positions for lerping
  const currentPos = useRef({ x: 0, y: 0 });
  const trailPositions = useRef(Array.from({ length: TRAIL_COUNT }).map(() => ({ x: 0, y: 0 })));
  const ghostPos = useRef({ x: 0, y: 0 });
  
  // Responsive dimensions
  const dims = useRef({
    w: 0,
    h: 0,
    rightX: 0,
    leftX: 0,
    centerY: 0,
  });

  const setTrailRef = useCallback((el: HTMLDivElement | null, index: number) => {
    trailRefs.current[index] = el;
  }, []);

  useGSAP(
    (context) => {
      const particle = particleRef.current;
      const ghost = ghostRef.current;
      const burstPool = burstPoolRef.current;
      if (!particle) return;

      const updateDimensions = () => {
        dims.current.w = window.innerWidth;
        dims.current.h = window.innerHeight;
        dims.current.rightX = dims.current.w - PARTICLE_SIZE - MARGIN;
        dims.current.leftX = MARGIN;
        dims.current.centerY = dims.current.h / 2 - PARTICLE_SIZE / 2;
      };

      updateDimensions();

      // 1. INITIAL POSITION & INTRO
      gsap.set([particle, ghost, ...trailRefs.current.filter(Boolean) as any[]], {
        xPercent: -50,
        yPercent: -50,
      });

      gsap.set(particle, { x: dims.current.rightX, y: dims.current.centerY, opacity: 0, scale: 0.8 });
      trailRefs.current.forEach((trail, i) => {
        if (!trail) return;
        gsap.set(trail, { x: dims.current.rightX, y: dims.current.centerY, opacity: 0, scale: 0.6 - i * 0.08 });
      });
      if (ghost) gsap.set(ghost, { x: dims.current.rightX, y: dims.current.centerY, opacity: 0, scale: 0.5 });

      currentPos.current = { x: dims.current.rightX, y: dims.current.centerY };
      ghostPos.current = { x: dims.current.rightX, y: dims.current.centerY };
      trailPositions.current.forEach(p => {
        p.x = dims.current.rightX;
        p.y = dims.current.centerY;
      });

      const introTl = gsap.timeline({ delay: 0.1 });
      introTl.to(particle, { opacity: 1, scale: 1, duration: 0.5, ease: "back.out(2)" });
      trailRefs.current.forEach((trail, i) => {
        if (!trail) return;
        introTl.to(trail, { opacity: 0.35 - i * 0.05, duration: 0.4, ease: "power2.out" }, 0.15 + i * 0.06);
      });
      if (ghost) {
        introTl.to(ghost, { opacity: 0.12, scale: 1, duration: 0.6, ease: "power2.out" }, 0.2);
      }

      // 2. SCROLL-BASED POSITION (PROXY)
      const scrollPos = { x: dims.current.rightX };
      gsap.to(scrollPos, {
        x: dims.current.leftX,
        scrollTrigger: {
          trigger: "body",
          start: "top top",
          end: "bottom bottom",
          scrub: true, // sync dengan Lenis tanpa smoothing tambahan
        },
      });

      // ==========================================
      // 3. MOUSE INTERACTION (MAGNETIC + SCALE)
      // ==========================================
      const onMouseMove = (e: MouseEvent) => {
        mouse.current.x = e.clientX;
        mouse.current.y = e.clientY;
      };

      const magneticRadius = 180;
      const lerpFactor = 0.15;
      const trailLerpFactor = 0.1;

      const tickerFn = () => {
        const mx = mouse.current.x;
        const my = mouse.current.y;
        
        // Target position starts as the scroll position
        let targetX = scrollPos.x;
        let targetY = dims.current.centerY;

        // Calculate distance from current particle position to mouse
        const dx = mx - currentPos.current.x;
        const dy = my - currentPos.current.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < magneticRadius && dist > 5) {
          if (!isHovering.current) isHovering.current = true;
          
          // Magnetic pull: offset target towards mouse
          const force = (1 - dist / magneticRadius) * 60;
          targetX += (dx / dist) * force;
          targetY += (dy / dist) * force;

          gsap.to(particle, { scale: 1.4, duration: 0.3, overwrite: "auto" });
          if (ghost) gsap.to(ghost, { scale: 2.2, opacity: 0.25, duration: 0.3, overwrite: "auto" });
        } else {
          if (isHovering.current) {
            isHovering.current = false;
            gsap.to(particle, { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.5)", overwrite: "auto" });
            if (ghost) gsap.to(ghost, { scale: 1, opacity: 0.12, duration: 0.5, overwrite: "auto" });
          }
        }

        // Lerp main particle to target
        currentPos.current.x += (targetX - currentPos.current.x) * lerpFactor;
        currentPos.current.y += (targetY - currentPos.current.y) * lerpFactor;

        gsap.set(particle, { x: currentPos.current.x, y: currentPos.current.y });

        // Lerp Ghost
        ghostPos.current.x += (currentPos.current.x - ghostPos.current.x) * (lerpFactor * 0.5);
        ghostPos.current.y += (currentPos.current.y - ghostPos.current.y) * (lerpFactor * 0.5);
        if (ghost) gsap.set(ghost, { x: ghostPos.current.x, y: ghostPos.current.y });

        // Lerp Trails
        trailRefs.current.forEach((trail, i) => {
          if (!trail) return;
          const p = trailPositions.current[i];
          const factor = trailLerpFactor - i * 0.015;
          p.x += (currentPos.current.x - p.x) * factor;
          p.y += (currentPos.current.y - p.y) * factor;
          gsap.set(trail, { x: p.x, y: p.y });
        });
      };

      // ==========================================
      // 4. CLICK BURST EFFECT
      // ==========================================
      const onClick = (e: MouseEvent) => {
        if (!burstPool) return;
        const burstCount = 10;
        const colors = ["#34d399", "#60a5fa", "#f472b6", "#fbbf24", "#a78bfa"];

        for (let i = 0; i < burstCount; i++) {
          const dot = document.createElement("div");
          dot.className = "absolute rounded-full pointer-events-none";
          dot.style.width = "6px";
          dot.style.height = "6px";
          dot.style.backgroundColor = colors[i % colors.length];
          dot.style.left = `${e.clientX}px`;
          dot.style.top = `${e.clientY}px`;
          dot.style.boxShadow = `0 0 12px ${colors[i % colors.length]}`;
          burstPool.appendChild(dot);

          const angle = (i / burstCount) * Math.PI * 2;
          const distance = 50 + Math.random() * 60;

          gsap.fromTo(
            dot,
            { x: 0, y: 0, opacity: 1, scale: 1 },
            {
              x: Math.cos(angle) * distance,
              y: Math.sin(angle) * distance,
              opacity: 0,
              scale: 0,
              duration: 0.7 + Math.random() * 0.3,
              ease: "power3.out",
              onComplete: () => dot.remove(),
            }
          );
        }

        // Ripple effect
        const ripple = document.createElement("div");
        ripple.className = "absolute rounded-full border border-white/40 pointer-events-none";
        ripple.style.width = "20px";
        ripple.style.height = "20px";
        ripple.style.left = `${e.clientX}px`;
        ripple.style.top = `${e.clientY}px`;
        ripple.style.transform = "translate(-50%, -50%)";
        burstPool.appendChild(ripple);

        gsap.fromTo(
          ripple,
          { scale: 0, opacity: 1 },
          {
            scale: 5,
            opacity: 0,
            duration: 0.9,
            ease: "power2.out",
            onComplete: () => ripple.remove(),
          }
        );
      };

      // ==========================================
      // 5. EVENT LISTENERS & CLEANUP
      // ==========================================
      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("click", onClick);
      window.addEventListener("resize", updateDimensions);
      gsap.ticker.add(tickerFn);

      context.add(() => {
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("click", onClick);
        window.removeEventListener("resize", updateDimensions);
        gsap.ticker.remove(tickerFn);
      });
    },
    { scope: containerRef }
  );

  return (
    <div ref={containerRef} className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {/* Pool untuk efek burst */}
      <div ref={burstPoolRef} className="absolute inset-0" />

      {/* Ghost glow */}
      <div
        ref={ghostRef}
        className="fixed top-0 left-0 w-10 h-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400/10 blur-xl pointer-events-none"
        style={{ willChange: "transform" }}
      />

      {/* Trail particles */}
      {Array.from({ length: TRAIL_COUNT }).map((_, i) => (
        <div
          key={`trail-${i}`}
          ref={(el) => setTrailRef(el, i)}
          className="fixed top-0 left-0 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-300/40 shadow-md shadow-emerald-400/20 pointer-events-none"
          style={{
            width: `${10 - i}px`,
            height: `${10 - i}px`,
            willChange: "transform",
          }}
        />
      ))}

      {/* Main particle */}
      <div
        ref={particleRef}
        className="fixed top-0 left-0 w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400 shadow-lg shadow-emerald-500/50 pointer-events-none cursor-pointer"
        style={{
          willChange: "transform",
          filter: "blur(0.3px)",
        }}
      />
    </div>
  );
}