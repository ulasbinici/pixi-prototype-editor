# Teknoloji kararları

İlk web prototipi Svelte 5, TypeScript 5.9, Vite, PixiJS 8, GSAP ve fflate ile çalışıyor. Tarayıcı testleri Playwright ile yapılıyor.

## v0.7.2 · npm workspaces

- `@orbit/core` sahne şeması, dosya yolları, atlas ve ses bölgesi çözümleme, serileştirme ve zaman hesaplarını içerir. Tarayıcı veya PixiJS yüklemeden Node içinde test edilir. İleride VS Code eklentisi aynı doğrulamayı kullanabilir.
- `@orbit/runtime` core kullanır. PixiJS nesnelerini, Spine kaynaklarını ve sesleri yönetir. `loadProjectScene(url, index?)` sadece seçilen sahnenin kaynaklarını yükler. Script çalıştırma Studio’da kalır.
- `@orbit/studio` iki paketi kullanır. Dosya seçme ve yazma, ZIP sıkıştırma, editör geçmişi, Inspector ve Monaco burada kalır. Slot framework’ü bu üç paketin bağımlılıklarına eklenmedi.
- Runtime derlemesi core kodunu içerir. PixiJS, Spine, GSAP ve Pixi Sound hedef uygulamadan gelir. Ortak PixiJS örneği kullanmak için runtime, PixiJS’i peer dependency olarak bildirir.

## Karar · Animasyon motoru

GSAP kullanacağız. Svelte paneli klipleri düzenler. Her klip hedef nesnenin kimliğini, başlangıç saniyesini, süreyi, ease adını ve hedef değerleri saklar. Oynatıcı sahnenin başlangıç değerlerinden bir gsap.timeline() oluşturur. Klipler timeline.to() ile belirtilen saniyeye yerleştirilir. JSON içinde çalıştırılabilir kod veya GSAP nesnesi tutulmaz.

İlk sürümde aynı nesnenin farklı özellikleri eşzamanlı değişebilir. Aynı özelliğe yazan iki klip çakışırsa editör kullanıcıyı uyarır ve çakışmayı kaydetmez. Düzenleme sonrası zaman çizelgesi yeniden kurulur ve imleç aynı saniyeye döner.

## İlk sürüm için öneriler

| Alan | Tercih | Gerekçe |
| --- | --- | --- |
| Arayüz | Svelte 5, TypeScript strict, Vite | Paneller ve form alanları Svelte’te, sahne etkileşimleri PixiJS tarafında kalır. |
| Çizim | PixiJS 8, başlangıçta WebGL | Edit ve Play aynı çizim kodunu kullanır. |
| Proje | Sürümlü JSON ve yerel asset dosyaları | Dosyaları başka makinede açabilmek için göreli yollar ve sabit kimlikler kullanılır. |
| Test | Vitest ve Playwright | Kayıt, geri alma ve hareket hesaplarını ayrı, dosya içe aktarma ve Play akışını tarayıcıda sınarız. |

## Veri akışı

