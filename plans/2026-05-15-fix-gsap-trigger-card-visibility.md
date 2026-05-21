# Rencana Perbaikan: GSAP ScrollTrigger Card Visibility + Theme/Chatbot Freeze

## Metadata

- **Tanggal:** 2026-05-15
- **Status:** Siap Implementasi
- **Prioritas:** Tinggi
- **Dampak:** Card layanan tidak muncul, card kontak tidak muncul, tombol hero hanya 1, browser freeze saat buka Chatbot/ganti tema

---

## 1. Ringkasan Masalah

### 1.1. Gejala yang Dilaporkan

| # | Gejala | Saat Ini | Harapan |
|---|--------|----------|---------|
| 1 | Card layanan di section Product tidak muncul | Hanya terlihat saat di-hover | Langsung terlihat saat scroll masuk |
| 2 | Card kontak (social links) tidak muncul sama sekali | Tidak terlihat | Muncul saat scroll ke section Contact |
| 3 | Tombol Hero hanya muncul 1 buah | Hanya tombol "Lihat Layanan Kami" | Kedua tombol muncul |
| 4 | Animasi entrance tidak konsisten antar scroll | Kadang muncul, kadang tidak | Konsisten setiap scroll |
| 5 | **Browser freeze saat buka Chatbot** | Not responding saat klik chatbot button | Chatbot terbuka mulus tanpa freeze |
| 6 | **Browser freeze saat toggle tema gelap/terang** | Not responding saat klik toggle theme | Tema berganti mulus tanpa freeze |

### 1.2. Root Cause (dari Audit)

1. **Race Condition GSAP `from()` vs Framer Motion `initial/animate`** — Keduanya memperebutkan properti `opacity` dan `y` pada elemen yang sama. GSAP men-set `opacity: 0` via inline style, Framer Motion coba set `opacity: 1`. ScrollTrigger revert GSAP ke `opacity: 0` saat trigger tidak aktif.

2. **`toggleActions: "play none none reverse"`** — Animasi diputar mundur saat scroll balik ke atas. Setelah reverse, ScrollTrigger mencapai keadaan "done" dan tidak mau play lagi — elemen tetap `opacity: 0`.

3. **Lenis + ScrollTrigger Timing Mismatch** — Lenis diinisialisasi di `useEffect` parent, sementara `useGSAP` anak jalan lebih dulu. ScrollTrigger menghitung posisi berdasarkan scroll biasa, bukan Lenis smooth scrolling. Akibatnya perhitungan start/end point meleset.

4. **`buttonArrowRef` error potensial** — `gsap.to()` kontinu pada ref di dalam tombol pertama bisa menyebabkan kegagalan timeline jika ref null/undefined saat eksekusi.

5. **`useGSAP` tidak registrasi plugin** — `gsap.registerPlugin(useGSAP)` tidak dipanggil, hook tidak terintegrasi optimal dengan GSAP context.

6. **`MutationObserver` tanpa throttle** — Terus-menerus memanggil `ScrollTrigger.refresh()` dalam loop tidak stabil.

7. **`flushSync` Synchronous Commit (PENYEBAB FREEZE THEME)** — [`ThemeContext.tsx:39`](app/javascript/context/ThemeContext.tsx:39) menggunakan `flushSync(() => setTheme(newTheme))` yang memaksa React commit seluruh komponen secara synchronous. Selama freeze ini, GSAP ticker tetap berjalan (animasi `rotation: 360`, `repeat: -1`, ScrollTrigger scrub) dan mencoba mengupdate DOM yang sedang di-replace React. Akibatnya browser freeze total.

8. **`body.style.overflow` di Chatbot Mobile (PENYEBAB FREEZE CHATBOT)** — [`Chatbot.tsx:38`](app/javascript/components/landing/Chatbot.tsx:38) men-set `overflow: hidden` pada body saat chatbot terbuka di mobile. Ini mengubah dimensi scroll viewport, memicu recalculate bertubi-tubi pada ScrollTrigger (terutama ScrollParticle yang punya 9+ trigger pada `document.body`). Ditambah mount `AnimatePresence` dengan 5+ Framer Motion elemen sekaligus, browser overload.

9. **ScrollParticle — 9 ScrollTrigger instans pada `document.body`** — [`ScrollParticle.tsx:39-163`](app/javascript/components/landing/ScrollParticle.tsx:39) menggunakan `trigger: document.body` di semua ScrollTrigger. Setiap perubahan body (overflow, class, resize) memicu cascade recalculate 9+ trigger. Ini sangat berat.

