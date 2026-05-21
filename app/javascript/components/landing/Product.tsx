import { useRef, useState, useEffect } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion } from "framer-motion";

import {
  Globe,
  SmartphoneCharging,
  Server,
  Box,
  ShoppingCart,
  HardDrive,
  Camera,
  MessageCircle,
  Mail,
  X,
  Sparkles,
} from "lucide-react";
import landingContent from "@/config/landing_content.json";

type Category = "all" | "web-app" | "server" | "roblox" | "ai";

const iconMap: Record<string, React.ComponentType<{ size?: number }>> = {
  Globe,
  SmartphoneCharging,
  Server,
  Box,
  ShoppingCart,
  HardDrive,
  Camera,
  MessageCircle,
  Mail,
  Sparkles,
};

interface ProductItem {
  id: number;
  title: string;
  description: string;
  category: Category;
  tags: string[];
  badge?: "coming-soon" | "try-now";
}

interface ContactOption {
  id: string;
  label: string;
  handle: string;
  href: string;
  color: string;
  bgColor: string;
}

const products = landingContent.products as (ProductItem & { icon: string })[];
const categories = landingContent.categories as { key: Category; label: string }[];
const contactOptions = landingContent.contactOptions as ContactOption[];

// ============================================
// CONTACT DIALOG
// ============================================
function ContactDialog({
  product,
  onClose,
}: {
  product: ProductItem & { icon: string };
  onClose: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const linksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const handleClose = () => {
    gsap.to(panelRef.current, {
      y: 50,
      opacity: 0,
      duration: 0.3,
      ease: "power2.in",
      onComplete: onClose
    });
    gsap.to(containerRef.current?.querySelector(".backdrop"), {
      opacity: 0,
      duration: 0.3
    });
  };

  useGSAP(() => {
    // Backdrop animation
    gsap.fromTo(containerRef.current?.querySelector(".backdrop"),
      { opacity: 0 },
      { opacity: 1, duration: 0.4 }
    );

    // Panel animation
    gsap.fromTo(panelRef.current,
      { y: 50, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.5, ease: "power3.out" }
    );

    // Links staggered animation
    if (linksRef.current) {
      gsap.fromTo(
        linksRef.current.children,
        { opacity: 0, x: -30 },
        {
          opacity: 1,
          x: 0,
          stagger: 0.12,
          duration: 0.6,
          ease: "back.out(1.4)",
          delay: 0.15, // Delay slightly to allow panel to appear first
          clearProps: "transform" // Keep opacity: 1 but clear the x translation
        }
      );
    }
  }, { scope: containerRef });

  return (
    <div ref={containerRef}>
      {/* Backdrop */}
      <div
        onClick={handleClose}
        className="backdrop fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
      />

      {/* Panel Container */}
      <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center pointer-events-none">
        <div
          ref={panelRef}
          onClick={(e) => e.stopPropagation()}
          className="pointer-events-auto relative w-full md:max-w-md md:mx-4 bg-[var(--bg-secondary)] border border-[var(--bg-green-10)] md:rounded-2xl rounded-t-2xl overflow-hidden shadow-2xl shadow-black/40"
        >
          <div className="md:hidden flex justify-center pt-3 pb-1">
            <div className="w-10 h-1 rounded-full bg-[var(--bg-green-20)]" />
          </div>

          <button
            onClick={handleClose}
            className="absolute top-3 right-3 p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-heading)] hover:bg-[var(--bg-green-10)] transition-all duration-200 z-10"
            aria-label="Tutup"
          >
            <X size={18} />
          </button>

          <div className="p-6 md:p-7">
            <div className="mb-5">
              <div className="text-emerald-400 mb-3 p-2.5 rounded-xl bg-[var(--bg-green-6)] inline-flex">
                {(() => {
                  const IconComp = iconMap[product.icon];
                  return IconComp ? <IconComp size={28} /> : null;
                })()}
              </div>
              <h3 className="text-[var(--text-heading)] font-semibold text-lg">
                {product.title}
              </h3>
              <p className="text-[var(--text-muted)] text-sm mt-1">
                Hubungi kami untuk konsultasi layanan ini
              </p>
            </div>

            <div className="h-px bg-gradient-to-r from-transparent via-[var(--bg-green-15)] to-transparent mb-5" />

            <p className="text-[var(--text-primary)] text-xs font-mono uppercase tracking-wider mb-3">
              Hubungi Melalui
            </p>

            <div ref={linksRef} className="space-y-2.5">
              {contactOptions.map((option) => {
                const OIcon = iconMap[
                  option.id === "whatsapp"
                    ? "MessageCircle"
                    : option.id === "instagram"
                      ? "Camera"
                      : "Mail"
                ];
                return (
                  <a
                    key={option.id}
                    href={option.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`group flex items-center gap-4 p-3.5 rounded-xl border transition-colors duration-300 ${option.bgColor}`}
                  >
                    <div className={`p-2 rounded-lg bg-[var(--bg-primary)]/50 ${option.color} transition-transform duration-300 group-hover:scale-110`}>
                      <OIcon size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[var(--text-heading)] font-medium text-sm">
                        {option.label}
                      </div>
                      <div className="text-[var(--text-muted)] text-xs font-mono truncate">
                        {option.handle}
                      </div>
                    </div>
                    <span className="text-[var(--text-muted)] text-sm transition-transform duration-300 group-hover:translate-x-1">→</span>
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================
// PRODUCT SECTION — FULL GSAP
// ============================================
export default function Product() {
  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const [activeCategory, setActiveCategory] = useState<Category>("all");
  const [selectedProduct, setSelectedProduct] = useState<(ProductItem & { icon: string }) | null>(null);

  const filteredProducts =
    activeCategory === "all"
      ? products
      : products.filter((p) => p.category === activeCategory);

  const isFirstRender = useRef(true);

  // ─── GSAP: Setup initial state + entrance animations ───
  useGSAP(() => {
    if (!sectionRef.current) return;

    // Header & Filters Entrance
    const headerTl = gsap.timeline({
      scrollTrigger: {
        trigger: headerRef.current,
        start: "top 90%",
        toggleActions: "play none none none",
      },
    });

    headerTl.from(headerRef.current?.children || [], {
      y: 50,
      opacity: 0,
      stagger: 0.1,
      duration: 1,
      ease: "power4.out"
    });

    headerTl.from(filtersRef.current?.children || [], {
      scale: 0.8,
      opacity: 0,
      stagger: 0.05,
      duration: 0.6,
      ease: "back.out(1.7)"
    }, "-=0.6");

    if (gridRef.current) {
      // Ensure visibility first
      gsap.set(gridRef.current.children, { opacity: 0, y: 30 });

      ScrollTrigger.create({
        trigger: gridRef.current,
        start: "top 90%",
        onEnter: () => {
          gsap.to(gridRef.current?.children || [], {
            y: 0,
            opacity: 1,
            stagger: 0.1,
            duration: 0.8,
            ease: "power2.out",
            overwrite: true
          });
        },
        once: true
      });
    }

    // Refresh ScrollTrigger to ensure correct positions
    ScrollTrigger.refresh();
  }, []);

  // Spotlight Effect Helper
  const handleSpotlight = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const { left, top } = card.getBoundingClientRect();
    const x = e.clientX - left;
    const y = e.clientY - top;
    
    const spotlight = card.querySelector(".spotlight") as HTMLElement;
    if (spotlight) {
      gsap.to(spotlight, {
        opacity: 1,
        x: x,
        y: y,
        duration: 0.4,
        ease: "power2.out"
      });
    }
  };

  const hideSpotlight = (e: React.MouseEvent<HTMLDivElement>) => {
    const spotlight = e.currentTarget.querySelector(".spotlight") as HTMLElement;
    if (spotlight) {
      gsap.to(spotlight, { opacity: 0, duration: 0.4 });
    }
  };

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (!gridRef.current) return;
    const cards = gridRef.current.children;
    if (cards.length === 0) return;

    gsap.fromTo(cards, 
      { opacity: 0, scale: 0.9, y: 20 },
      { opacity: 1, scale: 1, y: 0, stagger: 0.05, duration: 0.5, ease: "back.out(1.2)" }
    );
  }, [activeCategory]);

  return (
    <section id="product" ref={sectionRef} className="py-32 px-6 relative overflow-hidden">
      <div className="max-w-6xl mx-auto relative z-20">
        {/* HEADER */}
        <div ref={headerRef} className="mb-20 text-center">
          <span className="font-mono text-emerald-400 text-sm mb-4 block tracking-[0.2em] uppercase">
            Layanan Kami
          </span>
          <h2 className="text-4xl md:text-6xl font-bold text-[var(--text-heading)] mb-6">
            Solusi Digital <span className="text-gradient-green">Terintegrasi</span>
          </h2>
          <p className="text-[var(--text-primary)] max-w-2xl mx-auto opacity-70">
            Mulai dari ide hingga eksekusi, kami menghadirkan teknologi tercanggih 
            untuk mengakselerasi pertumbuhan bisnis Anda.
          </p>
        </div>

        {/* FILTERS */}
        <div ref={filtersRef} className="flex flex-wrap justify-center gap-3 mb-16">
          {categories.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setActiveCategory(cat.key)}
              className={`relative px-8 py-3 rounded-2xl text-sm font-bold transition-all duration-300 border ${
                activeCategory === cat.key
                  ? "text-white bg-emerald-500 border-emerald-400 shadow-lg shadow-emerald-500/20 scale-105"
                  : "text-[var(--text-primary)] bg-[var(--bg-secondary)] border-emerald-500/10 hover:border-emerald-500/30 hover:bg-emerald-500/5"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* GRID */}
        <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredProducts.map((product) => {
            const isComingSoon = product.badge === "coming-soon";
            return (
              <div
                key={product.id}
                onMouseMove={handleSpotlight}
                onMouseLeave={hideSpotlight}
                onClick={() => !isComingSoon && setSelectedProduct(product)}
                className={`group relative bg-[var(--bg-secondary)] rounded-3xl p-8 border border-emerald-500/10 transition-all duration-500 overflow-hidden ${
                  isComingSoon 
                    ? "cursor-default opacity-50 grayscale-[0.4] scale-[0.99]" 
                    : "cursor-pointer hover:border-emerald-500/30 hover:translate-y-[-8px]"
                }`}
              >
                {/* Decorative pattern for SOON products */}
                {isComingSoon && (
                  <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
                    style={{ 
                      backgroundImage: 'radial-gradient(var(--green-primary) 1px, transparent 1px)', 
                      backgroundSize: '12px 12px' 
                    }} 
                  />
                )}
                {/* Shine effect for NEW products */}
                {!isComingSoon && product.badge === "try-now" && (
                  <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
                    <motion.div 
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-emerald-400/20 to-transparent"
                      initial={{ x: "-150%" }}
                      animate={{ x: "150%" }}
                      transition={{ 
                        duration: 2.5, 
                        repeat: Infinity, 
                        ease: "easeInOut", 
                        repeatDelay: 3 
                      }}
                    />
                  </div>
                )}
                {/* Spotlight Background */}
                {!isComingSoon && (
                  <div className="spotlight absolute pointer-events-none opacity-0 w-64 h-64 -translate-x-1/2 -translate-y-1/2 bg-emerald-500/10 rounded-full blur-3xl z-0" />
                )}

                <div className="relative z-10">
                  <div className="flex justify-between items-start mb-8">
                    <div className="p-4 rounded-2xl bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-all duration-500">
                      {(() => {
                        const IconComp = iconMap[product.icon];
                        return IconComp ? <IconComp size={32} /> : null;
                      })()}
                    </div>
                    {product.badge && (
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        isComingSoon ? "bg-amber-500/20 text-amber-400" : "bg-emerald-500/20 text-emerald-400"
                      }`}>
                        {product.badge === "coming-soon" ? "SEGERA" : "BARU"}
                      </span>
                    )}
                  </div>

                  <h3 className="text-2xl font-bold text-[var(--text-heading)] mb-4 group-hover:text-emerald-400 transition-colors">
                    {product.title}
                  </h3>

                  <p className="text-[var(--text-primary)] text-sm leading-relaxed mb-8 opacity-70">
                    {product.description}
                  </p>

                  <div className="flex flex-wrap gap-2 mb-8">
                    {product.tags.map((tag) => (
                      <span key={tag} className="text-[10px] font-mono font-bold text-emerald-400/80 bg-emerald-500/5 px-3 py-1 rounded-lg">
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                    {isComingSoon ? "Segera Hadir" : "Pelajari Selengkapnya"}
                    {!isComingSoon && <span className="group-hover:translate-x-1 transition-transform">→</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedProduct && (
        <ContactDialog
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </section>
  );
}
