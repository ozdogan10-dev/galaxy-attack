# Pixel Galaxy Defender 🚀

Galaxy Attack: Alien Shooter'dan esinlenen, **%100 ücretsiz** retro uzay shooter'ı.
Reklam yok, satın alma yok, her şey oynanarak kazanılır.

- Sonsuz seviye sistemi: her seviye 5 dalga + boss; gemi ve silahlar seviye atladıkça gerçekten güçleniyor (6 kademe: çift atıştan 5 yönlü delici yelpazeye), T3-T6 gemiler ve Seviye 5-8 boss'lar gerçek çizim sprite'larıyla görselleşiyor
- Her gemi kademesinin kendine özgü kalıcı özel saldırısı var: füze yelpazesi, odaklı lazer ışını, spiral mermi ve şarj patlaması
- **Loot drop sistemi:** düşman/boss/mini-boss öldüğünde silah pickup'ları düşer — Lazer Işını, Plazma Topu, Homing Missile, Geniş Yelpaze; toplayınca 12 saniyeliğine ana ateşin gerçekten değişir
- **Düşman çeşitliliği:** temel uzaylı/zikzak/ateş eden/zırhlı tank'a ek olarak lazer süpürücü, spiral mayın ve takipçi füze düşmanları — seviyeye göre kademeli açılır
- Her level'ın 3. dalgasında bir **mini-boss** çıkar; asıl boss'lar can yüzdesine göre fazlara ayrılır (%100/75/50/25/Öfke Modu), her fazda yeni saldırı deseni devreye girer
- Yoğun V-formasyonu düşman dalgaları + 16. seviyeden sonra periyodik "remix" dalgaları
- İlk 15 seviye elle tasarlanmış bir zorluk eğrisi izler — her seviye atlayışında sadece bir yenilik tanıtılır ve ekranda ne değiştiği gösterilir
- **HANGAR:** oynayarak kazanılan "Çekirdek Parçası" ile kalıcı Güç/Mermi Hızı/Cephanelik yükseltmeleri satın al, Savaş Gücünü artır — bu, seviye içi geçici güçlenmeye ek kalıcı bir katman
- **Survival** (süreye karşı hayatta kal) ve **Arena** (sadece boss'larla art arda savaş) modları, sonsuz mod dışında iki ekstra tek oyunculu seçenek
- Öldüğünde baştan başlamak zorunda değilsin — ulaştığın en yüksek seviyeden (checkpoint) devam edebilirsin, istersen yine de baştan başlama seçeneği de var
- Combo çarpanı (x5'e kadar)
- 1:1 parmak takibi (yüksek hassasiyet), otomatik ateş
- Retro piksel art + WebAudio arcade sesleri
- Skorlar, seviye ve Hangar yükseltmeleri cihazda saklanır, istersen GitHub Gist ile senkronlanır
- Çevrimdışı çalışır (service worker)

## Dosyalar

| Dosya | Görev |
|---|---|
| `index.html` | Oyunun tamamı (tek dosya) |
| `sw.js` | Çevrimdışı destek |
| `manifest.webmanifest` | "Ana Ekrana Ekle" ayarları |
| `icon-180.png`, `icon-512.png` | Uygulama ikonu |

## Kurulum — GitHub Pages (5 dakika)

1. [github.com](https://github.com) → hesabın yoksa ücretsiz aç.
2. Sağ üstte **+** → **New repository** → isim: `galaxy-attack` → **Public** → **Create repository**.
3. **uploading an existing file** bağlantısına tıkla → bu klasördeki 5 dosyayı sürükle-bırak → **Commit changes**.
4. Repo'da **Settings → Pages** → "Branch" altında `main` ve `/ (root)` seç → **Save**.
5. 1-2 dakika sonra adresin hazır: `https://KULLANICI_ADIN.github.io/galaxy-attack/`

## iPhone'a Ekleme

1. Yukarıdaki adresi **Safari** ile aç.
2. **Paylaş** düğmesi → **Ana Ekrana Ekle**.
3. Ana ekrandaki ikona dokun → tam ekran, uygulama gibi açılır. İnternet olmasa da çalışır.

## GitHub Skor Senkronu (isteğe bağlı)

Rekorların telefonda zaten saklanır. Bir de GitHub'da (özel Gist olarak) yedeklenmesini istersen:

1. GitHub → **Settings → Developer settings → Personal access tokens → Tokens (classic)**
2. **Generate new token (classic)** → süre: *No expiration* → yetki olarak **sadece `gist`** kutusunu işaretle.
3. Çıkan `ghp_...` kodunu kopyala.
4. Oyunun ana menüsünde **⚙** → kodu yapıştır → **KAYDET**.

Artık her oyun sonunda rekorun GitHub hesabındaki özel bir Gist'e yazılır; farklı cihazda da aynı token'ı girersen rekorun oradan gelir.

> Güvenlik: Token yalnızca telefonunda saklanır ve sadece api.github.com'a gönderilir. "Sadece gist" yetkili olduğu için hesabında başka hiçbir şeye erişemez.

## Geliştirme

Kod bağımlılıksız, saf HTML5 Canvas + JS. `index.html`'i tarayıcıda açman yeterli.
