# Stripe webhook kurulumu (sahip yapar — test modunda başla)
1. Stripe **test modu** → Developers → Webhooks → Add endpoint: `https://www.aethrion.dev/api/stripe-webhook`
   Olaylar: `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`, `invoice.payment_succeeded`, `charge.refunded`, `charge.dispute.created`.
2. Vercel (Project → Settings → Environment Variables): `STRIPE_WEBHOOK_SECRET` (whsec_...), `STRIPE_EVENT_SECRET` (24+ rastgele karakter), `AETHRION_PARSE_APP_ID`, `AETHRION_PARSE_REST_KEY`.
3. Back4App (Config veya ortam): `STRIPE_EVENT_SECRET` (Vercel'dekiyle AYNI), `STRIPE_SECRET_KEY` (test için sk_test_...), `STRIPE_PRICE_PRO`, `STRIPE_PRICE_TEAM`. Cloud Code'u yeniden dağıt.
4. Test: Stripe CLI ile `stripe trigger customer.subscription.deleted`; Back4App'te `AethrionStripeEvent` sınıfında kayıt oluşmalı.
5. Canlıya geçiş (sk_live): yalnızca test modunda uçtan uca denedikten sonra, kendi onayınla.
Kurallar: kart bilgisi sistemde tutulmaz; `past_due` için 7 gün ek süre; iptal/unpaid/itiraz anında plan düşer.

## Stripe hazır değilken: sipariş akışı (şu an çalışır)
"Paketi yükselt" → Stripe yapılandırılmamışsa sipariş oluşur (referans kodu + `PAYMENT_INSTRUCTIONS` talimatı). Yönetici (admin/founder) hesabıyla **Paketler** penceresinde "Bekleyen siparişler" listesinden Onayla/Reddet yapılır; onay paketi 31 gün açar. Süresi dolanları düşürmek için sipariş modülünün günlük işi `aethrionOrdersSweep` Back4App Jobs'ta zamanlanmalı.

## Güvenlik sertleştirmesi (eşzamanlılık, denetim)
- Sipariş onay/ret: sunucuda atomik `claims` sayacıyla tek kazanan; aynı siparişe eşzamanlı istekte yalnızca biri geçer, ödeme kaydı tek oluşur (`manual_<ref>` kaydı varsa yeniden kullanılır). Hata olursa talep geri bırakılır.
- Yönetici işlemleri `<Sınıf>OrderAudit` sınıfına yazılır (onay, ret, reddedilen ve yetkisiz denemeler; yönetici, sipariş, IP). Onay/ret/liste istek sınırlıdır.
- Bekleyen siparişler 14 gün sonra `expired` olur (günlük `OrdersSweep`); eski siparişe ödeme talimatı verilmez. "Siparişlerim" listesi talimat (IBAN) döndürmez; talimat yalnızca giriş yapmış kullanıcıya, kendi taze bekleyen siparişi için verilir.
- Stripe webhook: olay önce `processing` kaydıyla talep edilir; eşzamanlı tekrarlarda en erken talep kazanır, diğerleri `duplicate` döner. İşlem başarısızsa kayıt `error` olur ve Stripe'ın yeniden denemesi işlenir. Back4App'ta `<Sınıf>OrderAudit` sınıfının istemci yazma izni (CLP) kapalı olmalıdır.
