import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

import { motion } from "framer-motion";
import { ArrowDown } from "lucide-react";

function Particles() {
  const particles = Array.from({ length: 30 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 3 + 1,
    duration: Math.random() * 10 + 10,
    delay: Math.random() * 5,
  }));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full bg-[var(--bg-green-20)]"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
          }}
          animate={{
            y: [0, -100, 0],
            opacity: [0, 1, 0],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: "easeInOut" as const,
          }}
        />
      ))}
    </div>
  );
}

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const subheadingRef = useRef<HTMLHeadingElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const buttonsRef = useRef<HTMLDivElement>(null);
  const scrollIndicatorRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLSpanElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const subheadingWords = ["Membangun", "Masa", "Depan", "Digital."];

  useGSAP(() => {
    if (!sectionRef.current) return;

    // ==========================================
    // ENTRANCE TIMELINE — Character level staggered reveal
    // ==========================================
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });

    tl.from(introRef.current, { y: 20, opacity: 0, duration: 1 });

    if (headingRef.current) {
      const chars = headingRef.current.querySelectorAll(".char");
      tl.from(chars, { 
        y: 100, 
        opacity: 0, 
        rotateX: -90,
        stagger: 0.02, 
        duration: 1.2,
        ease: "back.out(1.7)"
      }, "-=0.8");
    }

    tl.from(subheadingRef.current?.querySelectorAll(".subheading-word") || [], { 
      y: 20, 
      opacity: 0, 
      stagger: 0.1, 
      duration: 0.8 
    }, "-=0.6");

    tl.from(descRef.current, { y: 20, opacity: 0, duration: 1 }, "-=0.4");
    tl.from(buttonsRef.current, { y: 20, opacity: 0, duration: 1 }, "-=0.6");

    // Removed 3D Tilt Effect as requested

    // Removed Magnetic Buttons logic as requested

    // Exit Parallax
    if (contentRef.current) {
      gsap.to(contentRef.current, {
        y: -100,
        opacity: 0,
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "center center",
          end: "bottom top",
          scrub: true
        }
      });
    }

    return () => {
      // Cleanup event listeners if any
    };
  }, []);

  const splitHeading = (text: string, className: string = "") => {
    return text.split("").map((char, i) => (
      <span key={i} className={`char inline-block ${className}`}>
        {char === " " ? "\u00A0" : char}
      </span>
    ));
  };

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative min-h-[85vh] flex items-center justify-center px-6 overflow-hidden pt-16 pb-40 z-10"
      style={{ perspective: "1000px" }}
    >
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(rgba(16,185,129,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.3) 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
        }}
      />

      <div ref={contentRef} className="max-w-5xl mx-auto text-center relative z-20 py-8">
          <div ref={introRef} className="mb-4">
            <span className="inline-flex items-center gap-2 font-mono text-emerald-400 text-sm tracking-widest uppercase">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              MI Production Group
            </span>
          </div>

          <h1 ref={headingRef} className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-4 leading-[0.9] tracking-tighter">
            <div className="overflow-hidden py-2">
              {splitHeading("MI ", "text-[var(--text-heading)]")}
            </div>
            <div className="overflow-hidden py-2">
              {splitHeading("PRODUCTION", "text-gradient-green")}
            </div>
          </h1>

          <h2 ref={subheadingRef} className="text-lg sm:text-xl md:text-2xl font-semibold text-[var(--text-primary)] mb-5 max-w-2xl mx-auto leading-tight">
            {subheadingWords.map((word, i) => (
              <span key={i} className="inline-block overflow-hidden">
                <span className={`subheading-word inline-block ${word === "Digital." ? "text-emerald-400" : ""}`}>
                  {word}&nbsp;
                </span>
              </span>
            ))}
          </h2>

          <p ref={descRef} className="text-[var(--text-primary)] text-sm md:text-base max-w-2xl mx-auto mb-6 leading-relaxed opacity-70">
            Kami menghadirkan solusi digital yang inovatif dan terukur. 
            Dari pengembangan website hingga infrastruktur server modern.
          </p>

          <div ref={buttonsRef} className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <a
              href="#product"
              onClick={(e) => { e.preventDefault(); document.getElementById("product")?.scrollIntoView({ behavior: "smooth" }); }}
              className="group relative inline-flex items-center justify-center px-8 py-4 rounded-xl font-bold text-base overflow-hidden transition-transform duration-200"
            >
              <span className="absolute inset-0 bg-emerald-500 shadow-lg shadow-emerald-500/20" />
              <span className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <span className="btn-text relative text-white flex items-center gap-2">
                Jelajahi Layanan
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </span>
            </a>

            <a
              href="#about"
              onClick={(e) => { e.preventDefault(); document.getElementById("about")?.scrollIntoView({ behavior: "smooth" }); }}
              className="group inline-flex items-center justify-center px-8 py-4 rounded-xl font-bold text-base border-2 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/5 transition-all duration-300"
            >
              <span className="btn-text relative">Tentang Kami</span>
            </a>
          </div>
        </div>

      <div ref={scrollIndicatorRef} className="absolute bottom-1 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 z-20">
        <span className="text-[10px] font-mono text-[var(--text-muted)] tracking-[0.4em] uppercase">Gulir ke Bawah</span>
        <div className="w-px h-16 bg-gradient-to-b from-emerald-500 to-transparent" />
      </div>
    </section>
  );
}
