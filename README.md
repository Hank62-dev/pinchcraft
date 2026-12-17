# Pinchcraft

Dựng khối 3D giữa không trung bằng tay không, qua webcam, ngay trong trình duyệt.

| Cử chỉ | Tác dụng |
|---|---|
| Chụm ngón cái và ngón trỏ | Đặt, tô hoặc xóa khối. Kéo để vẽ liền nét |
| Nắm tay | Nhấc cụm khối, mở tay để thả vào lưới |
| Trỏ một ngón | Di để xoay. Giữ yên trên nút để bấm |
| Chụm hai tay | Kéo ra vào để thu phóng |

Không có webcam thì dùng chuột hoặc cảm ứng. Công trình tự lưu trên máy, xuất được GLB và STL.
Hình ảnh camera được xử lý ngay trên máy, không gửi đi đâu.

## Chạy

```bash
pnpm install
pnpm dev         # http://localhost:5173
pnpm test
pnpm build
```

Camera chỉ mở được qua `localhost` hoặc `https`.

## Cấu trúc

React, React Three Fiber, MediaPipe Hand Landmarker, Zustand. Mã nguồn chia theo Feature-Sliced Design:
`app → pages → widgets → features → entities → shared`, tầng trên chỉ import tầng dưới
(`src/app/architecture.test.ts` kiểm tra quy tắc này).
