# Rencana Perbaikan: Masalah Blinking, Konten Tidak Muncul, dan Anomali Scroll

## Ringkasan Masalah

Berdasarkan audit mendalam terhadap seluruh kode landing page, ditemukan **12 class of issues** yang menyebabkan:
1. Animasi GSAP ngeblink (flicker/jump)
2. Beberapa elemen konten tidak muncul sama sekali
3. Scroll behavior tidak sinkron dan terasa tersendat

---

## 🔴 Kelompok 1: Critical Severity

### Temuan #1 — ScrollParticle Rendered Sebelum Target Section

**Lokasi:** `app/javascript/pages/landing/index.tsx` baris 73, 75-79

**Kode Sekarang:**
```tsx
<div ref={mainRef} ...>
  <ScrollParticle />    {/* ← RENDER PALING ATAS */}
  <Navbar />
  <main className="relative z-10">
    <Hero />             {/* id="home" */}
    <Product />          {/* id="product" — BELUM ADA */}
    <About />            {/* id="about" — BELUM ADA */}
    <Contact />          {/* id="contact" — BELUM ADA */}
  </main>
  <Chatbot />
</div>
```

**Masalah:** ScrollParticle di-render SEBELUM `<main>`. Saat `useGSAP` di ScrollParticle.tsx dieksekusi, elemen `#product`, `#about`, `#contact` **BELUM ADA** di DOM. Akibatnya:
- ScrollTrigger dengan `trigger: "#product"` **tidak akan pernah match**
- Animasi horizontal partikel tidak jalan → partikel tidak bergerak horizontal
- Pada beberapa kondisi, GSAP meng-cache posisi awal yang salah → menyebabkan blink saat section muncul

**Dampak:** Partikel tidak pindah posisi horizontal. Konten animasi gagal total.

---

### Temuan #2 — Double Smoothing (Lenis + Scrub)

**Lokasi:** 
- `app/javascript/pages/landing/index.tsx` baris 22-24 (Lenis duration: 1.2)
- Semua komponen yang menggunakan `scrub: 1`, `scrub: 1.2`, `scrub: 1.5`

**Kode Sekarang di index.tsx:**
```tsx
const lenis = new Lenis({
  duration: 1.2,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  orientation: 'vertical',
  smoothWheel: true,
});
```

**Kode Sekarang di ScrollParticle.tsx, Hero.tsx, dll:**
```tsx
scrollTrigger: {
  scrub: 1,    // GSAP juga smoothing selama 1 detik
},
```

**Masalah:**
- Lenis melakukan smooth scroll dengan durasi 1.2 detik
- ScrollTrigger juga melakukan scrub dengan durasi tambahan 1-1.5 detik
- Ini menciptakan **akumulasi delay 2.2-2.7 detik**
- Akibatnya animasi terasa 'rubber-band', out of sync, dan sering ngeblink karena ScrollTrigger mencoba mengejar posisi yang belum tercapai oleh Lenis

**Dampak:** Semua animasi dengan scrub terasa berat, sering blink, dan tidak responsif.

---

### Temuan #3 — ScrollTrigger.refresh() Dipanggil Secara Paralel

**Lokasi:** 
- `app/javascript/components/landing/ScrollParticle.tsx` baris 161
- `app/javascript/components/landing/Hero.tsx` baris 195 (implisit via useGSAP)
- `app/javascript/components/landing/Product.tsx` baris 283
- `app/javascript/components/landing/About.tsx` baris 378

**Masalah:** Setiap `ScrollTrigger.refresh()` meng-invalidasi dan merekalkulasi **SEMUA** ScrollTrigger yang ada. Ketika dipanggil dari 4 komponen berbeda (tergantung urutan mount), terjadi race condition:
1. ScrollTrigger A di-refresh → memicu ulang ScrollTrigger B dan C
2. ScrollTrigger B di-refresh → memicu ulang ScrollTrigger A lagi
3. Animasi yang sedang berlangsung di-reset → menyebabkan **visual blink**

**Dampak:** Blink parah di semua animasi scroll-linked.

---

### Temuan #4 — About.tsx: statCardRefs.current Masih Kosong Saat useGSAP

**Lokasi:** `app/javascript/components/landing/About.tsx` baris 237, 335-366

