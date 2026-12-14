# Hướng dẫn Đóng gói, Cập nhật & Phát hành ĂnNote (CH Play & App Store)

Tài liệu này mô tả đầy đủ quy trình quản lý phiên bản, ký số (signing), build **APK / AAB**, và phát hành lên **Google Play Console (CH Play)** & **Apple App Store**.

---

## 1. Quản lý phiên bản (Versioning & Update)

Phiên bản ứng dụng được quản lý tập trung tại [`version.config.json`](../version.config.json):

```json
{
  "versionName": "1.0.0",
  "versionCode": 1
}
```

Mỗi khi chuẩn bị phát hành bản cập nhật mới:

- `pnpm version:bump patch` → tăng `1.0.0` thành `1.0.1` và tăng `versionCode` lên `+1`.
- `pnpm version:bump minor` → tăng `1.0.x` thành `1.1.0` và tăng `versionCode` lên `+1`.
- `pnpm version:bump major` → tăng `1.x.y` thành `2.0.0` và tăng `versionCode` lên `+1`.
- `pnpm version:bump build` → giữ nguyên `versionName`, chỉ tăng `versionCode` (dùng khi upload lại build lên Store).
- `pnpm version:sync` → đồng bộ lại giá trị hiện tại trong `version.config.json` sang:
  - `package.json`
  - `src/utils/constants.ts` (`APP_INFO.version`)
  - `android/app/version.properties` (`VERSION_NAME`, `VERSION_CODE`)
  - `android/app/src/main/res/xml/config.xml` & `ios/App/App/config.xml`
  - `ios/App/App.xcodeproj/project.pbxproj` (`MARKETING_VERSION`, `CURRENT_PROJECT_VERSION`)

> **Lưu ý Store:** Cả Google Play và App Store đều yêu cầu `versionCode` / `CURRENT_PROJECT_VERSION` của bản cập nhật phải **lớn hơn** mọi bản đã upload trước đó.

---

## 2. Cấu hình Build Android trên máy (không cần Android Studio)

Để build được APK/AAB trực tiếp trên máy Windows/macOS/Linux:

1. **Cài JDK 21** (ví dụ Eclipse Temurin 21, khớp với `JavaVersion.VERSION_21` & Gradle 9.8.2) và đặt `JAVA_HOME`.
2. **Cài Android Command-Line Tools** (không bắt buộc cài Android Studio):
   - Đặt biến môi trường `ANDROID_HOME` (ví dụ `C:\Android\Sdk`).
   - Chạy `sdkmanager` để cài:
     ```bash
     sdkmanager "platform-tools" "platforms;android-37.0" "build-tools;37.0.0"
     ```
   *(Lưu ý: khớp với `compileSdkVersion = 37` trong `android/variables.gradle`).*

3. **Build Debug APK** (để cài test trên điện thoại):
   ```bash
   pnpm android:apk:debug
   ```
   File đầu ra: `android/app/build/outputs/apk/debug/app-debug.apk`.

---

## 3. Ký số (Signing) & Build Release cho Google Play (CH Play)

Google Play yêu cầu upload định dạng **Android App Bundle (`.aab`)** được ký bằng Upload Key.

### Bước 3.1. Tạo Keystore (chỉ làm 1 lần và sao lưu thật kỹ)

```bash
keytool -genkeypair -v -keystore android/release-keystore.jks -alias annote-upload -keyalg RSA -keysize 2048 -validity 10000
```

> **Cảnh báo:** Không bao giờ commit file `.jks` hoặc `keystore.properties` lên Git (cả hai đã được thêm vào `.gitignore`). Hãy sao lưu keystore ở nơi an toàn; mất keystore sẽ không cập nhật được app (trừ khi bật Play App Signing và yêu cầu reset upload key).

### Bước 3.2. Cấu hình local signing

Sao chép `android/keystore.properties.example` thành `android/keystore.properties` và điền thông tin thực tế:

```properties
storeFile=release-keystore.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=annote-upload
keyPassword=YOUR_KEY_PASSWORD
```

### Bước 3.3. Build Release APK & AAB

