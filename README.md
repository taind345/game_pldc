# Hành Trình Công Lý — 16-Bit Pixel JRPG Pháp Luật Đại Cương 2026

Game nhập vai **16-bit SNES/GBA Pixel-Art JRPG** đi tuần tự từ **Chương 1 đến Chương 9** (bám sát toàn bộ 153 slide bài giảng *Pháp luật đại cương* của TS. Trần Đoàn Hạnh), kết hợp **spritesheet đa khung hình**, **9 bối cảnh kiến trúc pixel**, **bong bóng lời thoại truyện tranh neo trực tiếp trên đầu nhân vật**, **nhạc nền chiptune tự động giảm âm khi đọc TTS** và **Đấu trường Boss Trắc nghiệm 180 câu hỏi** (lý thuyết sâu + tình huống thực tế + tính toán pháp lý).

- **Bản chơi online (GitHub Pages):** `https://taind345.github.io/game_pldc/`

## Cách chạy (khuyên dùng để có giọng đọc tiếng Việt mượt)

```bash
cd "/home/ti/Desktop/DATA_DESKTOP/0-CODE/game pldc"
./start.sh
```

Sau đó mở trình duyệt tại `http://127.0.0.1:8765` (tự động mở nếu có `xdg-open`).

> Lưu ý: Bạn cũng có thể mở trực tiếp file `index.html` bằng trình duyệt (`file://`), khi đó game tự chuyển sang giọng đọc Web Speech API của trình duyệt.

## Điều khiển & Tính năng nổi bật
- **Console Toàn Màn Hình (`100vw × 100vh`) & Phím `⛶`:** Trải nghiệm game RPG full màn hình không cuộn trang, hỗ trợ bật/tắt Fullscreen thật ngay trên thanh HUD trên cùng.
- **Tự động đọc (Auto-Read TTS mặc định BẬT):** Tự động đọc lời dẫn, từng trang lý thuyết trong hộp thoại JRPG, câu hỏi kiểm tra nhanh và câu hỏi Boss. Có thể bật `⏩ Tự chuyển thoại` để nghe liền mạch qua từng trang.
- **Bản đồ Vương Quốc Pháp Điển (`480×270`):** Nhấp trực tiếp lên các thành trì `CH.1–CH.9` trên bản đồ pixel để điều khiển nhân vật di chuyển tới từng vùng đất.
- **Chế độ Nhập vai & 17 Bối cảnh Minh họa Pixel Động:**
  - Di chuyển trái/phải bằng phím `←` / `→` hoặc `A` / `D`, nhảy bằng `↑` / `W`, hoặc bấm trực tiếp lên mặt đường trên canvas / cụm nút D-pad.
  - Ở mỗi điểm dừng của cả **53 thẻ kiến thức (9 chương)**, màn hình hiển thị **khung tranh pixel động (`166×98`)** minh họa trực quan nội dung bài giảng ngay trên sân khấu pixel.
  - Toàn bộ lý thuyết chi tiết nằm **gọn trong hộp thoại JRPG viền vàng** với chân dung pixel, hiệu ứng Typewriter, phân trang `1/N` và nút `[📖 Toàn bộ thẻ]` để xem toàn văn bất cứ lúc nào.
  - Nhấn `Space` để đọc lại / dừng giọng đọc; có nút `⚙ Cài đặt` (chỉnh tốc độ, giọng đọc, Bật/Tắt Tự đọc & Tự chuyển thoại, nhạc nền 16-bit auto-ducking).
- **Đấu trường Boss Pixel 2×2 (Cuối chương):**
  - Chọn đáp án bằng chuột hoặc phím `1–4`, nhấn `Enter` sang câu tiếp; mỗi đòn đánh có banner *CHÍNH XÁC! / PHẢN ĐÒN!*, animation tung chiêu 7 khung hình và hiệu ứng âm thanh retro.
  - Hỗ trợ **Mở khóa tự do cả 9 chương**, **Thi thử tổng hợp 25 câu**, **Ngân hàng câu sai** và **Tra cứu nhanh từ khóa**.