**Kode Sekarang:**
```tsx
const statCardRefs = useRef<(HTMLDivElement | null)[]>([]);

useGSAP(() => {
  // ...

  // BARIS 335-366: statCardRefs.current KOSONG!
  statCardRefs.current.forEach((card, i) => {
    if (!card) return;  // ← card selalu null!

    gsap.from(card, {
      y: 40,
      opacity: 0,
      // ...
    });
  });
}, []);
```

**Masalah:** `statCardRefs.current` adalah array `useRef`. Elemen-elemen di dalamnya diisi oleh `ref` callback dari komponen `StatCard` (baris 176: `cardRef: (el: HTMLDivElement | null) => void`). Callback ref tersebut **belum dipanggil** saat `useGSAP` pertama kali dijalankan. Akibatnya:
- `statCardRefs.current` adalah array kosong `[]`
- `forEach` tidak mengeksekusi apapun
- Animasi GSAP.from untuk stat cards **tidak pernah dijalankan**
- Stat cards muncul dengan CSS biasa tanpa animasi → terlihat seperti 'tidak muncul' atau statis

**Dampak:** 4 stat cards di About section tidak memiliki animasi entrance.

---

### Temuan #5 — ScrollTrigger.create() untuk statsInView Tidak Dikelola Cleanup-nya

**Lokasi:** `app/javascript/components/landing/About.tsx` baris 371-376

**Kode Sekarang:**
```tsx
ScrollTrigger.create({
  trigger: statsGridRef.current,
  start: "top 80%",
  end: "top 40%",
  onEnter: () => setStatsInView(true),
});
```

**Masalah:** `ScrollTrigger.create()` membuat ScrollTrigger **persisten** yang tidak otomatis di-revert oleh `useGSAP` karena dibuat di luar konteks gsap.context. Ketika komponen unmount:
- ScrollTrigger tetap aktif → terus memanggil `setStatsInView`
- React memberikan warning: "Can't perform a React state update on an unmounted component"
- Potensi memory leak

**Dampak:** Error console, potensi blink karena state di-update setelah unmount.

---

## 🟡 Kelompok 2: High Severity

### Temuan #6 — Navbar: Native Scroll Listener vs Lenis Conflict

**Lokasi:** `app/javascript/components/landing/Navbar.tsx` baris 84-88, 90-111

**Kode Sekarang:**
```tsx
useEffect(() => {
  const handleScroll = () => setScrolled(window.scrollY > 50);
  window.addEventListener("scroll", handleScroll, { passive: true });
  return () => window.removeEventListener("scroll", handleScroll);
}, []);
```

**Masalah:** Navbar menggunakan `window.addEventListener('scroll', ...)` untuk:
1. Deteksi `scrolled` state (apakah user sudah scroll > 50px)
2. Deteksi `activeSection` berdasarkan posisi scroll

Dengan Lenis, event `scroll` native tetap terpanggil tapi dengan timing yang berbeda dari Lenis. Saat user scroll cepat:
- Lenis muluskan posisi scroll
- Tapi event native fire di interim position → `activeSection` bisa berubah-ubah
- Akibatnya active indicator di navbar 'loncat' atau menunjukkan section yang salah

**Dampak:** Indikator navigasi navbar tidak akurat saat scroll cepat.

---

### Temuan #7 — Hero.tsx: document.querySelector('.hover-arrow') Tanpa Scope

**Lokasi:** `app/javascript/components/landing/Hero.tsx` baris 185-194

**Kode Sekarang:**
```tsx
const hoverArrow = document.querySelector(".hover-arrow");
if (hoverArrow) {
  gsap.to(hoverArrow, {
    x: 4,
    duration: 1.5,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
  });
}
```

**Masalah:** `document.querySelector(".hover-arrow")` mencari elemen `.hover-arrow` di **seluruh dokumen**. Jika ada elemen lain di luar Hero (misal di Contact atau komponen lain) yang juga memiliki class `.hover-arrow`, GSAP bisa menarget elemen yang salah.

Selain itu, tanpa `scope`, GSAP.context tidak tahu keberadaan tween ini → **cleanup tidak berjalan otomatis** → memory leak.

**Dampak:** Potensi memory leak, potensi animasi di elemen yang salah.

---

### Temuan #8 — ScrollParticle: Tidak Handle Resize

**Lokasi:** `app/javascript/components/landing/ScrollParticle.tsx` baris 23-24

