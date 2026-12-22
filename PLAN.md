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

Tüm kod `I:\VS_CODE\ANTIGRAVITY\Galaksi_Savaslari` klasörüne kaydedilecek; her aşamada oynanabilir bir sürüm elinizde olacak.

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

# Pixel Galaxy Defender — v2 Kapsamlı Revizyon Planı

**Durum:** Bu bir plan dokümanıdır, henüz kod uygulanmadı. Oturum süreniz dolmak üzere olduğu için önce görsel kaynakları hazırladım ve tüm kapsamı buraya yazdım — bir sonraki oturumda doğrudan uygulamaya geçilebilir.

**Kararlaştırılanlar:**
- Görsel: `sprite_sheet/` klasörünüzdeki Gemini ile üretilmiş görsel kullanılacak (üretilmiş/özgün olduğu için telif sorunu yok). Yetersiz kaldığı yerlerde zenginleştirilmiş prosedürel piksel art ile tamamlanacak.
- PvP: **atlanıyor** — gerçek zamanlı PvP bir sunucu/backend gerektirir (statik GitHub Pages + ücretsiz kapsamıyla çelişir). Onun yerine tek oyunculu "Survival" ve "Arena" modları eklenecek.

---

## 1. Görsel Kaynak — Zaten Hazırlandı

