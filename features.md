# Özellik planı

Kapsam ve sıra tartışmaya açık. Aşağıdaki maddeler planlanan davranışları anlatır.

## Çalışma alanı

- Project combines type filters with search. Use All types to reset the checkboxes and select Scripts alone to navigate folders. Scripts use nested folders, e.g. Effects/Spin.ts. Right-click a script for file actions. Drag a single-component file onto a hierarchy item.
- Play in new tab opens a local snapshot of the current scene. Open it again to pick up edits. The tab does not publish a URL.

| Bölge | İçerik |
| --- | --- |
| Üst | Yeni, Aç, Kaydet, JSON dışa aktar, Undo/Redo, Timeline oynatma, sürekli oynatma (▶ ∞), Pause ve Stop |
| Sol araç çubuğu | Seç, taşı, döndür, ölçekle. Sprite, Spine, Bitmap Text, Graphics, Sound, Particle ve Path araçları modüller geldikçe eklenir. |
| Sol panel | Hierarchy ve Render Layers sekmeleri |
| Orta | Aktif sahne seçici, yakınlaştırılabilen ve kaydırılabilen sahne, seçim çerçevesi, kılavuzlar |
| Sağ | Seçime göre değişen Inspector. Seçim yokken sahne boyutu ve arka plan. |
| Alt | Assets, Timeline ve Scripts sekmeleri. Particle düzenlerken genişletilebilir çalışma alanı. |

## 1 · İlk kullanılabilir sahne

- Aynı projeye sahne ekle, adını değiştir, onayla sil. Sahne değiştirirken her sahnenin içerik ve düzenleme geçmişini oturum boyunca koru. Tüm sahneleri ZIP’e, aktif sahneyi JSON’a kaydet.

- Assets kartlarını tek tıklamayla seç, sürükleyerek sahneye ekle. Atlas, audio sprite ve bitmap font içeriğini çift tıklamayla veya Enter ile aç.

- PNG veya WebP dosyasını sürükle ya da Browse ile seç. Assets üzerine bırakınca kütüphaneye ekle, sahneye bırakınca ayrıca imlecin altında bir Sprite oluştur.
- Sahne veya Hierarchy üzerinden seç. Taşı, döndür, ölçekle, çoğalt, sil ve çizim sırasını değiştir.
- Inspector üzerinden ad, konum, dönüş, ölçek, anchor, alpha, tint ve blend mode düzenle. Tuval ve alanlar eşzamanlı güncellensin.
- Transform panelinde Scale X ve Scale Y negatif değer alabilir. Flip horizontal ve Flip vertical düğmeleri ilgili eksenin işaretini değiştirir. Sahnedeki ölçek tutamacını karşı kenarın ötesine sürükleyerek de nesneyi çevirebilirsin.
- Undo/Redo, Play/Stop, kaydet ve yeniden aç. Eksik görseli işaretle ve yeniden bağlamaya izin ver.

**Kabul denemesi** — Aynı görselden iki Sprite oluştur. Birini döndür, diğerini yarı saydam yap. Taşıma işlemini tek adımda geri al. Kaydet, sayfayı kapat ve yeniden aç. İki nesnenin görünümü ve sırası korunsun.

## 2 · Sahne araçları

- Container ile grupla, kilitle, gizle. Izgaraya ve nesne kenarlarına hizala.
- Render Layer oluştur, nesne bağla veya ayır. Örneğin karaktere bağlı bir etiketi ön planda çiz. Karakter hareket ettiğinde etiket onu takip etsin.
- Assets üzerinden tek sayfalı atlas oluştur, içe aktar ve dışa aktar. Kareyi Inspector üzerinden seç. AnimatedSprite için kare sırasını, FPS, hız, yön ve döngüyü düzenle. Timeline ve Inspector üzerinden Animation, Frame ve Speed anahtarlarını bağımsız düzenle. Bir kareyi sabitle, ardından Play sequence ile devam et.
- Seçim çerçevesinde sekiz ölçek tutamacı, dış köşelerde döndürme alanları ve taşınabilir pivot kullan.
- Bitmap Font dosyasını ve sayfalarını içe aktar. Bitmap Text üzerinde metin, boyut, hizalama ve harf aralığını düzenle.
- Graphics alt araç çubuğundan dikdörtgen, yuvarlatılmış dikdörtgen, daire, elips, yıldız veya çokgen seç. Dolgu ve konturu sonradan düzenle.
- Spine için JSON veya SKEL, atlas ve dokuları birlikte yükle. Skin ve animasyon listelerini dosyadan oku. Loop, Auto Play, hız, önizleme zamanı, mix ve track index ayarlarını sun. Animation, Skin ve Speed anahtarlarını Timeline üzerinden düzenle. Kemik ve bounding box görselleştirmesini Inspector’dan aç.

