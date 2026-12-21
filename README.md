# Pixi Prototype Editor

Yerel görselleri, sprite sheet’leri ve Spine animasyonlarını tarayıcıda aynı sahnede birleştirip PixiJS ile denemek için tasarlanan modüler bir 2D editör.

Sahneleri JSON olarak dışa aktarıp başka PixiJS projelerinde kullanmayı hedefliyoruz. Küçük bir oynatıcı, sahne dosyasını ve ilişkili görselleri yükleyip GSAP animasyonlarını editördeki gibi oynatacak.

Örneğin bir yıldızı sahneye bırak, uçacağı yolu çiz ve Play ile hareketi izle. Daha sonra aynı harekete parçacık izi ve varış sesi ekle. Stop ile başlangıç düzenine dön.

## İlk prototipi çalıştırma

Node.js 24 ile test edildi. Proje klasöründe `npm ci` ve ardından `npm run dev` çalıştır. Terminaldeki yerel adresi aç. Üretim derlemesi için `npm run build`, ardından Chrome kurulu bir makinede tarayıcı testi için `npm test` çalıştır.

1. Örnek sahnede Space ile oynat veya duraklat. Stop ile başlangıca dön.
2. PNG veya WebP görselini sahneye bırak. Yalnızca kütüphaneye eklemek için Assets paneline bırak. Hierarchy üzerinden çizim sırasını, Inspector üzerinden dönüşümleri ayarla.
3. Timeline cetvelinde bir zaman seç. Inspector veya Timeline satırındaki ◆ ile anahtar kare ekle. Kareyi sürükleyerek zamanını, Value alanından değerini değiştir. Ease in, önceki kareden seçili kareye geçişi belirler.
4. Ctrl+S ile görselleri ve scene.json dosyasını içeren ZIP indir. Klasör simgesiyle bu ZIP dosyasını yeniden aç. Otomatik kayıt yok.

## Başka bir PixiJS projesinde kullanma

İlk aktarımda ZIP içeriğini hedef projenin statik dosya dizininde bir klasöre çıkar. Görseller ve yolları değişmediği sürece sonraki düzenlemelerde Export JSON ile sadece scene.json dosyasını güncelle.

PixiJS 8 ve GSAP 3 kullanan TypeScript projesine [runtime.ts](runtime.ts) dosyasını kopyala. Aşağıdaki örnekte app, başlatılmış PixiJS uygulamasıdır.

```ts
import { loadScene } from "./runtime";

const view = await loadScene("/lunar/scene.json");
app.stage.addChild(view.container);
view.timeline.play();
// Sahneyi kaldırırken view.destroy() çağır.
```

Oynatıcı hedef uygulamanın tuval boyutunu ve arka planını değiştirmez. Bu değerleri view.scene üzerinden okuyabilirsin. İlk sürüm tek sahne, Sprite ve sayısal GSAP animasyonlarını destekler. Spine, ses, parçacık ve yol düzenleme henüz geliştirme planında.

- [Özellikler ve geliştirme sırası](features.md)
- [Teknoloji önerileri ve açık kararlar](tachstach.md)
