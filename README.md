# Pixi Prototype Editor

[Roadmap](roadmap.md) · [Camera Lab](example-projects/camera-lab/README.md)

Yerel görselleri, sprite sheet’leri ve Spine animasyonlarını tarayıcıda aynı sahnede birleştirip PixiJS ile denemek için tasarlanan modüler bir 2D editör.

Studio’da oluşturduğun sahneleri JSON olarak dışa aktarabilir ve başka bir PixiJS uygulamasında oynatabilirsin.

## v0.8.10 · Mesh Rope

[Particle Tail](example-projects/particle-tail/README.md) klasörünü açıp iki saniyeye ilerle. Flight nesnesinin yolunu değiştirerek iki şeridi birlikte yönlendirebilirsin. Add Mesh Rope ile sıfırdan şerit oluştur, çizim araçlarından birini seç ve Inspector’da Texture, Path source ve Mode alanlarını düzenle. Trail modu aynı container içindeki hareket yolunu takip eder. Konum geçmişi gerektirmediği için timeline üzerinde geriye sarabilirsin.

## Asset manifest ve özel fontlar

Assets → Manifest görünümünde aktif sahnenin dosyalarını, alias değerlerini ve kullanım yerlerini inceleyebilirsin. Filtreye isim, tür veya dosya yolu yaz. Alias değişiklikleri sahneyle kaydedilir. Runtime’da `view.getAsset("rocket")` ile kaynağa erişebilirsin. Otomatik alias isimden türetilir. Sabit bir bağlantı için kendi alias değerini kaydet.

Assets → Import font ile TTF, OTF, WOFF veya WOFF2 dosyalarını kütüphaneye ekle. Kartı sahneye sürükle veya mevcut Text nesnesinde Font family listesinden seç. Inspector’daki + düğmesi fontu içe aktarıp seçili metne uygular.

## v0.8.5 · Motion Path

Motion Path → Repeat alanında **-1** veya **Infinite** sonsuz tekrar sağlar. Normal Play sonlu zaman çizelgesinde durur. Sürekli oynatma için ▶ ∞ kullan. Yoyo her turda yön değiştirir.

[Motion Lab](example-projects/motion-lab/README.md) klasörünü aç. Nesneyi seçip **Draw motion path** aracını etkinleştir. Sahneye tıklayarak nokta ekle. Shift ile noktayı sürükleyerek eğri oluştur, Alt ile tıklayarak nokta veya tutamaç kaldır. Esc ile çizimi bitir. Inspector içindeki Motion Path bölümünden süre, başlangıç, tekrar, yön ve easing ayarlarını düzenle. Export path ve Export animation ayrı JSON dosyaları indirir.

## v0.7.6 · Prefab

Component Lab projesini aç. Hierarchy’deki Launch satırını Assets alanına sürükle. Oluşan Prefab kartını sahneye bırak. Yeni Launch için Components bölümündeki target alanından Scout’u seç. Ses ve görsel bağlantıları hazır gelir.

- **Apply** seçili nesnenin alanlarını şablona aktarır. Diğer örneklerde değiştirdiğin alanlar korunur.
- **Revert** seçili nesnenin alanlarını şablondan geri yükler. Kök nesnenin sahnedeki konumu korunur.
- **Unpack** örneğin tamamını şablondan ayırır.

Assets’te bir kart seçip **Remove** düğmesine veya kart odaktayken **Delete** tuşuna bas. Prefab kaldırıldığında örnekleri sahnede bağımsız kalır. Kullanılan görseller, fontlar ve sesler için önce gösterilen bağlantıları kaldır. Ctrl+Z işlemi geri alır.

Şablonlar sahneyle birlikte kaydedilir. Alt nesneler ve timeline klipleri oluşturma sırasında kopyalanır. Hiyerarşi ve klip düzenlemeleri sonradan diğer örneklere aktarılmaz.

## v0.7.5+ui.1 · Çalışma alanı

**Scripts** listesinden bir dosyaya veya Inspector’da bir component adına tıkla. Kod, Scene ile aynı alanda sekme olarak açılır. Dosyalar arasında geçiş yapabilir, sekmeyi × ile kapatabilir ve **Scene** ile sahneye dönebilirsin. Sekmeyi kapatmak dosyayı silmez. Dosya listesi ve Console altta kalır. Run sırasında sahne görünür, Stop sonrasında Scripts açıksa kod ekranı geri gelir.

