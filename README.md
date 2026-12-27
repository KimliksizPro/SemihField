# SemihField 1 · V2.0.3

Bu paket masaüstünde klavye ve fareyle oynanan **tek kişilik** sürümdür. Node.js veya derleme gerekmez. Grafikler ve oyun dosyaları paketin içindedir. LAN sunucusu bu pakete dahil değildir.

## Başlatma

1. ZIP dosyasının **tamamını** yeni bir klasöre çıkar. Önceki sürümün dosyalarıyla karıştırma.
2. `index.html` dosyasının bulunduğu klasörde terminal aç. Python 3 yüklüyse aşağıdaki komutlardan uygun olanı kullan.
   - Windows: `py -3 -m http.server 8000 --bind 127.0.0.1`
   - Linux / macOS: `python3 -m http.server 8000 --bind 127.0.0.1`
3. Terminali açık bırak. WebGL 2 destekli bir masaüstü tarayıcısında [oyunu aç](http://127.0.0.1:8000/).
4. Başlangıç ekranında bir tuşa bas. **Oyna** ile maça gir; doğma ekranında sınıfını seçip **Boşluk** tuşuna bas. Harita ve hava seçimi için ana menüden **Tek kişilik** bölümünü aç.
5. Çıkarken tarayıcı sekmesini kapat. Sunucuyu durdurmak için terminalde **Ctrl + C** kullan.

Başka bir yerel statik HTTP sunucusu da kullanabilirsin. `index.html` dosyasına çift tıklamak, tarayıcının dosya izinleri nedeniyle JS modüllerini ve harita verilerini yüklemeyebilir. 8000 numaralı bağlantı noktası doluysa hem komutta hem adreste 8001 kullan. Zayıf ekran kartları için [hafif grafiklerle başlat](http://127.0.0.1:8000/?q=lite).

## V2.0.3 · Araç göstergeleri

- **Kokpit:** Boğa tankının kompakt sayısal göstergeleri ve Kırlangıç helikopterinin analog kadranları ayrı tasarlandı. Göstergeler araç durumuna göre güncellenir.
- **Takip kameraları:** Geniş bilgi kartı kaldırıldı. Hız, vites veya yerden yükseklik ve dolum gibi gerekli bilgiler görüşü kapatmadan kenarda görünür. Hasar uyarısı gerektiğinde çıkar; kamera adı bir süre sonra kaybolur. Dar pencerede okunabilir sayısal değerler korunur.
- **Kontroller değişmedi:** Sürücü koltuğunda **V** ile Takip, Kokpit ve Yüksek takip arasında geçilir. **Ayarlar → Sürüş göstergesi** ekran göstergelerini yönetir. Oynanış dengesi ve kayıtlar V2.0.2 ile aynıdır.

## V2.0.2 · Araçlar, isabet ve radyo

- **Kamera:** Sürücü koltuğunda **V** ile **Takip → Kokpit → Yüksek takip** arasında geç. Tuşu Kontroller menüsünde değiştirebilirsin.
- **Araç paneli:** Boğa tankında hız, devir, vites ve top dolumu; Kırlangıç helikopterinde yerden yükseklik, dikey hız, rotor ve kalan roket gösterilir. Hasarlı parçalar ve onaylanan isabetler ayrıca belirtilir.
- **Helikopter:** Gövde dayanıklılığı artırıldı. Olağan inişlerde aşırı hasar düzeltilirken sert çarpmalar hâlâ hasar verir.
- **Patlama hasarı:** Tank topu ve helikopter roketi yakın, açıkta kalan hedeflere hasar verir; mesafeyle azalır ve siper tarafından kesilebilir. Patlama görselinin çıkması tek başına isabet sayılmaz.
- **Radyo:** Gönderdiğin 10 Türkçe kayıt eski sentetik repliklerin yerini aldı. Kayıtlar ve altyazılar yerel olarak çalışır; **Telsiz anonsları** ve **Telsiz sesi** ayrı ayrı yönetilir.

## V2.0.1 · Bot dengesi ve çatışma okunabilirliği

- Botlar uzaktan gördükleri hedefe doğrudan ateş etmek yerine menzile yaklaşır. Ateşe başlamadan önce nişan süresi tanınır; sis ve yağmur görüş ve ateş açma mesafesini azaltır. Görüş çizgisi kesildiğinde ses ipucu tek başına ateş açmak için yeterli değildir. Oyuncunun silah menzilleri değişmedi.
- **Atış yönü göstergesi** kısa süreli ok ve Türkçe yön etiketi gösterir: yakınından geçen atış, aldığın isabet ve araç zırhına gelen isabet ayrı işaretlenir. Etiket bakış yönüne göre döner, saldırganı haritada takip etmez.
- **Görünür rakip işareti** nişana yakın, açıkça görünen bir rakibi küçük bir işaretle ayırır. Siper, yoğun sis ve duman, mesafe ve görüş açısı işareti sınırlar; duvar arkasında rakip işareti çıkmaz. Takımları ayırt etmek için kol bantlarının kontrastı artırıldı.
- İki göstergeyi de **Ayarlar** menüsünden ayrı ayrı kapatabilirsin.

## V2.0 · İlk maçını kur

**Tek kişilik** menüsünde dört haritadan birini seç. Harita kartları arasında ok tuşlarıyla gezebilir, **Enter** ile seçim yapabilirsin. Alttaki maç özetini kontrol edip **Maçı başlat** düğmesine bas. Ana ekrandaki **Oyna** ise son maç ayarlarını kullanır.

- **Kızıl Vadi:** Kızıl kayalıklar ve teraslı bir maden bölgesi. Kanyon yollarında arazi süspansiyonunu dene.
- **Fener Deltası:** Sığ adalar, köprüler ve iki su geçidi. Kıyıdan tekneyle açılabilirsin.
- **Tuz Adası** ve **Ayaz Geçidi** de seçilebilir. Yeni haritalar aynı oyun dosyalarından yerel olarak oluşturulur; ayrıca indirmen gerekmez.

**Grafikler:** Çok Düşük, Düşük, Orta, Yüksek ve Ultra ön ayarları var. Dinamik çözünürlük oyun sırasında kare sürelerine göre ayarlanır. Uzaktaki karakterlerin model ayrıntısı ve animasyon sıklığı azalır. Katı bir engelin tamamen örttüğü bazı karakterler çizilmez; bu, simülasyonu durdurmaz. Efekt ve mermi nesneleri tekrar kullanılır.

## V1.7 ve V1.8 · Araç, ses ve çevre

- **Araçlar:** Jip, tank, helikopter, tekne ve kar motorunda sürüş kamerası, hız ve devir göstergeleri var. Motor veya yürüyen aksam hasarı sürüşü, sesi ve görsel efektleri etkiler. Kara araçları zemine göre esner; helikopterde kamera geçişleri ve uçuş tepkileri değişti. Göstergeler oyun fiziğinden türetilir.
- **Ses:** Kapalı alanda yankı, zemine göre adım ve mesafeye göre değişen patlama sesi var. **Ayarlar → Ses** bölümünden **3B ses** ve **Telsiz anonsları** açılıp kapatılabilir. Anons yazılarını koruyup konuşmaları susturmak için yalnızca **Telsiz sesi** seçeneğini kapat. Harici bir ses hizmeti gerekmez.
- **Yıkım:** Hasar alabilen duvar, çatı, siper ve bazı eşyalarda iki aşamalı yıpranma, döküntü ve toz efektleri var. Her yapı yıkılabilir değil.
- **Doğma ekranı:** Fare kilidinin üst üste iki kez istenip oyunun istemeden duraklatılmasına karşı koruma eklendi. Yeni maça başlarken önceki maçın doğma zamanlayıcısı sıfırlanır.

## V1.4–V1.6 · Atmosfer, hareket ve takım

- **V1.4 · Atmosfer:** Tuz Adası'nda **Fırtına** ile başla. Hava değiştikçe suyu, bitkileri ve zemini izle. Ayaz Geçidi'nde yağmur yerine kar görülür; Çok Düşük ayarında kar parçacıkları kapalıdır, sis ve rüzgâr sürer. Uygun, düz ve kaplamasız zeminde patlama çukurları oluşabilir; arazi raunt sonunda sıfırlanır. Ayarlarda **Dinamik hava** ve **Kan efektleri** ayrı ayrı kapatılabilir.
- **V1.5 · Hareket:** Yürüyüş ve koşu pozları silaha göre değişir. Duvara yaklaşınca silah geri çekilir. Boş ve kısmen dolu şarjörler farklı animasyonlarla değişir. Karakter donanımları ve yere düşme fiziği güncellendi.
- **V1.6 · Takım:** Botlar küçük ekiplerle birlikte hareket eder, siper arar ve karşılaşmaya göre konum değiştirir. Destek botları sağlık ve mühimmat paylaşır. Botlar kara araçlarında koltukları paylaşabilir; tekne ve helikopter pilotluğu oyuncudadır. Görüş kesildiğinde botlar düşmanın anlık konumu yerine geçici gözlem ve ses bilgilerini kullanır.

## Kontroller

| Hareket | Varsayılan kontrol |
| --- | --- |
| Sola / sağa eğil | **B / N** ya da farenin yan tuşları |
| Eğilerek nişan al | Yerde dururken **B** veya **N** ile birlikte **sağ tık** |
| Kay | **W + Shift** ile hızlandıktan sonra **C** |
| Kayarken yön değiştir | **A / D** |
| Alçak engeli aş | İleri hareket ederken uygun engelin önünde **Boşluk** |
| Şarjör değiştir | **R** |
| Araca bin / araçtan in | **E** |
| Araçta kamera değiştir | **V** (sürücüde üç görünüm) |
| Helikopterle yüksel / alçal | **Boşluk / C** |

Tuş atamalarını **Kontroller** menüsünden değiştirebilirsin. Sürüm hedefleri [roadmap.md](roadmap.md) dosyasındadır.

## Doğrulama notları

- **V2.0.3:** Boğa ve Kırlangıç göstergeleri Chromium'da Takip, Kokpit ve Yüksek takipte kontrol edildi. 960×540, 560×316 ve 420×252 boyutlarında okunabilirlik, dar pencere görünümü, hasar ve dolum bilgisi, tuşla kamera değişimi ve araçtan çıkınca göstergenin gizlenmesi denendi.
- **V2.0.2:** Tank topu ve helikopter roketi oyunun hasar simülasyonunda doğrudan temas, yakın patlama, menzil dışı, tam siper, dost ateşi ve yükseklik farkıyla denendi. Helikopterin dayanıklılığı ve suya temasta hasarın tekrarlanmadığı doğrulandı. Normal oyun sayfasında tank ve helikopterin üç kamera görünümü ve gerçek hasarla güncellenen isabet etiketi kontrol edildi. Gönderilen 10 kayıt tarayıcıda çevrimdışı çözüldü; etiket ve ses eşleşmeleri verilen replik metinlerine göre doğrulandı.
- **V2.0.1:** Dört haritada botun ateş açmadan önce beklemesi, menzil sınırı, sis/yağmur etkisi ve engel arkasına ateş etmemesi kontrol edildi. Kontrollü solo hasar olaylarıyla yön oku ve araç zırhı etiketi; işaretin siper, sis, duman ve mesafeye göre gizlenmesi ayrı ayrı sınandı.
- Chromium ve yazılımsal WebGL 2 ile normal oyun sayfası açıldı. Dört harita menüden art arda seçildi; her birinde doğma, oyun görünümü ve menüye dönüş doğrulandı. Harita geçişi testinde kareler denetimli ilerletildi. Ayrı oturumda gerçek fare kilidi, yürüme, eğilme ve duraklatma denendi.
- Araçlara binme, kokpit göstergeleri, süspansiyon, hasar ve onarım, helikopter kalkışı ve inişi test edildi. Ses yönü, yankı geçişi, anonslar ve kademeli yıkım oyun verilerinden kontrol edildi. Fiziksel kulaklıkla dinleme yapılmadı.
- Dört haritada Takım Avı, Karakol Baskını ve Hâkimiyet için 48 bot ayarında 90’ar saniyelik hızlandırılmış simülasyonlar çalıştırıldı. Bu 12 test, takım ve araç koltuğu tutarlılığını ve konum verilerini kontrol eder; FPS ölçümü değildir.
- Performans, bot dengesi, çatışma arayüzü, araç hasarı ve radyo birim testleri geçti. Geliştiriciler güncel bir Node.js kurulumunda `node --test tests/*.test.mjs` ile testleri yeniden çalıştırabilir. Oyun için Node.js gerekmez.
- Fiziksel Windows bilgisayarda performans, bütün tarayıcı ve ekran kartı birleşimleri ve LAN oyunu doğrulanmadı.