- Sahne belgesi nesneleri, dönüşümleri ve asset referanslarını tutar. Pixi nesneleri belge üzerinden üretilir. Bir görseli on kez kullanmak için tek asset kaydı yeterlidir.
- Seçim, yakınlaştırma ve aktif araç editör durumunda kalır. Play ayrı bir çalışma kopyası kullanır. Stop bu kopyayı bırakır.
- Inspector ve tuval aynı değişiklik komutlarını kullanır. Bir sürükleme tek geri alma adımıdır.
- Nesne türü eklerken varsayılan verisini, çizimini ve Inspector alanlarını birlikte tanımlarız. İlk aşamada harici eklenti sistemi kurmayız.
- Hiyerarşi için parent, çizim katmanı için layer saklanır. [PixiJS Render Layers](https://pixijs.com/8.x/guides/concepts/render-layers) bağlantıları sahne yeniden kurulurken tekrar uygulanır.

## Modül adayları

- Spine için [spine-pixi-v8](https://esotericsoftware.com/spine-pixi). Spine 4.2.43 örnekleri için @esotericsoftware/spine-pixi-v8 4.2.121 sabitlendi. Pixi ticker yerine sahne saati kullanılıyor.
- Ses için @pixi/sound 6.2.0 kullanılıyor. Sesler ortak Web Audio saatinde AudioBufferSourceNode ile zamanlanır ve GainNode üzerinden Pixi ses çıkışına bağlanır. Efektler için pixi-filters değerlendirilecek.
- Motion Path için eğri verisi, zamanlama ve çizim aracı ayrı tutulacak. Aynı yolu farklı sürelerle oynatabilmeliyiz.
- Particle için ilk aday mevcut rb/particle kaynakları. Önce aşağıdaki küçük entegrasyon denemesini yapalım.
- 3D için önce somut bir kullanım örneği seçelim. Perspektif, kamera derinliği veya gerçek model ihtiyacına göre karar verelim.

## v0.7 · TypeScript

- Monaco Editor 0.52.2 ihtiyaç olduğunda yüklenir. Monaco’nun TypeScript worker’ı otomatik tamamlama, tanı ve CommonJS çıktısı sağlar. Inspector alanları aynı worker’da TypeScript sözdizimi ağacından okunur. `@property` dekoratörü String, Number, Boolean, Spine ve AudioClip alanlarını destekler. Varsayılan değer gösterimi için basit sabitler kullan.
- Script dosyası ortak davranışı ve Inspector alanlarını tanımlar. Component örneği script kimliğini, ayarları ve referansları saklar. Prefab bir nesne ağacını ve bu bağları paketler.
- Run modunda yaşam döngüsü, klavye ve işaretçi olayları worker’a gönderilir. Editör yalnızca konum, dönüş, alpha, Spine animasyonu, ses ve günlük komutlarını işler.
- ZIP açılırken kullanıcı kodu çalıştırılmaz. İlk Run kullanıcı onayı ister. Kod ayrı kökenli sandbox iframe içindeki Worker’da çalışır. CSP ağ bağlantılarını sınırlar. Yanıt süresi aşılırsa çalışma durdurulur. Bu ortam bellek kotası sağlamaz. Yalnızca güvenilir script’ler kullanılmalıdır.
- Script ve prefab tanımlarını proje düzeyinde, örnek ayarlarını sahnede tut. JSON dışa aktarımında bağımlılıkları kimlikle belirt. Eksik script ve kaynakları görünür kıl. Mevcut tek sahne yükleyicisinin bu davranışları çalıştırması için ayrıca runtime desteği gerekir.

## Yerel proje klasörleri

File System Access API desteklendiğinde klasör tanıtıcısı yalnızca açık oturumda tutulur. Klasör ve ZIP aynı sahne serileştirme kodunu kullanır. Klasörde ilk sahne kökte kalır, aktif sahne project.json içinde ayrıca kaydedilir. Değişmeyen dosyalar yeniden yazılmaz. Tarayıcı klasöre yazamıyorsa webkitdirectory ile dosyaları içe aktarır ve ZIP olarak kaydeder.

## Particle kaynak incelemesi

İncelenen klasör bağımsız bir package.json içermiyor. Kaynaklar pixi.js ve @esotericsoftware/spine-pixi-v8 kullanıyor. Projeye eklemeden önce bağımlılık sürümlerini ve paketleme yöntemini netleştirelim.

- İlk denemede Sprite emitter hareket eden bir nesneyi izlesin. Önce GSAP konumu güncellesin, ardından updateOwnerPos ve update(deltaSeconds) çağrılsın. autoUpdate kapalı olsun. Pause sırasında simülasyon dursun, Stop sırasında emitter temizlenip yeniden oluşturulsun.
- behaviors/editor girişini editör tarafında yükleyip editorConfig.props üzerinden alan üretelim. Alpha için sayı ve zaman içinde değişen değer listesi tanımlı. Spine davranışları için aynı kapsamı ayrıca kontrol edelim.
- Math.random() kullanımı nedeniyle başa dönüp tekrar oynatmak aynı dağılımı garanti etmez. İlk aşamada elle zaman seçerken parçacıkları temizleyelim. Birebir geri sarma gerekirse sabit zaman adımı ve seed destekli rastgele sayı üretimi deneyelim.
- PathMovement metin ifadelerinden fonksiyon üretiyor. İçe aktarılan projelerde bu özelliği açmayalım. Hareket yollarını sayısal noktalarla saklayalım.

## Karar · Web ve JSON dışa aktarma

İlk sürüm tarayıcıda çalışacak. Dışa aktarılan JSON başka PixiJS projelerinde kullanılabilecek.

### Önerilen dosya düzeni

- Kaydet ve dışa aktar aynı sürümlü scene.json biçimini kullansın. Dosyada format sürümü, sahne boyutları, asset listesi, nesneler ve GSAP klipleri yer alsın.
- Görselleri assets/ altında tutalım. Yolları scene.json konumuna göre çözelim. Geçici tarayıcı adreslerini ve bilgisayara özgü dosya yollarını kaydetmeyelim.
- İlk aktarımda JSON ve kullanılan dosyalar birlikte ZIP olarak indirilebilsin. Görseller hedef projede aynı yollarda duruyorsa sonraki değişiklikler için yalnızca JSON yeterli olsun.
- Editördeki Play ve harici PixiJS projesi aynı oynatıcıyı kullansın. Oynatıcı sahneyi bir PixiJS Container olarak sunsun. Böylece oyun sahneyi kendi hiyerarşisine ekleyebilir. Oynatıcı Svelte bileşenlerine bağımlı olmasın.

## Studio ve ortak paketler

Studio, Svelte 5 context ile her editör örneğine ayrı bir oturum sağlar. Paylaşılan görsel bileşenler `@orbit/editor-ui` içinde yer alır. Core, Runtime ve Studio arasındaki bağımlılıklar [mimari rehberde](architecture.md) açıklanmıştır.

## v0.7.5 · Component SDK

`@orbit/sdk` kayıt ve şema işlemlerini yönetir. Monaco TypeScript worker, proje kodunu çalıştırmadan statik alanları çıkarır. Run sırasında onaylanan scriptler izole bir worker içinde çalışır. Bağımsız oynatıcı script yüklemez. [SDK rehberi](packages/sdk/README.md) desteklenen API’yi açıklar.

## Tilemap drawing · v0.10.0–3

A tilemap references an existing scene asset. Its row-major cells store atlas names or zero-based slice indices as strings, with null for empty cells. Studio tracks grid visibility and selection separately. Runtime uses native PixiJS containers and sprites and shares each frame texture within a map. Evaluate an optional tile renderer after profiling dense levels.

Tilemap cells store width in `size` and an optional `height` in pixels. Older projects omit height and use size for both axes.

Tilemap collisions use an optional `collisions` array aligned with `cells`. A null entry means no collision. Metadata does not require a physics library.

## Native components · v0.10.6–14

Core owns typed, serializable `nativeComponents` entries and upgrades legacy item data in memory. Runtime computes parallax on wrapper containers after resolving camera targets, resetting transforms before each seek. Built-ins use the existing PixiJS dependency. Studio passes snapshots to trusted scripts and validates playback commands. Script bindings stay in `components`. Standalone hosts can play authored camera and parallax data without evaluating project scripts.

## Rapier2D · v0.11.0

Studio dynamically imports @dimforge/rapier2d-compat 0.19.3. Runtime declares it as an optional peer. Package Manager can enable it explicitly. Enabled physics components also activate the module automatically. Developer ZIP generates provider imports and dependencies from the project module list.

Runtime uses 100 pixels per meter, positive Y gravity of 9.81 m/s² and a 60 Hz fixed step. Adjacent collision cells of the same kind share a horizontal collider. One-way filtering reads pre-step body data. Backward seeks rebuild the world and replay from zero. A single catch-up is limited to 36,000 steps. Dispose the player to release the Rapier world and event queue.

## Particle rendering · v0.13.0

The rb/particle source informed the emission parameters and lifetime interpolation. The shipped renderer uses PixiJS v8 ParticleContainer and Particle directly. No local source dependency, shared ticker or script expressions are required. Core enumerates deterministic births from absolute scene time and seed. Runtime reuses up to 1,024 live particles per emitter and samples authored X/Y tracks and motion paths at birth. Newer births take priority at the limit.

Emitters share the owner's parent space and render behind the owner. Parent transforms affect the whole trail. Live physics and script translations do not contribute historical birth positions. Spine particles and per-emitter filter chains remain outside this release.

## Particle behavior registry · v0.13.1

Each emitter stores an array of { type, enabled, config } entries. Orbit uses its own schema inspired by the Rainbet emitter registry. This is not a direct loader for Rainbet project files. Legacy Orbit settings and version 1 presets convert to behavior entries. Version 2 presets retain the behavior list. Color, alpha and size interpolate linearly. Speed curves integrate piecewise to reproduce distances on direct seeks. Offsets are measured in local pixels from the owner pivot and transformed at birth. Motion vectors remain in parent coordinates.
