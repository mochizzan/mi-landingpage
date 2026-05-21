import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'

export default function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null)
  const [isHovering, setIsHovering] = useState(false)
  const [isClicking, setIsClicking] = useState(false)

  useEffect(() => {
    const cursor = cursorRef.current
    if (!cursor) return

    const onMouseMove = (e: MouseEvent) => {
      const { clientX, clientY } = e
      
      gsap.to(cursor, {
        x: clientX,
        y: clientY,
        duration: 0.1,
        ease: 'power2.out'
      })
    }

    const onMouseDown = () => setIsClicking(true)
    const onMouseUp = () => setIsClicking(false)

    const onMouseEnter = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (
        target.tagName === 'A' || 
        target.tagName === 'BUTTON' || 
        target.closest('button') || 
        target.closest('a') ||
        target.classList.contains('cursor-pointer')
      ) {
        setIsHovering(true)
      }
    }

    const onMouseLeave = () => {
      setIsHovering(false)
    }

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mousedown', onMouseDown)
    window.addEventListener('mouseup', onMouseUp)
    
    // Add listeners to all interactive elements
    const updateListeners = () => {
      const elements = document.querySelectorAll('a, button, .cursor-pointer')
      elements.forEach(el => {
        el.addEventListener('mouseenter', onMouseEnter as EventListener)
        el.addEventListener('mouseleave', onMouseLeave as EventListener)
      })
    }

    updateListeners()
    
    // Observer for dynamic content
    const observer = new MutationObserver(updateListeners)
    observer.observe(document.body, { childList: true, subtree: true })

    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('mouseup', onMouseUp)
      observer.disconnect()
    }
  }, [])

  return (
    <div className="fixed inset-0 pointer-events-none z-[9999] mix-blend-difference hidden md:block">
      {/* Main Cursor Dot */}
      <div
        ref={cursorRef}
        className={`fixed top-0 left-0 bg-emerald-400 rounded-full -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ${
          isHovering ? 'w-4 h-4 opacity-50' : 'w-2 h-2 opacity-100'
        } ${isClicking ? 'scale-75' : 'scale-100'}`}
      />
    </div>
  )
}