## 3 · GSAP animasyon paneli

- Timeline duraklatıldığında sahnedeki güncel pozu seç ve sürükleyerek o zamandaki key’leri düzenle. Auto Key açıkken değişen konum, dönüş ve eşit ölçek kanallarına key ekle. Spine Boy örneğinde yürüyüşün bitiş konumunu sürükleyerek ayarla.

- Spine ve AnimatedSprite için Animation anahtarı başına oynatma modu ve hız seç. Tek sefer, döngü, tek gidiş dönüş veya tekrarlanan gidiş dönüş kullan.

- Timeline seçili nesnenin Position X, Position Y, Scale, Rotation ve Alpha özelliklerini ayrı satırlarda gösterir. Cetvelden zamanı seç, ◆ ile anahtar kare ekle veya satıra çift tıkla. İlk değer 0. saniyede tutulur.
- Anahtar kareyi sürükleyerek veya Time alanından zamanını değiştir. Value hedef değeri, Ease in önceki kareden geçişi belirler. Komşu kareler arasındaki zaman farkı GSAP süresini verir.
- İlk deneme için yıldızı 0–0,8 saniyede sağa taşı ve 0,5–0,8 arasında soldur. İmleci 0,6 saniyeye getirince iki değişim birlikte görünmeli. Stop başlangıç konumunu ve alpha değerini geri getirmeli.
- İlk sürümde cetvel saniye gösterir. Kare numaraları ve özel eğri çizimi ileride değerlendirilebilir.

### v0.6 · Sound & Audio Sprite

- Edit modunda yerel ses dosyalarını bağla ve Timeline üzerinde ileri geri sararken sahneyi sessiz tut. Play sırasında ses kliplerini ve JSON audio sprite aralıklarını Timeline ile eş zamanlı oynat. Stop tüm sesleri durdursun.
- Assets’te dalga biçimini göster. Timeline’da klibi sürükleyerek başlangıcını değiştir. Ses düzeyi, hız, döngü ve sessize alma ayarlarını klip başına sakla. Audio sprite kartını açıp bölümleri adlarına göre filtrele. Her sesin dalga biçimini, süresini ve döngü durumunu göster. Tıklayarak seç ve sahneye sürükleyerek klip oluştur.

- Aynı sesi tekrar sürükleyerek bağımsız klipler ekle. Klip sayısını tek bir hoparlör simgesinde göster. Inspector’daki Instance listesinden klip seç ve ilgili Timeline satırını vurgula. Oynatma sırasında simgeyi gizle.

### v0.7 · Script Editor, Component ve Prefab

İlk hedef, bir düğmeye tıklayınca Spine Boy’un zıplaması ve bir ses çalması. Aynı düğmeyi ikinci kez sahneye bırakıp farklı bir animasyona bağlayabilmeliyiz.

