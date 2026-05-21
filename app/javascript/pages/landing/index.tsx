import '@/gsap-init'
import { useEffect, useRef } from 'react'
import { Head } from '@inertiajs/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { ThemeProvider } from '@/context/ThemeContext'
import Navbar from '@/components/landing/Navbar'
import Hero from '@/components/landing/Hero'
import Product from '@/components/landing/Product'
import About from '@/components/landing/About'
import Contact from '@/components/landing/Contact'
import Chatbot from '@/components/landing/Chatbot'
import ScrollToTop from '@/components/landing/ScrollToTop'

import DynamicBackground from '@/components/landing/DynamicBackground'

export default function LandingPage() {
  const mainRef = useRef<HTMLDivElement>(null)
  const lenisRef = useRef<Lenis | null>(null)

  useEffect(() => {
    // ── KONFIGURASI SCROLLTRIGGER ──
    ScrollTrigger.config({ ignoreMobileResize: true })

    // Inisialisasi Lenis smooth scrolling dengan setting lebih premium
    const lenis = new Lenis({
      duration: 1.5, // Sedikit lebih lambat untuk efek mewah
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1.1, // Responsivitas lebih tinggi
      touchMultiplier: 1.5,
    })
    lenisRef.current = lenis

    lenis.on('scroll', ScrollTrigger.update)

    const tickerCallback: gsap.TickerCallback = (time) => {
      lenis.raf(time * 1000)
    }
    gsap.ticker.add(tickerCallback)
    gsap.ticker.lagSmoothing(50, 16)

    const refreshTimeout = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 100);

    return () => {
      clearTimeout(refreshTimeout);
      gsap.ticker.remove(tickerCallback);
      lenis.destroy();
      lenisRef.current = null;
      gsap.ticker.lagSmoothing(1);
    }
  }, [])

  return (
    <ThemeProvider>
      <Head title="MI Production - Solusi Digital Terpercaya" />

      <div
        ref={mainRef}
        className="min-h-screen overflow-x-hidden relative noise-bg"
        style={{
          backgroundColor: "var(--bg-primary)",
          color: "var(--text-primary)",
        }}
      >
        <DynamicBackground />

        <Navbar />
        <main className="relative z-10">
          <Hero />
          <Product />
          <About />
          <Contact />
        </main>

        {/* AI Chatbot & Utilities */}
        <Chatbot />
        <ScrollToTop />
      </div>
    </ThemeProvider>
  )
}
