# AETHRION Operasyon Ekibi (80 çalışan + Yönetmen)

Yalnızca kurucu/admin görür: menü → KURUCU → **Operasyon Ekibi**. Ziyaretçilere açık "AI Workforce" (74 uzman) ayrıdır.

## Panel
- Sanal ofis: 13 oda (12 bölüm + GitHub Arka Plan Ekibi), her çalışan kendi masasında; yeşil=aktif, gri=devre dışı, kırmızı=kapalı/hata, sarı=uyarı.
- Çalışana tıkla: **Aktif et / Devre dışı bırak / Kapat / Çalıştır / Göreve ekle**. Toplu: *Hepsini aktif et / devre dışı bırak*.
- Devre dışı veya kapalı çalışan görev almaz, Yönetmen onu seçmez. Durumlar `AethrionOpsWorkerState` sınıfında saklanır.
- Canlı terminal, sistem sağlığı ölçümü ve Yönetmen'e görev verme aynı sayfada.

## Arka plan (GitHub)
`.github/workflows/aethrion-ops-team.yml` saatte bir (ve elle) `scripts/ops-team-runner.js` çalıştırır:
sözdizimi, kırık bağlantı, dosya bütünlüğü, SRI, sürüm kapısı, Cloud Code sürüm uyumu ve canlı site erişimi.
Her bulgu ilgili çalışana atanır ve `aethrionOpsIngest` ile Back4App'e yazılır; panelde "GitHub arka plan turu" kartında görünür.

### Kurulum (bir kez)
1. Back4App → Cloud Code → Environment variables bölümünde `AETHRION_OPS_INGEST_TOKEN` tanımlayın (≥24 karakter). Cloud Code bu değeri önce özel ortam değişkeninden, bulunamazsa `Parse.Config` içindeki aynı adlı ayardan okur; iki yerde de varsa değerleri aynı tutun.
2. GitHub → Settings → Secrets: `OPS_INGEST_TOKEN` (aynı değer), `B4A_APP_ID`, `B4A_JS_KEY`. İsteğe bağlı değişken `SITE_URL`.
3. `back4app/main.js` dosyasını Back4App'e yükleyip deploy edin (build id `2026-11-11-ops80-office`).
4. GitHub → Actions → "AETHRION Operasyon Ekibi" → Run workflow.

Çalışanlar rapor/plan/taslak üretir; dış işlem (mail, dosya yazma) JARVIS/AETHRION AI bağlantılarında ve onayla yapılır.