- **v0.7.0 · Component ve Run.** Inspector’daki Add Component ile aynı nesneye birden fazla davranış ekle. Her örneğin etkinlik durumu, ayarları ve referansları bağımsızdır. Spine Boy Playground içinde Button, Hover ve SpineController örneklerini dene.
- **v0.7.1 · Script Editor.** Scripts sekmesinde TypeScript dosyası oluştur, örneği kopyala veya düzenle. Derleme hatalarını dosya ve satır bilgisiyle Console’da gör. Aynı script’i farklı nesnelere farklı ayarlarla bağla.
- **v0.7.2 · Paket ayrımı.** Studio, core ve runtime ayrı npm çalışma alanlarıdır. Proje verileri Node’da okunabilir. Oynatıcı proje dosyasından seçilen sahneyi bağımsız yükler.
- **v0.7.3 · Proje biçimi.** Uygulama tek boş sahneyle açılır. Örnekler yalnızca `example-projects/space-example` klasörü açıldığında yüklenir. Eski ZIP ve klasör biçimleri de desteklenir.
- **v0.7.4 · Yapısal düzenleme.** Studio panelleri, oturum ve servisler ayrıldı. Ortak Svelte bileşenleri `Studio UI` klasöründe. [Mimari rehber](architecture.md) paket sınırlarını açıklar.
- **v0.7.5 · Component Registry ve Plugin SDK.** Proje içindeki TypeScript dosyalarından bileşenler ve eklentiler tanımlanır. Inspector grupları, dizileri, nesne, Spine, görsel ve ses referanslarını, olayları ve test eylemlerini gösterir. [Component Lab](example-projects/component-lab/README.md) örneğini açarak deneyebilirsin.
- **v0.7.5+ui.1 · Studio UI/UX.** Scene ile aynı alanda TypeScript sekmeleri, yeniden boyutlandırılabilir paneller, katlanabilir Inspector bölümleri ve çok satırlı Assets görünümü.
- **v0.7.6 · Prefab.** Hierarchy’den bir nesneyi Assets’e sürükleyerek alt nesneleri, component’leri ve kaynak referanslarıyla şablon oluştur. Sahneye bırakılan her örneğe yeni kimlikler ver ve iç referansları o örneğe bağla. Dış sahne referanslarını Inspector’dan ata. Şablon değişiklikleri yalnızca örnekte değiştirilmemiş alanlara yansısın. Özel değerleri Revert ile geri al. Apply seçili nesnenin değerlerini aynı sahnedeki örneklere aktarır. Unpack bağlantıyı kaldırır.

Tek seferlik Timeline önizlemesi ve elle sarma script çalıştırmaz. Sürekli oynatma (Run) sırasında Timeline pozu hesaplandıktan sonra component değişiklikleri uygulanır. Pause durumu korur. Stop veya sahne geçişi dinleyicileri, sesleri ve geçici değişiklikleri temizler.

Kabul testi için iki düğmeye aynı script’i bağla. Birini jump, diğerini shoot olarak ayarla. ZIP’i yeniden aç, Run’da ikisini de dene. Stop sonrasında başlangıç pozu ve Inspector değerleri korunmalı. Örnekler kendi proje klasörlerinde tutulmalı.

### Yerel projeler ve platform oyunu denemesi

- File menüsünden proje klasörü aç veya boş bir klasöre kaydet. ZIP ve klasör aynı sahne ve TypeScript biçimlerini kullanır. Örnek projeler Studio derlemesine girmez.
- Platform oyunu denemesinde editörden açılabilen özgün bir bölüm tasarla. İlk oynanabilir bölümde tuşlarla hareket, zıplama, zemin ve platform çarpışması, kamera takibi, farklı hızlarda kayan arka plan katmanları ve tek düşman olsun.
- Önce tile verisini ve çarpışma katmanını sahnede sakla. Script API’sine nesne oluşturma, kaldırma ve çarpışma olayı ekleyerek mermi, isabet ve düşman yenilgisini bağla. Bölüm verilerini editör kodundan ayrı tut.

### v0.8 · Motion Path Editor

- v0.8.0–5 kapsamında nesneye bağlı göreli yollar, Bézier çizimi, GSAP oynatma, timeline, bağımsız JSON çıktıları ve Motion Lab tamamlandı.

Sonraki geliştirmeler

- Move klibine isteğe bağlı bir hareket yolu bağla.
- Starfield projesindeki Path Studio’dan Freehand, Bézier, Arc, Swirl, Reverse, başlangıç oku ve bitiş işaretini taşı. Eğri tutamaçları tuval dışına uzanabilsin.
- Sabit hız, easing ve yola göre yönelme seçenekleri sun. Yolun şeklini değiştirmek animasyon süresini değiştirmesin.

