# Bio Gurme Astro

Bio Gurme’nin mevcut sitesindeki 29 sayfayı aynı adreslerde sunan Astro projesi. Sayfa içeriği build sırasında HTML’e çevrilir. İletişim formu, mevcut Fluent Forms kayıt ve bildirim akışına bağlanır.

## Yerel önizleme

Node.js 24 LTS ile çalıştırın.

```sh
npm ci
npm run check
npm run dev
```

Şu komutlar üretim derlemesini sıkıştırma ve önbellek başlıklarıyla yerelde çalıştırır.

```sh
npm run build
npm start
```

İçerik `src/content` altında, sayfa başlıkları ve açıklamalar `src/data/pages.json` dosyasında, ortak bileşenler `src/components` altında tutulur. Mevcut site haritası adresleri build sırasında üretilir. Ürün ve tarif şeması, sayfada yayımlanan bilgilerden oluşturulur.

## Docker ve Coolify

GitHub deposunun `main` dalını Coolify uygulamasına bağlayın. Build Pack olarak kök dizindeki `Dockerfile` dosyasını kullanın ve uygulama portunu `4321` olarak ayarlayın. GitHub push webhook’u ile otomatik dağıtımı etkinleştirin.

- Önizleme derlemesi varsayılan olarak `PREVIEW_SITE=1` ile dizine eklenmeye kapalıdır.
- Üretim için `PREVIEW_SITE=0` build argümanı gerekir. Canonical URL’ler mevcut `www.biogurme.com.tr` alan adını kullanır.
- Docker üzerinden alınan üretim derlemesi mevcut GA4 akışını (`G-3HG2SEYS3H`) kullanır. `PUBLIC_GA_ID` build argümanıyla üretim akışı değiştirilebilir.
- Çalışma zamanında `CONTACT_WORDPRESS_ORIGIN` mevcut WordPress formunu sunan kökü gösterir. Önizleme bu değişkeni boş bıraktığında müşteri kutusuna e-posta göndermez. Ana alan adı Astro’ya geçtiğinde WordPress kendi HTTPS adresinden erişilebilir olmalıdır. Bu değişkeni o adrese ayarlayın.

```sh
docker build -t biogurme-web .
docker run --rm -p 4321:4321 biogurme-web
```