**Kode Sekarang:**
```tsx
const rightX = window.innerWidth - PARTICLE_SIZE - MARGIN;
const leftX = MARGIN;
```

**Masalah:**
- `window.innerWidth` hanya dibaca **sekali** saat komponen mount
- Jika user resize browser (atau rotate device), posisi `rightX` menjadi salah
- Partikel bisa keluar dari viewport atau tidak mencapai batas kanan

**Dampak:** Partikel berada di posisi yang salah saat viewport berubah.

---

## 🟢 Kelompok 3: Medium Severity

### Temuan #9 — gsap.registerPlugin(ScrollTrigger) Redundan di 5 File

**Lokasi:**
- `app/javascript/components/landing/ScrollParticle.tsx` baris 6
- `app/javascript/components/landing/Hero.tsx` baris 8
- `app/javascript/components/landing/Product.tsx` baris 21
- `app/javascript/components/landing/About.tsx` baris 8
- `app/javascript/components/landing/Contact.tsx` baris 20

**Masalah:** `gsap.registerPlugin()` bisa dipanggil berkali-kali tanpa efek samping, tapi redundant dan membuat dependency tidak jelas. Sebaiknya di-call sekali di entry point.

**Dampak:** Minor — tidak ada efek negatif langsung, tapi menurunkan maintainability.

---

### Temuan #10 — Lenis Cleanup Tidak Menghapus GSAP Ticker Callback

**Lokasi:** `app/javascript/pages/landing/index.tsx` baris 34-37, 39-42

**Kode Sekarang:**
```tsx
gsap.ticker.add((time) => {
  lenis.raf(time * 1000);
});

return () => {
  lenis.destroy();
  gsap.ticker.lagSmoothing(1);
};
```

**Masalah:** 
- `gsap.ticker.add()` menambahkan callback, tapi cleanup hanya memanggil `lenis.destroy()`
- Callback GSAP ticker **tidak dihapus** → terus dipanggil setiap frame
- `lenis.destroy()` menghentikan Lenis, tapi callback tetap jalan di GSAP ticker → useless CPU cycles

**Dampak:** Memory leak minor, CPU usage tidak optimal.

---

### Temuan #11 — Hero.tsx Arrow Animation GSAP + Framer Motion Overlap

**Lokasi:** `app/javascript/components/landing/Hero.tsx` baris 172-179

**Kode Sekarang:**
```tsx
// GSAP juga meng-animasi arrow
if (arrowRef.current) {
  gsap.to(arrowRef.current, {
    y: 8,
    duration: 2,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
  });
}
```

**Masalah:** Arrow component (`<ArrowDown>`) adalah lucide-react icon yang di-wrap di dalam span ref. Jika ada animasi Framer Motion lain yang mengenai parent-nya, bisa terjadi konflik. Tapi untuk kasus ini, tidak ada konflik langsung — hanya potensi jika ada perubahan layout.

**Dampak:** Minor — tidak ada konflik langsung saat ini.

---

### Temuan #12 — gsap.ticker.lagSmoothing(0) Tanpa Restore Proper

**Lokasi:** `app/javascript/pages/landing/index.tsx` baris 37, 41

**Kode Sekarang:**
```tsx
gsap.ticker.lagSmoothing(0);   // Set saat mount

return () => {
  gsap.ticker.lagSmoothing(1); // Restore saat unmount
};
```

**Masalah:** 
- `lagSmoothing(0)` mematikan smoothing lag GSAP. Ini berguna untuk mengurangi delay dengan Lenis.
- Tapi jika komponen mount-unmount-mount lagi (misal karena route change), nilai tidak konsisten.
- Saat tab browser tidak aktif (background), GSAP ticker berhenti → saat tab kembali aktif, terjadi 'catch up' yang menyebabkan **animasi blink**.

**Dampak:** Blink saat tab kembali aktif setelah beberapa waktu di background.

---

# Plan Implementasi Perbaikan

## Prioritasi Fix