### v0.8.6–10 · Mesh Rope

- Ortak yol örnekleme, Static, Follow Path, Trail ve Reveal modları, Progress ve offset keyframe alanları, Particle Tail örnek projesi.

### Başka bir PixiJS projesinde oynatma

- Önce tek sahneyi JSON ve kullandığı görsellerle dışa aktar. Görseller değişmediyse yalnızca JSON indirme seçeneği sun.
- Kabul denemesinde yıldızın hareket ve solma animasyonunu boş bir PixiJS uygulamasına yükle. Editör kapalıyken 0,6 saniyedeki konum ve alpha değerlerini editördeki önizlemeyle karşılaştır.

## 4 · Particle ve efektler

- İlk prototipte mevcut rb/particle koduyla Sprite izi dene. Play ve Pause ile kontrol et. Zaman imleci elle taşındığında izi temizle. Sonraki denemede SpineEmitter ile animasyonlu parçacıkları test et.

- Sahnedeki Particle nesnesinden ayrı bir düzenleme paneli aç. İlk örnek hareket eden Sprite’ın arkasında kalan yıldız izi olsun.
- Önce tek emitter ile doku, yayılım açısı, hız, ömür, üretim sıklığı ve burst ayarla. Renk, boyut ve alpha değişimini parçacığın ömrüne göre eğrilerle düzenle.
- Sonra çoklu emitter, preset kaydetme, Timeline senkronizasyonu ve filtre sırası ekle. Aynı efekti farklı sahnelerde kullanabil.

## v0.8.11–v0.8.17 · Project dependencies

- v0.8.11 records inferred and explicitly enabled modules on project manifests.
- v0.8.12 registers optional runtime providers.
- v0.8.13 adds Package Manager beside File.
- v0.8.14 synchronizes managed npm dependencies on folder save.
- v0.8.15 loads Audio and Spine on demand.
- v0.8.16 exports a Vite developer ZIP with selected providers.
- v0.8.17 compares [Motion Lab](example-projects/motion-lab/README.md) and [Component Lab](example-projects/component-lab/README.md).

## v0.9.0 · Camera System

Choose Scene → Camera 2D → Add camera. Set a fixed center or follow a target pivot with offsets in world pixels. Zoom ranges from 0.1 to 10. Optional world bounds limit travel. Select the camera icon to preview its framing. Play applies it and Stop restores the editing view. Deleting a target restores fixed positioning. See [Camera Lab](example-projects/camera-lab/README.md).

## v0.9.1 · Camera components

Add camera creates a container with a Camera 2D component. Attach camera adds it to an existing object. Removing a component preserves its owner. Use Scene → Active camera or Make active on a camera. The selected camera and the active camera may differ. One camera renders at a time.

Select a camera by its hierarchy row or viewport icon. Drag its center to move it, or drag any corner to zoom about the center at a fixed aspect ratio. Choose Object transform for motion paths and position keys. Follow uses the target pivot and world-space offsets instead. Studio upgrades legacy scene cameras when opening projects. See [Camera Lab](example-projects/camera-lab/README.md).

## v0.10.0–3 · Tilemap drawing

1. Select **Add Tilemap** on the left toolbar. In [Space Example](example-projects/space-example/), choose Space Kit to preview its frames. In a blank project import a PNG, WebP or atlas first.
2. Name the map, set its columns, rows and cell width and height, then choose Create. Studio selects the map and opens Tile Palette. You can change these settings in Inspector. For a uniform PNG or WebP sheet, set Sheet columns and Sheet rows to the number of source tiles. Both dimensions must divide evenly. Changing a painted tileset or shrinking the map asks before discarding cells.
3. Pick a tile in Tile Palette. Use Brush for strokes, Eraser to clear, Rectangle for a filled box, or Fill for four-connected cells of the same type. One pointer gesture is one undo step.
4. Use Select and drag across cells. Choose a tile and click Paint, or clear the selection with Clear cells or Delete. Deselect releases the selection. Grid visibility is independent of cell snapping.
5. Close Tile Palette to manipulate the map as an object. Reopen Tile Palette to resume painting. Play hides the editing overlay. Save the project to retain textures and atlas metadata.

