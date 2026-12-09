# AETHRION Suite (Kasım 2026)

Yeni özellikler ve nerede çalıştıkları. Hepsi menüde "KİŞİSEL ASİSTAN" grubunda (yönetim politikası "KURUCU" altında).

| Özellik | Kimler | Limit (varsayılan: Üye / Pro / Takım-Beta / Admin) |
|---|---|---|
| Hafıza ve Kişiselleştirme, Gizlilik Modu, akıllı model yönlendirme | Herkes (giriş yapmış) | not: 50 / 500 / 1000 / sınırsız |
| Ajan Şablonları (16 hazır + kendi şablonların) | Herkes; oluşturma izni yönetici politikasıyla kısıtlanabilir | 3 / 20 / 50 / sınırsız |
| Görevler ve Site İzleme | Herkes | görev 2/20/50, izleme 2/10/30; en sık 360 dk (Üye) / 60 dk |
| Bildirim ve Onay Merkezi + denetim günlüğü | Herkes | — |
| Mini Uygulama Üretici | Herkes | 3 / 30 / 100 |
| Toplantı Notları | Herkes | 5 / 60 / 200 |
| MCP Sunucuları | Pro, Takım, Beta, Admin, Kurucu | sunucu 5/15/50, günlük çağrı 300/1000 |
| Plan ve Ödeme (Stripe) | Herkes | — |
| Uygulamayı Yükle (PWA) | Herkes | — |
| Yönetim Politikası | Admin, Kurucu | limitleri paket bazında değiştirir |
| Operasyon: çalışan başına günlük limit, toplu kapat, `@çalışan`, Telegram komutları | Kurucu/Admin | — |

Günlük yapay zekâ kredisi (görev, mini uygulama, toplantı özeti): Üye 10, Pro 100, Takım/Beta 300, Admin 2000. Limitler sunucuda uygulanır (`back4app/aethrion-suite.js`); menü kapısı yalnızca kolaylıktır.

## Kurulum (sizin yapacaklarınız)
1. `back4app/` klasörünü (main.js, aethrion-suite.js, emsyllis-identity.js) Back4App Cloud Code'a yükleyin.
2. Back4App ortam değişkenleri: `AETHRION_OPS_INGEST_TOKEN` (en az 24 karakter). Ödeme için: `STRIPE_SECRET_KEY`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_TEAM` (Stripe'ta aylık abonelik fiyatları). Ödeme anahtarı yoksa Plan paneli "henüz etkinleştirilmedi" der.
3. GitHub Secrets: `OPS_INGEST_TOKEN` (yukarıdakiyle aynı), `B4A_APP_ID`, `B4A_JS_KEY`; Telegram için `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`. Repo değişkeni `SITE_URL`.
4. Saatlik operasyon turu kullanıcı görevlerini ve abonelik senkronunu da çalıştırır (`aethrionSuiteTick`); Telegram botu 5 dakikada bir komutları işler.

## Sınırlar (dürüst notlar)
- Gerçek Stripe, gerçek AI yanıtı, gerçek MCP sunucusu ve Telegram ile canlı deneme yapılmadı; testler sahte Parse/sahte sunucu ile.
- Ödeme webhook'suz çalışır: dönüşte oturum doğrulanır, iptaller saatlik turda senkronlanır (en geç ~1 saat gecikme).
- Zamanlanmış görevler GitHub turuna bağlıdır: en sık 60 dk.
- WhatsApp komutları Meta Business API gerektirir; yapılmadı. Masaüstü kontrolü (UI-TARS tarzı) bu sürümde yok; mevcut masaüstü ajanı yerel onayla çalışmaya devam eder.
- Google giriş betiği (`accounts.google.com/gsi/client`) sürümsüz yüklendiği için SRI konamaz.
- MCP köprüsü SSRF için alan adı çözümlemesi yapar; DNS değişimi yarışı teorik olarak mümkündür, yalnızca https ve 443 portu kabul edilir.