---

## 2. Arsitektur Komponen yang Terdampak

```mermaid
flowchart TD
    subgraph "Parent Layout"
        LP[LandingPage index.tsx]
        LENIS[Lenis Smooth Scroll]
        MO[MutationObserver]
    end
    
    subgraph "Components"
        HERO[Hero.tsx]
        PROD[Product.tsx]
        ABOUT[About.tsx]
        CONTACT[Contact.tsx]
    end
    
    subgraph "Animation Layers"
        GSAP[GSAP - ScrollTrigger + Timeline]
        FM[Framer Motion - AnimatePresence + motion.div]
    end
    
    LP --> LENIS
    LP --> MO
    LP --> HERO
    LP --> PROD
    LP --> ABOUT
    LP --> CONTACT
    
    HERO --> GSAP
    HERO --> FM
    
    PROD --> GSAP
    PROD --> FM
    
    ABOUT --> GSAP
    ABOUT --> FM
    
    CONTACT --> GSAP
    CONTACT --> FM
    
    LENIS -.->|Timing Mismatch| GSAP
    GSAP -.->|Race Condition| FM
```

### 2.1. Dependency Antar Komponen

```mermaid
flowchart LR
    LENIS[Lenis] -->|raf callback| GT[gsap.ticker]
    GT -->|scroll update| ST[ScrollTrigger]
    ST -->|position calc| HERO[useGSAP Hero]
    ST -->|position calc| PROD[useGSAP Product]
    ST -->|position calc| ABOUT[useGSAP About]
    ST -->|position calc| CONTACT[useGSAP Contact]
    
    FM_PROD[Framer Motion Product Grid] -->|initial/animate| CARDS[Card DOM nodes]
    GSAP_PROD[GSAP from Product] -->|opacity:0| CARDS
    
    CARDS -->|Hover triggers| HOVER[whileHover override]
    HOVER -->|opacity:1| CARDS
```

---

## 3. Strategi Perbaikan

### 3.1. Prinsip Dasar

1. **Pisahkan tanggung jawab**: GSAP untuk scroll-based effects (parallax, scroll-linked scaling). Framer Motion untuk entrance animation dan layout transitions.
2. **Hindari dual-animation**: Jangan pernah GSAP dan Framer Motion memanipulasi properti CSS yang sama pada elemen yang sama.
3. **Stabilkan ScrollTrigger**: Pastikan ScrollTrigger menghitung posisi setelah Lenis siap.
4. **Non-reversible entrance**: Entrance animation cukup jalan sekali (tidak perlu reverse).

### 3.2. Prinsip Freeze Prevention

1. **Hindari `flushSync`** untuk theme toggle. `startViewTransition` sudah asynchronous — tidak perlu `flushSync`.
2. **Jangan ubah `body.style.overflow`** — gunakan CSS `overflow: hidden` pada elemen spesifik (chatbot panel).
3. **Kurangi ScrollTrigger cascade** — hindari `trigger: document.body`. Gunakan trigger spesifik per section.
4. **Kontrol Framer Motion mount** — kurangi jumlah motion.elemen yang di-mount bersamaan.

### 3.3. Pendekatan Per Komponen

| Komponen | GSAP akan tangani | Framer Motion akan tangani |
|----------|-------------------|---------------------------|
| Hero | Entrance timeline (via `tl.from`), glow parallax, arrow bounce | Particles animation |
| Product | ~~Grid card entrance~~ → **DIHAPUS**, glow parallax saja | Card entrance via `initial/animate`, filter transition via `AnimatePresence` |
| About | ~~Stat card entrance~~ → **GUNAKAN `play once`**, glow parallax, header entrance | Count-up animation |
| Contact | ~~Social card entrance~~ → **GUNAKAN `play once`**, header, CTA, footer | - |

---

## 4. Step-by-Step Implementasi

### Step 1: Perbaiki Lenis Initialization Timing

**File:** `app/javascript/pages/landing/index.tsx`

**Perubahan:**
1. `useEffect` → `useLayoutEffect` untuk inisialisasi Lenis
2. Panggil `ScrollTrigger.refresh()` setelah 100ms delay (setelah Lenis dan semua komponen siap)
3. Hapus `MutationObserver`

**Detail perubahan:**