`I:\VS_CODE\ANTIGRAVITY\Galaksi_Savaslari\sprite_src' dizininde **4 gemi + 4 boss** duruyor:

| Dosya | İçerik |
|---|---|
| `ship_T_green.png` | Yeşil/turkuaz gemi (referans dalga 1) |
| `ship_T_orange.png` | Turuncu/kırmızı ağır gemi (referans dalga 30) |
| `ship_T_purple.png` | Mor/pembe sivri gemi (referans dalga 35) |
| `ship_T_teal.png` | Mavi-turkuaz gemi, turuncu kanat (referans dalga 40) |
| `boss_L5_teal.png` | Turkuaz/altın mekanik kuş boss + füze yelpazesi saldırısı |
| `boss_L6_orange.png` | Turuncu ejderha-mekanik boss + odaklı lazer ışını saldırısı |
| `boss_L7_purple.png` | Mor açılı mekanik boss + dönen spiral mermi saldırısı |
| `boss_L8_bluecrystal.png` | Mavi kristal kanatlı boss + şarj topu/patlama saldırısı |

Önemli: Bu kırpmalar otomatik yapıldı, kenarlarda hâlâ üst bilgi metni/skor yazısı kalıntıları var. **İlk uygulama adımı** bu görselleri temizlemek (arka planı şeffaflandırmak, gemi/boss'u efektlerden ayırmak, gerekirse üst yazıyı kırpmak) olacak.

Kaynak dalga numaraları (25/30/35/40) tam olarak bizim "her seviye 5 dalga, 5.'si boss" yapımızla örtüşüyor — yani bu 4 tasarımı doğrudan **Seviye 5/6/7/8 boss'ları** olarak, 4 gemi görselini de **gemi kademe sistemimizin üst kademelerine** (T3-T6 gibi) haritalayabiliriz.

## 2. Yeni Gemi/Boss Eşleştirmesi

Mevcut sistemde 6 prosedürel piksel-art gemi kademesi var (T1-T6). Öneri:
- **T1-T2:** Mevcut basit prosedürel piksel gemiler kalsın (oyunun ilk dakikaları, sade/öğretici).
- **T3 → `ship_T_green.png`, T4 → orange, T5 → purple, T6 → teal**: gerçek çizim sprite'larına geçiş — oyuncu belirli bir güce ulaştığında görsel sıçrama hissedecek.
- **Boss'lar:** Seviye 5 boss = teal (füze yelpazesi), Seviye 6 = orange (lazer ışını), Seviye 7 = purple (spiral mermi), Seviye 8 = blue crystal (şarj topu). Seviye 9+ bu 4 tasarım **döngüsel olarak tekrar eder** ama palet/boyut kademeli büyütülerek (ör. seviye 13 boss = teal tasarımın büyük/parlak versiyonu) tekrar hissi azaltılır.

## 3. Yeni Silah/Saldırı Çeşitleri (görsellerden ilham)

Şu an sadece düz/yelpaze mermi var. Eklenecekler:
- **Odaklı Lazer Işını** (oyuncu T4+ütl kademesinden itibaren periyodik olarak): sabit süre boyunca sürekli hasar veren çizgi, görsel olarak parlayan sarı-turuncu ışın.
- **Spiral/Vorteks Mermi Deseni** (boss saldırısı, Seviye 7 boss'undan itibaren): dönen mor mermi zinciri, kaçınması zor ama öngörülebilir desen.
- **Şarj Topu Patlaması** (boss saldırısı, Seviye 8 boss'undan itibaren): boss önce bir enerji topu biriktirir (görsel uyarı), sonra radyal patlama.
- Mevcut yelpaze/delici mermi sistemi (v1.1) korunur, bunlara ek olarak gelir.

## 4. Yoğun Düşman Formasyonları (V-şekli dalgalar)

Ekran görüntülerindeki gibi çok satırlı **V-formasyonu** düşman dizilimleri eklenecek: şu anki rastgele/ızgara dizilim yerine, belirli dalgalarda düşmanlar V şeklinde (uçlar öne, orta geride) net satırlar halinde girecek — özellikle "temiz süpürme" hissi veren düz mermi/yelpaze silahlarla senkronize çalışacak.

## 5. Meta-İlerleme: Gemi Hangarı ve Yükseltmeler (ücretsiz, IAP yok)

Ekran görüntülerindeki "Choose your main ship and Upgrade now!" ve "Combat Power" ekranlarından ilham alan, **tamamen oynanarak kazanılan** bir sistem:

- Her koşuda kazanılan skorun bir kısmı **"Çekirdek Parçası"** adlı kalıcı bir para birimine dönüşür (koşu bitince skorun ör. %10'u eklenir).
- Ana menüde yeni bir **"HANGAR"** ekranı: kazanılan çekirdek parçalarıyla kalıcı yükseltmeler satın alınır:
  - **Güç (Power):** temel hasarı artırır (mevcut kademe sistemine ek çarpan)
  - **Mermi Seviyesi (Bullet Level):** ateş hızını artırır
  - **Cephanelik (ekstra can/kalkan başlangıcı)**
- Ekranda referans görsellerdeki gibi bir **"Combat Power"** özet istatistiği gösterilir (tüm yükseltmelerin toplamından hesaplanan tek sayı).
- Bu sistem, seviye içi geçici güçlenmeye (v1.1'deki T1-T6) **ek** bir kalıcı katman olur — ikisi çakışmaz: kalıcı yükseltmeler "temel gücünüzü", seviye kademesi "o koşudaki ek gücünüzü" belirler.

## 6. Tek Oyunculu Ekstra Modlar (PvP yerine)

- **Survival:** Sabit (örn. 3 dakika) süre boyunca hayatta kalmaya çalışılır, zorluk zamanla hızlanır, süre sonunda skor + bonus.
- **Arena:** Sadece boss'larla art arda savaşılan, normal dalgaların atlandığı bir mod — "boss rush".
- Her ikisi de mevcut GitHub Gist skor sistemine ayrı kategoriler olarak eklenir (ör. `survivalHigh`, `arenaHigh`).

## 7. Uygulama Sırası (önerilen)

1. Sprite temizliği: `sprites_src/` içindeki 8 görseli şeffaf arka planlı, efektlerden ayrılmış temiz PNG'lere dönüştür.
2. Bu sprite'ları oyuna entegre et (canvas `drawImage`, mevcut prosedürel çizimin yerine T3-T6 gemiler ve Seviye5-8 boss'lar için).
3. V-formasyon dalga dizilim sistemi.
4. Yeni saldırı türleri (lazer ışını, spiral, şarj topu) — önce boss'larda, sonra oyuncu lazer ışını.
5. Hangar/yükseltme ekranı + kalıcı çekirdek parçası ekonomisi.
6. Survival/Arena modları + Gist skor alanları.
7. Uçtan uca test (headless tarayıcı) + GitHub'a yükleme.

Bu haliyle oyun, referans görsellerdeki zenginliğin büyük kısmını (çeşitli gemi/boss tasarımları, yoğun formasyonlar, çeşitli silah efektleri, kalıcı yükseltme ekonomisi) ücretsiz/sunucusuz yapıyla karşılayacak. Gerçek PvP hâlâ kapsam dışı (kasıtlı).

