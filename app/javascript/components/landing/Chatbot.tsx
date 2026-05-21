import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence, useMotionValue, animate } from "framer-motion";
import { MessageCircle, X, Send, Bot, User } from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = [
  "Layanan apa saja yang tersedia?",
  "Berapa biaya pembuatan website?",
  "Bagaimana cara menghubungi tim?",
  "Apa itu Roblox Map Development?",
];

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }

    const handleScroll = () => {
      if (isOpen) setIsOpen(false);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isOpen]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMessage: Message = { role: "user", content: text.trim() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    try {
      const history = newMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text.trim(), history }),
      });

      const data = await res.json();

      if (data.response) {
        setMessages([...newMessages, { role: "assistant", content: data.response }]);
      } else {
        setMessages([
          ...newMessages,
          { role: "assistant", content: data.error || "Maaf, terjadi kesalahan. Coba lagi nanti." },
        ]);
      }
    } catch {
      setMessages([
        ...newMessages,
        { role: "assistant", content: "Maaf, koneksi bermasalah. Silakan hubungi kami via WhatsApp: +62-881-0100-04328" },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const [placement, setPlacement] = useState({ x: "left", y: "top" });
  const constraintsRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const initPosition = () => {
        const sw = window.innerWidth;
        const sh = window.innerHeight;
        if (sw === 0) return;

        const tx = sw - 60 - 24;
        const ty = sh - 60 - 24;
        
        x.set(tx);
        y.set(ty);
        
        // Sync placement with initial position (Bottom Right)
        setPlacement({
          x: "left", // Panel to the left of button
          y: "top",  // Panel above the button
        });
        
        setIsMounted(true);
      };
      
      initPosition();

      // Retry initialization if dimensions were 0 (common in some browsers on mount)
      const retryInterval = setInterval(() => {
        if (window.innerWidth > 0 && !isMounted) {
          initPosition();
          clearInterval(retryInterval);
        }
      }, 100);

      const handleResize = () => {
        const sw = window.innerWidth;
        if (sw === 0) return;
        
        // Keep on edge during resize
        if (x.get() > sw / 2) {
          x.set(sw - 60 - 24);
        } else {
          x.set(24);
        }
      };

      window.addEventListener("resize", handleResize);
      return () => {
        window.removeEventListener("resize", handleResize);
        clearInterval(retryInterval);
      };
    }
  }, [x, y, isMounted]);

  const handleDragEnd = (_: any, info: any) => {
    const { x: screenX, y: screenY } = info.point;
    const sw = window.innerWidth;
    const sh = window.innerHeight;
    const btnSize = 60;
    const pad = 24;

    // Calculate distance to all 4 edges
    const dists = [
      { side: 'left', d: screenX, tx: pad, ty: screenY - btnSize / 2 },
      { side: 'right', d: sw - screenX, tx: sw - btnSize - pad, ty: screenY - btnSize / 2 },
      { side: 'top', d: screenY, tx: screenX - btnSize / 2, ty: pad },
      { side: 'bottom', d: sh - screenY, tx: screenX - btnSize / 2, ty: sh - btnSize - pad }
    ];

    const closest = dists.reduce((prev, curr) => (prev.d < curr.d ? prev : curr));

    let tx = closest.tx;
    let ty = closest.ty;

    // Boundary clamp
    tx = Math.max(pad, Math.min(sw - btnSize - pad, tx));
    ty = Math.max(pad, Math.min(sh - btnSize - pad, ty));

    // Magnet animation
    animate(x, tx, { type: "spring", stiffness: 400, damping: 30 });
    animate(y, ty, { type: "spring", stiffness: 400, damping: 30 });

    setPlacement({
      x: tx < sw / 2 ? "right" : "left",
      y: ty < sh / 2 ? "bottom" : "top",
    });
  };

  if (!isMounted) return null;

  return (
    <div ref={constraintsRef} className="fixed inset-0 pointer-events-none z-[9999]">
      <motion.div
        drag
        dragConstraints={constraintsRef}
        dragMomentum={false}
        dragElastic={0.05}
        onDragEnd={handleDragEnd}
        style={{ x, y, top: 0, left: 0 }}
        className="absolute pointer-events-auto"
      >
        <motion.button
          onClick={() => setIsOpen(!isOpen)}
          className="p-4 rounded-full shadow-xl cursor-grab active:cursor-grabbing transition-transform hover:scale-105 active:scale-95"
          style={{
            background: "linear-gradient(135deg, #10b981, #059669)",
            boxShadow: "0 4px 20px rgba(16,185,129,0.3)",
          }}
          aria-label={isOpen ? "Tutup chat" : "Buka chat"}
        >
          <AnimatePresence mode="wait">
            {isOpen ? (
              <motion.div
                key="close"
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <X size={22} className="text-white" />
              </motion.div>
            ) : (
              <motion.div
                key="open"
                initial={{ rotate: 90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: -90, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <MessageCircle size={22} className="text-white" />
              </motion.div>
            )}
          </AnimatePresence>

          {!isOpen && messages.length === 0 && (
            <motion.span
              className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2"
              style={{ borderColor: "var(--bg-primary)" }}
              animate={{ scale: [1, 1.3, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          )}
        </motion.button>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ 
                opacity: 0, 
                scale: 0.95,
                x: placement.x === "left" ? 20 : -20,
                y: placement.y === "top" ? 20 : -20 
              }}
              animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
              exit={{ 
                opacity: 0, 
                scale: 0.95,
                x: placement.x === "left" ? 20 : -20,
                y: placement.y === "top" ? 20 : -20 
              }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className={`absolute z-50 w-[calc(100vw-2.5rem)] md:w-[400px] rounded-2xl overflow-hidden shadow-2xl flex flex-col`}
              style={{
                height: "min(65vh, 480px)",
                backgroundColor: "var(--bg-secondary)",
                border: "1px solid var(--border-green)",
                // Logika penempatan panel
                bottom: placement.y === "top" ? (window.innerWidth < 768 ? "70px" : "80px") : "auto",
                top: placement.y === "bottom" ? (window.innerWidth < 768 ? "70px" : "80px") : "auto",
                right: placement.x === "left" ? (window.innerWidth < 768 ? "-4px" : "0px") : "auto",
                left: placement.x === "right" ? (window.innerWidth < 768 ? "-4px" : "0px") : "auto",
              }}
            >
              <div
                className="flex items-center justify-between px-4 py-3 md:px-5 md:py-4"
                style={{
                  background: "linear-gradient(135deg, #10b981, #059669)",
                }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                    <Bot size={18} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold text-sm">Asisten MI</h3>
                    <p className="text-white/70 text-xs">Aktif • Siap membantu</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-all"
                  aria-label="Tutup chat"
                >
                  <X size={18} />
                </button>
              </div>

              <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-4 space-y-3"
                style={{ backgroundColor: "var(--bg-primary)" }}
              >
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
                      style={{ backgroundColor: "var(--bg-green-10)" }}
                    >
                      <Bot size={28} style={{ color: "var(--green-primary)" }} />
                    </div>
                    <p className="font-semibold text-sm mb-1" style={{ color: "var(--text-heading)" }}>
                      Hai! 👋
                    </p>
                    <p className="text-[11px] md:text-xs mb-4 md:mb-6" style={{ color: "var(--text-muted)" }}>
                      Ada yang bisa saya bantu tentang layanan MI Production?
                    </p>
                    <div className="flex flex-col gap-2 w-full max-w-xs">
                      {SUGGESTIONS.map((s, i) => (
                        <motion.button
                          key={i}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.08 }}
                          onClick={() => sendMessage(s)}
                          className="text-left text-[11px] md:text-xs px-3 py-2 md:px-3.5 md:py-2.5 rounded-xl transition-all duration-200 hover:scale-[1.02]"
                          style={{
                            color: "var(--text-primary)",
                            backgroundColor: "var(--bg-secondary)",
                            border: "1px solid var(--border-green)",
                          }}
                        >
                          {s}
                        </motion.button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((msg, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className={`flex gap-2.5 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
                    >
                      <div
                        className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center"
                        style={{
                          backgroundColor:
                            msg.role === "user"
                              ? "var(--bg-green-10)"
                              : "var(--bg-secondary)",
                        }}
                      >
                        {msg.role === "user" ? (
                          <User size={14} style={{ color: "var(--green-primary)" }} />
                        ) : (
                          <Bot size={14} style={{ color: "var(--green-light)" }} />
                        )}
                      </div>

                      <div
                        className="max-w-[85%] px-3 py-2 md:px-3.5 md:py-2.5 rounded-2xl text-[13px] md:text-sm leading-relaxed"
                        style={{
                          backgroundColor:
                            msg.role === "user"
                              ? "var(--bg-green-10)"
                              : "var(--bg-secondary)",
                          color: "var(--text-primary)",
                          border:
                            msg.role === "user"
                              ? "1px solid var(--border-green-hover)"
                              : "1px solid var(--border-green)",
                        }}
                      >
                        {msg.content}
                      </div>
                    </motion.div>
                  ))
                )}

                {isLoading && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex gap-2.5"
                  >
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: "var(--bg-secondary)" }}
                    >
                      <Bot size={14} style={{ color: "var(--green-light)" }} />
                    </div>
                    <div
                      className="px-4 py-3 rounded-2xl"
                      style={{
                        backgroundColor: "var(--bg-secondary)",
                        border: "1px solid var(--border-green)",
                      }}
                    >
                      <div className="flex gap-1.5">
                        {[0, 1, 2].map((i) => (
                          <motion.span
                            key={i}
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: "var(--green-primary)" }}
                            animate={{ opacity: [0.3, 1, 0.3], y: [0, -4, 0] }}
                            transition={{
                              duration: 1,
                              repeat: Infinity,
                              delay: i * 0.2,
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>

              <form
                onSubmit={handleSubmit}
                className="flex items-center gap-2 p-3"
                style={{
                  backgroundColor: "var(--bg-secondary)",
                  borderTop: "1px solid var(--border-green)",
                }}
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ketik pesan..."
                  disabled={isLoading}
                  className="flex-1 px-3 py-2 md:px-4 md:py-2.5 rounded-xl text-[13px] md:text-sm outline-none transition-all duration-200 disabled:opacity-50"
                  style={{
                    backgroundColor: "var(--bg-primary)",
                    color: "var(--text-heading)",
                    border: "1px solid var(--border-green)",
                  }}
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="p-2 md:p-2.5 rounded-xl transition-all duration-200 disabled:opacity-30"
                  style={{
                    background: input.trim()
                      ? "linear-gradient(135deg, #10b981, #059669)"
                      : "var(--bg-green-6)",
                    color: "white",
                  }}
                >
                  <Send size={16} className="md:w-[18px] md:h-[18px]" />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
