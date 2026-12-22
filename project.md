# Pixel Galaxy Defender - Proje Dokümantasyonu

Bu doküman, `Pixel Galaxy Defender` projesinin genel yapısını, kullanılan teknolojileri ve dosya hiyerarşisini açıklamak için oluşturulmuştur. Geliştirme süreçlerini yönetmek veya gelecekte oyuna yeni modüller eklemek için bir rehber niteliği taşır.

## 1. Proje Özeti
- **Proje Adı:** Pixel Galaxy Defender
- **Platform:** Web Tarayıcısı / HTML5 (iOS Safari ve Android Chrome ile PWA tam ekran uyumluluğu)
- **Teknoloji:** Harici bir oyun motoru olmadan, sadece Saf JavaScript, HTML5 Canvas, ve WebAudio API kullanılmıştır.
- **Konsept:** Retro tarzda, sonsuz dalgalar ve yükseltme (meta-progression) sistemlerine sahip uzay temalı bir *shoot 'em up* oyunu.
- **İş Modeli Konsepti:** %100 Ücretsiz. (Hiçbir oyun içi satın alım veya reklam altyapısı yoktur).

## 2. Dizin ve Dosya Yapısı

```text
i:\VS_CODE\ANTIGRAVITY\Galaksi_Savaslari\
│
├── index.html            # Oyunun çalıştırıldığı ana giriş dosyası ve DOM tabanlı UI/Menü arayüzü.
├── manifest.json         # PWA (Progressive Web App) manifest dosyası. (Mobil "Ana Ekrana Ekle" uyumluluğu).
├── process_sprites.py    # Python tabanlı arka plan temizleme betiği (rembg ile çalışır).
├── PLAN.md               # Oyunun ilk tasarım planını ve konsept yönergelerini barındırır.
├── project.md            # Şu an okuduğunuz genel proje dokümantasyonu.
│
├── assets/
│   └── sprites/          # Arka planları temizlenmiş, oyunda aktif olarak kullanılan PNG görselleri.
│
├── css/
│   └── style.css         # Oyun arayüzü, glitch efektleri ve font ayarlarını içeren stil dosyası.
│
└── js/
    ├── main.js           # Uygulamayı başlatan ve nesneleri (Game ve UI) tetikleyen ana script.
    ├── engine.js         # Canvas yönetimi, requestAnimationFrame döngüsü, FPS/DeltaTime ve parmak/fare girdi kontrolleri.
    ├── game.js           # Oyun modları (Endless, Survival, Arena), seviye atlama, çarpışma kontrolleri ve skor kayıt (localStorage) mekanikleri.
    ├── entities.js       # Player, Enemy, Boss, Bullet ve Particle gibi oyun içi sınıflar.
    ├── audio.js          # WebAudio API kullanan, dışarıdan müzik dosyası çekmek yerine sinyal sentezleyen retro ses denetleyicisi.
    └── ui.js             # Ana menü, hangar yükseltmeleri ve Game Over gibi DOM ekranlarının geçiş ve event yönetimi.
```

## 3. Temel Sistemler ve Mekanikler

### Varlıklar (Entities) ve Savaş Sistemi
- `entities.js` içindeki sınıflar bir ana `Entity` sınıfından türer.
- Mermiler çarpışma algılamasında basitleştirilmiş AABB (Eksene Hizalı Sınır Kutusu) mantığını kullanır.
- Oyuncu, kademesine (T1-T6) göre (delici, yelpaze şeklinde vb.) farklı atış tiplerine sahip olur. Üst kademelerde procedürel çizim yerini `assets/sprites` içindeki görsellere bırakır.

### Meta-İlerleme (Hangar Sistemi)
- Her oyun sonu, oyuncu skorunun belirli bir yüzdesini **Çekirdek Parçası (Core Fragment)** olarak kazanır.
- Elde edilen parçalar `localStorage` üzerinde şifresiz JSON (pixelGalaxySave) olarak saklanır.
- Hangar menüsünde bu parçalar kalıcı olarak gemi *Gücünü*, *Atış Hızını* ve *Maksimum Canını (Cephanelik)* artırmak için harcanabilir. Tüm yükseltmelerin toplamı **Savaş Gücü (Combat Power)** olarak temsil edilir.

### Oyun Modları
- **Sonsuz (Endless):** Gittikçe zorlaşan dalgalar. Her 5. dalgada bir Boss gelir. Boss sonrası oyuncu gemisinin kademesi (T1-T6 arası) artar.
- **Hayatta Kalma (Survival):** Sabit 3 dakikalık süre içinde hayatta kalma mücadelesi. Düşmanlar sürekli ve yoğun doğar.
- **Arena:** Dalgaların olmadığı, sadece art arda rastgele boss'ların geldiği mod.

### Ses Sistemi
- `audio.js` dışarıdan .mp3 veya .wav dosyası yüklemez; doğrudan tarayıcının osilatörlerini (sine, sawtooth, square) kullanarak anlık ses üretir (retro synthesizer). Bu, dosya yükünü azaltır ve internet gereksinimini minimuma indirir.

## 4. Geliştirici Notları ve İpuçları

1. **Test ve Çalıştırma:**
   - HTML, CSS veya JS dosyalarında yapılan değişikliklerin görünmesi için projeyi VS Code üzerinden `Live Server` tarzı yerel bir HTTP sunucusu ile çalıştırmak en sağlıklısıdır. `file://` protokolü üzerinden çalıştırıldığında cihazlar arası bazı `localStorage` veya Modül yükleme kısıtlamalarına takılabilir.
2. **Kayıtları Sıfırlamak:**
   - Tarayıcınızın Geliştirici Araçlarını (F12) açıp `Application` -> `Local Storage` bölümünden `pixelGalaxySave` anahtarını silerek Hangar ve skor verilerini sıfırlayabilirsiniz.
3. **Yeni Boss Ekleme:**
   - `entities.js` içerisinde `Boss` sınıfındaki `spriteName` dizisine yeni sprite dosya ismini (assets klasörüne PNG attıktan sonra) dahil etmeniz ve `doSpecialAttack()` bloğuna ilgili boss için yeni bir mermi deseni (pattern) yazmanız yeterlidir.
4. **Sprite Temizliği:**
   - Yeni bir ham görsel eklemek isterseniz onu `sprites_src` klasörüne koyup terminalde `python process_sprites.py` komutunu çalıştırmanız, saydam bir kopyasının `assets/sprites`'a yerleşmesini sağlayacaktır. (Bunun için sisteminizde `rembg` kurulu olmalıdır.)
