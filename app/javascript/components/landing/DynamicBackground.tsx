import { useRef, useEffect } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

export default function DynamicBackground() {
  const containerRef = useRef<HTMLDivElement>(null)
  const mainOrbRef = useRef<HTMLDivElement>(null)
  const secondaryOrbRef = useRef<HTMLDivElement>(null)
  const burstParticlesRef = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    if (!mainOrbRef.current) return

    // Register ScrollTrigger
    gsap.registerPlugin(ScrollTrigger)

    // ── MAIN ORB TIMELINE ──
    // We synchronize the orb position with the actual sections of the page
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: 'body',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1.5,
      }
    })

    // Initial state: Top center
    gsap.set(mainOrbRef.current, { x: '50vw', y: '20vh', scale: 1, opacity: 0.6 })

    // Move through sections within the viewport (since container is fixed)
    // Section 1: Hero to Product
    tl.to(mainOrbRef.current, {
      x: '80vw',
      y: '60vh',
      scale: 1.5,
      ease: 'sine.inOut',
    })
    // Section 2: Product to About
    .to(mainOrbRef.current, {
      x: '15vw',
      y: '40vh',
      scale: 1.8,
      ease: 'sine.inOut',
    })
    // Section 3: About to Contact
    .to(mainOrbRef.current, {
      x: '85vw',
      y: '70vh',
      scale: 2.2,
      ease: 'sine.inOut',
    })
    // Section 4: Contact to Footer
    .to(mainOrbRef.current, {
      x: '50vw',
      y: '50vh',
      scale: 2.5,
      ease: 'power2.inOut',
    })

    // ── BURST EFFECT AT FOOTER ──
    ScrollTrigger.create({
      trigger: '#contact',
      start: 'bottom 90%',
      onEnter: () => {
        if (!mainOrbRef.current) return
        
        // Burst animation
        gsap.to(mainOrbRef.current, {
          scale: 8,
          opacity: 0,
          duration: 1.2,
          ease: 'expo.out',
        })

        // Spawn burst particles
        if (burstParticlesRef.current) {
          const particles = burstParticlesRef.current.children
          gsap.fromTo(particles, 
            { x: 0, y: 0, opacity: 1, scale: 1 },
            {
              x: () => (Math.random() - 0.5) * 800,
              y: () => (Math.random() - 0.5) * 800,
              opacity: 0,
              scale: 0,
              duration: 2,
              stagger: 0.02,
              ease: 'expo.out'
            }
          )
        }
      },
      onLeaveBack: () => {
        gsap.to(mainOrbRef.current, {
          scale: 2.2,
          opacity: 0.6,
          duration: 0.8
        })
      }
    })

    // Secondary ambient movement
    if (secondaryOrbRef.current) {
      gsap.to(secondaryOrbRef.current, {
        x: '+=50',
        y: '+=30',
        duration: 15,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut'
      })
    }
  }, { scope: containerRef })

  return (
    <div ref={containerRef} className="fixed inset-0 pointer-events-none z-[11] overflow-hidden">
      {/* Main Timeline Orb */}
      <div
        ref={mainOrbRef}
        className="absolute w-[550px] h-[550px] rounded-full blur-[120px] bg-emerald-500/30 -translate-x-1/2 -translate-y-1/2"
        style={{ willChange: 'transform' }}
      />

      {/* Secondary Ambient Orb */}
      <div
        ref={secondaryOrbRef}
        className="absolute top-[15%] right-[5%] w-[350px] h-[350px] rounded-full blur-[110px] opacity-15 bg-emerald-400/20"
      />

      {/* Burst Particles Pool */}
      <div ref={burstParticlesRef} className="absolute bottom-[5vh] left-1/2 -translate-x-1/2 w-1 h-1">
        {[...Array(40)].map((_, i) => (
          <div 
            key={i} 
            className="absolute w-2 h-2 bg-emerald-400 rounded-full blur-[1px] opacity-0"
          />
        ))}
      </div>

      {/* Floating Particles */}
      <div className="absolute inset-0 opacity-5">
        {[...Array(12)].map((_, i) => (
          <Particle key={i} index={i} />
        ))}
      </div>
    </div>
  )
}

function Particle({ index }: { index: number }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ref.current) return
    
    // Set random start position
    const x = Math.random() * 100
    const y = Math.random() * 100
    
    gsap.set(ref.current, { left: `${x}%`, top: `${y}%` })

    // Organic movement
    gsap.to(ref.current, {
      x: `random(-100, 100)`,
      y: `random(-100, 100)`,
      opacity: 'random(0.1, 0.5)',
      duration: `random(10, 20)`,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
      delay: index * 0.2
    })
  }, [index])

  return (
    <div
      ref={ref}
      className="absolute w-1 h-1 bg-emerald-400 rounded-full blur-[1px]"
    />
  )
}
