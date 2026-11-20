# AETHRION JARVIS — Video 2–5 Analysis and Implementation Contract

**Durum:** 8 Kasım 2026 itibarıyla çalışma dalı dokümanı. Bu belge, videolarda anlatılan iş akışlarını gereksinime dönüştürür; tamamlanmamış özellikleri canlıymış gibi göstermez.

## 1. Video 2 — QR ile telefon–bilgisayar bağlantısı

Beklenen deneyim:
1. Kullanıcı bilgisayardaki AETHRION JARVIS masaüstü eşlikçisinde **Telefonu bağla** seçeneğini açar.
2. Masaüstü, imzalı hesaba bağlı ve kısa süreli bir eşleştirme isteği üretir.
3. QR kod telefon kamerasıyla taranır; telefon AETHRION mobil arayüzünü açar.
4. İki cihazda da cihaz adı ve hesap bilgisi gösterilir; kullanıcı iki tarafta onaylamadan eşleştirme tamamlanmaz.
5. Telefon, masaüstüne ses/metin görevi gönderir; masaüstü görevi ve gereken izinleri gösterir.
6. Yetki verilen görevler ilerleme olaylarıyla izlenir. Kullanıcı oturumu, cihazı veya görevi anında iptal edebilir.

Güvenlik gereksinimleri:
- QR kod uzun ömürlü token, Parse session token, API key veya refresh token içeremez.
- Eşleştirme verisi en az 128 bit kriptografik rastgelelikten türetilir, tek kullanımlıktır ve en geç 120 saniyede sona erer.
- Sunucu yalnızca token özeti saklar; deneme sınırı, hesap bağlantısı, cihaz kimliği, nonce ve tekrar oynatma koruması uygular.
- Mobil ve masaüstü tarafında karşılıklı onay gerekir. Cihazı sonradan iptal etmek mevcut oturumları da geçersiz kılar.
- Ağ üzerinden masaüstü kontrolü TLS olmadan açılmaz. Düz HTTP ile `0.0.0.0` üzerinde uzaktan komut kabul eden bir sunucu güvenli çözüm değildir.
- Telefon kamerası, bilgisayar kamerası, mikrofon ve ekran paylaşımı ayrı ayrı kullanıcı işlemi ve platform izni ister; hiçbir akış arka planda başlayamaz.
- QR eşleştirme, dosya erişimi veya işletim sistemi kontrolüne kendiliğinden yetki vermez. Her araç için ayrı izin kapsamı vardır.

**Mevcut durum:** Depoda `jarvis_server.py`, masaüstü companion, QR challenge broker, device registry veya WebRTC mobil kamera rölesi bulunmuyor. Bu nedenle video içindeki `python jarvis_server.py` komutu henüz çalıştırılabilir bir AETHRION özelliği değildir. Güvenli TLS ve hesap eşleştirme altyapısı olmadan sahte bir QR ekranı eklenmeyecektir.

## 2. Video 3 — Production güvenlik kapıları

Canlıya çıkmadan önce aşağıdaki kontroller ayrı ayrı kanıtlanmalıdır:

| Alan | Beklenen kontrol |
|---|---|
| Authentication | Her korumalı istekte geçerli Parse oturumu; oturum iptali ve zaman aşımı testleri |
| Authorization | Kayıt, proje, cihaz, dosya ve görev sahipliği sunucuda doğrulanır; istemciden gelen rol bilgisine güvenilmez |
| Input validation | Tür, uzunluk, biçim, enum ve izin verilen alanlar doğrulanır |
| XSS | HTML çıktıları bağlama uygun kaçışlanır; kullanıcı içeriği yürütülebilir HTML olarak eklenmez |
| Injection | NoSQL operatör enjeksiyonu, path traversal, SSRF ve komut enjeksiyonu testleri |
| Rate limiting | Kullanıcı/cihaz/işlem/provider kapsamı; hassas işlemlerde limit deposu arızasında fail-closed |
| CSRF/CORS | Parse oturum mimarisine uygun CSRF koruması; yalnızca izinli origin listesi; CORS kimlik doğrulama yerine geçmez |
| Exceptions | Kullanıcıya genel hata; ayrıntılı tanı yalnızca erişimi kısıtlı sunucu logunda |
| Dependencies | Kilit dosyaları, `npm audit`, Python bağımlılık taraması ve lisans envanteri |
| Secrets | API anahtarları, OAuth refresh token ve masaüstü cihaz sırları yalnızca sunucuda/işletim sistemi güvenli deposunda |
| Logs | Token, parola, özel konuşma metni ve hassas dosya içeriği loglanmaz |
| Release | CI, önizleme, manuel entegrasyon testi, yedek ve rollback; Back4App ile frontend ayrı sürümlenir |

