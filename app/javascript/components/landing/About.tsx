import { useEffect, useRef, useState, useCallback } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { motion } from "framer-motion";
import { Rocket, Gem, Clock, ShieldCheck, Code2, Layers, Zap } from "lucide-react";

function useCountUp(target: number, inView: boolean, duration = 3000, delay = 0) {
  const [count, setCount] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!inView) return;

    timeoutRef.current = setTimeout(() => {
      const steps = 120;
      const stepTime = duration / steps;
      const increment = target / steps;
      let current = 0;

      intervalRef.current = setInterval(() => {
        current += increment;
        if (current >= target) {
          current = target;
          if (intervalRef.current) clearInterval(intervalRef.current);
        }
        setCount(Math.floor(current));
      }, stepTime);
    }, delay);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [inView, target, duration, delay]);

  return count;
}

function ProgressRing({
  progress,
  inView,
  delay = 0,
}: {
  progress: number;
  inView: boolean;
  delay: number;
}) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const [offset, setOffset] = useState(circumference);

  useEffect(() => {
    if (!inView) return;
    const timer = setTimeout(() => {
      setOffset(circumference - (progress / 100) * circumference);
    }, delay * 1000 + 200);
    return () => clearTimeout(timer);
  }, [inView, progress, circumference, delay]);

  return (
    <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
      <circle
        cx="60"
        cy="60"
        r={radius}
        fill="none"
        stroke="var(--border-green)"
        strokeWidth="4"
      />
      <circle
        cx="60"
        cy="60"
        r={radius}
        fill="none"
        stroke="url(#progressGrad)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        style={{
          transition: `stroke-dashoffset 3s cubic-bezier(0.25, 0.1, 0.25, 1) ${delay + 0.2}s`,
        }}
      />
      <circle
        cx="60"
        cy="60"
        r={radius}
        fill="none"
        stroke="var(--border-green-hover)"
        strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        style={{
          transition: `stroke-dashoffset 3s cubic-bezier(0.25, 0.1, 0.25, 1) ${delay + 0.2}s`,
          filter: "blur(4px)",
        }}
      />
      <defs>
        <linearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="50%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#6ee7b7" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const stats = [
  {
    numericValue: 50,
    suffix: "+",
    label: "Project Selesai",
    icon: Rocket,
    progress: 85,
    description: "Website, Aplikasi & Server",
  },
  {
    numericValue: 30,
    suffix: "+",
    label: "Klien Puas",
    icon: Gem,
    progress: 75,
    description: "Tingkat Repeat & Referral",
  },
  {
    numericValue: 5,
    suffix: "+",
    label: "Tahun Pengalaman",
    icon: Clock,
    progress: 60,
    description: "Sejak 2021",
  },
  {
    numericValue: 24,
    suffix: "/7",
    label: "Dukungan Teknis",
    icon: ShieldCheck,
    progress: 100,
    description: "Selalu Aktif",
  },
];

const features = [
  {
    icon: Code2,
    title: "Arsitektur Bersih",
    desc: "Setiap baris kode dirancang untuk skalabilitas & pemeliharaan.",
  },
  {
    icon: Layers,
    title: "Keahlian Full-Stack",
    desc: "Frontend, backend, infrastruktur — kami cover semuanya.",
  },
  {
    icon: Zap,
    title: "Utamakan Performa",
    desc: "Optimasi kecepatan dan pengalaman pengguna di setiap layer.",
  },
];

