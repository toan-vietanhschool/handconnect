# PoseMatch ✦ Khớp Dáng

Game **khớp tư thế toàn thân** cho lớp học: màn hình hiện một **tư thế mẫu**, học sinh **bắt chước bằng cả người**, hệ thống **chấm % khớp theo thời gian thực**. Giữ đúng tư thế đủ lâu để ghi điểm và sang tư thế kế. Chạy **100% trong trình duyệt**, không backend, không gửi hình ảnh đi đâu.

Lõi nhận diện: **MediaPipe Pose Landmarker** (33 điểm toàn thân) chạy bằng WebAssembly. Chấm điểm bằng **góc khớp** nên bất biến với khoảng cách/vị trí đứng.

> Thư mục vẫn tên `handconnect` (kế thừa từ bản hand-tracking trước); app hiện là PoseMatch.

## Cách chơi

1. Bấm **Bật camera**, đứng **lùi ~2m** để webcam thấy cả người (đủ sáng, nền thoáng).
2. Bấm **Bắt đầu chơi**. Màn hình hiện tư thế mẫu (tên + mô tả + hình que).
3. **Bắt chước** tư thế đó. Vòng quanh người sáng dần theo độ khớp; khi đạt **≥80%**, giữ nguyên ~**1.3 giây** → +1 điểm, sang tư thế mới.
4. Hết **90 giây** → màn kết quả. **1 hoặc 2 người chơi** (trái = P1, phải = P2).

## Tính năng

- **6 tư thế mẫu**: Chữ T · Giơ hai tay · Ngôi sao · Khom gối · Chống hông · Tay lên đầu.
- **GV tự ghi tư thế** (nút *⊕ Ghi tư thế*): đứng làm mẫu → đếm ngược 3s → đặt tên → tư thế mới vào kho ngay (cho bài học bất kỳ).
- **1–2 người chơi** đồng thời trên một màn chiếu (nút *👥 Người chơi*).
- **Đổi tư thế** thủ công (nút *🔀*), **4 theme màu**, đồng hồ + điểm + màn kết quả.
- Khung xương neon, **One-Euro smoothing** khử rung, đổi **xanh** khi khớp.

## Chạy

Webcam + ES modules yêu cầu **http(s)** (không chạy qua `file://`):

```bash
cd D:\demo\handconnect
python -m http.server 5500        # → http://localhost:5500
# hoặc:  npx serve .  /  VS Code Live Server
```

Lần đầu tải mô hình Pose từ CDN nên cần Internet (vài giây). Trên máy chiếu của lớp: mở toàn màn hình để cả lớp cùng thấy.

## Kiến trúc (native ESM — không bundler)

```
handconnect/
├─ index.html · style.css        # UI/HUD + theme (CSS variables)
├─ main.js                       # vòng RAF: detect → gán người chơi → chấm điểm → vẽ
├─ state.js                      # singleton trạng thái
├─ pose.js                       # PoseLandmarker + POSE_CONNECTIONS + góc khớp + matchScore
├─ poses.js                      # 6 tư thế mẫu + GV ghi tư thế
├─ players.js                    # gán ≤2 người chơi + smoothing
├─ game.js                       # máy trạng thái + chấm điểm + đồng hồ
├─ render.js                     # khung xương người chơi + hình que mẫu
├─ oneEuro.js · theme.js · camera.js · ui.js
```

## Tinh chỉnh nhanh

| Vị trí | Ý nghĩa |
|---|---|
| `game.js → SESSION` (90) | độ dài ván (giây) |
| `game.js → HOLD_MS` (1300) | thời gian giữ đúng để ghi điểm |
| `game.js → THRESH` (80) | % khớp tối thiểu |
| `pose.js → TOL_DEG` (42) | sai số mỗi góc — **tăng = dễ hơn** |
| `poses.js → BUILT_IN` | thêm/sửa tư thế mẫu (toạ độ hình que) |

## Ghi chú

- Cần thấy **cả người** trong khung; góc khuất (bị che) sẽ giảm độ chính xác.
- Tư thế mẫu dùng dáng **đối xứng** để không phụ thuộc trái/phải khi soi gương.
- Toàn bộ xử lý trên máy bạn; webcam stream **không** rời trình duyệt.