Hierarchy, Inspector ve alt panel arasındaki ayırıcıları sürükle. Çift tıklayarak varsayılan ölçüye dön. Ayırıcı odaktayken ok tuşlarıyla küçük, Shift ile büyük adımlarla boyutlandırabilirsin. Boyutlar tarayıcıda tutulur. Assets, Timeline ve Scripts yükseklikleri ayrı hatırlanır. Assets kartları genişliğe göre satırlara ayrılır. Inspector’da başlıklara tıklayarak her bölümü bağımsız açıp kapatabilirsin.

## v0.7.5 · Component Registry ve Plugin SDK

[Component Lab](example-projects/component-lab/README.md) ile denemek için **File → Open Project Folder…** üzerinden `example-projects/component-lab` klasörünü seç. **Launch → Inspector → Components → Test launch** ile scriptleri çalıştır. Güvendiğin projelerde **Trust and run** seçeneğini kullan. Sahnedeki LAUNCH yazısına tıklayarak ya da Space tuşuyla uçuşu tekrarlayabilirsin.

Yeni TypeScript dosyaları `defineComponent` şablonuyla başlar. Birden fazla bileşeni tek dosyadan sunmak için `definePlugin` kullan. Eski `@property` sınıfları da desteklenir. [İngilizce SDK rehberi](packages/sdk/README.md) özellik türlerini, olayları ve yaşam döngüsünü açıklar.

## v0.7.3 · Boş başlangıç ve proje klasörleri

Studio tek bir boş **Untitled** sahnesi ile açılır. Editör kaynakları `apps/studio`, ortak paketler `packages`, örnek projeler `example-projects` altındadır. Örnekler web derlemesine dahil edilmez.

## Çalışma alanları

[Mimari rehber](architecture.md) ve [kod haritası](agents/code-map.md) paket sınırlarını ve bileşenlerin görevlerini açıklar.

Depo kökünde `npm ci` ile yerel paketleri bağla. `npm run dev` Studio’yu açar. `npm run build` tip denetimini çalıştırır ve web uygulamasını `dist/` dizinine derler. `npm test` Node ve Chrome testlerini çalıştırır.

| Çalışma alanı | Sorumluluk |
| --- | --- |
| [@orbit/core](packages/core/src/index.ts) | Sahne tipleri, doğrulama, zaman hesapları ve proje biçimi. DOM ve PixiJS gerektirmez. |
| [@orbit/runtime](packages/runtime/src/index.ts) | PixiJS çizimi, GSAP oynatma, Spine, ses ve font yükleme. |
| [Studio UI](apps/studio/src/components/ui/index.ts) | Oturumdan bağımsız Svelte bileşenleri, modal ve ses dalga biçimi. |
| [@orbit/sdk](packages/sdk/src/index.ts) | Bileşen kayıtları, eklenti tanımları ve Inspector şemaları. |
| [@orbit/studio](apps/studio/src/App.svelte) | Svelte arayüzü, sahne düzenleme, yerel dosyalar, Monaco ve script önizlemesi. |

## Yerel proje klasörü

**File → Open Project Folder…** veya **Ctrl+O** ile proje klasörünü seç. Studio klasörün kökündeki `*.project.orbit` dosyasını bulur. Yeni proje klasörlerinde bu dosyanın adı `main.project.orbit` olur. Eski `project.json` dosyaları ve ZIP projeleri de açılır.

- [Space Example](example-projects/space-example/README.md) için `example-projects/space-example/` klasörünü seç. [demo.project.orbit](example-projects/space-example/demo.project.orbit) dosyası sahne sırasını, aktif sahneyi ve kaynak yollarını tutar.
- Sahne dosyaları `scenes/*.scene.orbit` altında okunabilir JSON olarak tutulur. Birden fazla sahne aynı görselleri, fontları, sesleri ve script’leri kullanabilir.
- Yeni kopya için **File → Save Project to Folder…** ile boş klasör seç. Klasöre yazma destekleniyorsa Ctrl+S bağlı klasöre kaydeder. Harici bir editörde dosyaları değiştirdiğinde projeyi yeniden aç. Otomatik yenileme yoktur. Kayıt öncesi çakışma bulunursa farklı klasöre kaydedebilirsin.
- Klasör yazma desteği olmayan tarayıcılarda klasör içe aktarılır ve Ctrl+S ZIP indirir. Klasöre bağlanmadan açılan projelerde ve ZIP projelerinde de Ctrl+S ZIP indirir. **File → Download ZIP** her zaman taşınabilir kopya oluşturur.

