# Paket içerikleri gerçekten çalışıyor mu? (denetim — 2026-12)
**Yöntem:** `tests/plans-enforcement.test.js` her limit anahtarının sunucu kodunda (varsayılan tablo dışında) kullanıldığını denetler; `tests/billing.test.js` ödeme akışını sahte Stripe ile sınar.

## Doğrulanan (sunucuda uygulanan) limitler
memory, templates, tasks, watches, miniapps, meetings, mcpServers, mcpCalls/aiCredits (kredi), taskMinMinutes, watchMinMinutes, kbDocs, shares, follows, plans.

## DOĞRULANMAYAN pazarlama vaatleri (fiyat bölümü metinleri)
Aşağıdakiler `index.html` fiyat kartlarında yazıyor ama bu depodaki Cloud Code limit tablosunda karşılığı yok; başka bir arka uçta (sohbet/video/ses servisleri) sunucuda uygulandığı **doğrulanamadı**:
- "Günlük 100 / 2000 / sınırsız AI sorgusu"
- "Ayda 3 proje oluşturma", "Video oluşturma (ayda 10)", "Sesli sohbet (60 dk/gün)"
- "1 / 100 iş ilanı", "20 / 100 AETHRION API anahtarı"
**Karar:** Bu vaatlerin sunucu tarafı kotası doğrulanıp test edilene kadar satış metinlerinde "doğrulandı" sayılmaz. Sahip: ilgili servislerde kota olduğunu canlıda doğrula ya da kartlardan çıkar.