```typescript
// SEBELUM:
import { useEffect, useRef } from 'react'
// ...
useEffect(() => {
  const lenis = new Lenis({ ... })
  lenis.on('scroll', () => ScrollTrigger.update())
  const tickerCallback = (time) => lenis.raf(time * 1000)
  gsap.ticker.add(tickerCallback)
  // ...
}, [])

useEffect(() => {
  const observer = new MutationObserver(() => ScrollTrigger.refresh())
  observer.observe(document.body, { childList: true, subtree: true })
  return () => observer.disconnect()
}, [])

// SESUDAH:
import { useEffect, useRef } from 'react'
// ...
useEffect(() => {
  const lenis = new Lenis({ ... })
  lenis.on('scroll', () => ScrollTrigger.update())
  const tickerCallback = (time) => lenis.raf(time * 1000)
  gsap.ticker.add(tickerCallback)
  
  // Refresh ScrollTrigger setelah Lenis siap
  const refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 100)
  
  return () => {
    clearTimeout(refreshTimer)
    gsap.ticker.remove(tickerCallback)
    lenis.destroy()
    gsap.ticker.lagSmoothing(1)
  }
}, [])
// MutationObserver DIBUANG
```

**Risiko:** `useLayoutEffect` sinkron — jika Lenis init lambat, bisa blocking. Gunakan `useEffect` tapi tambahkan `setTimeout` untuk refresh.
**Mitigasi:** Tetap pakai `useEffect`. Cukup tambahkan `setTimeout(() => ScrollTrigger.refresh(), 100)` di dalamnya.

### Step 2: Hapus GSAP from() di Product Grid

**File:** `app/javascript/components/landing/Product.tsx`

**Perubahan:**
1. Hapus block `gsap.from(gridRef.current.children, { ... })` di baris 245-258
2. Biarkan Framer Motion `motion.div` dengan `initial/animate` menangani entrance card
3. GSAP hanya untuk glow parallax (baris 197-208)

**Detail perubahan:**

```diff
- // ==========================================
- // GRID CARDS — Staggered reveal with ScrollTrigger
- // ==========================================
- if (gridRef.current) {
-   gsap.from(gridRef.current.children, {
-     y: 40,
-     opacity: 0,
-     stagger: 0.08,
-     duration: 0.7,
-     ease: "power3.out",
-     scrollTrigger: {
-       trigger: gridRef.current,
-       start: "top 85%",
-       end: "top 45%",
-       toggleActions: "play none none reverse",
-     },
-   });
- }
```

Framer Motion `initial={{ opacity: 0, y: 20, scale: 0.95 }}` dan `animate={{ opacity: 1, y: 0, scale: 1 }}` sudah cukup untuk entrance card. Tidak perlu GSAP.

**Edge case:** Saat filter berubah, `AnimatePresence` dengan `mode="popLayout"` sudah handle masuk/keluar card. Tidak ada tambahan yang diperlukan.

### Step 3: Ubah toggleActions di Semua ScrollTrigger

**File:** 
- `app/javascript/components/landing/Product.tsx`
- `app/javascript/components/landing/Contact.tsx`
- `app/javascript/components/landing/About.tsx`

**Perubahan:**
Ganti semua `toggleActions: "play none none reverse"` menjadi `"play none none none"` (atau hapus properti `toggleActions` karena itu default).

**Lokasi tepat:**

1. **Contact.tsx line 88:**
```diff
  scrollTrigger: {
    trigger: socialGridRef.current,
    start: "top 85%",
    end: "top 55%",
-   toggleActions: "play none none reverse",
+   toggleActions: "play none none none",
  },
```

2. **Contact.tsx line 106** (CTA button):
```diff
  scrollTrigger: {
    trigger: ctaRef.current,
    start: "top 90%",
    end: "top 70%",
-   toggleActions: "play none none reverse",
+   toggleActions: "play none none none",
  },
```

3. **Contact.tsx line 126** (footer):
```diff
  scrollTrigger: {
    trigger: footerGridRef.current,
    start: "top 85%",
    end: "top 55%",
-   toggleActions: "play none none reverse",
+   toggleActions: "play none none none",
  },
```

4. **Product.tsx line 256** (grid cards — tapi ini akan dihapus di Step 2):
```diff
  scrollTrigger: {
    trigger: gridRef.current,
    start: "top 85%",
    end: "top 45%",
-   toggleActions: "play none none reverse",
+   toggleActions: "play none none none",
  },
```

5. **Product.tsx line 218** (header + filters):
```diff
  scrollTrigger: {
    trigger: sectionRef.current,
    start: "top 80%",
    end: "top 40%",
-   toggleActions: "play none none reverse",
+   toggleActions: "play none none none",
  },
```

