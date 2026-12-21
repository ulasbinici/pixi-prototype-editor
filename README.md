# Pixi Prototype Editor

Yerel görselleri, sprite sheet’leri ve Spine animasyonlarını tarayıcıda aynı sahnede birleştirip PixiJS ile denemek için tasarlanan modüler bir 2D editör.

Studio’da oluşturduğun sahneleri JSON olarak dışa aktarabilir ve başka bir PixiJS uygulamasında oynatabilirsin.

## v0.7.2 · Çalışma alanları

Depo kökünde `npm ci` ile yerel paketleri bağla. `npm run dev` Studio’yu açar. `npm run build` tip denetimini çalıştırır ve web uygulamasını `dist/` dizinine derler. `npm test` Node ve Chrome testlerini çalıştırır.

| Çalışma alanı | Sorumluluk |
| --- | --- |
| [@orbit/core](packages/core/src/index.ts) | Sahne tipleri, doğrulama, zaman hesapları ve proje biçimi. DOM ve PixiJS gerektirmez. |
| [@orbit/runtime](packages/runtime/src/index.ts) | PixiJS çizimi, GSAP oynatma, Spine, ses ve font yükleme. |
| [@orbit/studio](apps/studio/App.svelte) | Svelte arayüzü, sahne düzenleme, yerel dosyalar, Monaco ve script önizlemesi. |

## Yerel proje klasörü

**File → Open Project Folder…** veya **Ctrl+O** ile [SpinePlayground](public/examples/SpinePlayground) klasörünü seç. Bu klasör tek başına açılabilen bir projedir. Başlangıç projesi de aynı sahne dosyasını ve aynı TypeScript kaynaklarını kullanır.

- [project.json](public/examples/SpinePlayground/project.json) sahne sırasını, aktif sahneyi ve dosya yollarını tutar.
- [scene.json](public/examples/SpinePlayground/scene.json) nesneleri, component ayarlarını ve asset bağlantılarını içerir.
- [scripts](public/examples/SpinePlayground/scripts) altındaki .ts dosyaları Monaco’da açılır. Spine kaynakları [spine/boy](public/examples/SpinePlayground/spine/boy), sesler [audio](public/examples/SpinePlayground/audio) içindedir.
- Yeni kopya için **File → Save Project to Folder…** ile boş klasör seç. Klasöre yazma destekleniyorsa Ctrl+S bağlı klasöre kaydeder. Harici bir editörde dosyaları değiştirdiğinde projeyi yeniden aç. Otomatik yenileme yoktur. Kayıt öncesi çakışma bulunursa farklı klasöre kaydedebilirsin.
- Klasör yazma desteği olmayan tarayıcılarda klasör içe aktarılır ve Ctrl+S ZIP indirir. Klasöre bağlanmadan açılan başlangıç projesinde ve ZIP projelerinde de Ctrl+S ZIP indirir. **File → Download ZIP** her zaman taşınabilir kopya oluşturur.

## v0.7.1 · TypeScript ve component’ler

1. Sahne listesinden **Spine Boy Playground** seç. Alt panelde **Scripts** sekmesini aç.
2. Üstteki **▶ ∞** düğmesiyle Run moduna geç. RUN, JUMP ve SHOOT’a tıkla veya R, Space, S tuşlarına bas. Sol ve sağ oklarla karakteri hareket ettir. Console’da düğme olaylarını görebilirsin.
3. Stop’a bas. Hierarchy’de JUMP’ı seç. Inspector’da Components bölümünde Button.ts altındaki speed değerini değiştir. Target alanına Hierarchy’den bir Spine nesnesi, sound alanına Assets’ten bir ses bölümü sürükleyebilir veya listelerden seçebilirsin.
4. Scripts içinde yeni dosya adını yazıp **+** düğmesine bas. Örnek döndürme kodu oluşturulur. Nesneyi seçip **Add Component** listesinden dosyayı bağla. Bir nesneye birden çok script eklenebilir. Düzenlemeleri denemek için yeniden Run’a bas.
5. Ctrl+S projeyi kaydeder. Kaynaklar `scripts/*.ts` içinde, nesneye özel değerler her sahnenin JSON dosyasında saklanır. Yalnızca güvendiğin projelerde script çalıştır. Dışarıdan açılan projeler ilk Run öncesinde onay ister.