| Prioritas | Temuan | Dampak | Estimasi Kesulitan |
|-----------|--------|--------|-------------------|
| P0 | #1 ScrollParticle render order | Konten tidak muncul | Mudah |
| P0 | #2 Double smoothing | Blink + tersendat | Mudah |
| P0 | #3 ScrollTrigger.refresh paralel | Blink parah | Sedang |
| P0 | #4 statCardRefs empty | Konten tidak muncul | Sedang |
| P0 | #5 ScrollTrigger.create cleanup | Memory leak + warn | Mudah |
| P1 | #6 Navbar vs Lenis | Navigasi tidak akurat | Sedang |
| P1 | #7 .hover-arrow tanpa scope | Memory leak | Mudah |
| P1 | #8 ScrollParticle resize | Posisi salah | Mudah |
| P2 | #9 registerPlugin redundant | Maintainability | Mudah |
| P2 | #10 Ticker cleanup | CPU leak | Mudah |
| P2 | #12 lagSmoothing | Blink tab aktif | Mudah |

---

## Langkah Implementasi Detail

---

### FIX #1: Pindahkan ScrollParticle ke Dalam `<main>` [P0]

**File:** `app/javascript/pages/landing/index.tsx`

**Perubahan:**
```tsx
// SEBELUM:
<div ref={mainRef} ...>
  <ScrollParticle />       {/* Render duluan */}
  <Navbar />
  <main className="relative z-10">
    <Hero /><Product /><About /><Contact />
  </main>
  <Chatbot />
</div>

// SESUDAH:
<div ref={mainRef} ...>
  <Navbar />
  <main className="relative z-10">
    <ScrollParticle />      {/* Sekarang #product, #about, #contact sudah ada */}
    <Hero /><Product /><About /><Contact />
  </main>
  <Chatbot />
</div>
```

**Alasan:** Dengan memindahkan ScrollParticle ke dalam `<main>`, semua section (`#product`, `#about`, `#contact`) sudah terdaftar di DOM saat `useGSAP` di ScrollParticle dieksekusi. Selector string `"#product"` akan match.

---

### FIX #2: Eliminasi Double Smoothing [P0]

**File: Semua komponen dengan scrub**

**Prinsip:** Jika Lenis sudah menangani smooth scroll, GSAP scrub tidak perlu smoothing tambahan. Atau jika scrub diperlukan, kurangi durasinya secara signifikan.

**Perubahan di ScrollParticle.tsx:**
```tsx
// SEBELUM: scrub: 1
scrollTrigger: {
  trigger: document.body,
  start: "top top",
  end: "bottom bottom",
  scrub: 1,
},

// SESUDAH: scrub: 0 (hanya sync, tanpa smoothing)
scrollTrigger: {
  trigger: document.body,
  start: "top top",
  end: "bottom bottom",
  scrub: 0,     // ← Tidak perlu scrub karena Lenis sudah handle smooth
},
```

**Perubahan di Hero.tsx, Product.tsx, About.tsx, Contact.tsx:**
```tsx
// SEBELUM: scrub: 1.5
scrollTrigger: {
  start: "top bottom",
  end: "bottom top",
  scrub: 1.5,
},

// SESUDAH: scrub: 0.3 (smoothing minimal)
scrollTrigger: {
  start: "top bottom",
  end: "bottom top",
  scrub: 0.3,   // ← Hanya sync ringan, Lenis handle smooth utama
},
```

**Pengecualian:** Untuk parallax glow yang perlu efek 'mengambang', scrub 0.3 sudah cukup.

---

### FIX #3: Centralize ScrollTrigger.refresh() [P0]

**File:** `app/javascript/pages/landing/index.tsx`

**Perubahan:**
```tsx
// DI INDEX.TSX — SATU-SATUNYA TEMPAT ScrollTrigger.refresh()
useEffect(() => {
  return () => {
    lenis.destroy();
    gsap.ticker.lagSmoothing(1);
    gsap.ticker.remove(callbackRef.current); // ← Fix #10 juga
  };
}, []);

// Gunakan MutationObserver untuk refresh saat DOM berubah
useEffect(() => {
  const observer = new MutationObserver(() => {
    ScrollTrigger.refresh();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return () => observer.disconnect();
}, []);
```

**File: Semua komponen** — Hapus `ScrollTrigger.refresh()` dari:
- `app/javascript/components/landing/ScrollParticle.tsx` baris 161
- `app/javascript/components/landing/Product.tsx` baris 283
- `app/javascript/components/landing/About.tsx` baris 378
- `app/javascript/components/landing/Hero.tsx` (tidak ada explicit refresh — OK)

---

### FIX #4: Perbaiki statCardRefs Timing [P0]

**File:** `app/javascript/components/landing/About.tsx`

