<p align="center"><img src="assets/logo.svg" alt="Logo Domidomi" width="320"></p>

# Domidomi

Main gaple berdua melawan Bang Jali di pos ronda. Kalau kamu jadi juara, siap-siap mengelak. Bang Jali bisa membalik meja dan menantangmu duel tinju.

![Gaple melawan Bang Jali di pos ronda](preview/meja.png)

Barang di pos ronda bisa disentuh, dari layar judul sampai saat main: kopi, lampu, lentera, kentongan, papan, tumpukan kartu, bahkan muka Bang Jali. Kalau tidak punya kartu yang cocok, menyentuh tumpukan sama dengan menekan **AMBIL KARTU**.

## Mulai bermain

Unduh dan ekstrak repositori ini, lalu buka **index.html** di browser yang mendukung WebGL. Game bisa dimainkan secara offline. Klik, ketuk, atau tekan tombol untuk mengaktifkan suara.

## Aturan meja

- Kamu lawan Bang Jali. Masing-masing mendapat tujuh kartu. Sisa 14 kartu jadi tumpukan ambil di meja.
- Balak tertinggi membuka ronde pertama. Ronde berikutnya dibuka pemenang ronde sebelumnya dengan salah satu balaknya. Kalau tidak punya, balak tertinggi yang dibagikan membuka. Kalau tidak ada balak sama sekali, kartu dengan titik terbesar yang membuka.
- Seret kartu ke penanda ujung yang cocok. Lepaskan tepat di atas titik yang cocok untuk menumpuk sebagian kartu. Kamu juga bisa mengetuk kartu lalu memilih ujung.
- Tekan **AMBIL KARTU** jika tidak bisa menyambung. Kartu diambil dari tumpukan sampai dapat yang bisa dimainkan. Lebih dari sepuluh kartu disusun dalam dua baris. Kalau tumpukan habis, tekan **PAS**. Dua kali pas berturut-turut berarti gaple.
- Ronde dimenangkan pemain yang lebih dulu kehabisan kartu. Saat gaple, titik tersisa paling sedikit menang. Kalau seri, pemegang satu kartu terkecil yang menang.
- Titik di kartu yang tersisa ditambahkan ke nilai tiap ronde. Permainan berakhir saat ada yang mencapai 30 titik, dan nilai paling kecil jadi juara.

Aturan mengikuti [Pagat](https://www.pagat.com/domino/line/gaple.html) dan [panduan gaple Indo Board Games](https://indoboardgames.com/cara-main/domino-gaple). Gaple umumnya dimainkan berempat dengan semua kartu dibagi. Versi berdua ini memakai tumpukan ambil seperti domino dua pemain. Batas 30 titik adalah penyesuaian game ini.

## Kontrol

| Aksi | Keyboard dan mouse | Layar sentuh |
| --- | --- | --- |
| Pilih kartu | Klik atau tekan 1 sampai 7 | Ketuk atau seret |
| Kembali ke menu | Klik ikon rumah dua kali | Ketuk ikon rumah dua kali |
| Buka petunjuk gaple | Klik **?** | Ketuk **?** |
| Pukul | Klik kiri atau J | PUKUL |
| Tangkis | Klik kanan atau Spasi | TANGKIS |
| Elak | A atau D, panah kiri atau kanan | ELAK |
| Suara | M atau ikon pengeras suara | Ikon pengeras suara |

Pilihan suara tersimpan di browser. Bang Jali nyeletuk dengan logat Betawi lewat balon teks saat hampir menang atau terdesak, lalu tertawa dan mengejek kalau menang. Kalau kamu kelamaan mikir atau iseng menyentuh barang terus, dia menatapmu sambil marah-marah dan menggebrak meja. Kalau tetap didiamkan, dia ketiduran sampai ngorok. Dia juga berkomentar kalau kartu di tanganmu kebanyakan. Kalau mukanya disentuh terus saat main, dia membalik meja dan duel langsung dimulai.

Kadang ada kejadian aneh di tengah permainan. Paling banyak satu tiap permainan, dan sering tidak ada sama sekali. Ada yang cuma lewat, ada yang membuat ronde diulang. Juara pun belum tentu sungguhan.

| Kucing berantem | Tamu tengah malam | Meteor | Mati lampu |
| --- | --- | --- | --- |
| ![Dua kucing berantem di atas meja sampai kartu berhamburan](preview/kucing.png) | ![Pocong berdiri di samping Bang Jali yang ketakutan](preview/pocong.png) | ![Meteor jatuh di belakang pos ronda](preview/meteor.png) | ![Pos ronda gelap gulita, cuma mata Bang Jali yang kelihatan jelas](preview/gelap.png) |

![Bang Jali ketiduran saat pemain memegang lima belas kartu dalam dua baris](preview/tidur.png)

![Bang Jali membalik meja sampai kartu dan lentera beterbangan](preview/balik-meja.png)

## Pengembangan

Jalankan `node selfcheck.js` untuk menguji aturan gaple. Game tidak memerlukan proses build. Kode 3D, fisika, font, dan lisensi masing-masing tersedia di `vendor/`. Model tangan dari WebXR Input Profiles ada di `assets/hand.js`. Efek suara dikemas dalam `assets/sounds.js` dan diputar oleh `sound.js` melalui Web Audio. Musik gambang di layar judul, keroncong di meja, dan silat saat duel disusun oleh kode di `music.js`, tanpa berkas rekaman.
