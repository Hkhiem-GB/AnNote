# ĂnNote – Sổ Tay Ẩm Thực

**ĂnNote** là ứng dụng sổ tay ẩm thực cá nhân giúp lưu trữ quán ăn, quán uống, món ăn, đồ uống, giá tiền, đánh giá, ghi chú, vị trí bản đồ và hình ảnh kỷ niệm theo kiến trúc **Offline-first** (không cần tài khoản hay đăng nhập).

---

## 1. Thiết bị & Phiên bản hệ điều hành hỗ trợ

- **Android (Khuyến nghị):** Hỗ trợ từ **Android 8.0 Oreo (API level 26)** trở lên.
  - Hỗ trợ cả **điện thoại Android** và **máy tính bảng (Tablet)** (tự động chuyển bố cục đa cột khi màn hình rộng từ `680px` trở lên).
  - Hỗ trợ điều hướng nút Back vật lý lẫn cử chỉ vuốt cạnh (Gesture Navigation) trên các dòng máy Android.
- **iOS / iPadOS (Đã cấu hình khung Xcode): Đang trong thời gian phát triển

---

## 2. Kiến trúc dự án

```text
src/
├── app/
│   └── navigation/         # AppNavigator: điều hướng tab, stack màn hình phụ & nút Back hệ thống
├── components/
│   ├── common/             # AppImage, BrandLogo, StarRating, LoadingView, EmptyView, ErrorView
│   ├── layout/             # SplashOverlay, FoodBackdrop, BottomNav, AddBottomSheet, SubScreenHeader
│   └── ui/                 # InteractiveMapPicker, ConfirmDialog, Lightbox, PhotoSourceSheet, Toast
├── database/
│   ├── migrations/         # Schema SQLite v1–v3 & seed 26 danh mục mặc định
│   ├── repositories/       # Category, Place, Dish, Gallery, Settings repositories
│   └── sqliteClient.ts     # Kết nối @capacitor-community/sqlite + jeep-sqlite (trình duyệt web)
├── features/
│   ├── home/               # Trang chủ: tìm kiếm, lọc đa danh mục, thống kê thực tế
│   ├── places/             # PlaceCard, PlaceFormScreen (Thêm/Sửa), PlaceDetailScreen
│   ├── dishes/             # DishFormScreen (Thêm/Sửa), DishDetailScreen
│   ├── map/                # Bản đồ vệ tinh / đường phố các quán đã lưu & mở chỉ đường
│   ├── gallery/            # Bộ sưu tập ảnh hợp nhất (Tất cả / Ảnh quán / Ảnh món ăn)
│   └── settings/           # Cài đặt Sáng/Tối, thống kê bộ nhớ, dọn ảnh thừa, Backup/Restore ZIP
├── hooks/                  # useJournalData, BackRegistryProvider, useBackRegistry
├── services/
│   ├── imageService.ts     # Chụp/chọn/nén/lưu/đọc/xóa ảnh trong bộ nhớ nội bộ ứng dụng
│   ├── locationService.ts  # Xin quyền và lấy tọa độ GPS thiết bị (@capacitor/geolocation)
│   ├── mapsService.ts      # Reverse geocoding miễn phí (Nominatim) & mở chỉ đường Google Maps
│   └── backupService.ts    # Đóng gói & khôi phục dữ liệu + ảnh dạng ZIP (JSZip)
├── types/                  # TypeScript interfaces
└── utils/                  # Hằng số (26 danh mục, bảng màu) & hàm định dạng tiền tệ, ngày giờ, dung lượng
```

---

## 3. Yêu cầu môi trường & Lệnh phát triển

- **Node.js 24+** (yêu cầu bởi Capacitor CLI 9) và **`pnpm`** (`pnpm install`)
- **Để build APK / AAB Android trên máy:**
  - **JDK 21** (ví dụ Eclipse Temurin 21, khớp cấu hình `JavaVersion.VERSION_21` & Gradle 9.8.2)
  - **Android SDK** (`ANDROID_HOME` trỏ tới thư mục SDK đã cài Platform & Build-Tools)

```bash
pnpm install
```

### Lệnh phát triển & đóng gói

```bash
pnpm dev                # Chạy dev server trên trình duyệt (SQLite lưu qua jeep-sqlite/IndexedDB)
pnpm lint               # Kiểm tra ESLint toàn dự án
pnpm build              # Kiểm tra TypeScript (tsc -b) và build production vào dist/
pnpm cap:sync           # Build web assets và đồng bộ vào android/ (npx cap sync android)
pnpm cap:open           # Mở thư mục android/ bằng Android Studio (nếu có)
pnpm android:apk:debug  # Đồng bộ và build Debug APK trên máy có Android SDK
pnpm version:bump patch # Tăng phiên bản (patch/minor/major/build) đồng bộ cho Web, Android & iOS
```

---

## 4. Build APK / AAB & Đóng gói phát hành

- **Build trực tiếp trên máy** (cần JDK 21 + Android SDK):
  ```bash
  pnpm android:apk:debug
  ```
  File APK debug xuất ra tại `android/app/build/outputs/apk/debug/app-debug.apk`.
- **Build tự động qua GitHub Actions (không cần Android SDK trên máy):**
  - Đẩy code lên nhánh `main` để CI chạy kiểm tra và tạo artifact `annote-debug-apk` ([android-build.yml](.github/workflows/android-build.yml)).
  - Khi cấu hình keystore release hoặc đẩy tag `v*`, CI xuất cả **Release APK** và **Play Store `.aab`** (chi tiết xem thêm tại [docs/RELEASE_GUIDE.md](docs/RELEASE_GUIDE.md)).