**Solusi 1 (Rekomendasi):** Pindahkan animasi stat cards ke `useEffect` terpisah yang dipicu oleh `statsGridRef.current` sudah tersedia.

```tsx
const [cardsReady, setCardsReady] = useState(false);

// Callback ref untuk mendeteksi kapan semua card sudah di-render
const statCardRefs = useRef<(HTMLDivElement | null)[]>([]);

const setStatCardRef = useCallback((index: number) => (el: HTMLDivElement | null) => {
  statCardRefs.current[index] = el;
  // Cek apakah semua 4 card sudah terisi
  const allReady = statCardRefs.current.filter(Boolean).length === 4;
  if (allReady) setCardsReady(true);
}, []);

// Animasi terpisah yang jalan setelah cards siap
useEffect(() => {
  if (!cardsReady) return;

  statCardRefs.current.forEach((card, i) => {
    if (!card) return;
    gsap.from(card, {
      y: 40,
      opacity: 0,
      scale: 0.9,
      duration: 0.7,
      delay: i * 0.15,
      ease: "power3.out",
      scrollTrigger: {
        trigger: card,
        start: "top 85%",
        end: "top 60%",
        toggleActions: "play none none reverse",
      },
    });

    // Parallax
    const parallaxAmount = 30 + i * 10;
    gsap.to(card, {
      y: -parallaxAmount,
      ease: "none",
      scrollTrigger: {
        trigger: sectionRef.current,
        start: "top bottom",
        end: "bottom top",
        scrub: 1.2,
      },
    });
  });

  return () => {
    // Cleanup: kill all ScrollTriggers terkait card
    ScrollTrigger.getAll().forEach(st => st.kill());
  };
}, [cardsReady]);
```

**Perubahan di JSX:** Gunakan `setStatCardRef(index)` sebagai ref callback:
```tsx
<StatCard key={index} stat={stat} index={index} inView={statsInView} cardRef={setStatCardRef(index)} />
```

---

### FIX #5: ScrollTrigger.create Cleanup dengan contextSafe [P0]

**File:** `app/javascript/components/landing/About.tsx`

```tsx
useGSAP((context, contextSafe) => {
  // ... animasi lain ...

  // BUNGKUS ScrollTrigger.create di dalam contextSafe
  const triggerCountUp = contextSafe(() => {
    ScrollTrigger.create({
      trigger: statsGridRef.current,
      start: "top 80%",
      end: "top 40%",
      onEnter: () => setStatsInView(true),
    });
  });

  triggerCountUp();

  // cleanup otomatis oleh useGSAP
}, []);
```

Atau alternatif: simpan reference ScrollTrigger dan panggil `.kill()` di cleanup.

---

### FIX #6: Navbar Sync dengan Lenis [P1]

**File:** `app/javascript/components/landing/Navbar.tsx`

**Solusi:** Gunakan ScrollTrigger untuk update active section daripada native scroll listener. ScrollTrigger sudah di-sync dengan Lenis.

```tsx
// GANTI native scroll listener:
useEffect(() => {
  const handleScroll = () => setScrolled(window.scrollY > 50);
  window.addEventListener("scroll", handleScroll, { passive: true });
  return () => window.removeEventListener("scroll", handleScroll);
}, []);

// MENJADI: Gunakan gsap ticker + scroll detection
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
    setScrolled(window.scrollY > 50);
  };

  // Gunakan rAF atau ticker untuk sync dengan Lenis
  gsap.ticker.add(updateActiveSection);
  return () => gsap.ticker.remove(updateActiveSection);
}, []);
```

**Keuntungan:** GSAP ticker sudah di-sync dengan Lenis (`gsap.ticker.add((time) => lenis.raf(time * 1000))`), sehingga update posisi akan sinkron sempurna.

---

### FIX #7: Hero.tsx — Scope .hover-arrow [P1]

**File:** `app/javascript/components/landing/Hero.tsx`

```tsx
// SEBELUM:
const hoverArrow = document.querySelector(".hover-arrow");

// SESUDAH: Gunakan scope dari useGSAP
useGSAP((context, contextSafe) => {
  // ... animasi lain ...

  // .hover-arrow akan di-scope ke dalam sectionRef
  gsap.to(".hover-arrow", {
    x: 4,
    duration: 1.5,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
  });
}, { scope: sectionRef });  // ← Pastikan scope diset!
```