## v0.7.1 · TypeScript ve component’ler

Scripts sekmesinde dosya adını yaz ve **+** düğmesine bas. Nesneyi seçip **Add Component** listesinden dosyayı bağla. Düzenlemeleri denemek için **▶ ∞** ile Run moduna geç. Dışarıdan açılan projeler ilk Run öncesinde onay ister. Yalnızca güvendiğin projelerde script çalıştır.

Tek seferlik Play ve Timeline üzerinde gezinme script çalıştırmaz. Run sırasında x, y ve rotation Timeline pozuna eklenir, alpha ile saydamlık çarpılır. Stop çalışma durumunu sıfırlar. API tanımları [orbit.d.ts](apps/studio/src/scripting/orbit.d.ts) dosyasındadır. Şimdilik yalnızca `orbit` modülü içe aktarılabilir. Bağımsız JSON oynatıcısı script çalıştırmaz.

## v0.6.6 · Bir projede birden fazla sahne

Sahne görünümünün üstündeki listeden aktif sahneyi seç. **New scene** aynı projeye boş bir sahne ekler. **Scene** düğmesiyle sahne ayarlarını açıp adını değiştirebilir veya birden fazla sahne varsa aktif sahneyi silebilirsin. Silme işlemi geri alınamaz.

Her sahnenin kendi Assets kütüphanesi, Timeline’ı ve oturum içi Undo/Redo geçmişi vardır. Sahne değiştirirken oynatma durur. Ctrl+S tüm sahneleri birlikte kaydeder. Proje yeniden açıldığında kaydedilen aktif sahne gösterilir. **Export JSON** yalnızca aktif sahneyi dışa aktarır.

Çok sahneli ZIP’te `project.json` sahne sayısını ve aktif sahne indeksini tutar. Aktif sahnenin `scene.json` dosyası ve kaynakları ZIP kökündedir. Diğer sahneler kendi kaynaklarıyla birlikte `scenes/<indeks>/` altındadır. Eski tek sahneli ZIP’ler de açılabilir.

## v0.6.4 · Assets seçimi

Kartı seçmek için bir kez tıkla. Seçili kart turkuaz çerçeveyle işaretlenir. Sahneye eklemek için kartı sahneye sürükle. Atlas, bitmap font ve audio sprite içeriklerini çift tıklayarak veya Enter ile aç. Atlas içinde Ctrl ve Shift ile birden fazla kare seçebilirsin.

## v0.6.3 · Ses örnekleri ve sahne seçimi

Assets’ten tekil bir sesi veya audio sprite içindeki bir kartı sahneye sürükle. Her bırakışta aynı ses kaynağına bağlı bağımsız bir klip oluşur. Assets açık kalır.

Sahnenin sol üstündeki tek hoparlör toplam klip sayısını gösterir. Birden çok klip varsa Inspector’daki **Instance** listesinden sıra numarası, ses adı ve başlangıç zamanına göre seçim yap. Hoparlörü veya Timeline satırındaki ses adını seçerek **Inspector → Audio Source** bölümünde ses dosyasını, audio sprite aralığını, başlangıç zamanını, hızını, ses düzeyini, döngüyü ve sessize alma ayarını düzenle. **Show in Timeline** ile klibin başlangıcına git.

Hoparlör yalnızca editörde görünür. Sahne oynatılırken gizlenir ve PixiJS çıktısına eklenmez. Konumu sesi etkilemez.

## v0.6 · Sound & Audio Sprite