---

## 5. Kiến trúc SQLite & Lưu trữ ảnh

### Cơ sở dữ liệu SQLite (`annote_db`)

- Bảng `categories`: 26 danh mục ẩm thực & đồ uống mặc định (`Ăn vặt`, `Cơm`, `Phở / Bún`, `Mì / Hủ tiếu`, `Bánh mì`, `Xôi / Cháo`, `Lẩu`, `Nướng`, `Hải sản`, `Ốc`, `Chay`, `Đồ Nhật / Sushi`, `Đồ Hàn`, `Gà rán / Fastfood`, `Pizza / Âu`, `Bánh ngọt`, `Kem / Chè`, `Sữa chua`, `Trà sữa`, `Cà phê`, `Trà`, `Nước ép`, `Sinh tố`, `Bia / Nhậu`, `Cocktail / Bar`, `Đồ uống khác`).
- Bảng `places`: thông tin quán (`name`, `address`, `latitude`, `longitude`, `place_id`, `phone`, `cover_photo_path`, `notes`, `is_favorite`, `created_at`, `updated_at`).
- Bảng `place_categories`: quan hệ nhiều-nhiều giữa `places` và `categories` (`ON DELETE CASCADE`).
- Bảng `place_photos`: album ảnh quán (`file_path`, `is_cover`, `ON DELETE CASCADE`).
- Bảng `dishes`: món ăn / đồ uống gắn với quán (`place_id`, `name`, `price`, `rating` 0–5 với mặc định 0 sao, `notes`, `ON DELETE CASCADE`).
- Bảng `dish_photos`: nhiều ảnh cho mỗi món (`dish_id`, `file_path`, `ON DELETE CASCADE`).
- Bảng `app_settings`: lưu tùy chọn người dùng (mặc định giao diện Sáng `theme = 'light'`).
- Bảng `schema_migrations`: quản lý phiên bản migration tự động khi khởi động app.

### Lưu trữ ảnh nội bộ

- Ảnh chụp từ Camera hoặc chọn từ Thư viện được lưu thành file trong bộ nhớ nội bộ ứng dụng (`Directory.Data/annote_images/`), không lưu Base64 trong SQLite.
- SQLite chỉ lưu đường dẫn tương đối (`annote_images/...`).
- Khi xóa quán hoặc xóa món, hệ thống thu thập toàn bộ đường dẫn ảnh liên quan và xóa file vật lý sau khi transaction SQLite thành công; đồng thời Cài đặt có nút **Dọn dẹp ảnh thừa**.

---

## 6. Bản đồ & Chỉ đường miễn phí (Không cần API Key)

Ứng dụng hoạt động hoàn toàn miễn phí và không cần đăng ký Google Cloud hay cấu hình file `.env`:

- **Bản đồ trực quan:** Hiển thị lớp bản đồ **Vệ tinh** (kèm tên đường, số nhà, tên quán) và lớp **Đường phố** thông qua [InteractiveMapPicker.tsx](src/components/ui/InteractiveMapPicker.tsx).
- **Chọn vị trí & tự điền địa chỉ:** Khi chạm hoặc kéo ghim trên bản đồ (hoặc bấm **Vị trí của tôi** qua GPS thiết bị), ứng dụng tự động lấy địa chỉ tiếng Việt qua OpenStreetMap Nominatim (và luôn cho phép nhập địa chỉ thủ công khi offline).
- **Chỉ đường Google Maps:** Nút **Tới quán** / **Chỉ đường** mở ứng dụng Google Maps hoặc trình duyệt theo tọa độ/địa chỉ đã lưu.

---

## 7. Sao lưu & Khôi phục (ZIP)

- **Sao lưu:** Đóng gói file `.zip` (không giới hạn số lượng hay dung lượng cố định, phụ thuộc bộ nhớ thiết bị) chứa:
  - `manifest.json` (`appId: com.hoka.annote`, `backupFormatVersion: 1`, thời gian xuất, số lượng bản ghi).
  - `database.json` (toàn bộ bảng SQLite).
  - `images/*` (toàn bộ file ảnh được tham chiếu).
- **Khôi phục:**
  1. Kiểm tra tính hợp lệ của file ZIP, `appId`, `backupFormatVersion`, tên file ảnh hợp lệ, định dạng ảnh (`JPEG`/`PNG`/`WEBP`) và cấu trúc `database.json` trước khi ghi xuống máy.
  2. Hiển thị hộp thoại xác nhận kèm tóm tắt số quán/món/ảnh và cảnh báo nếu thiếu file ảnh.
  3. Ghi ảnh tuần tự và khôi phục SQLite trong transaction nguyên tử; nếu lỗi, rollback để bảo toàn dữ liệu cũ.

---

## 8. Giới hạn & lưu ý

- Nếu máy phát triển Windows chưa cài **Android SDK** (`ANDROID_HOME`), có thể dùng GitHub Actions ([android-build.yml](.github/workflows/android-build.yml)) để build APK/AAB tự động; bản iOS `.ipa` cần build trên macOS có Xcode và tài khoản Apple Developer.
- Bản đồ trực tuyến và tự động điền địa chỉ từ tọa độ cần kết nối Internet; toàn bộ dữ liệu cá nhân (quán, món, ảnh, tìm kiếm, lọc, sao lưu/khôi phục) hoạt động hoàn toàn offline.
