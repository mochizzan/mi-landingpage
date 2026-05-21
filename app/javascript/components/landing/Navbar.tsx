import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Sun, Moon } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTheme } from "@/context/ThemeContext";
import landingContent from "@/config/landing_content.json";

const navLinks = landingContent.navLinks;

function ThemeToggle({ compact }: { compact: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      onClick={(e) => toggleTheme(e)}
      className={`
        relative rounded-full flex-shrink-0 cursor-pointer
        transition-colors duration-300
        ${compact ? "w-11 h-6" : "w-14 h-7"}
      `}
      style={{
        backgroundColor: isDark ? "var(--bg-green-10)" : "var(--bg-green-15)",
        border: `1px solid ${isDark ? "var(--border-green)" : "var(--border-green-hover)"}`,
      }}
      aria-label={isDark ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
    >
      <Moon
        size={compact ? 10 : 12}
        className="absolute left-1.5 top-1/2 -translate-y-1/2"
        style={{ color: "var(--green-lighter)", opacity: 0.25 }}
      />
      <Sun
        size={compact ? 10 : 12}
        className="absolute right-1.5 top-1/2 -translate-y-1/2"
        style={{ color: "var(--green-lighter)", opacity: 0.25 }}
      />

      <div
        className={`
          absolute top-0 rounded-full flex items-center justify-center shadow-md
          transition-transform duration-300 ease-in-out
          ${compact ? "w-5 h-5 top-[2px]" : "w-[22px] h-[22px] top-[3px]"}
        `}
        style={{
          backgroundColor: "var(--green-primary)",
          transform: isDark
            ? `translateX(${compact ? 2 : 3}px)`
            : `translateX(${compact ? 22 : 31}px)`,
        }}
      >
        <AnimatePresence mode="wait">
          {isDark ? (
            <motion.div
              key="dark-icon"
              initial={{ rotate: -90, opacity: 0, scale: 0.5 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={{ rotate: 90, opacity: 0, scale: 0.5 }}
              transition={{ duration: 0.2 }}
            >
              <Moon size={compact ? 10 : 12} className="text-white" />
            </motion.div>
          ) : (
            <motion.div
              key="light-icon"
              initial={{ rotate: -90, opacity: 0, scale: 0.5 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={{ rotate: 90, opacity: 0, scale: 0.5 }}
              transition={{ duration: 0.2 }}
            >
              <Sun size={compact ? 10 : 12} className="text-white" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </button>
  );
}

export default function Navbar() {
  const [activeSection, setActiveSection] = useState("home");
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      setScrolled(currentScrollY > 50);

      if (headerRef.current) {
        if (currentScrollY > lastScrollY.current && currentScrollY > 100) {
          // Scroll down - Hide
          gsap.to(headerRef.current, { y: -100, duration: 0.4, ease: "power2.inOut" });
        } else {
          // Scroll up - Show
          gsap.to(headerRef.current, { y: 0, duration: 0.4, ease: "power2.out" });
        }
      }
      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Gunakan GSAP ticker untuk update activeSection agar sinkron dengan Lenis
  useEffect(() => {
    const updateActiveSection = () => {
      const scrollPosition = window.scrollY + 120;
      let currentSection = "home";
      for (const link of navLinks) {
        const element = document.getElementById(link.id);
        if (element) {
          const sectionTop = element.offsetTop;
          const sectionBottom = sectionTop + element.offsetHeight;
          if (scrollPosition >= sectionTop && scrollPosition < sectionBottom) {
            currentSection = link.id;
            break;
          }
        }
      }
      setActiveSection(currentSection);
    };

    gsap.ticker.add(updateActiveSection);
    updateActiveSection();

    return () => gsap.ticker.remove(updateActiveSection);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) setMobileOpen(false);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    if (!mobileOpen) {
      // Refresh ScrollTrigger after body overflow changes (scrollbar appears/disappears)
      requestAnimationFrame(() => ScrollTrigger.refresh());
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const handleNavClick = useCallback((id: string) => {
    setMobileOpen(false);
    const element = document.getElementById(id);
    if (element) {
      const offset = 80;
      const top = element.offsetTop - offset;
      window.scrollTo({ top, behavior: "smooth" });
    }
  }, []);

  const activeIndex = navLinks.findIndex((l) => l.id === activeSection);

  return (
    <>
      <motion.header
        ref={headerRef}
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled
            ? "bg-[var(--bg-overlay)] backdrop-blur-xl border-b border-[var(--bg-green-4)] shadow-lg shadow-black/20"
            : "bg-transparent"
        }`}
      >
        <nav
          className={`max-w-6xl mx-auto px-6 flex items-center justify-between transition-all duration-500 ${
            scrolled ? "h-12" : "h-16"
          }`}
        >
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick("home");
            }}
            className="relative z-10 flex items-center gap-1 group border-none outline-none"
          >
            <span
              className={`text-emerald-400 font-bold tracking-tight transition-all duration-500 border-none ${
                scrolled ? "text-base" : "text-xl"
              }`}
            >
              MI
            </span>
            <motion.span
              className="text-emerald-400 font-bold border-none"
              style={{ fontSize: scrolled ? "16px" : "20px" }}
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              .
            </motion.span>
            <span
              className={`text-[var(--text-heading)] font-bold tracking-tight transition-all duration-500 border-none ${
                scrolled ? "text-base" : "text-xl"
              }`}
            >
              PRODUCTION
            </span>
          </a>

          <div className="hidden md:flex items-center gap-3">
            <div
              className={`relative flex items-center bg-[var(--bg-secondary)]/60 backdrop-blur-sm rounded-full border border-[var(--bg-green-4)] transition-all duration-500 ${
                scrolled ? "px-1 py-1" : "px-1.5 py-1.5"
              }`}
            >
              <motion.div
                className="absolute top-1 bottom-1 rounded-full bg-[var(--bg-green-10)] border border-[var(--border-green-hover)]"
                layout
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                style={{
                  left: `calc(${activeIndex * (100 / navLinks.length)}% + 2px)`,
                  width: `calc(${100 / navLinks.length}% - 4px)`,
                }}
              />

              {navLinks.map((link) => {
                const isActive = activeSection === link.id;
                return (
                  <a
                    key={link.id}
                    href={`#${link.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(link.id);
                    }}
                    className={`relative z-10 text-sm font-medium rounded-full transition-all duration-200 ${
                      scrolled ? "px-3 py-1" : "px-4 py-1.5"
                    } ${
                      isActive
                        ? "text-emerald-400"
                        : "text-[var(--text-primary)] hover:text-emerald-400/80"
                    }`}
                  >
                    <span className="font-mono text-[10px] mr-1 text-emerald-500/60">
                      {link.number}
                    </span>
                    {link.label}
                  </a>
                );
              })}
            </div>

            <ThemeToggle compact={scrolled} />
          </div>

          <div className="md:hidden flex items-center gap-2">
            <ThemeToggle compact={false} />

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="relative z-10 p-2 text-[var(--text-primary)] hover:text-emerald-400 transition-colors"
              aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
            >
              {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </nav>
      </motion.header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-[var(--bg-primary)]/95 backdrop-blur-2xl flex items-center justify-center md:hidden"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="absolute top-6 right-6 w-32 h-32 bg-[var(--bg-green-4)] rounded-full blur-3xl"
            />
            <nav className="flex flex-col items-center gap-6">
              {navLinks.map((link, index) => {
                const isActive = activeSection === link.id;
                return (
                  <motion.a
                    key={link.id}
                    href={`#${link.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(link.id);
                    }}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{
                      delay: index * 0.08 + 0.1,
                      duration: 0.4,
                      ease: "easeOut",
                    }}
                    className={`text-2xl font-medium transition-all duration-300 ${
                      isActive
                        ? "text-emerald-400"
                        : "text-[var(--text-primary)] hover:text-emerald-400"
                    }`}
                  >
                    <span className="font-mono text-xs text-emerald-500/50 block text-center mb-1">
                      {link.number}.
                    </span>
                    {link.label}
                    {isActive && (
                      <motion.div
                        layoutId="mobile-indicator"
                        className="h-0.5 bg-emerald-400 rounded-full mt-1"
                        transition={{
                          type: "spring",
                          stiffness: 300,
                          damping: 30,
                        }}
                      />
                    )}
                  </motion.a>
                );
              })}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
