# Kanarya • Windows

Kanarya, Windows için Rust ve WebView2 ile hazırlanmış bir video ve ses indirme uygulaması. İndirme işlemlerini yt-dlp ve FFmpeg yürütür.

![Kanarya Windows arayüzü](docs/kanarya-windows.png)

## Kurulum

1. [VideoIndirici.exe](VideoIndirici.exe) ve [yt-dlp.exe](yt-dlp.exe) dosyalarını aynı klasöre indir.
2. [FFmpeg](https://ffmpeg.org/download.html) Windows paketinden `ffmpeg.exe` ve `ffprobe.exe` dosyalarını aynı klasöre koy.
3. `VideoIndirici.exe` dosyasını çalıştır. Gerekirse [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) kur.

## Kullanım

Bağlantıyı yapıştır, indirme modunu seç ve **İndir** düğmesine veya Enter tuşuna bas. Bağlantı alanındaki çarpı metni siler.

| Mod | Çıktı |
| --- | --- |
| 1080p | Varsayılan seçenek. Yüksekliği en fazla 1080 piksel olan MP4 video. |
| MAX | Mevcut en yüksek çözünürlükte MP4 video. |
| MP3 | Yalnızca ses. |

Kaynak çözünürlüğü bildirmiyorsa 1080p yerine MAX seçeneğini dene. Video MP4 kapsayıcısına yeniden paketlenir. Kaynak kodeğinin bu kapsayıcıyla uyumlu olması gerekir.

**Değiştir** ile hedef klasörü seçebilirsin. Sağ panelde bu oturumun son 50 indirmesi görünür. Dosya satırına tıklayarak klasörünü açabilirsin. **Temizle** yalnızca listeyi boşaltır.

**Ayarlar** bölümünden yt-dlp güncellemesini başlatabilir ve sistem günlüğünü inceleyebilirsin.

## Kaynaktan derleme

Windows üzerinde Rust, MSVC C++ derleme araçları ve Windows SDK gerekir. Depo kökünde çalıştır:

```powershell
cargo build --release --locked --manifest-path gui/Cargo.toml
Copy-Item gui/target/release/video_indirici.exe VideoIndirici.exe
```

Arayüz ve [Nunito yazı tipi](gui/src/Nunito-OFL.txt) derleme sırasında uygulamaya gömülür. İndirme araçları ayrı dosyalardır.