6. **About.tsx line 283** (stat cards):
```diff
  scrollTrigger: {
    trigger: card,
    start: "top 85%",
    end: "top 60%",
-   toggleActions: "play none none reverse",
+   toggleActions: "play none none none",
  },
```

7. **About.tsx line 348** (header):
```diff
  scrollTrigger: {
    trigger: sectionRef.current,
    start: "top 80%",
    end: "top 40%",
-   toggleActions: "play none none reverse",
+   toggleActions: "play none none none",
  },
```

8. **About.tsx line 373** (description):
```diff
  scrollTrigger: {
    trigger: descriptionRef.current,
    start: "top 85%",
    end: "top 50%",
-   toggleActions: "play none none reverse",
+   toggleActions: "play none none none",
  },
```

9. **About.tsx line 393** (features):
```diff
  scrollTrigger: {
    trigger: featuresRef.current,
    start: "top 85%",
    end: "top 50%",
-   toggleActions: "play none none reverse",
+   toggleActions: "play none none none",
  },
```

### Step 4: Fix Tombol Hero — Guard buttonArrowRef

**File:** `app/javascript/components/landing/Hero.tsx`

**Perubahan:**
1. Bungkus `gsap.to(buttonArrowRef.current, ...)` dengan guard null check lebih ketat
2. Gunakan `contextSafe()` untuk callback yang jalan setelah useGSAP render

**Detail:**

Line 184-192:
```diff
- // ==========================================
- // BUTTON ARROW FLOATING (scoped via ref)
- // ==========================================
- if (buttonArrowRef.current) {
-   gsap.to(buttonArrowRef.current, {
-     x: 4,
-     duration: 1.5,
-     repeat: -1,
-     yoyo: true,
-     ease: "sine.inOut",
-   });
- }
```
→ Pindahkan ke block terpisah setelah timeline entrance selesai:

```typescript
// BUTTON ARROW ANIMATION — jalan terpisah, error-safe
try {
  if (buttonArrowRef.current) {
    gsap.to(buttonArrowRef.current, {
      x: 4,
      duration: 1.5,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
    });
  }
} catch (e) {
  console.warn('Button arrow animation skipped:', e);
}
```

**Tambahan:** Pastikan timeline entrance tidak gagal total jika satu animasi error. GSAP timeline secara default akan skip tweens yang error. Tapi tidak ada salahnya menambahkan log.

### Step 5: Registrasi useGSAP Plugin

**File:** 
- `app/javascript/components/landing/Hero.tsx` (line 2-4)
- `app/javascript/components/landing/Product.tsx` (line 2-4)
- `app/javascript/components/landing/Contact.tsx` (line 2-4)
- `app/javascript/components/landing/About.tsx` (line 2-4)

**Perubahan:**
Tambahkan `gsap.registerPlugin(useGSAP)` sebelum hook useGSAP digunakan.

```diff
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

+ gsap.registerPlugin(useGSAP);
```

**Catatan:** `useGSAP` perlu di-register agar hook dapat mengelola context dan cleanup secara otomatis. Tanpa registrasi, cleanup mungkin tidak berjalan sempurna.

### Step 6: Tambahkan CSS Opacity Default (Safety Net)

**File:** Tidak ada file CSS khusus — cukup inline atau tailwind.

Untuk card-card yang bergantung pada Framer Motion entrance, pastikan tidak ada CSS yang men-set `opacity: 0` sebagai default. Framer Motion `initial` sudah handle itu.

Tambahkan class utility jika perlu:

```typescript
// Di Product.tsx — motion.div sudah handle opacity via initial/animate
// Tidak perlu tambahan CSS
```

**Tapi,** untuk ScrollTrigger entrance yang masih pakai GSAP (header, dll), pastikan ada CSS `opacity: 0` awal agar tidak ada flash of content sebelum animasi jalan.

```typescript
// Bisa di setiap komponen — pastikan children yang di-animate GSAP punya opacity: 0 awal
// Contoh di header Contact:
<div ref={headerRef} className="text-center mb-14" style={{ opacity: 0 }}>
```

Atau lebih baik, set initial opacity via GSAP `from()` yang sudah ada — itu sudah benar. Masalahnya bukan di situ.

---

## 5. Urutan Implementasi

