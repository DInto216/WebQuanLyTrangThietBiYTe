# MediAssetVN - Website Quản Lý Trang Thiết Bị Y Tế

Đồ án tốt nghiệp ngành Kỹ thuật Phần mềm: **Xây dựng website quản lý trang thiết bị y tế MediAssetVN**.

## Mục lục

- [1. Giới thiệu dự án](#1-giới-thiệu-dự-án)
- [2. Kiến trúc và Công nghệ sử dụng](#2-kiến-trúc-và-công-nghệ-sử-dụng)
- [3. Cấu trúc thư mục dự án](#3-cấu-trúc-thư-mục-dự-án)
- [4. Chức năng, Phân quyền và Luồng nghiệp vụ chính](#4-chức-năng-phân-quyền-và-luồng-nghiệp-vụ-chính)
- [5. Cơ sở dữ liệu](#5-cơ-sở-dữ-liệu)
- [6. Hướng dẫn cài đặt và chạy dự án](#6-hướng-dẫn-cài-đặt-và-chạy-dự-án)
- [7. Hướng dẫn sử dụng và Tài khoản mẫu](#7-hướng-dẫn-sử-dụng-và-tài-khoản-mẫu)
- [8. Kiểm thử, CI Pipeline và Hướng phát triển](#8-kiểm-thử-ci-pipeline-và-hướng-phát-triển)

---

## 1. Giới thiệu dự án

### 1.1. Tổng quan bài toán và mục tiêu
Tại các cơ sở khám chữa bệnh, công tác quản lý trang thiết bị y tế thường phân tán giữa sổ sách giấy, bảng tính rời rạc và thiếu liên kết giữa bộ phận kỹ thuật với bộ phận tài chính kế toán. Điều này dễ dẫn đến thất thoát lịch sử bàn giao, bỏ sót hạn kiểm định an toàn theo quy định, nhầm lẫn khi tính khấu hao tài sản cố định hoặc tiếp tục điều động nhầm thiết bị đang hỏng hoặc chờ thanh lý.

Website **MediAssetVN** được xây dựng nhằm tin học hóa khép kín vòng đời trang thiết bị y tế từ lúc nhập kho, bàn giao đưa vào sử dụng, điều chuyển nội bộ, bảo trì định kỳ, kiểm định an toàn kỹ thuật, báo hỏng sửa chữa, theo dõi khấu hao, đánh giá lại đến khi thu hồi và thanh lý xóa sổ.

### 1.2. Phạm vi triển khai
- **Nền tảng hoạt động:** Ứng dụng web (Single Page Application kết hợp RESTful API) chạy trên trình duyệt máy tính và trình duyệt di động.
- **Tiện ích quét mã tại chỗ:** Sinh mã QR định danh chứa đường dẫn web tra cứu nhanh (`/tra-cuu-qr?code=...`) và hỗ trợ quét trực tiếp bằng camera qua thư viện trình duyệt (`html5-qrcode`).
- **Giới hạn phạm vi:** Dự án không phát triển ứng dụng di động độc lập (Native Mobile App) và không tích hợp trực tiếp với phần cứng cảm biến IoT trên máy y tế.

### 1.3. Đối tượng sử dụng và Tính năng nổi bật
Website phục vụ 4 nhóm vai trò nghiệp vụ:
1. **Quản trị viên (`Admin`):** Toàn quyền quản trị tài khoản, phân quyền người dùng, cấu trúc danh mục khoa phòng, xóa hồ sơ và giám sát toàn viện.
2. **Cán bộ Phòng Vật tư Trang thiết bị Y tế (`KySuThietBi`):** Tiếp nhận nhập kho, quản lý hồ sơ kỹ thuật thiết bị, bàn giao, điều chuyển nội bộ, lập lịch bảo trì, kiểm định, hiệu chuẩn, nghiệm thu sửa chữa và đánh giá tình trạng kỹ thuật.
3. **Nhân viên Khoa và Phòng lâm sàng (`NhanVienYTe`):** Tra cứu thông tin thiết bị, quét mã QR kiểm tra điều kiện an toàn trước vận hành và lập phiếu báo hỏng sự cố khẩn cấp trong phạm vi khoa phòng mình quản lý.
4. **Bộ phận Kế toán Tài chính (`KeToanTaiSan`):** Theo dõi nguyên giá, trích khấu hao tài sản theo đường thẳng, quản lý hợp đồng bảo hành dịch vụ, đánh giá lại giá trị tài sản, phê duyệt và hạch toán giảm tài sản khi thanh lý.

**Các tính năng đã hoàn thiện trong mã nguồn:**
- Dashboard tổng quan trạng thái, cảnh báo sự cố khẩn cấp, lịch bảo trì và hạn kiểm định.
- Quản lý danh mục thiết bị y tế kèm phân loại mức độ rủi ro theo Nghị định 98/2021/NĐ-CP và Nghị định 07/2023/NĐ-CP.
- Tiếp nhận nhập kho hàng loạt, bàn giao đưa vào sử dụng và điều chuyển thiết bị giữa các khoa phòng.
- Quản lý bảo trì định kỳ, kiểm định kỹ thuật, hiệu chuẩn đo lường, báo hỏng và nghiệm thu sửa chữa.
- **Cảnh báo tự động qua Email SMTP:** Gửi báo cáo tổng hợp cảnh báo thủ công từ Trung tâm Cảnh báo, tự động gửi email khẩn cấp khi phát sinh phiếu báo hỏng mức `KhanCap` / `Cao`, và gửi định kỳ qua `AlertEmailBackgroundService`.
- **Xác thực hiện đại và Bắt buộc đăng nhập:** Khi chưa xác thực, mọi truy cập đều chuyển hướng về `/login` (không dùng nút đăng nhập nhanh); hỗ trợ đăng nhập tại `/login` hoặc `LoginModal`, đăng xuất thu hồi phiên trên máy chủ, **Quên mật khẩu qua OTP Email**, trang **Hồ sơ cá nhân** (`/thong-tin-ca-nhan`), và **Refresh Token tự động** kèm xoay vòng token (Token Rotation).
- **Tìm kiếm phân trang phía máy chủ (`ThietBiRemoteSelect`):** Các ô chọn thiết bị trên 9 trang chi tiết truy vấn 20 bản ghi/trang theo từ khóa (debounce 300ms) và cuộn tải thêm từ API thay vì nạp danh sách lớn vào trình duyệt.
- **Nhập liệu thông minh và nhất quán theo cán bộ:** Tự động điền thông tin xác thực từ hồ sơ thiết bị, khoa phòng và cán bộ đăng nhập (`user?.hoTen`), cung cấp `AutoComplete`/dropdown tham chiếu, tự động tính toán (kỳ hạn kiểm định, mức khấu hao dự kiến/tháng, phân cấp chất lượng, chênh lệch giá trị), khóa các trường suy xuất theo sổ sách và kiểm tra tính hợp lệ trước khi lưu.
- **Đa ngôn ngữ (`i18next` / `react-i18next`):** Hỗ trợ chuyển đổi song ngữ Việt (`vi`) và Anh (`en`) trên thanh điều hướng, tiêu đề, thông báo hệ thống và `ConfigProvider` của Ant Design; giao diện tối ưu ngôn ngữ nghiệp vụ bệnh viện, loại bỏ thuật ngữ CNTT chuyên ngành và dẫn chiếu văn bản pháp lý rườm rà.
- **Theo dõi khấu hao trực quan:** Tự động khởi tạo hồ sơ khấu hao khi nhập kho, hỗ trợ tính nhanh khấu hao đường thẳng và nút **Trích kỳ** trực tiếp trên từng dòng thiết bị (`POST /api/ThongTinKhauHao/{id}/trich-khau-hao`), cập nhật tức thời thanh **Tiến độ KH (%)** và biểu đồ đường cong khấu hao.
- **Giao diện vận hành chuẩn thực tế:** Toàn bộ 19 trang chức năng sử dụng dữ liệu thật từ API/CSDL (đã loại bỏ các nút nạp dữ liệu mẫu kiểm thử).
- **Biểu mẫu PDF chuẩn hóa:** Tích hợp 15 biểu mẫu PDF tiếng Việt khổ A4 cho hóa đơn GTGT, biên bản bàn giao, điều chuyển, sửa chữa, đánh giá lại, giấy chứng nhận kiểm định và chứng từ thanh lý.

---

## 2. Kiến trúc và Công nghệ sử dụng

### 2.1. Mô hình kiến trúc
Website áp dụng mô hình **Client - Server** giao tiếp hoàn toàn qua **RESTful API (JSON)**:
- **Front-end (React SPA):** Đảm nhận hiển thị giao diện Ant Design, đa ngôn ngữ `react-i18next`, kiểm soát tuyến đường (`ProtectedRoute`), tự động đính kèm JWT và làm mới Refresh Token tập trung bằng Axios Interceptor (`Single-flight Refresh Queue`), cùng xuất tài liệu phía trình duyệt.
- **Back-end (.NET 8 Web API):** Tổ chức phân tầng gồm **Controllers** (tiếp nhận HTTP Request, kiểm tra phân quyền và dữ liệu đầu vào DTO), **Extensions** (kiểm soát phạm vi dữ liệu khoa phòng chống IDOR và khóa trạng thái vòng đời), **Services** (tính khấu hao, sinh mã QR, gửi email SMTP và dịch vụ nền cảnh báo định kỳ), **Data / Models** (Entity Framework Core giao tiếp SQL Server).

```mermaid
flowchart LR
    U["Người dùng trình duyệt (Desktop và Mobile)"] --> FE["Front-end React 19 + Ant Design + i18next"]
    FE --> AX["Axios Interceptor (JWT Bearer + Single-flight Refresh Token)"]
    AX -->|"HTTP/HTTPS JSON"| API["Back-end ASP.NET Core 8 Web API"]
    API --> SEC["JWT Auth + RBAC + Chống IDOR theo KhoaPhongId"]
    SEC --> CTRL["API Controllers và Services (KhauHao, QRCode, Email, AlertEmail)"]
    CTRL --> EF["Entity Framework Core 8 + ASP.NET Core Identity"]
    EF --> DB[("Microsoft SQL Server")]
```

### 2.2. Bảng công nghệ thực tế theo mã nguồn

| Nhóm công nghệ | Thành phần sử dụng (Phiên bản thực tế) | Mục đích trong website |
| :--- | :--- | :--- |
| **Ngôn ngữ lập trình** | C# (.NET 8.0), JavaScript (ES6+ / JSX) | Phát triển API Back-end và giao diện React Front-end |
| **Front-end** | React `19.2.8`, React Router DOM `7.18.4`, Ant Design `6.6.5`, `@ant-design/icons` `6.3.4`, Bootstrap `5.3.8`, Bootstrap Icons `1.13.1`, Axios `1.20.0`, Day.js | Xây dựng SPA, biểu mẫu, bảng dữ liệu, điều hướng phân quyền và gọi API |
| **Đa ngôn ngữ (i18n)** | `i18next` `27.2.11`, `react-i18next` `18.0.3`, `antd/locale/vi_VN`, `antd/locale/en_US` | Chuyển đổi ngôn ngữ Việt / Anh cho khung điều hướng, thông báo và thành phần Ant Design |
| **Back-end** | ASP.NET Core 8 Web API, Entity Framework Core `8.0.10`, ASP.NET Core Identity `8.0.10`, `JwtBearer` `8.0.10`, Swashbuckle Swagger `6.6.2` | Xử lý REST API, xác thực người dùng, sinh JWT/Refresh Token, tác vụ nền và OpenAPI |
| **Cơ sở dữ liệu** | Microsoft SQL Server (`Microsoft.EntityFrameworkCore.SqlServer` `8.0.10`, hỗ trợ SQL Server Express và LocalDB) | Lưu trữ dữ liệu quan hệ, lịch sử vòng đời thiết bị và bảng tài khoản Identity |
| **Biểu đồ và Thống kê** | `chart.js` `4.5.1`, `react-chartjs-2` `5.3.1`, `recharts` `3.10.1` | Trực quan hóa tỷ lệ trạng thái thiết bị, phân bổ khoa phòng và đường cong khấu hao |
| **Mã QR và Quét mã** | `QRCoder` `1.8.0` (Back-end), `html5-qrcode` `2.3.8` và component `QRCode` của Ant Design (Front-end) | Sinh ảnh PNG QR nhúng URL `/tra-cuu-qr?code=...` và quét trực tiếp bằng camera trình duyệt |
| **Xuất Excel, PDF và In ấn** | `xlsx` `0.18.5`, `jspdf` `4.2.1`, `html2canvas` `1.4.1`, `window.print()` CSS `@page` | Xuất sổ theo dõi Excel có định dạng, xuất tệp PDF nhiều trang và in biên bản chuẩn biểu mẫu |
| **Kiểm thử và CI** | xUnit `2.9.2`, `Microsoft.EntityFrameworkCore.Sqlite` `8.0.10`, Vitest `5.1.2`, GitHub Actions | Kiểm thử đơn vị và tích hợp Back-end (SQLite in-memory), Front-end và chạy CI tự động |
| **Công cụ phát triển** | Vite `8.3.0`, Oxlint `1.81.0`, Entity Framework Core Tools `8.0.10`, SQL Server Management Studio | Đóng gói mã nguồn Front-end, kiểm tra cú pháp nhanh và quản trị SQL Server |

### 2.3. Cơ chế xác thực JWT, Refresh Token, RBAC và Chống IDOR
- **Xác thực JWT, Refresh Token và Identity:** Mật khẩu người dùng được băm bằng `PasswordHasher` chuẩn của ASP.NET Core Identity (PBKDF2), cấu hình độ dài tối thiểu 8 ký tự gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt, kèm cơ chế tự động khóa 15 phút khi đăng nhập sai liên tiếp 5 lần (`Lockout`).
  - Khi đăng nhập qua `/api/Auth/login`, API cấp **Access Token JWT** (`HMAC-SHA256`, mặc định 60 phút theo `Jwt:AccessTokenMinutes`) chứa các claim `NameIdentifier`, `Name`, `Email`, `Role`, `KhoaPhongId` cùng **Refresh Token** ngẫu nhiên 64 byte (lưu dạng băm SHA-256 `RefreshTokenHash` và `RefreshTokenExpiryUtc` trong bảng `AspNetUsers`).
  - Khi Access Token hết hạn trả về HTTP `401`, `apiClient.js` tự động gọi `POST /api/Auth/refresh` theo cơ chế **Single-flight Queue** (xoay vòng Refresh Token mới, vô hiệu hóa token cũ) và gửi lại các yêu cầu đang chờ. Khi đăng xuất, `POST /api/Auth/logout` thu hồi Refresh Token trên máy chủ.
  - Hỗ trợ khôi phục mật khẩu bằng mã OTP 6 chữ số gửi qua SMTP Email (`/api/Auth/forgot-password` và `/api/Auth/reset-password-otp`).
- **Phân quyền theo vai trò (RBAC):** Các điểm cuối API đều được bảo vệ bằng `[Authorize]` và `[Authorize(Roles = ...)]`, đồng bộ với component `ProtectedRoute` và bảng quy tắc `PERMISSION_MATRIX` ở React.
- **Chống truy cập chéo dữ liệu khoa phòng (IDOR):** Lớp mở rộng `SecurityAccessExtensions` đọc `KhoaPhongId` từ claim JWT (hoặc truy vấn đối chiếu tài khoản) để lọc dữ liệu đầu ra và chặn thao tác trái khoa đối với vai trò `NhanVienYTe` trên các API thiết bị, lịch bảo trì, kiểm định, báo hỏng, luân chuyển, đánh giá lại và in tem QR.

---

## 3. Cấu trúc thư mục dự án

```text
WebQuanLyTrangThietBiYTe/
├── .github/workflows/ci.yml            # Pipeline CI tự động build, lint và chạy xUnit + Vitest
├── .gitignore                          # Loại trừ tệp tạm và cấu hình nhạy cảm (.env, appsettings.Development.json)
├── MediAssetVN.sln                     # Solution .NET gộp dự án API và dự án kiểm thử
├── README.md                           # Tài liệu giới thiệu và hướng dẫn triển khai dự án
├── MediAssetVN.API/                    # Dự án Back-end ASP.NET Core 8 Web API
│   ├── Controllers/                    # 12 API Controllers xử lý từng phân hệ nghiệp vụ và tải tệp
│   ├── Data/                           # ApplicationDbContext, DesignTimeDbContextFactory và DbInitializer
│   ├── DTOs/                           # Các lớp Data Transfer Object kèm Data Annotations kiểm tra đầu vào
│   ├── Enums/                          # Định nghĩa Enum trạng thái thiết bị, rủi ro, kiểm định, thanh lý, khấu hao
│   ├── Extensions/                     # SecurityAccessExtensions hỗ trợ kiểm soát IDOR và khóa trạng thái vòng đời
│   ├── Migrations/                     # 7 tệp EF Core Migrations (đồng bộ tới AddRefreshTokenToUser)
│   ├── Models/                         # 13 thực thể nghiệp vụ và ApplicationUser
│   ├── Properties/                     # Cấu hình launchSettings.json (cổng 5010 / 7035)
│   ├── Services/                       # KhauHaoService, QRCodeService, EmailService, AlertEmailService, AlertEmailBackgroundService
│   ├── wwwroot/uploads/samples/        # 15 biểu mẫu PDF tiếng Việt chuẩn hóa phục vụ xem và đính kèm
│   ├── appsettings.json                # Mẫu cấu hình ứng dụng (không chứa bí mật thực tế)
│   └── Program.cs                      # Điểm khởi chạy cấu hình DI, CORS, Identity, JWT, Swagger và Seeder
├── MediAssetVN.Tests/                  # Dự án kiểm thử đơn vị và tích hợp xUnit (.NET 8)
│   ├── AlertEmailServiceTests.cs       # Kiểm thử tổng hợp cảnh báo và gửi email khẩn cấp (SQLite in-memory)
│   ├── AuthRefreshTokenTests.cs        # Kiểm thử xoay vòng Refresh Token, hết hạn và thu hồi khi logout
│   ├── BusinessLogicFixesTests.cs      # Kiểm thử ràng buộc nghiệp vụ (bàn giao, báo hỏng, khoa phòng, trích khấu hao)
│   ├── KhauHaoServiceTests.cs          # Kiểm thử thuật toán tính khấu hao đường thẳng
│   └── QRCodeServiceTests.cs           # Kiểm thử sinh ảnh QR Code PNG Base64
└── mediasset-frontend/                 # Dự án Front-end React 19 + Vite
    ├── public/                         # Tài nguyên tĩnh
    ├── src/
    │   ├── components/                 # 8 components (Layout, ThietBiRemoteSelect, HoSoDinhKemManager, LoginModal, ...)
    │   ├── context/                    # AuthContext quản lý JWT, Refresh Token và phiên đăng nhập
    │   ├── i18n/                       # Cấu hình i18next, từ điển locales/vi.json, locales/en.json và i18n.test.js
    │   ├── pages/                      # 19 trang chức năng giao diện Ant Design và biểu đồ
    │   ├── services/                   # apiClient (Axios instance với Single-flight Refresh Token Interceptor)
    │   ├── utils/                      # permissionRules (RBAC UI), excelExport, pdfExport và unit tests
    │   ├── App.jsx                     # Cấu hình React Router, ConfigProvider (viVN/enUS) và ProtectedRoute
    │   └── main.jsx                    # Điểm nạp ứng dụng React và i18n
    ├── package.json                    # Khai báo phụ thuộc npm và kịch bản build/lint/test
    └── vite.config.js                  # Cấu hình Vite
```

---

## 4. Chức năng, Phân quyền và Luồng nghiệp vụ chính

### 4.1. Bảng phân quyền thao tác theo 4 vai trò

| Phân hệ và Chức năng chính | Quản trị viên (`Admin`) | Kỹ sư Thiết bị (`KySuThietBi`) | Kế toán Tài sản (`KeToanTaiSan`) | Nhân viên Y tế (`NhanVienYTe`) |
| :--- | :---: | :---: | :---: | :---: |
| Xem danh sách thiết bị, tra cứu QR, lịch sử bảo trì | Toàn viện | Toàn viện | Toàn viện | Đúng khoa mình |
| Thêm mới và chỉnh sửa hồ sơ thiết bị y tế | Có | Có | Không | Không |
| Xóa thiết bị (chuyển `Đã thanh lý` nếu có lịch sử) | Có | Không | Không | Không |
| Lập phiếu nhập kho thiết bị mới | Có | Có | Có | Không |
| Tạo, sửa, xóa danh mục Khoa và Phòng | Tạo, Sửa, Xóa | Chỉ Sửa | Không | Không |
| Bàn giao đưa vào sử dụng và Điều chuyển nội bộ | Có | Có | Không | Không |
| Lập lịch bảo trì, kiểm định, hiệu chuẩn và nghiệm thu | Có | Có | Không | Không |
| Lập phiếu báo hỏng sự cố thiết bị | Toàn viện | Toàn viện | Toàn viện | Đúng khoa mình |
| Nghiệm thu sửa chữa và xóa phiếu báo hỏng | Có | Có | Không | Không |
| Gửi email tổng hợp cảnh báo từ Trung tâm Cảnh báo | Có | Có | Có | Không |
| Quản lý hợp đồng bảo hành và dịch vụ kỹ thuật | Có | Có | Có | Không |
| Thiết lập và xem thông tin tính khấu hao tài sản | Có | Không | Có | Không |
| Đánh giá lại tình trạng kỹ thuật (Cấp 1 đến Cấp 4) | Có | Có | Không | Không |
| Đánh giá lại giá trị tài chính tài sản | Có | Không | Có | Không |
| Quy trình 5 bước thu hồi và thanh lý | Toàn bộ 5 bước | Đề xuất, Bàn giao kho, Hủy bước 1 | Đề xuất, Duyệt, Bàn giao kho, Quyết định, Hoàn tất | Không |
| Quản trị tài khoản cán bộ và gán phân quyền | Có | Không | Không | Không |

### 4.2. Các quy tắc nghiệp vụ cốt lõi trong mã nguồn
1. **Khóa nghiệp vụ thiết bị thuộc diện thu hồi hoặc thanh lý:**
   - Khi thiết bị ở trạng thái `ChoThuHoi` (4), `ChoThanhLy` (5) hoặc `DaThanhLy` (6), hàm `IsLockedForOperationalWorkflow()` tại Back-end chặn mọi thao tác bàn giao, điều chuyển, lập lịch bảo trì, gia hạn kiểm định, báo hỏng sửa chữa, nghiệm thu mở khóa và đánh giá kỹ thuật. Thiết bị ở trạng thái `DaThanhLy` bị chặn luôn cập nhật chỉnh sửa hồ sơ và chặn lập hồ sơ khấu hao mới.
   - Trên giao diện React, các thiết bị thuộc diện khóa bị làm mờ (`disabled`) trong `ThietBiRemoteSelect` và vô hiệu hóa nút chỉnh sửa.
2. **Tách bạch Khấu hao kế toán và Tình trạng kỹ thuật:**
   - Dữ liệu tài chính (`ThongTinKhauHao`, `ChiTietKyKhauHao`) hoạt động độc lập với trạng thái kỹ thuật và lịch sử đánh giá chất lượng (`LichSuDanhGiaLai`). Khi lập phiếu đánh giá lại giá trị thị trường, trường `GiuNguyenKhauHao` luôn được giữ nguyên là `true` để không làm sai lệch chu kỳ trích khấu hao tài sản cố định đã đăng ký.
3. **Cảnh báo an toàn lâm sàng khi quét QR hoặc xem chi tiết:**
   - Tại endpoint `GET /api/ThietBi/{id}`, Back-end tự động tính cờ `DuDieuKienSuDung`: thiết bị bị gắn cờ không đủ điều kiện an toàn nếu đang bảo trì, đang sửa chữa, thuộc diện thu hồi thanh lý, có phiếu báo hỏng chưa xử lý, thuộc diện bắt buộc kiểm định nhưng chưa kiểm định, quá hạn kiểm định hoặc kết quả kiểm định gần nhất không đạt (`KhongDat`).

### 4.3. Sơ đồ luồng trạng thái vòng đời thiết bị và Luồng xác thực API

```mermaid
stateDiagram-v2
    [*] --> SanSangSuDung: Nhập kho hoặc Tạo mới
    SanSangSuDung --> DangSuDung: Lập phiếu bàn giao
    DangSuDung --> SanSangSuDung: Thu hồi về kho dùng chung
    SanSangSuDung --> DangBaoTri: Thực hiện bảo trì định kỳ
    DangSuDung --> DangBaoTri: Thực hiện bảo trì định kỳ
    DangBaoTri --> SanSangSuDung: Hoàn thành bảo trì
    DangSuDung --> DangSuaChua: Báo hỏng hoặc KĐ không đạt
    SanSangSuDung --> DangSuaChua: Báo hỏng hoặc KĐ không đạt
    DangSuaChua --> SanSangSuDung: Nghiệm thu sửa chữa hoặc Tái KĐ đạt
    SanSangSuDung --> ChoThuHoi: Bước 3 Thanh lý (Bàn giao kho thu hồi)
    DangSuDung --> ChoThuHoi: Bước 3 Thanh lý (Bàn giao kho thu hồi)
    DangSuaChua --> ChoThuHoi: Bước 3 Thanh lý (Bàn giao kho thu hồi)
    ChoThuHoi --> ChoThanhLy: Bước 4 Thanh lý (Ra quyết định xử lý)
    ChoThanhLy --> DaThanhLy: Bước 5 Thanh lý (Lưu chứng từ và Xóa sổ)
    DaThanhLy --> [*]: Khóa vĩnh viễn mọi thao tác vận hành
```

```mermaid
sequenceDiagram
    participant C as React Client
    participant I as Axios Interceptor
    participant A as ASP.NET Core API
    participant D as SQL Server

    C->>A: POST /api/Auth/login (Email và Password)
    A->>D: Xác thực IdentityUser và lưu RefreshTokenHash
    A-->>C: Trả Access Token (JWT), Refresh Token và UserDto
    C->>I: Gửi yêu cầu nghiệp vụ kèm Bearer Token
    I->>A: Forward HTTP Request
    alt JWT còn hạn và hợp lệ
        A-->>C: HTTP 200 OK (JSON camelCase)
    else JWT hết hạn (HTTP 401)
        I->>A: POST /api/Auth/refresh (RefreshToken)
        A->>D: Đối chiếu RefreshTokenHash và xoay vòng Token mới
        A-->>I: Cấp Access Token + Refresh Token mới
        I->>A: Gửi lại các Request đang chờ trong hàng đợi
        A-->>C: HTTP 200 OK
    end
```

---

## 5. Cơ sở dữ liệu

Website sử dụng hệ quản trị cơ sở dữ liệu **Microsoft SQL Server** thông qua **Entity Framework Core 8** và quản lý lược đồ bằng **EF Core Migrations** (`DbInitializer.Initialize` gọi `context.Database.Migrate()` trên cơ sở dữ liệu quan hệ, đồng thời có `EnsureLegacyMigrationHistorySynced` hỗ trợ chuyển tiếp an toàn cho DB từng khởi tạo bằng `EnsureCreated()`).

### 5.1. Sơ đồ quan hệ thực thể (ERD) rút gọn

```mermaid
erDiagram
    KHOA_PHONG ||--o{ APPLICATION_USER : "trực thuộc"
    KHOA_PHONG ||--o{ THIET_BI : "quản lý"
    KHOA_PHONG ||--o{ PHIEU_NHAP_KHO : "tiếp nhận"
    THIET_BI ||--o{ PHIEU_BAN_GIAO : "có"
    THIET_BI ||--o{ LICH_SU_DIEU_CHUYEN : "luân chuyển"
    THIET_BI ||--o{ LICH_BAO_TRI : "bảo trì"
    THIET_BI ||--o{ LICH_KIEM_DINH : "kiểm định"
    THIET_BI ||--o{ PHIEU_BAO_HONG : "sự cố"
    THIET_BI ||--o| THONG_TIN_KHAU_HAO : "khấu hao"
    THONG_TIN_KHAU_HAO ||--o{ CHI_TIET_KY_KHAU_HAO : "chi tiết kỳ"
    THIET_BI ||--o{ LICH_SU_DANH_GIA_LAI : "đánh giá lại"
    THIET_BI ||--o{ PHIEU_THANH_LY : "thanh lý"
```

### 5.2. Danh sách các bảng dữ liệu chính và Ràng buộc toàn vẹn

Cơ sở dữ liệu SQL Server hiện có tổng cộng **21 bảng**, bao gồm **13 bảng nghiệp vụ**, **7 bảng hệ thống ASP.NET Core Identity** (`AspNetUsers`, `AspNetRoles`, `AspNetUserRoles`, `AspNetUserClaims`, `AspNetUserLogins`, `AspNetUserTokens`, `AspNetRoleClaims`) và **1 bảng lịch sử migration** (`__EFMigrationsHistory`) của Entity Framework Core:

| Tên bảng (`[Table]`) | Mục đích lưu trữ | Ràng buộc toàn vẹn quan trọng |
| :--- | :--- | :--- |
| `KhoaPhong` | Danh mục khoa, phòng ban, vị trí và trưởng khoa | Khóa chính `Guid`; quan hệ `Restrict` với `ThietBi`, `ApplicationUser`, `PhieuNhapKho` |
| `AspNetUsers` (`ApplicationUser`) | Tài khoản nhân sự, vai trò, khoa phòng và Refresh Token | Kế thừa ASP.NET Identity; `Email` duy nhất; mật khẩu băm PBKDF2; lưu `RefreshTokenHash` (SHA-256) |
| `ThietBi` | Hồ sơ gốc thiết bị y tế, mức rủi ro, chu kỳ kiểm định | Unique Index trên `MaDinhDanh` và `SoSerial`; chuỗi dùng `nvarchar` |
| `PhieuNhapKho` | Chứng từ tiếp nhận lô thiết bị mới và tổng giá trị | Unique Index trên `SoPhieuNhap`; `TongGiaTri` kiểu `decimal(18,2)` |
| `PhieuBanGiao` | Biên bản bàn giao đưa thiết bị vào sử dụng lâm sàng | Khóa ngoại `Restrict` tới `ThietBi` và `KhoaPhongNhan` |
| `LichSuDieuChuyen` | Nhật ký điều chuyển thiết bị từ khoa cũ sang khoa mới | Khóa ngoại `Restrict` tới `ThietBi`, `KhoaPhongCu` và `KhoaPhongMoi` |
| `LichBaoTri` | Kế hoạch và trạng thái thực hiện bảo dưỡng định kỳ | Khóa ngoại `Restrict` tới `ThietBi` bảo toàn lịch sử |
| `LichKiemDinh` | Hồ sơ kiểm định an toàn và hiệu chuẩn đo lường | Khóa ngoại `Restrict` tới `ThietBi`; `ChiPhi` kiểu `decimal(18,2)` |
| `PhieuBaoHong` | Nhật ký báo hỏng, mức độ ưu tiên và kết quả nghiệm thu | Khóa ngoại `Restrict` tới `ThietBi`; `ChiPhi` kiểu `decimal(18,2)` |
| `HopDongBaoHanhs` | Hợp đồng bảo hành, bảo trì và nhà cung cấp dịch vụ | Unique Index trên `SoHopDong`; `GiaTriHopDong` kiểu `decimal(18,2)` |
| `ThongTinKhauHao` | Nguyên giá, thời gian khấu hao và giá trị còn lại | Quan hệ 1-1 duy nhất (`Unique`) với `ThietBi`; tiền tệ kiểu `decimal(18,2)` |
| `ChiTietKyKhauHao` | Chi tiết số tiền khấu hao ghi nhận theo từng kỳ `MM/yyyy` | Khóa ngoại `Restrict` tới `ThongTinKhauHao`; `SoTienKhauHao` kiểu `decimal(18,2)` |
| `LichSuDanhGiaLai` | Lịch sử đánh giá kỹ thuật và đánh giá lại giá trị tài sản | Khóa ngoại `Restrict` tới `ThietBi`; các trường giá trị kiểu `decimal(18,2)` |
| `PhieuThanhLy` | Hồ sơ theo dõi quy trình 5 bước thu hồi và thanh lý | Khóa ngoại `Restrict` tới `ThietBi`; giá trị thu hồi kiểu `decimal(18,2)` |

---

## 6. Hướng dẫn cài đặt và chạy dự án

### 6.1. Yêu cầu môi trường
- **.NET SDK:** phiên bản `8.0` trở lên.
- **Node.js:** phiên bản `20.x` LTS trở lên (kèm `npm`).
- **Cơ sở dữ liệu:** Microsoft SQL Server (SQL Server Express hoặc SQL Server LocalDB).

### 6.2. Cấu hình biến môi trường mẫu
1. **Cấu hình Back-end:** Tạo tệp `MediAssetVN.API/appsettings.Development.json` (tệp này đã được đưa vào `.gitignore` để không lộ thông tin nhạy cảm):

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=TEN_MAY_CHU\\SQLEXPRESS;Database=MediAssetVNDb;Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True;"
  },
  "Jwt": {
    "Key": "THAY_BANG_CHUOI_BI_MAT_NGAU_NHIEN_TOI_THIEU_32_KY_TU",
    "Issuer": "MediAssetVN.API",
    "Audience": "MediAssetVN.Client",
    "AccessTokenMinutes": 60,
    "RefreshTokenDays": 7
  },
  "EmailSettings": {
    "SmtpHost": "smtp.gmail.com",
    "SmtpPort": 587,
    "SenderEmail": "your-email@gmail.com",
    "SenderPassword": "your-app-password",
    "SenderName": "MediAssetVN",
    "EnableSsl": true,
    "AlertRecipients": "",
    "EnableAutoAlertEmail": true,
    "AutoAlertIntervalHours": 24
  },
  "Cors": {
    "AllowedOrigins": [
      "http://localhost:5173",
      "http://127.0.0.1:5173"
    ]
  },
  "FrontendBaseUrl": "http://localhost:5173"
}
```

2. **Cấu hình Front-end:** Kiểm tra hoặc tạo tệp `mediasset-frontend/.env`:

```env
VITE_API_URL=http://localhost:5010/api
```

### 6.3. Cài đặt thư viện, Khởi tạo CSDL và Chạy ứng dụng

**Bước 1: Khôi phục gói phụ thuộc và khởi chạy Back-end API**

```powershell
dotnet restore MediAssetVN.sln
dotnet run --project MediAssetVN.API\MediAssetVN.API.csproj --urls "http://localhost:5010"
```

Khi khởi chạy, `DbInitializer.Initialize` tự động áp dụng các EF Core Migrations (`context.Database.Migrate()`) và nạp dữ liệu mẫu cùng tài khoản Identity (`SeedIdentityAsync`). Swagger API khả dụng ở môi trường Development tại `http://localhost:5010/swagger`.

**Bước 2: Mở cửa sổ terminal mới, cài đặt thư viện và chạy Front-end React**

```powershell
cd mediasset-frontend
npm install
npm run dev
```

Truy cập giao diện website tại địa chỉ `http://localhost:5173`.

### 6.4. Kiểm thử, Kiểm tra chất lượng mã nguồn và Đóng gói (Build)

**Chạy kiểm thử Back-end (xUnit):**

```powershell
dotnet test MediAssetVN.Tests\MediAssetVN.Tests.csproj
```

**Chạy kiểm tra Lint, Unit Test (Vitest) và Build Front-end:**

```powershell
cd mediasset-frontend
npm run lint
npm test
npm run build
```

Tệp tĩnh sau khi đóng gói của Front-end nằm trong thư mục `mediasset-frontend/dist/`, có thể phục vụ qua Nginx, IIS hoặc dịch vụ lưu trữ tĩnh cùng với Back-end ASP.NET Core được xuất bản bằng `dotnet publish`.

---

## 7. Hướng dẫn sử dụng và Tài khoản mẫu

### 7.1. Tài khoản dùng thử được khởi tạo trong `DbInitializer`
Khi chạy ứng dụng ở môi trường phát triển, `DbInitializer.SeedIdentityAsync` tự động khởi tạo **1 tài khoản Quản trị viên (`Admin`) duy nhất** và tự động gỡ bỏ các tài khoản mẫu cũ nếu tồn tại. Khi truy cập website mà chưa đăng nhập, hệ thống bắt buộc chuyển hướng về màn hình Đăng nhập tại `/login`:

| Vai trò | Mã vai trò (`Role`) | Email đăng nhập | Mật khẩu mặc định | Họ tên | Phạm vi truy cập |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Quản trị viên Hệ thống** | `Admin` | `kieuducanhvts29@gmail.com` | `Admin@123` | `Kiều Đức Anh` | Toàn viện và Quản trị tài khoản |

> Các tài khoản thuộc 3 vai trò nghiệp vụ còn lại (`KySuThietBi`, `NhanVienYTe`, `KeToanTaiSan`) được Quản trị viên tạo và phân quyền trực tiếp trên trang **Quản lý người dùng**.

---

## 8. Kiểm thử, CI Pipeline và Hướng phát triển

### 8.1. Kiểm thử tự động và CI/CD đã triển khai
- **Kiểm thử Back-end (`MediAssetVN.Tests` - xUnit):** **19 test case** (đạt 19/19) bao phủ `KhauHaoServiceTests` (6 ca: tính khấu hao và bắt lỗi tham số), `QRCodeServiceTests` (3 ca: sinh PNG Base64), `AlertEmailServiceTests` (3 ca: tích hợp SQLite in-memory tổng hợp cảnh báo và gửi email khẩn cấp), `AuthRefreshTokenTests` (3 ca: xoay vòng Refresh Token, hết hạn và thu hồi khi đăng xuất) và `BusinessLogicFixesTests` (4 ca: chặn bàn giao thiết bị hỏng, nghiệm thu báo hỏng, chặn xóa khoa phòng có lịch sử và trích khấu hao chống trùng kỳ).
- **Kiểm thử Front-end (`mediasset-frontend` - Vitest):** **9 test case** (đạt 9/9) kiểm thử `permissionRules` (RBAC 4 vai trò), `ThietBiRemoteSelect` (định dạng nhãn tìm kiếm máy chủ) và `i18n` (kiểm tra đồng bộ khóa từ điển `vi` / `en` và chuyển đổi ngôn ngữ).
- **Phân tích tĩnh và Đóng gói:** `dotnet build` (Release/Debug), `oxlint` và `vite build`.
- **CI Pipeline (`.github/workflows/ci.yml`):** Tự động chạy song song 2 job `backend` (restore, build, `dotnet test`) và `frontend` (`npm ci`, `oxlint`, `npm test`, `npm run build`) mỗi khi `push` hoặc tạo `pull_request` vào nhánh `main` / `master`.

### 8.2. Hướng phát triển tiếp theo
- Mở rộng bộ từ điển `i18next` sang toàn bộ nội dung bảng biểu và biểu mẫu chi tiết trên 19 trang chức năng (hiện đã hoàn chỉnh khung điều hướng, Header, thông báo cảnh báo, xác thực và Ant Design locale).
- Bổ sung kiểm thử End-to-End (E2E) bằng Playwright cho các luồng nghiệp vụ chính trên trình duyệt thực tế.
- Tích hợp nhật ký kiểm toán thao tác người dùng chi tiết (Audit Log) lưu trữ trong cơ sở dữ liệu và mở rộng thông báo đa kênh (Zalo OA / SMS).