1. **Assets → Import** ile ses dosyasını ve varsa JSON’unu birlikte aç. Audio sprite içe aktarıldığında her ses ayrı bir kartta görünür. **Filter sounds** ile isme göre filtrele. Kartı sahneye sürükleyerek ses ekle. **‹ All assets** ile kütüphaneye dön. Audio sprite kartına çift tıklayarak içeriğini tekrar açabilirsin.
2. Start, Speed, Volume, Loop ve Mute ayarlarını yapıp **Save clip** ile kaydet. Timeline’daki mavi bloğu sürükleyerek zamanı değiştir veya tıklayıp düzenle. **+ Sound** ile yeni klip ekle. Her klip kendi satırındadır ve aynı anda çalabilir.
3. Düzenlerken ve zaman imlecini sürüklerken ses çalmaz. Play, imlecin bulunduğu noktadan devam eder. Loop açık kliplerin bloğu bir çevrimi gösterir. Normal Play sahnenin sonunda, sürekli Play ise Stop veya Pause ile susar.
4. Ses ve varsa kaynak JSON’u audio/ klasöründe saklanır. Export JSON yalnızca sahneyi ve dosya referanslarını verir.

Tarayıcının çözebildiği WAV, MP3, OGG, M4A, AAC, WebM ve FLAC dosyaları kullanılabilir. Birden çok ses ve JSON seçerken dosya adlarını uzantı dışında aynı tut. Örneğin orbit.wav ve orbit.json. `spritemap` nesnesi saniye cinsinden başlangıç ve bitiş alır. Howler `sprite` dizileri milisaniye cinsinden başlangıç ve süre alır.

```json
{ "spritemap": { "Coin": { "start": 0.5, "end": 1 }, "Portal": { "start": 1.5, "end": 2, "loop": true } } }
```

[Yol haritasında](features.md) v0.8 Motion Path Editor tamamlandı.

## v0.5.3 · Sahne üzerinden key düzenleme

Bir nesnenin Timeline’da iki Position X anahtarı olduğunda şu düzenlemeleri deneyebilirsin.

1. Timeline’da **Position X** satırının son elmasını seç. Karakteri sahnede sürükle. İmleç aynı zamanda kalır, başlangıç pozu ve easing korunur.
2. **Auto Key** kapalıyken bitiş zamanında yalnızca X key’i varsa dikey sürükleme Y’yi değiştirmez. İki eksende hareket için aynı zamana Y key’i de ekle.
3. **Auto Key** açıkken ara bir zamana git ve nesneyi sürükle. Değişen konum, dönüş veya eşit ölçek değerleri için key oluşur. Yeni bir kanalın başlangıç değeri 0. saniyeye alınır. Tek bir sürüklemeyi tek bir Undo ile geri al.
4. Stop ile başa dönüp Play’e bas. Kendi projen için Inspector’da Spine animasyonunu seç, Timeline’da 0. saniyede ve hedef zamanda **Position X** yanındaki elmasla key oluştur.

## v0.5.2 · Klip başına oynatma ayarları

Spine veya AnimatedSprite üzerinde Timeline → Animation satırındaki elmasa tıkla. Yeni bir klip eklemek için satırın boş bir yerine çift tıkla.

- **Use Inspector** nesnenin oynatma ayarlarını kullanır. Önceki projelerdeki anahtarlar bu ayarla açılır.
- **Play once** son pozda durur. **Loop** klibi tekrarlar.
- **Yoyo once** ileri ve geri oynar, ilk pozda durur. **Yoyo loop** ileri ve geri hareketi tekrarlar.
- **Clip speed** alanını boş bırakırsan Speed satırındaki hız geçerlidir. Bir hız yazarsan bir sonraki Animation veya Speed anahtarına kadar uygulanır. Aynı zamana eklenmiş Speed anahtarı önceliklidir.

Sonraki Animation anahtarı kendi zamanında başlar. ▶ ∞ ile döngüleri sahne süresinden sonra da izleyebilirsin.

## v0.5 · Spine 4.2