function StatCard({
  stat,
  index,
  inView,
}: {
  stat: (typeof stats)[0];
  index: number;
  inView: boolean;
}) {
  const Icon = stat.icon;
  const cardDelay = index * 0.15;
  const count = useCountUp(stat.numericValue, inView, 2500, cardDelay * 1000);

  return (
    <div
      className="stat-card-item group relative bg-[#0a1628]/80 backdrop-blur-md rounded-2xl p-6 pt-4 border border-emerald-500/10 hover:border-emerald-500/30 transition-all duration-500 overflow-hidden"
      style={{ opacity: 0, visibility: 'hidden' }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/[0.03] via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="relative w-24 h-24 mb-4">
          <ProgressRing
            progress={stat.progress}
            inView={inView}
            delay={cardDelay}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-2xl font-bold text-emerald-400 font-mono tabular-nums tracking-tighter">
              {count}{stat.suffix}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-emerald-500/5 border border-emerald-500/10 mb-3">
          <Icon size={18} className="text-emerald-400" />
        </div>

        <h4 className="text-[var(--text-heading)] font-semibold text-sm mb-1">
          {stat.label}
        </h4>
        <p className="text-[var(--text-muted)] text-[10px] font-mono leading-tight">
          {stat.description}
        </p>
      </div>
    </div>
  );
}

export default function About() {
  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const descriptionRef = useRef<HTMLDivElement>(null);
  const featuresRef = useRef<HTMLDivElement>(null);
  const statsGridRef = useRef<HTMLDivElement>(null);
  const glow1Ref = useRef<HTMLDivElement>(null);
  const glow2Ref = useRef<HTMLDivElement>(null);

  // GSAP ScrollTrigger-controlled state for count-up
  const [statsInView, setStatsInView] = useState(false);

  // ScrollTrigger untuk count-up — dengan cleanup proper
  useEffect(() => {
    if (!statsGridRef.current) return;

    const st = ScrollTrigger.create({
      trigger: statsGridRef.current,
      start: "top 80%",
      end: "top 40%",
      onEnter: () => setStatsInView(true),
    });

    return () => {
      st.kill();
    };
  }, []);

  // Animasi untuk stat cards — menggunakan fromTo untuk menjamin visibilitas
  useGSAP(() => {
    const cards = gsap.utils.toArray('.stat-card-item');
    if (cards.length === 0) return;

    // Gunakan fromTo agar state awal dan akhir terdefinisi dengan jelas
    // autoAlpha menangani opacity dan visibility secara bersamaan
    gsap.fromTo(cards, 
      { 
        y: 60, 
        autoAlpha: 0 
      },
      {
        y: 0,
        autoAlpha: 1,
        stagger: 0.15,
        duration: 1.2,
        ease: "power3.out",
        scrollTrigger: {
          trigger: sectionRef.current, // Gunakan section sebagai trigger agar lebih stabil
          start: "top 75%", // Mulai animasi saat section sudah 25% masuk layar
          toggleActions: "play none none none",
        }
      }
    );

    // Refresh ScrollTrigger
    ScrollTrigger.refresh();
  }, { scope: sectionRef });

  useGSAP(() => {
    if (!sectionRef.current) return;

    // ==========================================
    // GLOW PARALLAX
    // ==========================================
    if (glow1Ref.current) {
      gsap.to(glow1Ref.current, {
        y: -80,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.3,
        },
      });
    }

    if (glow2Ref.current) {
      gsap.to(glow2Ref.current, {
        y: -60,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.3,
        },
      });
    }

    // ==========================================
    // HEADER ENTRANCE
    // ==========================================
    if (headerRef.current) {
      const headerTl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 80%",
          end: "top 40%",
          toggleActions: "play none none none",
        },
      });

      headerTl.from(headerRef.current.children, {
        y: 30,
        opacity: 0,
        stagger: 0.15,
        duration: 0.7,
        ease: "power3.out",
      });
    }

    // ==========================================
    // DESCRIPTION ENTRANCE (left column text + features)
    // ==========================================
    if (descriptionRef.current) {
      gsap.from(descriptionRef.current.children, {
        y: 30,
        opacity: 0,
        stagger: 0.12,
        duration: 0.7,
        ease: "power3.out",
        scrollTrigger: {
          trigger: descriptionRef.current,
          start: "top 85%",
          end: "top 50%",
          toggleActions: "play none none none",
        },
      });
    }

    // ==========================================
    // FEATURES STAGGERED ENTRANCE
    // ==========================================
    if (featuresRef.current) {
      gsap.from(featuresRef.current.children, {
        y: 20,
        opacity: 0,
        x: -20,
        stagger: 0.1,
        duration: 0.6,
        ease: "power2.out",
        scrollTrigger: {
          trigger: featuresRef.current,
          start: "top 85%",
          end: "top 50%",
          toggleActions: "play none none none",
        },
      });
    }

    // ==========================================
    // SCROLL-LINKED PARALLAX — left column subtle movement
    // ==========================================
    if (descriptionRef.current) {
      gsap.to(descriptionRef.current, {
        y: -40,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.3,
        },
      });
    }

    // ==========================================
    // SMOOTH EXIT — section content fades when scrolling past
    // Mencegah blink transisi antar section
    // ==========================================
    if (descriptionRef.current) {
      gsap.to(descriptionRef.current, {
        opacity: 0.3,
        ease: "power2.inOut",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "center+=200 bottom",
          end: "bottom top",
          scrub: 0.5,
        },
      });
    }

    if (statsGridRef.current) {
      gsap.to(statsGridRef.current, {
        opacity: 0.3,
        ease: "power2.inOut",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "center+=200 bottom",
          end: "bottom top",
          scrub: 0.5,
        },
      });
    }
  }, []);

  return (
    <section id="about" ref={sectionRef} className="py-24 md:py-32 px-6 relative">
      <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-[var(--bg-primary)] to-transparent pointer-events-none z-10" />

      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[var(--bg-primary)] to-transparent pointer-events-none z-10" />

      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-emerald-500/[0.008] to-transparent pointer-events-none" />

      <div
        ref={glow1Ref}
        className="absolute top-1/4 right-[10%] w-[300px] h-[300px] rounded-full bg-[var(--glow-green-medium)] blur-[100px] pointer-events-none"
        style={{ willChange: "transform" }}
      />
      <div
        ref={glow2Ref}
        className="absolute bottom-1/4 left-[5%] w-[250px] h-[250px] rounded-full bg-emerald-600/[0.015] blur-[80px] pointer-events-none"
        style={{ willChange: "transform" }}
      />

      <div
        className="absolute inset-0 opacity-[0.015] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(rgba(16,185,129,0.3) 1px, transparent 1px)`,
          backgroundSize: "40px 40px",
        }}
      />

      <div className="max-w-6xl mx-auto relative z-20">
        {/* HEADER */}
        <div ref={headerRef} className="mb-16">
          <span className="font-mono text-emerald-400 text-sm mb-3 block">
            03. Tentang Kami
          </span>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-[var(--text-heading)] mb-4">
            Siapa{" "}
            <span className="text-gradient-green">MI Production</span>?
          </h2>
          <div
            className="w-20 h-[2px] bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full"
            style={{ willChange: "transform" }}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 items-start">
          {/* LEFT COLUMN: Description + Features */}
          <div ref={descriptionRef} className="space-y-8">
            <div className="space-y-5">
              <p className="text-[var(--text-primary)] text-base md:text-lg leading-relaxed">
                <span className="text-[var(--text-heading)] font-semibold">MI Production</span> adalah
                tim pengembangan sistem, support sistem, dan penyedia produk digital yang berdedikasi 
                untuk menghadirkan solusi digital berkualitas tinggi.
                Dari website korporat hingga infrastruktur server enterprise — kami menggabungkan
                estetika desain modern dengan engineering yang solid.
              </p>
              <p className="text-[var(--text-primary)] text-base md:text-lg leading-relaxed">
                Kami percaya teknologi harus{" "}
                <span className="text-emerald-400 font-medium">seamless</span> — tidak terlihat rumit
                bagi pengguna, namun powerful di balik layar. Setiap baris kode dirancang untuk
                scalability, security, dan pengalaman pengguna yang optimal.
              </p>
            </div>

            <div ref={featuresRef} className="space-y-3">
              {features.map((feature) => {
                const FIcon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="group flex items-start gap-4 p-4 rounded-xl bg-[var(--bg-secondary)]/40 border border-emerald-500/[0.04] hover:border-emerald-500/15 hover:bg-[var(--bg-secondary)]/60 transition-all duration-300"
                  >
                    <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-[var(--bg-green-6)] border border-[var(--border-green)] flex items-center justify-center group-hover:bg-[var(--bg-green-10)] group-hover:border-[var(--border-green-hover)] group-hover:scale-110 transition-all duration-300">
                      <FIcon size={18} className="text-emerald-400" />
                    </div>
                    <div>
                      <h4 className="text-[var(--text-heading)] font-semibold text-sm mb-0.5 group-hover:text-emerald-400 transition-colors duration-300">
                        {feature.title}
                      </h4>
                      <p className="text-[var(--text-muted)] text-sm leading-relaxed">
                        {feature.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-3 pt-2">
              <div className="w-12 h-[1px] bg-emerald-500/30" />
              <span className="font-mono text-xs text-emerald-500/50">sejak 2021</span>
              <div className="w-3 h-[1px] bg-emerald-500/20" />
              <span className="font-mono text-[10px] text-[var(--text-muted)]">Subang, Jawa Barat</span>
            </div>
          </div>

          {/* RIGHT COLUMN: Stats Cards */}
          <div ref={statsGridRef} className="grid grid-cols-2 gap-6 md:gap-8 lg:pl-8 -mt-6">
            {stats.map((stat, index) => (
              <StatCard
                key={stat.label}
                stat={stat}
                index={index}
                inView={statsInView}
              />
            ))}
          </div>
        </div>

        {/* Bottom decorative separator */}
        <div className="mt-20 flex items-center justify-center gap-3">
          <div className="h-[1px] w-16 bg-gradient-to-r from-transparent to-emerald-500/20" />
          <motion.div
            className="w-1.5 h-1.5 rounded-full bg-emerald-500/30"
            animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          />
          <div className="h-[1px] w-16 bg-gradient-to-l from-transparent to-emerald-500/20" />
        </div>
      </div>
    </section>
  );
}