### Bu çalışma dalında düzeltilen bulgular
- Önceki sesli sohbet ve tek kare ekran okuma kodunda rate-limit hatası yakalanıp yalnızca loglanıyor, işleme devam ediliyordu. Bu akışlar artık katı limit fonksiyonunu kullanıyor ve limit denetimi başarısız olduğunda istek reddediliyor.
- Canlı ekran akışı ve hatırlatıcı oluşturma da katı limit fonksiyonuna taşındı.
- HTML dosya üretiminde kullanıcı başlığı/içeriği doğrudan HTML'e ekleniyordu; yeni kod HTML özel karakterlerini kaçışlıyor ve içerik/başlık boyutlarını sınırlandırıyor.
- Dosya analizinde belge içeriği için açık bir güvenilmeyen-veri sınırı eklendi.
- Ekran görüntüsü açıklama isteği, Base64 biçimi ve boyutu sınırlandırıldı; ekran metninin talimat olarak yürütülmemesi ayrıca istendi.
- Hatırlatıcı tarihi gerçek takvim tarihi ve saat biçimi açısından doğrulanıyor.

### Açık güvenlik borcu
- Katı limit fonksiyonu veritabanı hatasında isteği reddeder; ancak sorgu ve kayıt işlemi atomik bir sayaç değildir. Eşzamanlı çoklu istek yarışına karşı dağıtık/atomik limit deposu ayrıca tasarlanmalıdır.
- Büyük Cloud Code dosyasındaki tüm işlevler için CORS, CSRF, SSRF, rol/ACL, hata yanıtları ve log gizliliği denetimi tamamlanmış değildir.
- Statik CI kontrolü canlı sağlayıcı, oturum, veritabanı, kamera/ekran izni veya eşzamanlılık testi yerine geçmez.

## 3. Video 4 — Ham videodan onaylı YouTube yayınına

Hedef akış:
1. Kullanıcı yalnızca belirttiği klasörü veya video dosyasını seçer. Uygulama tüm diski taramaz.
2. FFprobe benzeri medya incelemesi süre, codec, çözünürlük, kare hızı ve ses kanallarını okur.
3. Whisper uyumlu konuşma tanıma, kelime/cümle zaman damgalı transkript üretir.
4. Sessizlik, tekrar ve sahne değişimi analizi olası kesitleri önerir. Kullanıcının belirlediği eşiklere göre duraklamalar işaretlenir; anlamlı nefes ve cümle araları körlemesine silinmez.
5. JARVIS, kaynak video zamanlarını koruyan bir EDL (edit decision list) üretir. Kullanıcı önizler, kesimleri düzenler ve onaylar.
6. FFmpeg işi kaynak dosyayı değiştirmeden ayrı bir hedefe çıktı verir. İşlem sınırlandırılmış kaynak kullanımıyla yürütülür; model metninden rastgele shell komutu oluşturulmaz.
7. Çıktı kalite kontrolünden geçer: dosya açılabiliyor mu, ses/video eşleşiyor mu, süre/codec/çözünürlük doğru mu, altyazı zamanlaması tutarlı mı?
8. Başlık, açıklama, etiket, bölüm ve görünürlük ayarı taslak olarak gösterilir.
9. Kullanıcı kanal, görünürlük ve metadata'yı onayladıktan sonra resmi YouTube Data API üzerinden yükleme başlar.
10. Resumable upload, ilerleme, tekrar deneme ve API sonucu doğrulanır. Yalnızca doğrulanmış video ID ve durum döndüğünde tamamlandı denir.

YouTube bağlantısı için:
- Kullanıcının Google hesabı, açık OAuth izni ve YouTube Data API etkin bir Google Cloud projesi gerekir.
- Yalnızca gereken `youtube.upload` kapsamı istenir. OAuth refresh token tarayıcıya veya Git deposuna yazılmaz; güvenli sunucu tarafı depoda tutulur.
- Herkese açık yayınlama, özel video yükleme ile aynı değildir. Kullanıcı görünürlük seçimini ve son gönderimi açıkça onaylar.
- Yükleme ve yayınlama kullanıcı adına dış dünyada gerçekleşen eylemdir; önizleme/onay adımı atlanamaz.