1. Sol araç çubuğundaki kemik simgesine tıkla. Aynı seçimde bir Spine 4.2 JSON veya SKEL dosyası, .atlas ve atlasın tüm PNG veya WebP sayfalarını aç. Dosyaları birlikte sahneye de bırakabilirsin. Dosya adlarında harf (A–Z), rakam, boşluk, nokta, tire veya alt çizgi kullan. Atlasın sayfaları aynı klasörde olmalı.
2. Assets’teki kemik rozetli küçük resmi sahneye sürükleyerek yeni bir örnek oluştur. Inspector’da başlangıç animasyonunu ve skin’i seç. Loop, Auto Play, Speed, Mix (s) ve Track ayarlarını düzenle. Her nesnede tek etkin track var.
3. Preview time ile başlangıç klibini tek başına incele. Debug bones & bounds iskeletin kemiklerini ve tanımlı bounding box attachment’larını gösterir. Seçim çerçevesi ilk pozdan hesaplanır.
4. Timeline’da Animation, Skin ve Speed satırlarından anahtar ekle. Örneğin idle ile başla, 0,5. saniyede match’e geç ve Speed’i 1,5 yap. Mix süresi iki klip arasındaki geçişe uygulanır.
5. File → Download ZIP ile projeyi taşı. ZIP içinde iskelet, atlas ve sayfalar spine/ altında ayrı dosyalar olarak saklanır.

## v0.4.2 · Sahne oynatma

- **▶** oynatma imlecinden başlar ve Timeline sonunda durur.
- **▶ ∞** sahne saatini Stop’a kadar ilerletir. Loop açık AnimatedSprite sekansları tekrar eder. Diğer sekanslar ve konum, ölçek gibi animasyonlar son değerlerinde kalır.
- Etkin düğmeye tekrar basarak veya Space ile duraklatıp devam et. **■** zamanı sıfırlar ve düzenleme moduna döner.

## v0.4.1 · AnimatedSprite anahtarları

Bir AnimatedSprite seç, Timeline’da zamanı ayarla ve Inspector’daki **+ Animation**, **+ Frame** veya **+ Speed** düğmesine bas. Timeline’da ilgili satırın boş bir yerine çift tıklayarak veya sağ tıklayarak da aynı pencereyi açabilirsin.

- **Animation** seçilen sekansı başlatır. Renkli bloklar sekansın ne zaman değiştiğini gösterir.
- **Frame** satırında küçük resimlerden birini seçip **Save key** ile sabitle. İleri bir zamana **Play sequence** ekleyerek o kareden devam et. Yeni animasyon başlayınca sabitleme sona erer.
- **Speed** o andan itibaren hızı değiştirir. Örneğin 0,5× yarı hız, 2× iki kat hızdır. Hız bir sonraki hız anahtarına kadar korunur.

Elması sürükleyerek zamanı değiştir. Elmasa tıklayarak düzenle, **Duplicate** ile kopyala veya **Delete key** ile sil. Aynı zamandaki diğer satırlar korunur.

## v0.4 · AnimatedSprite

- Assets içindeki bir atlas üzerinden hazır bir animasyon ekle veya Ctrl ve Shift ile kareleri seçip sağ tıkla ve Create AnimatedSprite komutunu kullan.
- Inspector’da klibi tek başına önizle. FPS, hız, başlangıç, yön ve döngüyü ayarla. Kareleri sürükleyerek sıraladığında aynı atlas animasyonunu kullanan tüm nesneler güncellenir.
- Timeline’da animasyon değişimi, hız veya sabit kare için anahtar ekle. Oynatma ayarları sahnede, adlandırılmış kare dizileri atlas JSON’unda saklanır. Tüm dosyaları taşımak için Save project ZIP kullan.

## v0.3 · Graphics, Text ve Bitmap Text

- Graphics menüsünden şekil seçip sahnede sürükle. Inspector üzerinden ölçüleri, dolguyu, konturu ve köşe yarıçapını düzenle. Uygun sayısal alanlara ◆ ile anahtar kare ekle.
- Add text ile metin ekle. Sahnede çift tıkla, Enter ile kaydet, Shift+Enter ile alt satıra geç. Font alanındaki + ile TTF, OTF veya WOFF/WOFF2 dosyası açarak yeni bir metin oluştur.
- Add bitmap text projedeki ilk bitmap fontunu kullanır. Font yoksa metin biçimindeki tek sayfalı BMFont .fnt dosyasını ve yanında belirtilen PNG’yi birlikte içe aktar. Sayfa adında harf, rakam, tire ve alt çizgi desteklenir. Font boyutu ve harf aralığı Timeline ile değiştirilebilir.
- İlk dışa aktarımda proje ZIP’ini kullan. Yüklenen fontlar fonts/ dizinine dahil edilir. Yeni font eklediğinde hedef projeye bu dizini de kopyala.

