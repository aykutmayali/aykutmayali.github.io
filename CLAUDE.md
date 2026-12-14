# aykutmayali.com — çalışma kılavuzu

Kişisel site ve ürün sayfaları. GitHub Pages reposu (`aykutmayali/aykutmayali.github.io`), özel alan adı `aykutmayali.com` (`CNAME`). İçerik İngilizce ve Türkçe; kaynak İngilizce sayfalardır.

Bu klasör ortak takip sisteminin bir parçası. Genel kurallar, zamanlanmış görevler ve merkez tablo `/Volumes/KIOXIA/Github/Personal-Automation-Center/CLAUDE.md` içindedir; burada yalnızca siteye özgü kurallar yazılıdır.

## Ana dosyalar

- `index.html`: ana sayfa (İngilizce kaynak).
- `products/index.html`: ürün listesi; Gumroad ve sitedeki kartlar burada.
- `llms.txt`, `robots.txt`, `sitemap.xml`, `404.html`, `CNAME`, `.nojekyll`.
- `googleea6275be9c7fdf2a.html`: Google site doğrulama dosyası (isim desenine göre). Silinmez.
- `ba139feeb9372896887b0f01ca60d2e8.txt`: kök dizindeki düz metin dosyası; içeriği bu kılavuzda incelenmedi, silinmez.
- `tools/build_i18n.py` + `tools/i18n_meta.json`: Türkçe sayfaları (`tr/...`) ve `sitemap.xml`'i İngilizce kaynaklardan üretir. Sayfa listesi `PAGES` ve `EXTRA` sabitlerinde.
- `.github/workflows/i18n.yml`: `main` dalına push'ta `build_i18n.py` çalıştırır; `tr/**` ve `sitemap.xml` değişiklikleri tetiklemez. Workflow `contents: write` izni ile çıktıyı repoya yazar.
- `readiness/`: AI Shopping Readiness aracı (`app.js`, `checks.json`, `config.js`, `readiness.css`, `index.html`) ve `method.html`, `about.html`, `terms.html`.
- `leftoff/`: LeftOff sayfası (`index.html`, `og.png`, `media/`, `privacy/`). Kod ayrı repoda (`aykutmayali/chatGpt-assistant`).
- Ürün alt klasörleri (her biri kendi `index.html`'i ve görselleriyle): `ai-shopping-kit/`, `ls-exit/`, `retrace-exit/`, `is-audit-workspace/`, `trade-tax-agent-env/`, `etsy-beauty-trackers/`, `cnc-quote-workbook/` (görseller: cover, customer-quote, machine-rates, quantity-breaks), `cnc-hourly-rate-calculator/`.
- `tr/`: otomatik üretilen Türkçe sayfalar. **Elle düzenlenmez**; değişiklik İngilizce kaynakta yapılıp betik yeniden çalıştırılır.

## Nasıl çalışır / nasıl çalıştırılır

- İngilizce sayfayı düzenle → `python3 tools/build_i18n.py` (gerekli paket: `beautifulsoup4`). Betik `tr/` ve `sitemap.xml`'i yeniler.
- Metinler `data-en` / `data-tr` öznitelikleriyle eşleşir; Türkçe metni yalnızca bu öznitelikte değiştir.
- Yayın: `main`'e push → GitHub Pages. Bulut oturumundan push edilir (`gh` erişimi var). Mac'teki kopya `git pull --ff-only` ile eşitlenir.
- Satışa açık bir ürünün sitedeki metni, teslim edilen dosyayla aynı olmalı (genel kural). Ürün kartı değişirse `products/index.html` ve ilgili ürün sayfası birlikte güncellenir.

## Bekleyen işler (14 Aralık 2026 itibarıyla)

- **LeftOff fiyatı 29 $'a güncellenecek** (tek seferlik görev, `trig_01YN2yJNzvJewYaKSZb6PeUJ`, 14 Ocak 2027 10:07 TR). Görev `chatgpt-assistant/site/template.html` ve `i18n.json` ile bu repodaki `products/` kartını ("Free · Pro $29") değiştirip build + push yapacak. Görev öncesinde bu repoda yeni değişiklik varsa çakışmayı kontrol et.
- **aykutmayali.com 30 günlük SEO ve kit satış kontrolü** (salt okuma, `trig_01B72QKVGvg5XfKX9DxVpvGH`, 6 Ocak 2027 10:17 TR). 6 Aralık 2026'da yayınlanan SEO düzeltmelerini (Product/FAQ/Breadcrumb schema, `/tr/` sayfaları, llms.txt, sitemap) izler.

## Güncel durum (14 Aralık 2026)

- Çalışma ağacı temiz; son commit `03caac1` ("Rebuild Turkish pages and sitemap").
- Son dönem commit'leri: LeftOff Product Hunt rozeti, ürün sayfalarının Gumroad teslim dosyalarıyla eşitlenmesi, CNC çalışma kitabı ve hesap makinesi sayfaları.
- Ürün sayfalarında kullanılan fiyat ve dosya bilgileri Gumroad'daki gerçek ürünle eşleşmeli; eşleşmiyorsa önce `Personal-Automation-Center/projeler/gumroad-urunler.md` kontrol edilir.