- Build Release APK (cài trực tiếp ngoài Play Store):
  ```bash
  pnpm android:apk:release
  ```
  Đầu ra: `android/app/build/outputs/apk/release/app-release.apk`

- Build Play Store AAB:
  ```bash
  pnpm android:aab:release
  ```
  Đầu ra: `android/app/build/outputs/bundle/release/app-release.aab`

Cấu hình release đã bật sẵn `minifyEnabled true`, `shrinkResources true` và giữ các class cần thiết cho Capacitor / SQLite / WebView trong [`android/app/proguard-rules.pro`](../android/app/proguard-rules.pro).

### Bước 3.4. Đưa lên Google Play Console

1. Tạo ứng dụng mới trên Google Play Console với Package Name `com.hoka.annote`.
2. Bật **Play App Signing** (mặc định của Google Play).
3. Khai báo mục **App content**:
   - **Data safety**: Khai báo ứng dụng lưu dữ liệu cục bộ trên thiết bị (SQLite + ảnh nội bộ), không thu thập hay chia sẻ dữ liệu người dùng lên máy chủ bên thứ ba (chỉ tải bản đồ và lấy địa chỉ từ tọa độ qua Nominatim khi online).
   - **Permissions**: Giải thích quyền `CAMERA` (chụp ảnh quán/món) và `READ_MEDIA_IMAGES` (chọn ảnh từ thư viện).
4. Upload `app-release.aab` vào **Internal testing** để test thực tế trên Android trước khi đưa ra **Production**.

---

## 4. Build tự động bằng GitHub Actions (không cần cài SDK trên máy)

Workflow trong [`.github/workflows/android-build.yml`](../.github/workflows/android-build.yml) tự động chạy trên `ubuntu-latest`:

- Mỗi lần push/PR (hoặc chạy tay): tự build và đính kèm artifact `annote-debug-apk`.
- Khi tạo tag `v1.0.0` (hoặc chạy `workflow_dispatch` với `build_type = release`): nếu bạn đã thêm 4 GitHub Repository Secrets sau, CI sẽ tự ký và xuất cả `app-release.apk` lẫn `app-release.aab`:
  - `ANDROID_KEYSTORE_BASE64`: nội dung file `.jks` mã hóa Base64 (`[Convert]::ToBase64String([IO.File]::ReadAllBytes("android/release-keystore.jks"))`)
  - `ANDROID_KEYSTORE_PASSWORD`
  - `ANDROID_KEY_ALIAS`
  - `ANDROID_KEY_PASSWORD`

---

## 5. Đóng gói & Phát hành lên Apple App Store (iOS)

Dự án đã chuẩn bị sẵn khung `ios/App/` với:
- Bundle Identifier: `com.hoka.annote`
- Quyền Camera & Photo Library tiếng Việt + `ITSAppUsesNonExemptEncryption = false` + `LSApplicationQueriesSchemes` (`comgooglemaps`) + `UIUserInterfaceStyle = Light` trong [`ios/App/App/Info.plist`](../ios/App/App/Info.plist).
- Apple Privacy Manifest bắt buộc trong [`ios/App/App/PrivacyInfo.xcprivacy`](../ios/App/App/PrivacyInfo.xcprivacy).
- `AppIcon-512@2x.png` (1024×1024) và `Splash.imageset` đồng bộ từ logo mới.

### Các bước build iOS trên macOS (hoặc Xcode Cloud / CI macOS)

1. Đồng bộ code & tạo symlink SPM trên macOS:
   ```bash
   pnpm cap:sync:ios
   ```
   *(Lưu ý: Trên Windows, bước `cap sync ios` tạo symlink cho `CapApp-SPM` có thể báo `EPERM` nếu chưa bật Windows Developer Mode; khi chạy trên macOS sẽ thành công bình thường).*
2. Mở Xcode:
   ```bash
   pnpm cap:open:ios
   ```
3. Chọn **Signing & Capabilities** → chọn Apple Developer Team → **Product → Archive** → **Distribute App → TestFlight & App Store Connect**.