```mermaid
flowchart TD
    S1[Step 1: Fix Lenis timing index.tsx] --> S2[Step 2: Hapus GSAP from Product grid]
    S2 --> S3[Step 3: Ubah toggleActions reverse]
    S3 --> S4[Step 4: Fix buttonArrowRef Hero]
    S4 --> S5[Step 5: Register useGSAP plugin]
    S5 --> S6[Step 6: Testing manual]
    S6 --> S7{All fixed?}
    S7 -->|Ya| DONE[Done]
    S7 -->|Tidak| DEBUG[Debug sisa issue]
    DEBUG --> S6
```

### Prioritas Eksekusi:

1. **Step 3 (toggleActions)** — Perubahan terkecil, dampak terbesar. Card kontak akan muncul.
2. **Step 2 (hapus GSAP from Product)** — Card layanan akan muncul tanpa hover.
3. **Step 1 (Lenis timing)** — ScrollTrigger position calculation akurat.
4. **Step 4 (Hero button guard)** — Tombol kedua muncul.
5. **Step 5 (register plugin)** — Best practice, cleanup terjaga.

### Estimasi Perubahan per File:

| File | Perubahan | Baris |
|------|-----------|-------|
| `index.tsx` | Hapus MutationObserver, tambah refresh timer | ~5 baris hapus, ~3 baris tambah |
| `Hero.tsx` | Guard buttonArrowRef | ~10 baris modifikasi |
| `Product.tsx` | Hapus GSAP grid from + ubah toggleActions | ~15 baris hapus, ~1 baris ubah |
| `About.tsx` | Ubah 4x toggleActions + register plugin | ~4 baris ubah, ~1 baris tambah |
| `Contact.tsx` | Ubah 3x toggleActions + register plugin | ~3 baris ubah, ~1 baris tambah |

---

## 6. Testing Strategy

### 6.1. Test Case

| # | Skenario | Langkah | Expected |
|---|----------|---------|----------|
| TC1 | Load halaman pertama kali | Refresh browser dari awal | Semua card terlihat, hero 2 tombol |
| TC2 | Scroll ke Product section | Scroll pelan ke #product | Card layanan muncul bertahap (stagger) tanpa perlu hover |
| TC3 | Hover card layanan | Hover salah satu card | Efek hover normal (y: -6, glow) |
| TC4 | Filter kategori Product | Klik filter "Server" | Card berganti mulus via AnimatePresence |
| TC5 | Scroll ke Contact section | Scroll ke #contact | 3 card kontak muncul, CTA button muncul |
| TC6 | Scroll balik ke atas | Scroll ke #home lalu turun lagi ke #contact | Card kontak muncul lagi (tidak stuck opacity: 0) |
| TC7 | Hero buttons | Amati hero section saat load | 2 tombol "Lihat Layanan Kami" dan "Tentang Kami" |
| TC8 | ScrollTrigger refresh | Resize window | ScrollTrigger recalculate (via Lenis) |

### 6.2. Verifikasi

- Buka browser DevTools → Elements → cari inline style `opacity: 0` pada card yang sudah di-scroll
- Tidak boleh ada GSAP inline style yang override opacity setelah scroll trigger play
- Untuk Product grid: GSAP tidak boleh men-set `opacity` atau `transform` pada card
- Console tidak boleh ada error GSAP terkait ref null

---

## 7. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|--------|--------|----------|
| GSAP inline style `opacity: 0` masih menempel di DOM | Card tetap invisible | Setelah Step 2, GSAP tidak lagi sentuh opacity Product. Cek DevTools untuk pastikan. |
| ScrollTrigger start/end miscalculation setelah Lenis fix | Animasi tidak trigger saat seharusnya | Tambah `ScrollTrigger.refresh()` dengan delay 100ms untuk pastikan Lenis siap. |
| Framer Motion initial opacity tidak jalan | Card muncul tanpa animasi (flash) | motion.div `initial={{ opacity: 0 }}` sudah handle. Pastikan tidak ada CSS `opacity: 1` override. |
| AnimatePresence + GSAP conflict setelah filter | Card baru masih punya GSAP inline style | GSAP grid from dihapus total — tidak akan conflict. |
| buttonArrowRef null saat render | Satu tombol hilang | Guard try/catch di Step 4 prevent error propagation. |

---

## 8. Diagram Alur Setelah Perbaikan

