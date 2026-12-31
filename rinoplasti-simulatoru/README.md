# Açık rinoplasti simülatörü

Tarayıcıda çalışan, etkileşimli 3B açık rinoplasti simülasyonu. Kesiyi, greft hasadını, greft şekillendirmeyi, osteotomiyi ve sütürleri kullanıcı kendisi yapar; sonuç yüz üzerinde ve ölçümlerde güncellenir.

Eğitim amaçlıdır. Gerçek hasta için planlama ya da klinik karar aracı değildir; doku davranışı geometrik kurallarla yaklaşık olarak hesaplanır.

## Aşamalar

1. Analiz: üç vaka, yüz ölçümleri
2. İnsizyon ve flep: ters V transkolumellar ve marjinal insizyon, supraperikondriyal elevasyon
3. Dorsum: ULC ayrılması (önden), sonra yandan kesitte yeni dorsum çizgisi ve komponent redüksiyon (bistüriyle serbest kesi, Rubin ve tokmak, raspa)
4. Septum grefti: mukoperikondriyum elevasyonu, serbest kesi, L-strut ölçümü
5. Greft masası: serbest kesim ya da şablon (spreader, SEG, strut, shield, cap, rim, lateral krus strut, batten)
6. Osteotomi: high-low-high, low-to-low, low-to-high, intermediate, medial oblik, paramedian, superior transvers, serbest çizim; 4 mm sürekli, 2 mm perforan ya da piezo
7. Greft yerleştirme: yatak seçimi, sürükleme, sütürle tespit
8. Tip: sefalik trim, transdomal, interdomal, lateral krural, medial krural, kolumella-septal ve dom-SEG sütürleri
9. Kapama ve sonuç: önce/sonra, ölçümler, ameliyat raporu

## Çalıştırma

Derleme adımı yoktur. Klasörü bir web sunucusuyla açın:

    python3 -m http.server 8000

Sonra `http://localhost:8000` adresine gidin. three.js 0.170.0 ve clipper-lib 6.4.2 jsDelivr üzerinden yüklenir.

## Dosyalar

- `js/core.js`: matematik, 2B bölge kesme, doku gölgelendirici
- `js/anatomy.js`: vakalar, kıkırdak ve kemik geometrisi, osteotomi hatları, greft yatakları ve şablonları
- `js/instruments.js`: alet modelleri
- `js/scene.js`: ameliyathane, ışık, kamera
- `js/model.js`: durumdan 3B modele
- `js/logic.js`: destek, mobilite, ölçüm ve denetim kuralları
- `js/app.js`: alet davranışları, geri alma, kayıt
- `js/ui.js`: paneller ve kaynak listesi
- `data/face.js`: yüz ağı (`tools/build_face.py` ile üretilir)

## Lisans ve atıf

Yüz geometrisi [ICT-FaceKit](https://github.com/ICT-VGL/ICT-FaceKit) (MIT, © 2020 USC Institute for Creative Technologies) genel yüz modelinden türetilmiştir; gerçek bir kişiye ait değildir. Lisans metni: [`data/LICENSE-ICT-FaceKit.txt`](data/LICENSE-ICT-FaceKit.txt).
