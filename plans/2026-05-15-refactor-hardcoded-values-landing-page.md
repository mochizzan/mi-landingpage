# Rencana Refaktor Nilai Hardcoded pada Landing Page

## 1. Ringkasan Arsitektur
Tujuan dari refaktor ini adalah untuk menghilangkan nilai-nilai yang ditulis langsung (*hardcoded*) di dalam kode sumber, terutama data bisnis dan konfigurasi lingkungan. Hal ini dilakukan untuk meningkatkan fleksibilitas, memudahkan pemeliharaan, dan meningkatkan keamanan aplikasi.

### Perubahan Utama:
- **Konfigurasi Host:** Memindahkan definisi host dari `config/routes.rb` ke Environment Variable.
- **Konten Landing Page:** Memindahkan semua teks, daftar produk, dan informasi kontak dari komponen React ke dalam satu file konfigurasi JSON terpusat.

---

## 2. Detail Implementasi

### A. Konfigurasi Host (`config/routes.rb`)
Saat ini, redirect host menggunakan nilai statis `"127.0.0.1"` dan `"localhost"`. Ini akan diubah menjadi dinamis.

**Perubahan:**
- Menggunakan `ENV.fetch('APP_HOST', 'localhost')` untuk menentukan host.
- Memastikan redirect bekerja secara dinamis baik di lingkungan development maupun production.

### B. Sentralisasi Konten (`landing_content.json`)
Akan dibuat file baru di `app/javascript/config/landing_content.json` yang akan menjadi *single source of truth* untuk seluruh konten landing page.

**Struktur Data JSON:**
```json
{
  "navLinks": [
    { "id": "home", "label": "Home", "number": "01" },
    { "id": "product", "label": "Product", "number": "02" },
    { "id": "about", "label": "About", "number": "03" },
    { "id": "contact", "label": "Contact", "number": "04" }
  ],
  "products": [
    {
      "id": 1,
      "title": "Website Development",
      "description": "...",
      "category": "web-app",
      "tags": ["JavaScript", "Ruby", "Golang", "React", "Next.js", "Bootstrap", "Tailwind"],
      "badge": null
    },
    ...
  ],
  "contactOptions": [
    {
      "id": "whatsapp",
      "label": "WhatsApp",
      "handle": "+62-881-0100-04328",
      "href": "https://wa.me/62881010004328",
      "color": "text-green-400",
      "bgColor": "bg-green-500/10 border-green-500/20 hover:border-green-500/30 hover:bg-green-500/15"
    },
    ...
  ],
  "socialLinks": [
    {
      "label": "Instagram",
      "href": "https://instagram.com/moch.izzan",
      "handle": "@moch.izzan"
    },
    ...
  ],
  "services": [
    { "label": "Website" },
    { "label": "Mobile App" },
    ...
  ]
}
```

### C. Refaktor Komponen React
Komponen-komponen berikut akan diubah untuk mengimpor data dari `landing_content.json`:

1.  **`Navbar.tsx`**: Mengganti array `navLinks` statis dengan data dari JSON.
2.  **`Product.tsx`**: 
    - Mengganti array `products` statis.
    - Mengganti array `contactOptions` statis.
    - Menyesuaikan logika rendering badge dan tag berdasarkan data JSON.
3.  **`Contact.tsx`**:
    - Mengganti array `socialLinks` statis.
    - Mengganti array `services` statis.

---

## 3. Urutan Eksekusi (Step-by-Step)

1.  **Tahap 1: Konfigurasi Environment**
    - Modifikasi `config/routes.rb` untuk menggunakan `ENV['APP_HOST']`.
    - (Opsional) Menambahkan `APP_HOST=localhost` ke file `.env`.

2.  **Tahap 2: Pembuatan Data Store**
    - Membuat direktori `app/javascript/config/` jika belum ada.
    - Membuat file `landing_content.json` dan mengisi seluruh data yang sebelumnya *hardcoded*.

3.  **Tahap 3: Integrasi Komponen**
    - Refaktor `Navbar.tsx` $\rightarrow$ Import JSON $\rightarrow$ Map data.
    - Refaktor `Product.tsx` $\rightarrow$ Import JSON $\rightarrow$ Map data.
    - Refaktor `Contact.tsx` $\rightarrow$ Import JSON $\rightarrow$ Map data.

4.  **Tahap 4: Verifikasi & Testing**
    - Menjalankan server dan memastikan tidak ada error import.
    - Memastikan semua teks, link, dan tag muncul dengan benar.
    - Menguji perubahan data di JSON dan memastikan UI terupdate secara otomatis.

---

## 4. Strategi Mitigasi Risiko
- **Risiko:** Kesalahan penulisan key di JSON menyebabkan UI crash.
- **Mitigasi:** Menggunakan TypeScript interface untuk mendefinisikan tipe data dari JSON sehingga mendapatkan *type-checking* saat pengembangan.
- **Risiko:** Redirect di `routes.rb` gagal di production.
- **Mitigasi:** Memberikan nilai default (`'localhost'`) pada `ENV.fetch` agar aplikasi tetap berjalan meskipun variable environment belum diset.

✅ Plan saved to: plans/2026-05-15-refactor-hardcoded-values-landing-page.md
