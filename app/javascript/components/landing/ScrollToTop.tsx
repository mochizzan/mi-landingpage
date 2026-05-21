import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

export default function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false);

  useGSAP(() => {
    // Gunakan ScrollTrigger untuk mendeteksi kapan section 'about' muncul
    const st = ScrollTrigger.create({
      trigger: "#about",
      start: "top 60%", // Muncul saat bagian atas section about berada di 60% viewport
      onEnter: () => setIsVisible(true),
      onLeaveBack: () => setIsVisible(false),
    });

    return () => {
      st.kill();
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8, y: 40 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 40 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          whileHover={{ scale: 1.1, y: -5 }}
          whileTap={{ scale: 0.9 }}
          onClick={scrollToTop}
          className="fixed bottom-8 right-8 z-50 p-3 rounded-full bg-[var(--bg-secondary)]/80 border border-emerald-500/10 text-emerald-400/80 shadow-xl backdrop-blur-md group"
          aria-label="Kembali ke atas"
        >
          <div className="absolute inset-0 bg-emerald-500/5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <ArrowUp size={20} className="relative z-10" />
          
          {/* Subtle ring animation */}
          <motion.div 
            className="absolute -inset-1 border border-emerald-500/5 rounded-full pointer-events-none"
            animate={{ scale: [1, 1.1, 1], opacity: [0.05, 0.15, 0.05] }}
            transition={{ duration: 3, repeat: Infinity }}
          />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
