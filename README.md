# Silent Mist — Game Kinh Dị 3D Co-op (1–4 Người)

**Silent Mist** là trò chơi kinh dị sinh tồn 3D góc nhìn thứ nhất chơi đơn (Solo) hoặc Co-op (1–4 người) chạy trực tiếp trên trình duyệt, xây dựng bằng **Three.js**, **Node.js + Express**, **Socket.io** và **Web Audio API**. Toàn bộ giao diện, cốt truyện, vật phẩm, cửa hàng và hướng dẫn đều 100% tiếng Việt.

## Cấu trúc thư mục

```text
SilentMist/
├── package.json
├── server/
│   ├── index.js            # Máy chủ Express + Socket.io (phục vụ / và /vendor/three)
│   ├── roomManager.js      # Quản lý phòng mã 4 ký tự, Solo/Co-op 1-4 người, Mã Lưu
│   ├── gameSession.js      # Đồng bộ thời gian thực, câu đố, vật phẩm, Revive, Cửa hàng
│   └── monsterAI.js        # AI "Bóng Đen Hành Lang" (tuần tra, đuổi, choáng đèn pin 1.5s, Màn 10)
└── public/
    ├── index.html          # Tiêu đề tab "Silent Mist", importmap Three.js
    ├── style.css           # Giao diện tối giản kinh dị, hiệu ứng Jumpscare & tủ sắt
    ├── engine/             # constants.js, networkClient.js, playerController.js, gameEngine.js, main.js
    ├── models/             # playerModel.js (Minh/Linh/Khoa/An), firstPersonRig.js, monsterModel.js
    ├── audio/              # audioEngine.js (Web Audio 3D PannerNode, dark ambient, tim đập, rượt đuổi, jumpscare)
    ├── generator/          # seededRandom.js, mapGenerator.js (50 màn theo seed), textures.js, mapBuilder3D.js
    ├── puzzles/            # puzzleGenerator.js (4 dạng câu đố), storyData.js (Cốt truyện Chương 1–5)
    ├── shop/               # saveSystem.js (localStorage + Mã Lưu SM-XXXX-XXXX), shopUI.js
    └── ui/                 # titleScreen.js, lobbyUI.js, hudUI.js, puzzleModals.js, chatAndPing.js
```

## Cách chạy thử

1. Cài đặt thư viện (đã cài sẵn nếu bạn vừa tạo dự án):
   ```bash
   npm install
   ```
2. Khởi chạy máy chủ:
   ```bash
   npm start
   ```
3. Mở trình duyệt (Chrome / Edge / Firefox) và truy cập:
   - Chơi Solo hoặc tạo phòng: `http://localhost:3000`
   - Chơi Co-op trên cùng máy để test: mở thêm 1–3 tab `http://localhost:3000` và nhập **mã phòng 4 ký tự** để tham gia.
   - Chơi Co-op qua mạng LAN: các máy khác truy cập `http://<IP-LAN-của-máy-chủ>:3000`.

## Phím điều khiển

| Phím | Chức năng |
| --- | --- |
| `W A S D` | Di chuyển |
| Chuột | Xoay góc nhìn (nhấp vào màn hình để khóa chuột) |
| `Shift` | Chạy nhanh (tốn Thể lực; cạn kiệt sẽ thở dốc gây tiếng ồn) |
| `F` | Bật / Tắt đèn pin (chiếu thẳng mặt quái 0.8 giây để làm nó khựng lại và lùi đi) |
| `E` | Tương tác (mở cửa, nhặt đồ, giải câu đố, đọc ghi chú, trốn/ra khỏi tủ sắt) |
| Nhấn giữ `E` (2 giây) | Cứu đồng đội đang gục (tối đa 2 lần/người/màn, kèm 3 giây miễn sát thương sau khi hồi sinh) |
| `G` | Ping vị trí 3D cho đồng đội kèm âm thanh báo |
| `1` / `2` | Dùng **Bình Hồi Thể Lực** / **Nước Tăng Lực** |
| `Enter` | Mở ô Chat chữ |
| `Tab` hoặc `J` | Mở Nhật ký (xem ghi chú cốt truyện & manh mối đã tìm thấy) |
| `ESC` | Tạm dừng / mở menu |