## v0.2 · Sahne düzenleme

| Kısayol | İşlem |
| --- | --- |
| V / W / E / R | Seç ve taşı / eksenlerde taşı / döndür / ölçekle |
| F | Seçili nesneye odaklan |
| Shift veya Ctrl + tıklama | Sahne veya Hierarchy üzerinden çoklu seçim |
| Ctrl+G / Ctrl+Shift+G | Aynı parent altındaki nesneleri grupla / grubu çöz |
| Ctrl+C / Ctrl+V / Ctrl+D | Proje içinde alt ağaçları animasyonlarıyla kopyala / yapıştır / çoğalt |

Hierarchy içinde Container satırının ortasına bırakarak içine taşı. Inspector’daki Parent alanından Scene seçerek köke dön. Konum, açı ve ölçek parent’a göredir. Taşıma sırasında başlangıç pozu ve konum anahtarları dönüştürülür. Farklı eğrilere sahip eksenler döndürülmüş bir parent altında ara karelerde farklı bir yol izleyebilir. Hareketli bir parent’a bağlanan nesne onun hareketini de alır. Animasyonlu bir Container’ı çözerken onay istenir. Onayladığında yalnızca Container’ın animasyonu silinir. Ctrl+Z grubu ve animasyonunu birlikte geri getirir.

Mıknatıs 64 piksel ızgaraya yapıştırır. Alt ile geçici olarak serbest taşı, Shift ile 15 derece adımlarla döndür. Inspector hizalama düğmeleri tek nesneyi sahneye, çoklu seçimi ortak sınırlara göre hizalar.

Layers panelinde katman oluştur, adlandır ve sırala. Inspector’dan Layer seçerek çizim sırasını parent’tan bağımsız ayarla. Özel katmanlar normal sahnenin üzerinde çizilir.

### Ölçekleme ve pivot

Tek Sprite veya Container seçip V veya R ile kenar ortasından tek eksende, köşeden iki eksende ölçekle. Shift oranı korur. Karşı kenar veya köşe sabit kalır. Dönüş için imleci köşenin hemen dışına götürüp sürükle. R veya P ile sarı pivotu taşı. Çift tıklama pivotu yerel sıfıra döndürür. Anchor görselin başlangıç noktasını, pivot ise dönüş merkezini belirler. Scale anahtarları her iki eksene ortak çarpan uygular.

### Sprite atlası

1. PNG veya WebP dosyalarını Assets alanına bırak. Create atlas ile görselleri seçip adlandır. Pack seçilenleri tek bir PNG görselinde birleştirir. En büyük atlas 4096 × 4096 pikseldir.
2. Mevcut bir atlas için Import atlas ile TexturePacker JSON dosyasını ve meta.image alanında belirtilen PNG veya WebP dosyasını birlikte seç. Tek sayfalı, piksel koordinatlı JSON Hash ve JSON Array desteklenir.
3. Assets içinde atlası aç. Kareyi adla filtrele ve sahneye sürükle. Seçili nesneyi değiştirmek için Inspector içinde Texture ve Frame seç. İsim, dönüşüm ve animasyon korunur.
4. Atlas düğmesi JSON ve görseli ayrı bir ZIP içinde indirir. Proje ZIP’inde her atlas kendi JSON ve görsel dosyasıyla saklanır. Örneğin assets/space-kit.json ve assets/space-kit.png birlikte başka projeye taşınabilir. scene.json atlasın JSON yolunu ve nesnelerin seçtiği kare adlarını tutar. Eski gömülü atlaslar yeniden kayıtta ayrılır. TexturePacker kurulumu gerekmez.

## İlk prototipi çalıştırma

Node.js 24 ile test edildi. Proje klasöründe `npm ci` ve ardından `npm run dev` çalıştır. Terminaldeki yerel adresi aç. Üretim derlemesi için `npm run build`, ardından Chrome kurulu bir makinede tarayıcı testi için `npm test` çalıştır.