**Atau** gunakan ref langsung untuk tombol:
```tsx
const buttonArrowRef = useRef<HTMLSpanElement>(null);

// Di JSX:
<span ref={buttonArrowRef} className="hover-arrow">→</span>

// Di GSAP:
gsap.to(buttonArrowRef.current, { x: 4, ... });
```

---

### FIX #8: ScrollParticle — Handle Resize [P1]

**File:** `app/javascript/components/landing/ScrollParticle.tsx`

```tsx
useGSAP(() => {
  // ... setup animasi ...

  // Simpan reference ScrollTrigger untuk update
  const stInstances = ScrollTrigger.getAll();

  const handleResize = () => {
    const newRightX = window.innerWidth - PARTICLE_SIZE - MARGIN;
    // Update tween horizontal positions
    // ScrollTrigger.refresh() otomatis dipanggil oleh browser resize
  };

  window.addEventListener("resize", handleResize);
  return () => window.removeEventListener("resize", handleResize);
}, []);
```

Simplifikasi: ScrollTrigger secara default sudah mendeteksi resize dan auto-refresh. Tapi karena posisi partikel dihitung manual (`window.innerWidth`), kita perlu update manual.

---

### FIX #9: Centralize gsap.registerPlugin [P2]

**File:** `app/javascript/pages/landing/index.tsx` — Tambahkan di entry point

```tsx
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);  // ← CUKUP SEKALI DI SINI
```

**File: Semua komponen** — Hapus baris `gsap.registerPlugin(ScrollTrigger)` dari:
- `app/javascript/components/landing/ScrollParticle.tsx` baris 6
- `app/javascript/components/landing/Hero.tsx` baris 8
- `app/javascript/components/landing/Product.tsx` baris 21
- `app/javascript/components/landing/About.tsx` baris 8
- `app/javascript/components/landing/Contact.tsx` baris 20

---

### FIX #10: Lenis Ticker Cleanup Proper [P2]

**File:** `app/javascript/pages/landing/index.tsx`

```tsx
// Simpan referensi callback ticker
const tickerRef = useRef<gsap.TickerCallback>();

useEffect(() => {
  const lenis = new Lenis({...});

  const tickerCallback: gsap.TickerCallback = (time) => {
    lenis.raf(time * 1000);
  };
  tickerRef.current = tickerCallback;
  gsap.ticker.add(tickerCallback);

  return () => {
    if (tickerRef.current) {
      gsap.ticker.remove(tickerRef.current);  // ← HAPUS callback
    }
    lenis.destroy();
    gsap.ticker.lagSmoothing(1);
  };
}, []);
```

---

### FIX #11: Konflik Framer Motion + GSAP — Verifikasi [P2]

**File:** `app/javascript/components/landing/Product.tsx`

**Analisis:**
- GSAP menarget `gridRef.current` dengan `scale` animation (baris 268-281)
- Framer Motion juga menarget card `motion.div` dengan `initial/animate/exit` (baris 339-346)
- Keduanya menarget `scale` property
- **Risiko:** Kedua library berlomba mengontrol CSS transform → menyebabkan flicker

**Solusi:** Pilih satu library untuk transform. Rekomendasi: gunakan GSAP untuk animation yang lebih kompleks, Framer Motion untuk layout transitions.

```tsx
// Di animation GSAP:
// HAPUS dariFrom untuk scale — biarkan Framer Motion handle layout
// gsap.fromTo(gridRef.current, { scale: 0.97 }, { scale: 1, ... });

// ATAU: setel Framer motion untuk tidak mengganggu transform
<motion.div
  layout
  style={{ willChange: 'transform' }}
  // Jangan set initial/animate scale bersamaan dengan GSAP
>
```

Atau simpan konflik ini dan hapus GSAP scale animation, karena Framer Motion sudah handle entrance animation.

---

### FIX #12: gsap.ticker.lagSmoothing dengan Debounce [P2]

**File:** `app/javascript/pages/landing/index.tsx`

```tsx
// Gunakan lagSmoothing dengan nilai yang lebih moderate
gsap.ticker.lagSmoothing(50, 16);  // threshold 50ms, adjusted rate 16ms

// Atau jika ingin smooth di background, gunakan GSAP.context untuk handle visibility change
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    gsap.ticker.lagSmoothing(1000, 16);  // Lebih toleran saat hidden
  } else {
    gsap.ticker.lagSmoothing(50, 16);   // Normal saat visible
  }
});
```