The first release accepts up to 65,536 map cells and 4,096 slices per regular image. These are data limits, not performance targets. Each occupied cell uses a PixiJS Sprite with a shared frame texture. Dense level profiling remains future work.

## v0.10.4 · Layers and parallax

Each tilemap is a separate layer. Add tile layer creates an empty sibling with matching dimensions, transform and tileset. Choose the paint target in Tile Palette. Hierarchy controls order, visibility and locks. Parallax X and Y control scrolling independently from 0 to 4. See [Tilemap Lab](example-projects/tilemap-lab/README.md).

## v0.10.5 · Collision metadata

Use Edit collisions on a tilemap to mark Solid, One-way, Hazard or Trigger cells. The editor-only overlay follows the tile grid and hides during playback. Visual edits leave collision markings intact. Physics simulation is planned separately. See [Collision Lab](example-projects/tilemap-lab_collision/README.md).

## v0.10.6–14 · Native components

Select an object and open **Components → Add Component**. Search for Parallax or Camera. Each type can appear once per object. Toggle Enabled, reset defaults, copy and paste into a matching component, or remove it. These actions support Undo. Camera settings and the active camera controls remain in Camera 2D.

Parallax affects an object and its children during camera playback. Set X and Y independently from 0 (screen fixed during pan) to 1 (world speed) or up to 4 (faster foreground). Offsets use world pixels. Package Manager lists built-in components and their scene users. Try [Native Lab](example-projects/native-lab/README.md) for a scripted example.

Older tilemap factors and item cameras convert when opening a project. Save a copy to retain the original format for older versions of Studio. The collision example remains available for testing level exports.

## v0.11.0 · Optional 2D physics

Use Components → Add Component on a scene root. Add Collider2D alone for a fixed obstacle. Add Rigidbody2D to simulate gravity and set an initial velocity in pixels per second. Positive Y points down. Switch Dynamic off to make a body fixed. A rigid body without a collider moves without contacts.

Collider2D uses a box centered on the pivot with local width and height, friction, restitution and an optional sensor flag. On a tilemap it reads the collision grid. Solid blocks movement, One-way permits upward passage, and Hazard and Trigger report contacts without blocking motion. Painted metadata alone does not activate physics.

Use Play continuously in Studio. Timeline preview leaves physics off. Stop restores the authored pose. In the standalone player, use play or seek and inspect getContacts() after each advance. Try [Physics Lab](example-projects/physics-lab/README.md).

The first version uses root objects, axis-aligned boxes, locked rotation and fixed terrain. Keep collider layers at world parallax and avoid animating physics positions. Put animated artwork under a root body. Gameplay input and script callbacks are planned for the Gameplay SDK.

## v0.12.0 · Gameplay SDK

The v0.17.x script context groups host transforms, scene queries, input, physics, cameras, simulation time, audio and events. Inspector text references accept text and bitmap text and follow internal prefab copies. Existing flat calls still work. [Night Relay](example-projects/infinite-runner/scripts/Runner.ts) demonstrates grouped commands.

[Gameplay Lab](example-projects/gameplay-lab/README.md) combines keyboard movement, grounded jumps, a tracking camera and contact callbacks. Select Hero to edit speed and jumpSpeed. Use Play continuously for scripts. The [SDK guide](packages/sdk/README.md) covers both script and standalone APIs.

## v0.13.0 · Particle Editor

Open **Particles** from the left toolbar. Create a standalone emitter or add Particle Emitter to a selected object from Components. Each object can carry one emitter. Combine multiple objects for layered effects. Select Rocket or Starburst in [Particle Lab](example-projects/particle-lab/README.md) to compare trails and bursts.

Choose a white square, an image or an atlas frame. Rate sets particles per second and Burst adds a group at the start of each cycle. Set Rate to zero for bursts alone. Positive Y points down, zero degrees points right, and positive angles turn clockwise. Speed is the nominal velocity with seeded variation. Size, alpha and color interpolate between editable lifetime points. Choose normal or additive blending.

