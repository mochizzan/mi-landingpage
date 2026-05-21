import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { motion } from "framer-motion";

import {
  Camera,
  MessageCircle,
  Mail,
  ArrowUp,
  Globe,
  SmartphoneCharging,
  Server,
  Box,
  ShoppingCart,
  Sparkles,
} from "lucide-react";
import landingContent from "@/config/landing_content.json";

const serviceIconMap: Record<string, React.ComponentType<{ size?: number }>> = {
  Website: Globe,
  "Mobile App": SmartphoneCharging,
  "AI Chat": Sparkles,
  "Remote Server": Server,
  "Roblox Map": Box,
  "E-Commerce": ShoppingCart,
};

const socialIcons: Record<string, React.ComponentType<{ size?: number }>> = {
  Instagram: Camera,
  WhatsApp: MessageCircle,
  Email: Mail,
};

const socialLinks = landingContent.socialLinks;
const services = landingContent.services;

export default function Contact() {
  const sectionRef = useRef<HTMLElement>(null);
  const glowBgRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const socialGridRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!sectionRef.current) return;

    // ==========================================
    // GLOW PARALLAX
    // ==========================================
    if (glowBgRef.current) {
      gsap.to(glowBgRef.current, {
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
    // HEADER ENTRANCE (GSAP — fallback paralel dgn framer-motion)
    // ==========================================
    if (headerRef.current) {
      gsap.from(headerRef.current.children, {
        y: 30,
        opacity: 0,
        stagger: 0.12,
        duration: 0.7,
        ease: "power3.out",
        scrollTrigger: {
          trigger: headerRef.current,
          start: "top 85%",
          end: "top 50%",
          toggleActions: "play none none none",
        },
      });
    }

    // ==========================================
    // SOCIAL CARDS PARALLAX
    // ==========================================
    if (socialGridRef.current) {
      gsap.to(socialGridRef.current, {
        y: -20,
        ease: "none",
        scrollTrigger: {
          trigger: socialGridRef.current,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.3,
        },
      });
    }

    // ==========================================
    // CTA BUTTON ENTRANCE
    // ==========================================
    if (ctaRef.current) {
      gsap.from(ctaRef.current, {
        y: 20,
        opacity: 0,
        duration: 0.6,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ctaRef.current,
          start: "top 90%",
          end: "top 60%",
          toggleActions: "play none none none",
        },
      });
    }

    // ==========================================
    // SMOOTH EXIT — fade saat scroll melewati section
    // ==========================================
    if (sectionRef.current) {
      gsap.to(sectionRef.current, {
        opacity: 0.4,
        ease: "power2.inOut",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "center+=300 bottom",
          end: "bottom top",
          scrub: 0.5,
        },
      });
    }
  }, []);
  // ── Framer Motion Variants ──
  const fadeUpVariant = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: "easeOut" as const } },
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.05,
      },
    },
  };

  const cardVariant = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" as const } },
  };

  const footerColumnVariant = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" as const } },
  };

  return (
    <section id="contact" ref={sectionRef} className="relative">
      <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-[var(--bg-primary)] to-transparent pointer-events-none z-10" />

      <div className="py-24 md:py-32 px-6 relative">
        <div
          ref={glowBgRef}
          className="absolute top-0 left-1/4 w-[400px] h-[400px] bg-[var(--glow-green-medium)] rounded-full blur-[100px] pointer-events-none"
          style={{ willChange: "transform" }}
        />
        <div className="absolute bottom-0 right-1/4 w-[300px] h-[300px] bg-emerald-600/[0.02] rounded-full blur-[80px] pointer-events-none" />

        <div className="max-w-4xl mx-auto relative z-20">
          {/* ── HEADER ── */}
          <div ref={headerRef} className="text-center mb-14">
            <span className="font-mono text-emerald-400 text-sm mb-3 block">
              04. Hubungi Kami
            </span>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-[var(--text-heading)] mb-4">
              Mari{" "}
              <span className="text-gradient-green">Berkolaborasi</span>
            </h2>
            <div
              className="w-20 h-[2px] bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full mx-auto mb-6"
              style={{ willChange: "transform" }}
            />
            <p className="text-[var(--text-primary)] text-base md:text-lg max-w-xl mx-auto leading-relaxed">
              Punya ide project atau butuh konsultasi teknologi? Kami siap membantu
              mewujudkannya.
            </p>
          </div>

          {/* ── SOCIAL CARDS — staggered entrance ── */}
          <motion.div
            ref={socialGridRef}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            variants={staggerContainer}
            className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-14"
            style={{ willChange: "transform" }}
          >
            {socialLinks.map((link) => (
              <motion.a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                variants={cardVariant}
                className="group relative bg-[var(--bg-secondary)]/60 backdrop-blur-sm rounded-2xl p-6 border border-[var(--border-green)] hover:border-[var(--border-green-hover)] transition-[border-color,background-color,transform] duration-500 flex flex-col items-center gap-3 overflow-hidden hover:-translate-y-1"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-[var(--glow-green-subtle)] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                <div className="relative z-10 text-emerald-400 group-hover:scale-110 transition-transform duration-300 p-3 rounded-xl bg-[var(--bg-green-6)] group-hover:bg-[var(--bg-green-10)]">
                  {(() => {
                    const SIcon = socialIcons[link.label];
                    return SIcon ? <SIcon size={20} /> : null;
                  })()}
                </div>
                <div className="relative z-10 text-[var(--text-heading)] font-medium text-sm">
                  {link.label}
                </div>
                <div className="relative z-10 text-[var(--text-muted)] text-xs font-mono text-center break-all">
                  {link.handle}
                </div>
              </motion.a>
            ))}
          </motion.div>

          {/* ── CTA ── */}
          <div ref={ctaRef} className="text-center">
            <a
              href="https://wa.me/62881010004328"
              target="_blank"
              rel="noopener noreferrer"
              className="group relative inline-flex items-center gap-3 px-10 py-5 rounded-xl font-semibold text-base overflow-hidden hover:scale-[1.03] transition-transform duration-200"
            >
              <span className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-xl" />
              <span className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <span className="absolute inset-0 rounded-xl shadow-xl shadow-emerald-500/20 group-hover:shadow-emerald-500/30 transition-shadow duration-300" />
              <span className="relative text-white">Hubungi Kami</span>
              <span className="relative text-white/80">→</span>
            </a>
          </div>
        </div>
      </div>

      {/* ── FOOTER ── */}
      <footer className="relative border-t border-[var(--border-green)]">
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[var(--border-green-hover)] to-transparent" />

        <div className="max-w-6xl mx-auto px-6 py-12 md:py-16">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={{
              hidden: { opacity: 0 },
              visible: {
                opacity: 1,
                transition: { staggerChildren: 0.08, delayChildren: 0.05 },
              },
            }}
            className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8"
          >
            <motion.div variants={footerColumnVariant} className="space-y-4">
              <div className="flex items-center gap-1.5">
                <span className="text-emerald-400 font-bold text-lg tracking-tight">MI</span>
                <motion.span
                  className="text-emerald-400 font-bold"
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  .
                </motion.span>
                <span className="text-[var(--text-heading)] font-bold text-lg tracking-tight">PRODUCTION</span>
              </div>
              <p className="text-[var(--text-muted)] text-sm leading-relaxed max-w-xs">
                Tim pengembangan sistem, support sistem, dan penyedia produk digital asal Subang, 
                Jawa Barat yang berdedikasi menghadirkan solusi berkualitas tinggi untuk bisnis Anda.
              </p>
              <div className="flex items-center gap-2 pt-1">
                {socialLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-lg text-[var(--text-muted)] hover:text-emerald-400 hover:bg-[var(--bg-green-6)] transition-all duration-300"
                    aria-label={link.label}
                  >
                    {(() => {
                      const SIcon = socialIcons[link.label];
                      return SIcon ? <SIcon size={16} /> : null;
                    })()}
                  </a>
                ))}
              </div>
            </motion.div>

            <motion.div variants={footerColumnVariant} className="space-y-4">
              <h4 className="text-[var(--text-heading)] font-semibold text-sm tracking-wide uppercase">
                Layanan
              </h4>
              <ul className="space-y-2.5">
                {services.map((service) => {
                  const SIcon = serviceIconMap[service];
                  return (
                    <li key={service}>
                      <a
                        href="#product"
                        onClick={(e) => {
                          e.preventDefault();
                          document.getElementById("product")?.scrollIntoView({ behavior: "smooth" });
                        }}
                        className="group flex items-center gap-2.5 text-[var(--text-muted)] text-sm hover:text-emerald-400 transition-colors duration-300"
                      >
                        {SIcon && (
                          <span className="text-emerald-500/40 group-hover:text-emerald-400 transition-colors duration-300">
                            <SIcon size={14} />
                          </span>
                        )}
                        {service}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </motion.div>

            <motion.div variants={footerColumnVariant} className="space-y-4">
              <h4 className="text-[var(--text-heading)] font-semibold text-sm tracking-wide uppercase">
                Kontak
              </h4>
              <ul className="space-y-2.5">
                {socialLinks.map((link) => {
                  const SIcon = socialIcons[link.label];
                  return (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 text-[var(--text-muted)] text-sm hover:text-emerald-400 transition-colors duration-300"
                      >
                        {SIcon && (
                          <span className="text-emerald-500/40">
                            <SIcon size={14} />
                          </span>
                        )}
                        {link.handle}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          </motion.div>

          <div className="mt-12 pt-6 border-t border-[var(--bg-green-4)]">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-[var(--text-faint)] text-xs font-mono">
                © {new Date().getFullYear()} MI Production. Hak cipta dilindungi.
              </p>
              <div className="flex items-center gap-1.5 text-[var(--text-faint)] text-xs">
                <span>Dikembangkan dengan</span>
                <motion.span
                  className="text-emerald-500"
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" as const }}
                >
                  ♥
                </motion.span>
                <span>in Subang</span>
              </div>
            </div>
          </div>
        </div>
      </footer>

    </section>
  );
}