---

## Diagram Alur Eksekusi

```mermaid
flowchart TD
    A[LandingPage mount] --> B[Init Lenis]
    A --> C[Init gsap.registerPlugin]
    C --> D[MutationObserver untuk auto refresh]
    B --> E[Lenis on scroll -> ScrollTrigger.update]
    
    A --> F[Render Navbar]
    A --> G[Render main]
    
    G --> H[Render Hero #home]
    G --> I[Render Product #product]
    G --> J[Render About #about]
    G --> K[Render Contact #contact]
    G --> L[Render ScrollParticle]
    
    L --> M{useGSAP jalan}
    M -->|#product ditemukan| N[Animasi horizontal OK]
    M -->|#about ditemukan| O[Animasi OK]
    M -->|#contact ditemukan| P[Animasi OK]
    
    I --> Q[Product useGSAP: header, filter, grid animation]
    J --> R[About useGSAP: glow parallax, header entrance, description]
    R --> S[Cek statCardRefs]
    S -->|Refs belum terisi| T[Tunda via useEffect]
    T --> U[statCardRefs siap -> animasi jalan]
    S -->|Refs sudah terisi| V[Animasi langsung jalan]
    
    K --> W[Contact useGSAP: header, social cards, CTA, footer]
    
    F --> X[Navbar sync via GSAP ticker]
    X --> Y[update activeSection akurat]
```

---

## Daftar File yang Akan Dimodifikasi

| File | Fix ID | Perubahan |
|------|--------|-----------|
| `app/javascript/pages/landing/index.tsx` | #1, #3, #9, #10, #12 | Pindah ScrollParticle, centralize refresh, registerPlugin, ticker cleanup, lagSmoothing |
| `app/javascript/components/landing/ScrollParticle.tsx` | #1, #2, #3, #8, #9 | Hapus refresh, ubah scrub, hapus registerPlugin, handle resize |
| `app/javascript/components/landing/Hero.tsx` | #2, #3, #7, #9 | Ubah scrub, hapus refresh, scope .hover-arrow, hapus registerPlugin |
| `app/javascript/components/landing/Product.tsx` | #2, #3, #9, #11 | Ubah scrub, hapus refresh, hapus registerPlugin, fix GSAP+FM conflict |
| `app/javascript/components/landing/About.tsx` | #2, #3, #4, #5, #9 | Ubah scrub, hapus refresh, fix statCardRefs timing, create cleanup |
| `app/javascript/components/landing/Contact.tsx` | #2, #9 | Ubah scrub, hapus registerPlugin |
| `app/javascript/components/landing/Navbar.tsx` | #6 | Ganti native scroll listener dengan GSAP ticker |

---

## Testing Strategy

### Test Manual:
1. **Scroll Test:** Scroll dari atas ke bawah perlahan. Pastikan tidak ada blink.
2. **Scroll Cepat Test:** Scroll cepat menggunakan touchpad/mouse wheel. Pastikan animasi tetap halus.
3. **Resize Test:** Resize browser dan lihat apakah partikel serta animasi tetap pada posisi yang benar.
4. **Tab Switch Test:** Pindah tab, tunggu 10 detik, kembali. Pastikan tidak ada blink.
5. **Mobile Test:** Buka di mobile viewport, pastikan semua section terlihat dan animasi berfungsi.
6. **Stat Card Test:** Scroll ke About section. Pastikan 4 stat cards muncul dengan animasi entrance.

### Test Assertions:
- [ ] ScrollParticle bergerak horizontal saat scroll antara section
- [ ] Tidak ada blink saat scroll cepat
- [ ] Navbar active section akurat saat scroll
- [ ] 4 stat cards di About muncul dengan animasi fade-in
- [ ] Tidak ada error di console terkait ScrollTrigger atau state update
- [ ] Resize tidak menyebabkan partikel keluar viewport

---

## Rollback Plan

Jika terjadi masalah setelah implementasi:
1. Simpan snapshot setiap file sebelum modifikasi
2. Urutan rollback: balik dari Fix #12 ke #1
3. Test setelah setiap rollback untuk identifikasi perubahan yang bermasalah

✅ Plan disimpan ke: `plans/2026-05-15-fix-gsap-scroll-issues.md`