Use the particle time slider to scrub the scene. Presets keep the current texture when chosen from the menu. Exported presets save the texture path and frame name. Import the same image or atlas before loading the preset into another scene. A preset contains the effect settings only. Use a prefab for the object and its animation.

## v0.13.1 · Behavior cards and floating tools

Particle Editor and Tile Palette share a movable, collapsible window. Open Particles from the toolbar or the Inspector. Open Tile Palette from a selected tilemap. The bottom tabs remain available. Drag the purple marker to move a standalone emitter or edit the local offset of an attached effect. Play hides the handles.

The behavior picker offers 16 variants across spawning, movement, rotation, color, opacity, size and blending. Combine categories freely. Only one variant per category is allowed. Switch variants in the card, disable a card to preserve its values or remove it. Lifetime curves support 2–32 points with fixed times at 0 and 1 and editable intermediate times. Random color picks from a palette per birth.

### v0.14 · Skybridge Creek

[Platform Game](example-projects/platform-game/README.md) combines Spine locomotion and shooting, bounded camera follow, Rapier collisions, linked patrols, checkpoints, HUD, audio, particles, victory and restart. Studio and the standalone host share the same game script.

## v0.16 · Build and distribution

File → Build Web Game… previews or exports one selected scene. Project ZIP retains editable source. Web ZIP packages only playback data and compiled bindings with the standalone player. Hosting and storage are user-managed.

## v0.16.11–15 · Studio workspace

- Use View → Frame All (Shift+F) to see long levels. Space-drag or middle-drag pans. Wheel zoom keeps the point under the cursor in place. Focus the selection with F or double-click its hierarchy name. Fit returns to the game frame.
- Drag empty space to select visible unlocked objects. Shift adds to the selection. Ctrl or Cmd toggles individual items. Playback returns to the game frame and Stop restores the editing view.
- Settings → Grid & Snapping configures cell dimensions, aspect lock, offset, subdivisions, major lines, colors, opacity and angle increments. Match selected tilemap uses axis-aligned tile dimensions. Alt bypasses movement snapping. View toggles grid, snapping and rulers independently.
- Use Project for package management, Web builds and developer exports. New and Close Project return to a blank workspace after confirmation when there are unsaved edits.

The hierarchy reveals a selected object through collapsed ancestors and scrolls only the list. Scenes with at least 100 items start with groups collapsed. The group control beside the scene name expands or collapses the tree.

## Studio workspace · v0.16.16–20

- View → Show Rulers. Drag a guide out of either ruler, double-click to set a world coordinate or delete it, or drag it back to the ruler. Guides belong to an open scene and expire when the project closes. Snap to Guides targets the moving pivot. Smart Guides align edges and centers. Hold Alt while dragging to bypass snapping.
- Settings → Select Parent Groups picks the outermost group. Alt-click reaches a child. Ignore Tile Layers passes through tilemaps. Marquee Fully Inside selects only enclosed bounds.
- The Inspector selection section edits alpha, tint and blend across unlocked roots. Distribute X/Y spaces three or more centers evenly between the two outer centers. The active object keeps its own controls below.
- Right-click the scene for selection commands. View filters camera, emitter and sound markers independently.
- Ctrl/Cmd K opens command search. Settings → Keyboard Shortcuts adds Alt + Shift + letter bindings alongside defaults. Window → Saved Layouts stores panel dimensions and the active footer tab locally. Reset Layout leaves named layouts intact.

## v0.18 Project browser

Toggle Project folders to navigate nested paths. Search within a folder or use the type filter. Right-click entries for available actions. Drag within the same resource root to move files or folders. The Inspector shows usage in the current scene. Empty folders are stored as editor metadata. Save the project to persist changes. Removing a resource from the project leaves its original source file on disk.

When opening a folder or ZIP with a file manifest, choose replacements for missing media. Keep the original extensions. Cancel to keep the current project, or save after relinking to write replacements at their expected paths. Missing scripts and scene files require restoring the originals.