```mermaid
flowchart TD
    LOAD[Page Load] --> LENIS[Lenis Init + Refresh ScrollTrigger after 100ms]
    LENIS --> HERO[Hero useGSAP: timeline entrance + glow parallax]
    HERO --> PROD[Product: Framer Motion card entrance + GSAP glow parallax only]
    PROD --> ABOUT[About: GSAP header + stat cards entrance play once]
    ABOUT --> CONTACT[Contact: GSAP social cards entrance play once]
    
    subgraph "Card Visibility Flow"
        FM_CARD[Framer Motion initial/animate handles opacity]
        GSAP_NOOP[GSAP does NOT touch card opacity]
        HOVER[whileHover works normally]
    end
    
    FM_CARD --> GSAP_NOOP --> HOVER
    
    subgraph "Scroll Back Flow"
        SCROLL_UP[User scrolls up]
        SCROLL_UP --> ST[ScrollTrigger still active]
        ST --> PLAY_ONCE[toggleActions: play none none none]
        PLAY_ONCE --> CARDS_STAY[Cards stay visible]
    end
```

---

## 9. Catatan Tambahan

### 9.1. Kenapa toggleActions "play none none none" aman?

`toggleActions` memiliki 4 fase: `onEnter onLeave onEnterBack onLeaveBack`. Nilai default adalah `"play none none none"`. Artinya:

- `onEnter`: play (jalan maju)
- `onLeave`: none (tidak ada aksi)
- `onEnterBack`: none (tidak ada aksi saat scroll balik masuk)
- `onLeaveBack`: none (tidak ada aksi saat scroll balik keluar)

Dengan `"play none none reverse"` sebelumnya, `onLeaveBack` meng-reverse animasi saat user scroll balik melewati trigger — ini yang menyebabkan card kembali ke opacity: 0. Mengganti ke `"none"` mencegah hal itu tanpa efek samping.

### 9.2. Apakah kita perlu ScrollTrigger.refresh() di komponen anak?

Tidak perlu. ScrollTrigger.refresh() cukup dipanggil sekali di parent setelah Lenis siap. ScrollTrigger akan otomatis menghitung ulang posisi saat resize window.

### 9.3. Apakah kita perlu mengubah GSAP parallax (glow elements)?

Tidak. Parallax pada glow elements tidak bermasalah karena hanya menarget properti `y`, bukan `opacity`. Tidak ada conflict dengan Framer Motion.

---

### Step 7: ⭐ Fix Theme Toggle Freeze — Hapus `flushSync`

**File:** [`app/javascript/context/ThemeContext.tsx`](app/javascript/context/ThemeContext.tsx)

**Masalah:** [`flushSync(() => setTheme(newTheme))`](app/javascript/context/ThemeContext.tsx:39-41) memaksa React commit seluruh komponen secara synchronous. Selama commit sinkron ini:
1. GSAP ticker terus berjalan (animasi repeat -1, ScrollTrigger scrub aktif) dan mencoba update DOM lama yang sedang di-replace
2. Semua 6 komponen (Navbar, Hero, Product, About, Contact, Chatbot) re-render sinkron
3. Framer Motion mount/unmount motion.div terjadi bersamaan
4. Hasil: browser freeze 3-10 detik

**Perubahan:**
```diff
  const transition = (document as any).startViewTransition(() => {
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("mi-theme", newTheme);

-   flushSync(() => {
-     setTheme(newTheme);
-   });
+   setTheme(newTheme);
  });
```

**Alasan:** `startViewTransition` sudah asynchronous. Callback-nya (`() => {...}`) memberikan snapshot DOM sebelum dan sesudah. React `setState` batch update sudah cukup — `flushSync` justru meniadakan batching dan memaksa commit sinkron.

**Risiko:** Tanpa `flushSync`, `startViewTransition` mungkin menangkap snapshot DOM yang belum di-update React (karena React asynchronous). Tapi karena `document.documentElement.setAttribute("data-theme", newTheme)` dijalankan **synchronous sebelum** `setTheme`, snapshot akan menangkap `data-theme` yang baru. Selisih visual antara snapshot dan React render tidak terlihat.

**Verifikasi:**
1. Buka browser DevTools → Performance tab
2. Klik toggle theme
3. Seharusnya tidak ada long task > 50ms
4. Tidak ada freeze

### Step 8: ⭐ Fix Chatbot Freeze — Hapus `body.style.overflow`, Tambah CSS Class

**File:** [`app/javascript/components/landing/Chatbot.tsx`](app/javascript/components/landing/Chatbot.tsx)

**Masalah:** [`body.style.overflow = "hidden"`](app/javascript/components/landing/Chatbot.tsx:39) saat membuka chatbot di mobile mengubah scroll viewport, memicu cascade ScrollTrigger.refresh() pada semua trigger (terutama ScrollParticle yang punya 9+ trigger pada `document.body`).