1. Bir sahneye nesne ve animasyon ekledikten sonra Space ile oynat veya duraklat. Stop ile başlangıca dön.
2. PNG veya WebP görselini sahneye bırak. Yalnızca kütüphaneye eklemek için Assets paneline bırak. Hierarchy üzerinden çizim sırasını, Inspector üzerinden dönüşümleri ayarla.
3. Timeline cetvelinde bir zaman seç. Inspector veya Timeline satırındaki ◆ ile anahtar kare ekle. Kareyi sürükleyerek zamanını, Value alanından değerini değiştir. Ease in, önceki kareden seçili kareye geçişi belirler.
4. File → Download ZIP ile görselleri ve scene.json dosyasını içeren ZIP indir. File → Open Project ZIP ile yeniden aç. Otomatik kayıt yok.

## Başka bir PixiJS projesinde kullanma

İlk aktarımda ZIP içeriğini hedef projenin statik dosya dizininde bir klasöre çıkar. Atlas dosyaları, görseller ve yolları değişmediği sürece sonraki düzenlemelerde Export JSON ile sadece scene.json dosyasını güncelle.

Aynı npm çalışma alanında `@orbit/runtime` paketini kullan. Dışarıdaki bir Vite projesi için `npm run build:runtime` ile üretilen `packages/runtime/dist/orbit-runtime.js` dosyasını kaynak dizinine kopyala ve aşağıdaki import yolunu `./orbit-runtime.js` olarak değiştir. PixiJS 8, GSAP 3, `@esotericsoftware/spine-pixi-v8@4.2.121` ve `@pixi/sound@6.2.0` hedef projede kurulu olmalı. Paketler henüz npm’de yayımlanmadı. Örnekte app, başlatılmış bir PixiJS uygulamasıdır.

```ts
import { loadProjectScene, loadScene } from "@orbit/runtime";

// Aktif sahneyi aç. İkinci argüman olarak sıfır tabanlı sahne indeksi de verilebilir.
const view = await loadProjectScene("/lunar/project.json");
// Tek sahneli ZIP'te manifest yoksa bunun yerine loadScene("/lunar/scene.json") kullan.
app.stage.addChild(view.container);
// Ses için kullanıcı etkileşiminde başlat.
playButton.onclick = () => view.play();
// view.pause(), view.seek(saniye) ve view.stop() sesleri de durdurur.
// Sahneyi kaldırırken view.destroy() çağır.
```

Oynatıcı hedef uygulamanın tuval boyutunu ve arka planını değiştirmez. Bu değerleri view.scene üzerinden okuyabilirsin. Parçacık ve yol düzenleme henüz geliştirme planında.

- [Özellikler ve geliştirme sırası](features.md)
- [Teknoloji önerileri ve açık kararlar](tachstach.md)

## Package Manager and developer exports

Open Package Manager beside File to see the core libraries and optional providers. Enable a provider to retain it even without assets. Expand Required entries to locate resources across all scenes. Remove the resources before disabling the provider. Studio loads supported modules locally and never runs npm.

Save a project folder to synchronize package.json. Use File → Export Developer ZIP for a Vite player with a local copy of Core and Runtime. Review package.json, then run `npm install`, `npm run dev` and `npm run build` in the extracted directory. The player loads the active scene and plays its visual timeline and audio. Project scripts remain data. Add custom application logic in src/main.ts. Re-export to regenerate providers when module selection changes.

For custom players, load the scene before initializing the Pixi application so Spine can register its render pipe. If a renderer already exists, call `attachSpinePipe(app.renderer)` after loading a Spine scene and before rendering it.

## Web builds

Open **File → Build Web Game…** and choose a scene. Use **Preview** to check the framing, then **Build Web ZIP**. Extract the archive and serve the directory containing `index.html` over HTTP or HTTPS. A subdirectory works. Opening via file:// does not support resource fetching. No backend is required. Keep a separate project ZIP for editing.

Build settings apply to one export. Fit preserves the full scene. Fill crops the edges. Canvas resolution changes the pixel buffer without changing scene coordinates. Trimming is optional and preserves visual assets for scripted scenes. Fonts and sound banks remain intact. Only approve scripts you trust.

Try [Browser Lab](example-projects/browser-lab/README.md) for script binding, [Infinite Runner](example-projects/infinite-runner/) for Spine and [Gameplay Lab](example-projects/gameplay-lab/) for physics. Run `npm run build:player` after player changes during development. Studio rebuilds it automatically before dev and production builds.
