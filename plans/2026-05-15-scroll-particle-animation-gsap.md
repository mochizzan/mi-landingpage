# Rencana Implementasi: Animasi Partikel Scroll Berirama dengan GSAP

## 1. Ringkasan Arsitektur
Tujuan dari fitur ini adalah menciptakan elemen visual berupa partikel (titik) yang mengikuti pergerakan scroll pengguna dari atas halaman hingga footer. Partikel ini akan bergerak secara vertikal (Y-axis) mengikuti progres scroll dan bergerak secara horizontal (X-axis) secara berirama (kanan-kiri) setiap kali pengguna memasuki section baru.

### Teknologi yang Digunakan:
- **GSAP (GreenSock Animation Platform):** Library utama untuk animasi performa tinggi.
- **ScrollTrigger:** Plugin GSAP untuk menghubungkan animasi dengan posisi scroll.
- **React:** Framework UI untuk membangun komponen `ScrollParticle`.

## 2. Tanggung Jawab Komponen
### `ScrollParticle.tsx` (Komponen Baru)
Komponen ini akan bertanggung jawab untuk:
- Merender elemen partikel dengan posisi `fixed`.
- Menginisialisasi GSAP Timeline yang terikat dengan `ScrollTrigger`.
- Menghitung posisi X dan Y berdasarkan progres scroll halaman.
- Menangani pembersihan (*cleanup*) animasi saat komponen di-unmount untuk mencegah memory leak.

## 3. Alur Data & Logika Animasi

### Pergerakan Vertikal (Y-Axis)
Partikel akan diposisikan secara `fixed`. Nilai `top` atau `translateY` akan dianimasikan dari `0%` hingga `100%` dari tinggi viewport, yang dipetakan secara linear terhadap total tinggi dokumen (`document.body.scrollHeight`).

### Pergerakan Horizontal (X-Axis) - "Berirama"
Pergerakan X akan mengikuti pola berikut berdasarkan section yang terdeteksi:

| Section | Posisi X | Perilaku |
| :--- | :--- | :--- |
| **Hero** | Kanan (e.g., 80%) | Partikel berada di sisi kanan saat di section Hero. |
| **Transisi 1** | Kanan $\rightarrow$ Kiri | Bergerak halus dari kanan ke kiri saat melewati batas Hero $\rightarrow$ Product. |
| **Product** | Kiri (e.g., 20%) | Partikel berada di sisi kiri saat di section Product. |
| **Transisi 2** | Kiri $\rightarrow$ Kanan | Bergerak halus dari kiri ke kanan saat melewati batas Product $\rightarrow$ About. |
| **About** | Kanan (e.g., 80%) | Partikel berada di sisi kanan saat di section About. |
| **Transisi 3** | Kanan $\rightarrow$ Kiri | Bergerak halus dari kanan ke kiri saat melewati batas About $\rightarrow$ Contact. |
| **Contact** | Kiri (e.g., 20%) | Partikel berada di sisi kiri saat di section Contact. |

## 4. Urutan Implementasi Langkah-demi-Langkah

### Tahap 1: Persiapan Lingkungan
1. Instalasi library GSAP: `npm install gsap`.
2. Registrasi plugin `ScrollTrigger` di dalam komponen.

### Tahap 2: Pengembangan Komponen `ScrollParticle`
1. Membuat file `app/javascript/components/landing/ScrollParticle.tsx`.
2. Membuat elemen `div` dengan styling:
   - `position: fixed`
   - `width: 12px`, `height: 12px`
   - `border-radius: 50%`
   - `z-index: 100`
   - Warna yang kontras (misal: putih atau hijau glow sesuai tema).
3. Menggunakan `useLayoutEffect` untuk inisialisasi GSAP agar animasi siap sebelum browser melakukan painting.

### Tahap 3: Konfigurasi GSAP Timeline
1. Membuat timeline utama yang di-link ke `ScrollTrigger` dengan `scrub: true` (agar animasi mengikuti kecepatan scroll).
2. Menambahkan animasi `y` dari `0` ke `window.innerHeight`.
3. Menambahkan rangkaian animasi `x` menggunakan `to()` atau `fromTo()` yang dipicu oleh posisi section.
   - Menggunakan selector class atau ID dari section (`Hero`, `Product`, `About`, `Contact`).

### Tahap 4: Integrasi ke Layout
1. Mengimpor `ScrollParticle` ke dalam `app/javascript/pages/landing/index.tsx`.
2. Menempatkan komponen di dalam `ThemeProvider` namun di luar `main` agar tidak terganggu oleh layouting section.

## 5. Strategi Pengujian
- **Smoothness Test:** Memastikan tidak ada *stuttering* saat scroll cepat maupun lambat.
- **Responsiveness Test:** Memastikan posisi X (20% dan 80%) tetap terlihat bagus di layar mobile dan desktop.
- **Boundary Test:** Memastikan transisi kanan-kiri terjadi tepat di batas antar section.
- **Performance Test:** Memantau penggunaan CPU/GPU untuk memastikan animasi tidak membebani browser.

## 6. Mitigasi Risiko
- **Z-Index Conflict:** Memastikan partikel berada di atas background tetapi tidak menghalangi interaksi tombol/link (menggunakan `pointer-events: none`).
- **Dynamic Content:** Jika tinggi section berubah, `ScrollTrigger.refresh()` akan dipanggil untuk menghitung ulang posisi trigger.
- **Browser Compatibility:** GSAP memiliki dukungan browser yang sangat luas, namun akan dipastikan berjalan lancar di Chrome, Firefox, dan Safari.

✅ Plan saved to: plans/2026-05-15-scroll-particle-animation-gsap.md