**Mevcut durum:** Back4App içindeki `videoStudioProcess` şu an senaryo, Reels fikri, video URL analizi ve kesit önerisi gibi metin çıktıları üretip TXT dosyası kaydediyor. Mevcut kodda Whisper, FFmpeg render hattı veya YouTube OAuth/video upload uç noktası tespit edilmedi. Bu nedenle video 4 iş akışı tamamlanmış değildir.

## 4. Video 5 — Orb durumları ve yerel komutlar

Görsel sözleşme:
- Yeşil: Listening — mikrofon/ses tanıma gerçekten etkin.
- Sarı: Thinking — asistan bir istek üzerinde çalışıyor.
- Mavi: Speaking — ses sentezi gerçekten oynatılıyor.
- Kırmızı: Error — işlem hatası veya izin reddi.
- Acting/Paused/Idle: ayrıca adlandırılır; yalnızca gerçek durumla eşleşir. Renk tek başına bilgi taşımaz; metin ve erişilebilir durum da gösterilir.

Komut alanları:
- Uygulama açma/kapatma, medya kontrolü, CPU/RAM/batarya bilgisi ve güvenli terminal görevi web sayfasının tek başına sağlayabileceği haklar değildir. Bunlar izinli desktop companion ve işletim sistemine özgü yetki ister.
- WhatsApp/Discord/Slack gibi mesajlaşma, resmi izinli API/connector üzerinden çalışır. Gönderimden önce alıcı ve metin kullanıcıya gösterilir.
- Hava durumu gibi çevrim içi bilgiler kaynak ve güncelleme zamanı ile verilir.
- Terminal, yalnızca sandbox ve sabit komut allowlist'i üzerinden çalışır; modelin serbestçe oluşturduğu shell komutu çalıştırılmaz.

**Mevcut durum:** JARVIS widget'ında orb durumları yeşil/sarı/mavi/kırmızı olarak bağlandı; konuşmayı durdurma düğmesi eklendi. Ekran analizi için kullanıcı tarafından başlatılan tek kare seçim eklendi; tarayıcı izin penceresinden seçilen ekran tek kare alındıktan sonra durdurulur. Uygulama açma, medya, mesajlaşma, sistem bilgisi ve terminal için yerel companion henüz yoktur.

## 5. Mimari referanslardan alınan ilkeler

- **Dodaios:** yerel masaüstü ajanı yaklaşımı, farklı işletim sistemleri, mevcut coding agent ve uygulama entegrasyonları; sistemde değişiklik yapan eylemler için kullanıcı onayı.
- **UI-TARS Desktop / Agent TARS:** ekranı görsel olarak anlama, yerel GUI kontrolü ve MCP araçlarının modüler bağlanması. Bu yaklaşımın entegrasyonu ayrı desktop runtime gerektirir; tarayıcıya gizlice mouse/keyboard yetkisi eklenmez.
- **OpenClaw:** dış sayfa/dosya içeriğini güvenilmeyen veri kabul etme, araç erişimini daraltma, reader/worker ajanlarını ayırma, sandbox ve kesin allowlist yaklaşımı.
- **Hermes Agent:** oturum belleği ile uzun dönem profil belleğini ayırma, bellek ekleme/düzeltme/silme ve oturum arama. AETHRION tarafında bellek opt-in, kullanıcı tarafından görüntülenebilir/düzenlenebilir/silinebilir ve hesaplar arasında izole olmalıdır.

Bu projelerden doğrudan kod kopyalanması hedeflenmez. Entegrasyon öncesi lisans, sürüm, güvenlik ve bakım durumu yeniden incelenir.

## 6. Bu çalışma dalında eklenen JARVIS iyileştirmeleri (henüz production değil)

