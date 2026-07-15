# Galaxy Attack — Ücretsiz Klon Projesi Planı

**Proje adı (çalışma adı):** Pixel Galaxy Defender
**Hedef cihaz:** iPhone 14 Pro Max (Safari)
**Temel ilke:** %100 ücretsiz — hiçbir uygulama içi satın alma, reklam veya ödeme yok. Orijinal oyunda ₺49,99–₺1.499,99 arası satılan her şey (kristal, battle pass, sandıklar) bu oyunda ya oynanarak kazanılır ya da hiç yoktur.

---

## 1. Oyunun Özeti

Galaxy Attack: Alien Shooter'dan esinlenen, **piksel art / retro** görünümlü, **sonsuz mod** odaklı bir uzay shooter'ı:

- Parmağınızla gemiyi sürüklersiniz, gemi otomatik ateş eder (orijinaliyle aynı kontrol hissi).
- Düşman dalgaları sonsuza kadar gelir, her dalga bir öncekinden zorlaşır.
- Belirli aralıklarla (ör. her 10. dalga) **mini-boss** çıkar.
- Oyun bitince skorunuz gösterilir; **en yüksek skor cihazınızda kalıcı olarak saklanır**.

Not: Orijinal oyunun görsellerini/seslerini kopyalamıyoruz — aynı türde ve havada, ama tamamen özgün piksel art tasarım. Böylece telif sorunu olmaz.

## 2. Teknoloji

| Konu | Karar |
|---|---|
| Motor | Saf HTML5 Canvas + JavaScript — tek dosya, kütüphane yok |
| Grafik | Kod içine gömülü piksel sprite'lar (harici dosya yok, internet gerektirmez) |
| Ses | WebAudio ile üretilen retro arcade sesleri (lazer, patlama, power-up) |
| Skor kaydı | localStorage + **GitHub Gist senkronu** (isteğe bağlı; skorlar GitHub hesabınızdaki özel bir Gist'te yedeklenir) |
| Performans | requestAnimationFrame + delta-time, nesne limitleri, önceden çizilmiş sprite'lar; **1:1 anlık parmak takibi** (yumuşatma gecikmesi yok), 120Hz uyumlu |
| Barındırma | **GitHub Pages** (kesinleşti) + service worker ile çevrimdışı destek |

## 3. Telefonunuza Nasıl Kuracaksınız? (Güvenlik derdi yok)

App Store, geliştirici hesabı, sideloading, profil yükleme — **hiçbiri gerekmez.** İki seçenek:

**Seçenek A — GitHub Pages (önerilen):**
1. Oyun tek bir `index.html` dosyası olarak GitHub'a yüklenir (ücretsiz).
2. Size `https://kullaniciadi.github.io/galaxy-attack` gibi bir adres verir.
3. iPhone'da Safari ile açıp **Paylaş → Ana Ekrana Ekle** dersiniz.
4. Artık ana ekranınızda ikonu olan, tam ekran açılan bir "uygulama" gibi çalışır.

**Seçenek B — Dosyayı doğrudan açma:**
`index.html` dosyasını AirDrop/iCloud ile telefona atıp Dosyalar uygulamasından açarsınız. Kurulumsuz çalışır; tek eksiği tam ekran/ikon deneyimi olmamasıdır.

Her iki yol da Apple'ın güvenlik modeline tamamen uygundur — Safari'de çalışan sıradan bir web sayfasıdır, cihazınıza hiçbir şey "yüklenmez".

## 4. Oyun Tasarımı Detayları

### Kontroller
- Ekranın herhangi bir yerinden sürükleyin → gemi parmağınızın biraz üstünde hareket eder (parmak gemiyi kapatmaz).
- Ateş otomatiktir.
- Sağ üstte duraklat (⏸) düğmesi.

### Sonsuz Mod — Zorluk Eğrisi
- Dalga numarası arttıkça: düşman sayısı ↑, düşman hızı ↑, düşman mermileri ↑.
- Düşman tipleri kademeli açılır:
  - **Dalga 1+:** Temel uzaylı (düz iner)
  - **Dalga 3+:** Zikzak uzaylı
  - **Dalga 5+:** Ateş eden uzaylı
  - **Dalga 8+:** Zırhlı tank uzaylı (çok vuruş ister)
  - **Her 10. dalga:** Mini-boss (can barlı, saldırı desenleri olan)

### Skor Sistemi
- Her düşman tipi farklı puan verir; boss'lar büyük bonus.
- Üst üste ölmeden düşman avlama → **combo çarpanı** (x2, x3...).
- Oyun sonu ekranı: skor, ulaşılan dalga, en yüksek skor karşılaştırması.

### Görsel Stil (Piksel Art / Retro)
- Koyu uzay arka planı + kayan piksel yıldız katmanları (parallax).
- 8-bit havasında parlak renkli gemiler, patlama animasyonları, parçacık efektleri.
- Retro arcade fontu, hafif ekran sarsıntısı (screen shake) ile "arcade hissi".

### Bilerek Kapsam Dışı (ilk sürüm)
- Kampanya/seviye sistemi, PvP, gemi yükseltme mağazası, power-up'lar → istenirse sonraki sürümlerde eklenir. Mimari buna hazır kurulacak.

## 5. Geliştirme Aşamaları

| Aşama | İçerik | Çıktı |
|---|---|---|
| 1 | Çekirdek döngü: gemi, dokunmatik kontrol, ateş, temel düşman, çarpışma | Oynanabilir prototip |
| 2 | Sonsuz dalga sistemi, 4 düşman tipi, mini-boss, zorluk eğrisi | Asıl oyun |
| 3 | "Juice": patlamalar, parçacıklar, ekran sarsıntısı, retro sesler | His/keyif |
| 4 | Skor + combo, oyun sonu ekranı, en yüksek skor kaydı, başlangıç menüsü | Tam oyun |
| 5 | iPhone testi: safe-area, dokunma hassasiyeti, performans, Ana Ekrana Ekle desteği | Telefona kurulum |

Tüm kod `I:\VS_CODE\CLAUDE\Galaxy_Attack` klasörünüze kaydedilecek; her aşamada oynanabilir bir sürüm elinizde olacak.

## 6. Riskler / Notlar

- **localStorage:** Safari, siteyi 7 gün hiç açmazsanız verileri silebilir. Ana Ekrana eklenmiş uygulamalarda bu sorun pratikte yaşanmaz; yine de skor kaybına karşı basit bir "skoru dışa aktar" seçeneği eklenebilir.
- **Telif:** İsim, logo, sprite ve sesler tamamen özgün olacak; "Galaxy Attack" adı yalnızca ilham kaynağı olarak anılır.
- **PvP yok:** Gerçek çok oyunculu mod sunucu gerektirir ve ücretsiz/güvenli kapsamın dışındadır; skor rekabeti tek cihazda en-yüksek-skor üzerinden yürür.