Tek seferlik Play ve Timeline üzerinde gezinme script çalıştırmaz. Run sırasında x, y ve rotation Timeline pozuna eklenir, alpha ile saydamlık çarpılır. Stop çalışma durumunu sıfırlar. API tanımları [orbit.d.ts](apps/studio/scripts/orbit.d.ts) dosyasındadır. Şimdilik yalnızca `orbit` modülü içe aktarılabilir. Bağımsız JSON oynatıcısı script çalıştırmaz.

## v0.6.6 · Bir projede birden fazla sahne

Sahne görünümünün üstündeki listeden **Lunar Drift** veya **Spine Boy Walk** seç. **New scene** aynı projeye boş bir sahne ekler. **Scene** düğmesiyle sahne ayarlarını açıp adını değiştirebilir veya birden fazla sahne varsa aktif sahneyi silebilirsin. Silme işlemi geri alınamaz.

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

[Yol haritasında](features.md) v0.7.3 için proje biçimi, v0.7.5 için prefab desteği, v0.8 için Motion Path Editor planlanıyor.

## v0.5.3 · Sahne üzerinden key düzenleme

Başlangıç projesinde **Spine Boy Walk** sahnesini seç. [Örnek dosyaları](public/examples/SpinePlayground/spine/boy) Spine 4.2 formatındadır. Karakter walk animasyonunu tekrarlarken 3 saniyede soldan sağa ilerler.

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

Warp Gate’i seç, Timeline’da zamanı ayarla ve Inspector’daki **+ Animation**, **+ Frame** veya **+ Speed** düğmesine bas. Timeline’da ilgili satırın boş bir yerine çift tıklayarak veya sağ tıklayarak da aynı pencereyi açabilirsin.

- **Animation** seçilen sekansı başlatır. Renkli bloklar sekansın ne zaman değiştiğini gösterir.
- **Frame** satırında küçük resimlerden birini seçip **Save key** ile sabitle. İleri bir zamana **Play sequence** ekleyerek o kareden devam et. Yeni animasyon başlayınca sabitleme sona erer.
- **Speed** o andan itibaren hızı değiştirir. Örneğin 0,5× yarı hız, 2× iki kat hızdır. Hız bir sonraki hız anahtarına kadar korunur.

Elması sürükleyerek zamanı değiştir. Elmasa tıklayarak düzenle, **Duplicate** ile kopyala veya **Delete key** ile sil. Aynı zamandaki diğer satırlar korunur.

## v0.4 · AnimatedSprite

- Lunar Drift sahnesinde Play’e bas. Roket yaklaşırken Warp Gate üzerindeki Coin, 1. saniyede Sparkle’a ve 1,5. saniyede Portal’a geçer. Warp Gate’i seçip Timeline üzerinde geçişleri incele.
- Assets → Orbit FX üzerinden hazır bir animasyon ekle veya Ctrl ve Shift ile kareleri seçip sağ tıkla ve Create AnimatedSprite komutunu kullan.
- Inspector’da klibi tek başına önizle. FPS, hız, başlangıç, yön ve döngüyü ayarla. Kareleri sürükleyerek sıraladığında aynı atlas animasyonunu kullanan tüm nesneler güncellenir.
- Timeline’da animasyon değişimi, hız veya sabit kare için anahtar ekle. Oynatma ayarları sahnede, adlandırılmış kare dizileri atlas JSON’unda saklanır. Tüm dosyaları taşımak için Save project ZIP kullan.

## v0.3 · Graphics, Text ve Bitmap Text

- Graphics menüsünden şekil seçip sahnede sürükle. Inspector üzerinden ölçüleri, dolguyu, konturu ve köşe yarıçapını düzenle. Uygun sayısal alanlara ◆ ile anahtar kare ekle.
- Add text ile metin ekle. Sahnede çift tıkla, Enter ile kaydet, Shift+Enter ile alt satıra geç. Font alanındaki + ile TTF, OTF veya WOFF/WOFF2 dosyası açarak yeni bir metin oluştur.
- Add bitmap text ile Paint Slot Display ve Compact yüklenir. Font menüsünden değiştir. Başka bir font için metin biçimindeki tek sayfalı BMFont .fnt dosyasını ve yanında belirtilen PNG’yi birlikte içe aktar. Sayfa adında harf, rakam, tire ve alt çizgi desteklenir. Font boyutu ve harf aralığı Timeline ile değiştirilebilir.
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

1. Örnek sahnede Space ile oynat veya duraklat. Stop ile başlangıca dön.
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