### Kalıcı bellek — kısmi uygulama
- Back4App Cloud Code'a `JarvisMemory` veri modeli ve `jarvisGetMemorySettings`, `jarvisSetMemoryConsent`, `jarvisSaveMemory`, `jarvisListMemory`, `jarvisDeleteMemory`, `jarvisDeleteAllMemory` uç noktaları eklendi.
- Bellek yalnızca hesap sahibi açıkça etkinleştirince açılır. Sohbet bağlamına kayıtlar yalnızca `jarvis_memory_enabled === true` iken eklenir.
- İçerik mevcut AES-256-GCM yardımcılarıyla, kullanıcı kimliğine göre ayrılmış anahtarla şifrelenir. Anahtar yalnızca Back4App özel ortam değişkeni `JARVIS_MEMORY_ENCRYPTION_KEY` üzerinden okunur; en az 32 karakter olmalıdır. Bu değeri kaynak koduna, tarayıcıya veya GitHub'a koyma.
- Her kayıt kullanıcı ID'sine ve ACL'ye bağlanır. Proje belleği kaydı sırasında projenin giriş yapan hesaba ait olduğu kontrol edilir. Kayıt başına 4.000 karakter, kullanıcı başına 100 kayıt ve 1–365 gün süre sınırı vardır.
- Parola, erişim/yenileme token'ı, API anahtarı, kart/IBAN, T.C. kimlik numarası ve belirli hassas kişisel bilgi türleri için içerik filtresi uygulanır. Bu filtre kusursuz DLP garantisi değildir; gerçek sırları belleğe yazmamak gerekir.
- JARVIS panelinde Bellek düğmesi, açık rıza aç/kapat akışı ve tüm kayıtları silmek için ikinci onay eklendi. Açık komutlar: `Bunu hatırla: ...`, `Neyi hatırlıyorsun?`, `Bunu unut: ...`.
- İzni kapatmak belleği sohbetlerde kullanmayı durdurur; kendiliğinden silmez. Kayıtları gözden geçirme/silme kapalı rıza durumunda da mümkündür. Süresi dolan kayıtlar sohbetten hariç tutulur; `cleanupExpiredJarvisMemory` Back4App job'ı fiziksel temizlik içindir ve ayrıca zamanlanmalıdır.
- **Eksikler:** bellek dışa aktarma, kayıt düzenleme için özel UI, ekip paylaşımı ve hesap silme akışına otomatik bağlama; gerçek Back4App yapılandırması/deployment ve çoklu kullanıcı izolasyon entegrasyon testi henüz kanıtlanmadı.

### Sesli arayüz — sınırlı iyileştirme
- JARVIS widget'ına Türkçe, İngilizce, Almanca, Fransızca, İspanyolca ve Arapça tarayıcı STT/TTS dil seçimi eklendi.
- Mikrofonu başlatırken devam eden speech synthesis durdurulur; bu gerçek tam çift yönlü konuşma ya da düşük gecikmeli Realtime/WebRTC barge-in değildir.
- Orb durumları mevcut tarayıcı olaylarına bağlıdır. Gerçek wake-word hizmeti, akıcı tam çift yönlü konuşma, avatar/lip-sync ve arka plan servisleri henüz eklenmedi.

### Statik CI kanıtı
- JARVIS güvenlik smoke testine bellek anahtarının private env'den gelmesi, opt-in şartı, AES şifreleme, kayıt sahipliği/ACL, silme onayı, süre temizleme job'ı ve widget kontrolleri için statik kontroller eklendi.
- Bu testler kaynak kodu kurallarını kontrol eder; gerçek veritabanı, şifreleme anahtarı, kullanıcı oturumu, mobil eşleştirme, native masaüstü, video rendering veya YouTube upload entegrasyon testi değildir.

## 7. Resmi teknik kaynaklar

- Dodaios: https://github.com/Dodaios/Dodaios
- UI-TARS Desktop: https://github.com/bytedance/UI-TARS-desktop
- UI-TARS quick start and OS permission notes: https://github.com/bytedance/UI-TARS-desktop/blob/main/docs/quick-start.md
- OpenClaw security and access control: https://docs.openclaw.ai/help/faq/security-and-access-control
- Hermes Agent memory: https://github.com/NousResearch/hermes-agent/blob/main/website/docs/user-guide/features/memory.md
- Browser screen capture security/permission model: https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia
- YouTube upload endpoint and OAuth scope: https://developers.google.com/youtube/v3/docs/videos/insert
- Google OAuth web-server flow and token handling: https://developers.google.com/identity/protocols/oauth2/web-server
- Node.js security best practices: https://nodejs.org/learn/getting-started/security-best-practices
- npm dependency audit: https://docs.npmjs.com/auditing-package-dependencies-for-security-vulnerabilities

## 8. Release condition

Bu dokümandaki her madde; kod, CI kanıtı, sağlayıcı yapılandırması veya belgelenmiş gerçek cihaz testiyle doğrulanmadan tamamlandı sayılmaz. GitHub CI başarısı, PR commit'i veya statik tarama tek başına canlı sistemin çalıştığını kanıtlamaz.
