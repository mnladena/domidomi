# Gaple • Pos Ronda

Main gaple berdua melawan Bang Jali di pos ronda. Kalau kamu menang, siap-siap mengelak. Bang Jali bisa membalik meja dan menantangmu duel tinju.

![Gaple melawan Bang Jali di pos ronda](preview/meja.png)

## Mulai bermain

Unduh dan ekstrak repositori ini, lalu buka **index.html** di browser yang mendukung WebGL. Game bisa dimainkan secara offline. Klik, ketuk, atau tekan tombol untuk mengaktifkan suara.

## Aturan meja

- Masing-masing pemain mendapat tujuh kartu. Sisa kartu disisihkan.
- Pemegang balak tertinggi membuka permainan. Jika tidak ada balak, kartu dengan jumlah titik terbesar menjadi pembuka.
- Seret kartu ke penanda ujung yang cocok. Lepaskan tepat di atas titik yang cocok untuk menumpuk sebagian kartu. Kamu juga bisa mengetuk kartu lalu memilih ujung.
- Tekan **PAS** jika tidak bisa menyambung. Dua kali pas berturut-turut berarti gaple.
- Pemain yang lebih dulu kehabisan kartu menang. Jika gaple, jumlah titik tersisa yang lebih kecil menang. Jika seri, kartu dibagi ulang.

## Kontrol

| Aksi | Keyboard dan mouse | Layar sentuh |
| --- | --- | --- |
| Pilih kartu | Klik atau tekan 1 sampai 7 | Ketuk atau seret |
| Buka petunjuk gaple | Klik **?** | Ketuk **?** |
| Pukul | Klik kiri atau J | PUKUL |
| Tangkis | Klik kanan atau Spasi | TANGKIS |
| Elak | A atau D, panah kiri atau kanan | ELAK |
| Suara | M atau ikon pengeras suara | Ikon pengeras suara |

Pilihan suara tersimpan di browser. Saat Bang Jali menang, ejekannya juga muncul sebagai teks.

## Pengembangan

Jalankan `node selfcheck.js` untuk menguji aturan gaple. Game tidak memerlukan proses build. Kode 3D, fisika, font, dan lisensi masing-masing tersedia di `vendor/`. Efek suara dikemas dalam `assets/sounds.js` dan diputar oleh `sound.js` melalui Web Audio.
