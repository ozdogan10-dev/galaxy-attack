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

### Sonsuz Seviye Sistemi — v1.1 (kullanıcı geri bildirimiyle eklendi)
- Her **seviye 5 dalgadan** oluşur; 5. dalga her zaman o seviyenin **boss'udur**.
- Düşman tipleri kademeli açılır (dalga sayacı seviyeler arasında kümülatif sayılır):
  - **1+:** Temel uzaylı (düz iner)
  - **3+:** Zikzak uzaylı
  - **7+:** Ateş eden uzaylı / ateş eden temel uzaylı
  - **8+:** Zırhlı tank uzaylı (çok vuruş ister)
- **Gemi de düşmanla birlikte güçlenir** — 6 kademeli gemi/silah sistemi:
  - Her seviye atlayışında gemi görsel olarak değişir (renk + boyut büyür) ve silahı güçlenir: T1 çift atış → T2 üçlü → T3 üçlü+delici mermi → T4 dörtlü yelpaze+hasar artışı → T5 dörtlü+çifte delici → T6 beşli MAX yelpaze. Seviye 6'dan sonra sadece ateş hızı yavaşça artmaya devam eder (görsel/güç tavanı T6'da sabitlenir).
- **Checkpoint / devam sistemi:** Ulaşılan en yüksek seviye cihazda (ve istenirse GitHub Gist'te) saklanır. Öldüğünde ana menüde iki seçenek çıkar: "Seviye N'den devam et" (o seviyenin başından, o seviyeye uygun gemiyle) veya "Baştan başla (Seviye 1)". Skor her koşuda sıfırdan başlar.

### Skor Sistemi
- Her düşman tipi farklı puan verir; boss'lar seviyeyle orantılı büyük bonus verir.
- Üst üste ölmeden düşman avlama → **combo çarpanı** (x2, x3...).
- Oyun sonu ekranı: skor, ulaşılan seviye/dalga, en yüksek skor karşılaştırması.

### Görsel Stil (Piksel Art / Retro)
- Koyu uzay arka planı + kayan piksel yıldız katmanları (parallax).
- 8-bit havasında parlak renkli gemiler, patlama animasyonları, parçacık efektleri.
- Retro arcade fontu, hafif ekran sarsıntısı (screen shake) ile "arcade hissi".

### Bilerek Kapsam Dışı (hâlâ)
- Gerçek zamanlı PvP, item/loot sandığı sistemi, kozmetik mağaza → istenirse sonraki sürümlerde eklenir.

## 5. Geliştirme Aşamaları

| Aşama | İçerik | Çıktı |
|---|---|---|
| 1 | Çekirdek döngü: gemi, dokunmatik kontrol, ateş, temel düşman, çarpışma | Oynanabilir prototip |
| 2 | Sonsuz dalga sistemi, 4 düşman tipi, mini-boss, zorluk eğrisi | Asıl oyun |
| 3 | "Juice": patlamalar, parçacıklar, ekran sarsıntısı, retro sesler | His/keyif |
| 4 | Skor + combo, oyun sonu ekranı, en yüksek skor kaydı, başlangıç menüsü | Tam oyun |
| 5 | iPhone testi: safe-area, dokunma hassasiyeti, performans, Ana Ekrana Ekle desteği | Telefona kurulum |

Tüm kod `I:\VS_CODE\CLAUDE\Galaxy_Attack` klasörünüze kaydedilecek; her aşamada oynanabilir bir sürüm elinizde olacak.

### v2 — Kapsamlı Zenginleştirme (kullanıcının ekran görüntüleri + PLAN_v2.md ile eklendi)
- **Gerçek çizim sprite'ları:** T3-T6 gemiler ve Seviye 5-8 boss'lar artık kullanıcının kendi ürettiği (Gemini AI, telif sorunsuz) görsellerden; T1-T2 gemiler ve Seviye 1-4 boss'lar hâlâ prosedürel piksel art.
- **Gemi özel saldırıları:** T3=füze yelpazesi, T4=odaklı lazer ışını, T5=spiral mermi deseni, T6=şarj topu patlaması — periyodik olarak devreye giren, temel silaha ek katman.
- **V-formasyon dalgalar:** çift numaralı dalgalarda düşmanlar V şeklinde diziliyor, tek numaralılarda düz ızgara.
- **Hangar (kalıcı yükseltme ekonomisi):** her koşu sonunda skorun %8'i "Çekirdek Parçası"na dönüşüyor; ana menüden Hangar'a girip Güç/Mermi Hızı/Cephanelik'i kalıcı olarak yükseltebilirsin (10/10/5 kademe). "Savaş Gücü" tek sayıda özetleniyor.
- **Survival modu:** 3 dakika süreyle hayatta kalmaya çalışırsın, zorluk zamanla artar, süre dolunca "hayatta kaldın" ekranı.
- **Arena modu:** sadece boss'larla art arda savaşılır (boss rush), normal dalgalar atlanır.
- Survival ve Arena'nın kendi ayrı rekorları var (`survivalHigh`, `arenaHigh`), sonsuz moddan bağımsız.
- Gameover ekranındaki "TEKRAR OYNA" artık moda duyarlı: sonsuz modda checkpoint'ten devam eder, Survival/Arena'da o modda Seviye 1'den taze başlar.
- PvP kasıtlı olarak eklenmedi (statik GitHub Pages + ücretsiz kapsamıyla çelişir); onun yerine bu iki tek oyunculu mod tercih edildi.

### v3 — Silah Çeşitliliği, Loot Drop, Boss Fazları, Zorluk Eğrisi (kullanıcının SHMUP mekaniği özeti + PLAN_v3.md ile eklendi)
- **Loot drop sistemi:** düşman/boss/mini-boss öldüğünde tipine göre bir olasılıkla (boss/mini-boss'ta garanti) silah pickup'ı düşer; oyuncu toplayınca 12 saniyeliğine aktif olur.
- **Geçici silah modları:** LAZER (sürekli ışın), PLAZMA TOPU (yavaş+delici+splash), HOMING MISSILE (en yakın hedefi takip eder), GENİŞ YELPAZE (5 mermi geniş açı) — kademeye bağlı kalıcı özel saldırılara (v2) ek bir katman, herkes kullanabilir.
- **Yeni düşman tipleri:** `sweeper` (açısı sallanan lazer süpürme ışını), `spiralmine` (dönerek spiral mermi yağdırır), `seeker` (homing mermi ateşler) — seviyeye göre kademeli açılır (6+/9+/12+).
- **Mini-boss:** her level'ın 3. dalgasında (Seviye 3'ten itibaren) çıkar, ölünce garanti pickup düşürür.
- **Boss faz sistemi:** can yüzdesine göre 4 faz + Öfke Modu; her fazda mermi hızı/deseni değişir, faz geçişinde ekran sarsıntısı + uyarı metni.
- **Zorluk eğrisi:** ilk 15 seviye için elle tasarlanmış içerik takvimi (her seviyede sadece bir yenilik: Seviye 2 zikzak, Seviye 6 lazer süpürücü, Seviye 9 spiral mayın, Seviye 12 takipçi füze, vb.), seviye atlarken "YENİ: X" bildirimi; Seviye 16'dan sonra periyodik "remix" dalgaları.
- Bu turda kasıtlı olarak eklenmedi: Shield/Bomb/Freeze/Drone gibi utility pickup'lar (sonraki revizyona bırakıldı), dual currency/Energy/Battle Pass/PvP/Clan (ücretsiz kapsamla çelişir, hiç eklenmeyecek).

## 6. Riskler / Notlar

- **localStorage:** Safari, siteyi 7 gün hiç açmazsanız verileri silebilir. Ana Ekrana eklenmiş uygulamalarda bu sorun pratikte yaşanmaz; yine de skor kaybına karşı basit bir "skoru dışa aktar" seçeneği eklenebilir.
- **Telif:** İsim, logo, sprite ve sesler tamamen özgün olacak; "Galaxy Attack" adı yalnızca ilham kaynağı olarak anılır.
- **PvP yok:** Gerçek çok oyunculu mod sunucu gerektirir ve ücretsiz/güvenli kapsamın dışındadır; skor rekabeti tek cihazda en-yüksek-skor üzerinden yürür.
