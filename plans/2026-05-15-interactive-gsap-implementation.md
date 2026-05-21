# Rencana Implementasi Animasi Interaktif GSAP - MI Production

## 1. Ringkasan Arsitektur
Tujuan dari update ini adalah mengubah pengalaman pengguna dari animasi statis (trigger-based) menjadi pengalaman yang dinamis dan terikat dengan scroll (scroll-driven). Kita akan mengintegrasikan GSAP sebagai engine utama animasi dan Lenis untuk smooth scrolling guna memastikan transisi yang fluid.

### Stack Teknologi
- **Animation Engine**: GSAP (GreenSock Animation Platform)
- **Scroll Plugin**: GSAP ScrollTrigger
- **Smooth Scroll**: Lenis
- **React Integration**: `@gsap/react` (useGSAP hook)

## 2. Tanggung Jawab Komponen

### `LandingPage (index.tsx)`
- Inisialisasi global smooth scrolling menggunakan Lenis.
- Mengelola wrapper utama untuk memastikan koordinasi antara Lenis dan ScrollTrigger.

### `Hero.tsx`
- **Entrance**: Mengganti Framer Motion dengan GSAP Timeline untuk reveal teks yang lebih organik.
- **Parallax**: Menambahkan pergerakan halus pada elemen glow latar belakang yang bereaksi terhadap scroll.

### `Product.tsx`
- **Staggered Reveal**: Menggunakan `ScrollTrigger` untuk memunculkan kartu produk secara berurutan (staggered) saat masuk viewport.
- **Scroll-linked Scaling**: Membuat kartu produk sedikit membesar/mengecil secara dinamis berdasarkan posisi scroll.

### `About.tsx`
- **Dynamic Stats**: Mengintegrasikan `ScrollTrigger` dengan animasi count-up yang sudah ada.
- **Parallax Cards**: Menambahkan efek pergeseran posisi (Y-axis) yang berbeda untuk setiap kartu statistik saat di-scroll.

### `Contact.tsx`
- **Entrance**: Implementasi reveal section yang lebih halus menggunakan GSAP.

### `ScrollParticle.tsx`
- **Interaktivitas**: Mengupdate logika partikel agar kecepatannya bereaksi terhadap kecepatan scroll pengguna.

## 3. Alur Data & State
Animasi akan bersifat deklaratif menggunakan `useGSAP` hook. State utama yang dikelola adalah posisi scroll yang disediakan oleh `ScrollTrigger`, yang kemudian dipetakan ke properti CSS (transform, opacity, scale) melalui GSAP.

## 4. Urutan Implementasi Step-by-Step

### Tahap 1: Fondasi & Smooth Scrolling
1. Instalasi dependensi: `gsap`, `@gsap/react`, dan `lenis`.
2. Implementasi `Lenis` di `LandingPage` untuk memberikan efek smooth scroll.
3. Konfigurasi `ScrollTrigger.scrollerProxy` jika diperlukan agar Lenis dan GSAP sinkron.

### Tahap 2: Refactor Hero Section
1. Hapus dependensi `framer-motion` pada bagian entrance `Hero.tsx`.
2. Buat GSAP Timeline untuk animasi teks (split-text effect).
3. Tambahkan `ScrollTrigger` pada elemen glow untuk efek parallax sederhana.

### Tahap 3: Refactor Product Section
1. Implementasi `gsap.from()` dengan `stagger` untuk grid produk.
2. Tambahkan `ScrollTrigger` dengan properti `scrub: true` untuk efek scaling kartu produk saat di-scroll.

### Tahap 4: Refactor About Section
1. Sinkronisasi animasi count-up dengan `ScrollTrigger`.
2. Implementasi parallax offset pada `StatCard` agar memberikan kedalaman visual.

### Tahap 5: Refactor Contact Section
1. Implementasi entrance animation yang konsisten dengan section lainnya.

### Tahap 6: Optimasi ScrollParticle
1. Update `ScrollParticle.tsx` untuk membaca kecepatan scroll dan menyesuaikan kecepatan partikel.

### Tahap 7: Final Polish & Performance
1. Penambahan `will-change: transform` pada elemen yang dianimasikan untuk optimasi GPU.
2. Testing responsivitas pada berbagai ukuran layar.

## 5. Strategi Pengujian
- **Visual Regression**: Memastikan tidak ada layout shift saat animasi berjalan.
- **Performance Profiling**: Menggunakan Chrome DevTools (Performance tab) untuk memastikan tidak ada frame drop (menjaga 60fps).
- **Cross-browser Testing**: Verifikasi perilaku `ScrollTrigger` di Chrome, Firefox, dan Safari.

## 6. Mitigasi Risiko
- **Performance Issue**: Jika animasi terasa berat, kurangi jumlah elemen yang menggunakan `scrub: true` atau gunakan `gsap.quickTo()`.
- **Layout Shift**: Gunakan `opacity: 0` atau `visibility: hidden` pada CSS awal untuk mencegah "flash of unstyled content" (FOUC) sebelum GSAP terinisialisasi.
- **Conflict with Framer Motion**: Lakukan migrasi secara bertahap per komponen untuk memastikan tidak ada konflik antara dua library animasi.