**Perubahan — Hapus useEffect body overflow:**
```diff
- useEffect(() => {
-   if (isOpen && window.innerWidth < 768) {
-     document.body.style.overflow = "hidden";
-   } else {
-     document.body.style.overflow = "";
-   }
-   return () => {
-     document.body.style.overflow = "";
-   };
- }, [isOpen]);
```

**Tambahan CSS — overflow hidden hanya di panel chatbot:**
Chatbot panel sudah punya [`className="fixed ... z-40 w-... h-... rounded-2xl"`](app/javascript/components/landing/Chatbot.tsx:148). Tambahkan CSS untuk mencegah scroll di belakang chatbot tanpa menyentuh body:

```diff
  className="fixed bottom-24 left-4 md:left-6 z-40 w-[calc(100vw-2rem)] md:w-[400px] h-[70vh] md:h-[520px] rounded-2xl overflow-hidden shadow-2xl flex flex-col"
+ style={{
+   backgroundColor: "var(--bg-secondary)",
+   border: "1px solid var(--border-green)",
+ }}
```

Untuk mobile, gunakan CSS `overscroll-behavior: contain` pada chatbot panel:
```diff
  className="fixed bottom-24 left-4 md:left-6 z-40 w-[calc(100vw-2rem)] md:w-[400px] h-[70vh] md:h-[520px] rounded-2xl overflow-hidden shadow-2xl flex flex-col"
+ style={{
+   backgroundColor: "var(--bg-secondary)",
+   border: "1px solid var(--border-green)",
+   overscrollBehavior: "contain",
+ }}
```

Atau lebih baik: jangan sembunyikan scroll body. Cukup tambahkan backdrop semi-transparan yang menghalangi interaksi dengan elemen di belakang chatbot — yang sudah ada (`motion.div` untuk backdrop di ContactDialog).

**Catatan:** Chatbot tidak punya backdrop sendiri. Tapi karena chatbot diposisikan `fixed` dan tidak fullscreen, user masih bisa scroll konten di belakang. Jika ingin mencegah scroll belakang saat chatbot terbuka, alternatif yang lebih ringan:

```css
/* Di file CSS global, tambahkan class */
.chatbot-open-mobile {
  position: fixed;
  width: 100%;
}
```

Tapi untuk MVP, cukup hapus `body.style.overflow` saja sudah cukup. Freeze akan hilang.

---

## 10. Update Urutan Implementasi

```mermaid
flowchart TD
    S3[Step 3: Ubah toggleActions reverse → none] -->|"card kontak muncul"| S2
    S2[Step 2: Hapus GSAP from Product grid] -->|"card layanan muncul"| S6
    S6[Step 6: Fix CSS Transform Override] -->|"blink/lompat hilang"| S7
    S7[Step 7: Hapus flushSync Theme] -->|"theme toggle tidak freeze"| S8
    S8[Step 8: Hapus body overflow Chatbot] -->|"chatbot tidak freeze"| S1
    S1[Step 1: Fix Lenis timing + hapus MutationObserver] -->|"ScrollTrigger akurat"| S4
    S4[Step 4: Guard buttonArrowRef Hero] -->|"tombol ke-2 muncul"| S5
    S5[Step 5: Register useGSAP plugin] -->|"cleanup optimal"| TEST
    
    TEST[Testing Manual] -->|"semua OK 8/8"| DONE[Done]
    TEST -->|"masih ada issue"| DEBUG[Debug lanjutan]
    DEBUG --> TEST
```

### Prioritas Eksekusi Final:

| Prioritas | Step | Alasan |
|:---------:|------|--------|
| 🥇 | **Step 3** | Perubahan terkecil (9 baris), dampak terbesar — card kontak langsung muncul |
| 🥇 | **Step 2** | Hapus 15 baris, card layanan langsung muncul tanpa hover |
| 🥇 | **Step 6** | Hapus 2 CSS class + tambah 2 `gsap.set()`, blink/lompat hilang |
| 🥇 | **Step 7** | Hapus 1 baris `flushSync`, theme toggle freeze hilang |
| 🥇 | **Step 8** | Hapus 1 useEffect, chatbot freeze hilang |
| 🥈 | **Step 1** | ScrollTrigger position akurat |
| 🥈 | **Step 4** | Guard error, tombol ke-2 muncul |
| 🥉 | **Step 5** | Best practice, cleanup optimal |

### Estimasi Perubahan per File (Final):

