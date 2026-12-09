# AETHRION Desktop — Microsoft Store / MSIX hazırlığı

Bu klasör, AETHRION Masaüstü Ajanı için **Store'a gönderilmek üzere MSIX paketi üretme hazırlığıdır**. Mevcut GitHub Releases EXE akışını değiştirmez.

## Sertifika

- Store dağıtımı için MSIX paketini bizim CA sertifikamızla imzalamamız gerekmez.
- Store sertifikasyonundan geçen paketi Microsoft imzalar.
- Bu workflow'un ürettiği MSIX, **Store'a yükleme amacıyla imzasız** hazırlanır.
- Bu dosyayı Store dışında doğrudan dağıtmayın; Store dışı MSIX dağıtımı ayrı imzalama gerektirir.

## Paket üretme

GitHub deposunda **Actions → Build Microsoft Store MSIX → Run workflow**:

1. Partner Center'da AETHRION uygulaması için isim rezerve edildikten sonra görünen **Package/Identity Name** değerini girin.
2. Partner Center'ın verdiği **Publisher** değerini aynen girin (genellikle CN=... biçimindedir).
3. Dört parçalı sürüm numarasını girin (ör. 1.0.0.0).
4. Workflow tamamlanınca `aethrion-store-msix` artifact'ini indirin.

Kimlik alanları örnek/uydurma değerlerle doldurulmamalıdır. Partner Center kimliği olmadan doğru Store paketi üretilemez.

## Şu anki teknik sınır

Mevcut masaüstü programı Python tabanlı, konsol penceresinde çalışan bir yardımcıdır. MSIX manifesti Win32 tam güven süreç uzantısını kullanır. Bu yalnızca paketleme iskeletidir; **Store kabulü garanti değildir**. Store'a göndermeden önce uygulamanın gerçek Windows 10/11 cihazında kurulumu, başlatılması, kaldırılması, güncellenmesi, kullanıcı onayları, gizlilik bildirimi ve Microsoft Store politikaları test edilmelidir. Konsol arayüzü nedeniyle daha kullanıcı dostu bir masaüstü arayüzü geliştirmek gerekebilir.

## Yayın öncesi gerekenler

- Partner Center geliştirici hesabı ve doğrulanmış yayıncı kimliği
- Uygulama adı rezervasyonu ve doğru Package Identity
- Gerçek iletişim bilgileri ve herkese açık gizlilik politikası URL'si
- Store açıklaması, ekran görüntüleri, yaş derecelendirmesi ve destek bilgileri
- Uygulamanın tüm izinleri/işlevleri için doğru açıklama
- Gerçek Windows cihazında test edilmiş MSIX ve Store sertifikasyon kontrolü

Hesap oluşturma, kimlik doğrulama ve yayın gönderimi hesap sahibinin/uygun yetişkinin işlemleridir. Kimlik doğrulaması veya yaş koşulları atlanmamalıdır.