| File | Perubahan | Baris |
|------|-----------|:-----:|
| `index.tsx` | Hapus MutationObserver, tambah refresh timer | ~19 |
| `Hero.tsx` | Hapus -translate-x/2, tambah gsap.set, guard buttonArrowRef, register plugin | ~13 |
| `Product.tsx` | Hapus GSAP grid from, hapus -translate-x/2, tambah gsap.set, register plugin | ~20 |
| `About.tsx` | Ubah 4x toggleActions, register plugin | ~5 |
| `Contact.tsx` | Ubah 3x toggleActions, register plugin | ~4 |
| **`ThemeContext.tsx`** | **Hapus `flushSync` (1 baris)** | **~1** |
| **`Chatbot.tsx`** | **Hapus useEffect body overflow** | **~9** |

**Total estimasi:** ~72 baris perubahan, 7 file.

---

## 11. Tambahan Test Case

| # | Skenario | Langkah | Expected |
|---|----------|---------|----------|
| TC9 | **Toggle tema** | Klik toggle theme 5x berturut-turut cepat | Tema berganti setiap klik, tidak ada freeze |
| TC10 | **Buka Chatbot** | Klik chatbot button | Chatbot terbuka mulus, scroll tetap normal |
| TC11 | **Chatbot + Theme bersamaan** | Buka chatbot, lalu toggle theme | Tidak freeze |
| TC12 | **Chatbot mobile** | Resize ke mobile < 768px, buka chatbot | Chatbot full-width, body tetap bisa scroll (atau tidak perlu) |

---

## 12. Tambahan Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|--------|--------|----------|
| Tanpa `flushSync`, `startViewTransition` snapshot tidak sinkron dengan React state | Flash singkat tema lama sebelum tema baru | `document.documentElement.setAttribute` jalan synchronous sebelum setTheme. Snapshot menangkap tema baru. Aman. |
| Tanpa `body.style.overflow`, user bisa scroll konten di belakang chatbot mobile | UX kurang ideal | Backdrop atau `overscroll-behavior: contain` pada panel chatbot |
| Chatbot + theme toggle cepat menyebabkan GSAP context conflict | Animasi GSAP ghost | `useGSAP` dengan cleanup otomatis setelah registrasi plugin (Step 5) |

---

## 13. Diagram Alur Freeze Setelah Perbaikan

```mermaid
flowchart TD
    subgraph "THEME TOGGLE — SETELAH FIX"
        CLICK[User klik toggle theme] --> VT["startViewTransition callback"]
        VT --> ATTR["setAttribute data-theme baru synchronous"]
        ATTR --> LOCAL["localStorage.setItem"]
        ATTR --> ASYNC["setTheme asynchronous - React batch update"]
        ASYNC --> RERENDER[React async commit]
        RERENDER --> DOM_OK[GSAP ticker sudah sinkron dengan DOM baru]
        DOM_OK --> SMOOTH[Tidak ada freeze]
    end

    subgraph "CHATBOT OPEN — SETELAH FIX"
        OPEN[User klik chatbot button] --> NO_OVERFLOW[Tidak ubah body overflow]
        NO_OVERFLOW --> ST_STABLE[ScrollTrigger tidak cascade]
        ST_STABLE --> ANIMATE[AnimatePresence mount motion.div]
        ANIMATE --> SMOOTH2[Tidak ada freeze]
    end
```

---

## 14. Daftar Lengkap Perubahan per File

| File | Step | Jenis Perubahan |
|------|------|-----------------|
| `app/javascript/pages/landing/index.tsx` | 1 | Tambah setTimeout refresh, hapus MutationObserver |
| `app/javascript/components/landing/Hero.tsx` | 4,5,6 | Guard buttonArrowRef, register plugin, gsap.set glow |
| `app/javascript/components/landing/Product.tsx` | 2,3,5,6 | Hapus GSAP from, toggleActions fix, register plugin, gsap.set glow |
| `app/javascript/components/landing/About.tsx` | 3,5 | toggleActions fix x4, register plugin |
| `app/javascript/components/landing/Contact.tsx` | 3,5 | toggleActions fix x3, register plugin |
| `app/javascript/context/ThemeContext.tsx` | **7 (baru)** | Hapus `flushSync` |
| `app/javascript/components/landing/Chatbot.tsx` | **8 (baru)** | Hapus useEffect body overflow |

✅ Plan updated and saved to: `plans/2026-05-15-fix-gsap-trigger-card-visibility.md`
