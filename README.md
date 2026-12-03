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
- [8. Kiểm thử, Hạn chế và Hướng phát triển](#8-kiểm-thử-hạn-chế-và-hướng-phát-triển)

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
- Theo dõi hợp đồng bảo hành, dịch vụ kỹ thuật và tải lên tài liệu đính kèm an toàn.
- Tính toán khấu hao theo Thông tư 45/2013/TT-BTC, đánh giá lại kỹ thuật tách bạch với đánh giá lại giá trị tài chính và quy trình thu hồi thanh lý 5 bước.
- Sinh mã QR định danh, in tem nhãn, in biểu mẫu biên bản chuẩn khổ giấy và xuất báo cáo Excel, PDF.

---

## 2. Kiến trúc và Công nghệ sử dụng

### 2.1. Mô hình kiến trúc
Website áp dụng mô hình **Client - Server** giao tiếp hoàn toàn qua **RESTful API (JSON)**:
- **Front-end (React SPA):** Đảm nhận hiển thị giao diện Ant Design, kiểm soát tuyến đường (`ProtectedRoute`), chặn yêu cầu tập trung bằng Axios Interceptor và xuất tài liệu phía trình duyệt.
- **Back-end (.NET 8 Web API):** Tổ chức phân tầng rõ ràng gồm **Controllers** (tiếp nhận HTTP Request, kiểm tra phân quyền và dữ liệu đầu vào DTO), **Extensions** (kiểm soát phạm vi dữ liệu khoa phòng chống IDOR và khóa trạng thái vòng đời), **Services** (xử lý logic tính khấu hao và tạo ảnh QR), **Data / Models** (Entity Framework Core giao tiếp SQL Server).

```mermaid
flowchart LR
    U["Người dùng trình duyệt (Desktop và Mobile)"] --> FE["Front-end React 19 + Ant Design"]
    FE --> AX["Axios Interceptor (Gắn JWT Bearer và Xử lý lỗi 400/401/403)"]
    AX -->|"HTTP/HTTPS JSON"| API["Back-end ASP.NET Core 8 Web API"]
    API --> SEC["JWT Auth + RBAC + Chống IDOR theo KhoaPhongId"]
    SEC --> CTRL["API Controllers và Services (KhauHaoService, QRCodeService)"]
    CTRL --> EF["Entity Framework Core 8 + ASP.NET Core Identity"]
    EF --> DB[("Microsoft SQL Server")]
```

### 2.2. Bảng công nghệ thực tế theo mã nguồn

| Nhóm công nghệ | Thành phần sử dụng (Phiên bản thực tế) | Mục đích trong website |
| :--- | :--- | :--- |
| **Ngôn ngữ lập trình** | C# (.NET 8.0), JavaScript (ES6+ / JSX) | Phát triển API Back-end và giao diện React Front-end |
| **Front-end** | React `19.2.8`, React Router DOM `7.18.4`, Ant Design `6.6.5`, `@ant-design/icons` `6.3.4`, Bootstrap `5.3.8`, Bootstrap Icons `1.13.1`, Axios `1.20.0`, Day.js | Xây dựng SPA, biểu mẫu, bảng dữ liệu, điều hướng phân quyền và gọi API |
| **Back-end** | ASP.NET Core 8 Web API, Entity Framework Core `8.0.10`, ASP.NET Core Identity `8.0.10`, `JwtBearer` `8.0.10`, Swashbuckle Swagger `6.6.2` | Xử lý REST API, xác thực người dùng, sinh JWT và tài liệu OpenAPI |
| **Cơ sở dữ liệu** | Microsoft SQL Server (`Microsoft.EntityFrameworkCore.SqlServer` `8.0.10`, hỗ trợ SQL Server Express và LocalDB) | Lưu trữ dữ liệu quan hệ, lịch sử vòng đời thiết bị và bảng tài khoản Identity |
| **Biểu đồ và Thống kê** | `chart.js` `4.5.1`, `react-chartjs-2` `5.3.1`, `recharts` `3.10.1` | Trực quan hóa tỷ lệ trạng thái thiết bị, phân bổ khoa phòng và đường cong khấu hao |
| **Mã QR và Quét mã** | `QRCoder` `1.8.0` (Back-end), `html5-qrcode` `2.3.8` và component `QRCode` của Ant Design (Front-end) | Sinh ảnh PNG QR nhúng URL `/tra-cuu-qr?code=...` và quét trực tiếp bằng camera trình duyệt |
| **Xuất Excel, PDF và In ấn** | `xlsx` `0.18.5`, `jspdf` `4.2.1`, `html2canvas` `1.4.1`, `window.print()` CSS `@page` | Xuất sổ theo dõi Excel có định dạng, xuất tệp PDF nhiều trang và in biên bản chuẩn biểu mẫu |
| **Ngôn ngữ hiển thị** | `antd/locale/vi_VN` (chưa cài đặt `react-i18next`) | Toàn bộ giao diện chuẩn hóa tiếng Việt; đa ngôn ngữ i18n nằm trong định hướng phát triển |
| **Công cụ phát triển** | Vite `8.3.0`, Oxlint `1.81.0`, Entity Framework Core Tools `8.0.10`, SQL Server Management Studio | Đóng gói mã nguồn Front-end, kiểm tra cú pháp nhanh và quản trị SQL Server |

### 2.3. Cơ chế xác thực JWT, RBAC và Chống IDOR
- **Xác thực JWT và Identity:** Mật khẩu người dùng được băm bằng `PasswordHasher` chuẩn của ASP.NET Core Identity (PBKDF2), cấu hình độ dài tối thiểu 8 ký tự gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt, kèm cơ chế tự động khóa 15 phút khi đăng nhập sai liên tiếp 5 lần (`Lockout`). Khi đăng nhập thành công qua `/api/Auth/login`, API cấp JWT ký bằng `HMAC-SHA256` chứa danh sách claim `NameIdentifier`, `Name`, `Email`, `Role` và `KhoaPhongId`.
- **Phân quyền theo vai trò (RBAC):** Các điểm cuối API đều được bảo vệ bằng `[Authorize]` và `[Authorize(Roles = ...)]`, đồng bộ với component `ProtectedRoute` và bảng quy tắc `PERMISSION_MATRIX` ở React.
- **Chống truy cập chéo dữ liệu khoa phòng (IDOR):** Lớp mở rộng `SecurityAccessExtensions` đọc `KhoaPhongId` từ claim JWT (hoặc truy vấn đối chiếu tài khoản) để lọc dữ liệu đầu ra và chặn thao tác trái khoa đối với vai trò `NhanVienYTe` trên các API thiết bị, lịch bảo trì, kiểm định, báo hỏng, luân chuyển, đánh giá lại và in tem QR.

---

## 3. Cấu trúc thư mục dự án

```text
WebQuanLyTrangThietBiYTe/
├── .gitignore                          # Cấu hình loại trừ tệp tạm và cấu hình nhạy cảm (.env, appsettings.Development.json)
├── README.md                           # Tài liệu giới thiệu và hướng dẫn triển khai dự án
├── MediAssetVN.API/                    # Dự án Back-end ASP.NET Core 8 Web API
│   ├── Controllers/                    # 12 API Controllers xử lý từng phân hệ nghiệp vụ và tải tệp
│   ├── Data/                           # ApplicationDbContext, DesignTimeDbContextFactory và DbInitializer
│   ├── DTOs/                           # Các lớp Data Transfer Object kèm Data Annotations kiểm tra đầu vào
│   ├── Enums/                          # Định nghĩa Enum trạng thái thiết bị, rủi ro, kiểm định, thanh lý, khấu hao
│   ├── Extensions/                     # SecurityAccessExtensions hỗ trợ kiểm soát IDOR và khóa trạng thái vòng đời
│   ├── Migrations/                     # Lịch sử các tệp EF Core Migrations
│   ├── Models/                         # 13 thực thể nghiệp vụ và ApplicationUser
│   ├── Properties/                     # Cấu hình launchSettings.json (cổng 5010 / 7035)
│   ├── Services/                       # KhauHaoService (tính khấu hao) và QRCodeService (sinh mã QR Base64)
│   ├── wwwroot/uploads/                # Thư mục lưu trữ tài liệu đính kèm sau khi kiểm tra phần mở rộng hợp lệ
│   ├── appsettings.json                # Mẫu cấu hình ứng dụng (không chứa bí mật thực tế)
│   └── Program.cs                      # Điểm khởi chạy cấu hình DI, CORS, Identity, JWT, Swagger và Seeder
└── mediasset-frontend/                 # Dự án Front-end React 19 + Vite
    ├── public/                         # Tài nguyên tĩnh
    ├── src/
    │   ├── components/                 # Layout, LoginModal, ProtectedRoute, QRScannerModal, ErrorBoundary, HoSoDinhKemManager
    │   ├── context/                    # AuthContext quản lý phiên đăng nhập JWT và sự kiện hết phiên
    │   ├── pages/                      # 16 trang chức năng giao diện Ant Design và biểu đồ
    │   ├── services/                   # apiClient (Axios instance với Request/Response Interceptor)
    │   ├── utils/                      # permissionRules (RBAC UI), excelExport, pdfExport
    │   ├── App.jsx                     # Cấu hình React Router, ConfigProvider viVN và ProtectedRoute
    │   └── main.jsx                    # Điểm nạp ứng dụng React
    ├── package.json                    # Khai báo phụ thuộc npm và kịch bản build/lint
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
| Quản lý hợp đồng bảo hành và dịch vụ kỹ thuật | Có | Có | Có | Không |
| Thiết lập và xem thông tin tính khấu hao tài sản | Có | Không | Có | Không |
| Đánh giá lại tình trạng kỹ thuật (Cấp 1 đến Cấp 4) | Có | Có | Không | Không |
| Đánh giá lại giá trị tài chính tài sản | Có | Không | Có | Không |
| Quy trình 5 bước thu hồi và thanh lý (trừ duyệt và xóa sổ) | Toàn bộ 5 bước | Đề xuất, Bàn giao kho, Hủy bước 1 | Đề xuất, Duyệt, Bàn giao kho, Quyết định, Hoàn tất | Không |
| Quản trị tài khoản cán bộ và gán phân quyền | Có | Không | Không | Không |

### 4.2. Các quy tắc nghiệp vụ cốt lõi trong mã nguồn
1. **Khóa nghiệp vụ thiết bị thuộc diện thu hồi hoặc thanh lý:**
   - Khi thiết bị ở trạng thái `ChoThuHoi` (4), `ChoThanhLy` (5) hoặc `DaThanhLy` (6), hàm `IsLockedForOperationalWorkflow()` tại Back-end chặn mọi thao tác bàn giao, điều chuyển, lập lịch bảo trì, gia hạn kiểm định, báo hỏng sửa chữa, nghiệm thu mở khóa và đánh giá kỹ thuật. Thiết bị ở trạng thái `DaThanhLy` bị chặn luôn cập nhật chỉnh sửa hồ sơ và chặn lập hồ sơ khấu hao mới.
   - Trên giao diện React, các thiết bị thuộc diện khóa bị làm mờ (`disabled`) trong hộp thoại chọn và vô hiệu hóa nút chỉnh sửa.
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
    A->>D: Xác thực IdentityUser và đọc Roles cùng KhoaPhongId
    D-->>A: Hợp lệ (kiểm tra Lockout)
    A-->>C: Trả JWT Token và thông tin UserDto
    C->>I: Gửi yêu cầu nghiệp vụ kèm Bearer Token
    I->>A: Forward HTTP Request
    A->>A: Kiểm tra [Authorize], Role và KhoaPhongId (chống IDOR)
    alt Thành công
        A->>D: Truy vấn AsNoTracking hoặc Lưu thay đổi
        D-->>A: Kết quả dữ liệu
        A-->>C: HTTP 200 OK (JSON camelCase)
    else Vi phạm logic / Hết phiên / Thiếu quyền
        A-->>I: HTTP 400 / 401 / 403 kèm thông báo tiếng Việt
        I-->>C: Hiển thị Ant Design Toast và mở LoginModal nếu 401
    end
```

---

## 5. Cơ sở dữ liệu

Website sử dụng hệ quản trị cơ sở dữ liệu **Microsoft SQL Server** thông qua **Entity Framework Core 8**.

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

| Tên bảng (`[Table]`) | Mục đích lưu trữ | Ràng buộc toàn vẹn quan trọng |
| :--- | :--- | :--- |
| `KhoaPhong` | Danh mục khoa, phòng ban, vị trí và trưởng khoa | Khóa chính `Guid`; quan hệ `Restrict` với `ThietBi`, `ApplicationUser`, `PhieuNhapKho` |
| `AspNetUsers` (`ApplicationUser`) | Tài khoản nhân sự, vai trò và khoa phòng công tác | Kế thừa ASP.NET Identity; `Email` duy nhất; mật khẩu băm PBKDF2 |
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

*(Lưu ý: Toàn bộ khóa ngoại liên kết tới `ThietBi` đều sử dụng `DeleteBehavior.Restrict` để ngăn xóa dây chuyền làm mất lịch sử vòng đời. Riêng mã QR được sinh động từ `MaDinhDanh` kết hợp đường dẫn ứng dụng web nên không tạo cột dư thừa trong SQL Server).*

---

## 6. Hướng dẫn cài đặt và chạy dự án

### 6.1. Yêu cầu môi trường
- **.NET SDK:** phiên bản `8.0` trở lên.
- **Node.js:** phiên bản `18.x` hoặc `20.x` LTS trở lên (kèm `npm`).
- **Cơ sở dữ liệu:** Microsoft SQL Server (SQL Server Express hoặc SQL Server LocalDB).

### 6.2. Cấu hình biến môi trường mẫu
1. **Cấu hình Back-end:** Tạo tệp `MediAssetVN.API/appsettings.Development.json` (tệp này đã được đưa vào `.gitignore` để không lộ thông tin nhạy cảm) với nội dung mẫu giả định như sau:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=TEN_MAY_CHU\\SQLEXPRESS;Database=MediAssetVNDb;Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True;"
  },
  "Jwt": {
    "Key": "THAY_BANG_CHUOI_BI_MAT_NGẪU_NHIEN_TOI_THIEU_32_KY_TU",
    "Issuer": "MediAssetVN.API",
    "Audience": "MediAssetVN.Client",
    "DurationInDays": 7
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

**Bước 1: Di chuyển vào thư mục Back-end và khôi phục gói phụ thuộc**

```powershell
cd MediAssetVN.API
```

```powershell
dotnet restore
```

**Bước 2: Cập nhật Migration (tùy chọn) và Khởi chạy Back-end API**

> Ghi chú kỹ thuật: Trong [Program.cs](file:///d:/Project_Website/WebQuanLyTrangThietBiYTe/MediAssetVN.API/Program.cs), ứng dụng tự động gọi `context.Database.EnsureCreated()` cùng `DbInitializer.Initialize` và `SeedIdentityAsync` khi khởi động nếu cơ sở dữ liệu chưa tồn tại. Nếu bạn muốn áp dụng qua EF Core Migrations trên cơ sở dữ liệu trống, có thể chạy `dotnet ef database update` trước khi chạy dự án.

```powershell
dotnet ef database update
```

```powershell
dotnet run --urls "http://localhost:5010"
```

Sau khi chạy thành công, Swagger API khả dụng ở môi trường Development tại `http://localhost:5010/swagger`.

**Bước 3: Mở cửa sổ terminal mới, cài đặt thư viện và chạy Front-end React**

```powershell
cd mediasset-frontend
```

```powershell
npm install
```

```powershell
npm run dev
```

Truy cập giao diện website tại địa chỉ `http://localhost:5173`.

### 6.4. Kiểm tra chất lượng mã nguồn và Đóng gói (Build)

**Kiểm tra Build Back-end (.NET 8):**

```powershell
dotnet build MediAssetVN.API\MediAssetVN.API.csproj -c Release
```

**Kiểm tra Lint và Build bản triển khai Front-end (React + Vite):**

```powershell
cd mediasset-frontend
```

```powershell
npm run lint
```

```powershell
npm run build
```

Tệp tĩnh sau khi đóng gói của Front-end nằm trong thư mục `mediasset-frontend/dist/`, có thể phục vụ qua Nginx, IIS hoặc dịch vụ lưu trữ tĩnh cùng với Back-end ASP.NET Core được xuất bản bằng lệnh `dotnet publish`.

---

## 7. Hướng dẫn sử dụng và Tài khoản mẫu

### 7.1. Tài khoản dùng thử được khởi tạo trong `DbInitializer`
Khi chạy ứng dụng ở môi trường phát triển, `DbInitializer.SeedIdentityAsync` tự động tạo 4 tài khoản mẫu đại diện cho 4 vai trò (hoặc bạn có thể bấm chọn nhanh ngay trên hộp thoại Đăng nhập `LoginModal`):

| Vai trò | Mã vai trò (`Role`) | Email đăng nhập | Mật khẩu mẫu | Phạm vi truy cập mặc định |
| :--- | :--- | :--- | :--- | :--- |
| **Quản trị viên Hệ thống** | `Admin` | `admin@mediasset.vn` | `Admin@123` | Toàn viện và Quản trị tài khoản |
| **Kỹ sư Thiết bị Y tế** | `KySuThietBi` | `ky.nguyen@mediasset.vn` | `Kysu@123` | Phòng Vật tư và Toàn viện kỹ thuật |
| **Bác sĩ / Nhân viên Y tế** | `NhanVienYTe` | `phuc.tran@mediasset.vn` | `Bacsi@123` | Khoa Cấp cứu (chặn IDOR khoa khác) |
| **Kế toán Tài sản** | `KeToanTaiSan` | `mai.le@mediasset.vn` | `Ketoan@123` | Khấu hao, Hợp đồng, Thanh lý, Nhập kho |

### 7.2. Ảnh chụp màn hình giao diện minh họa

> Khu vực dưới đây dành để bổ sung ảnh chụp màn hình thực tế khi hoàn thiện báo cáo đồ án (lưu ảnh vào thư mục `docs/screenshots/`).

| Màn hình chức năng | Đường dẫn ảnh minh họa dự kiến |
| :--- | :--- |
| Bảng điều khiển Tổng quan và Biểu đồ thống kê | `![Dashboard Tổng quan](docs/screenshots/01-dashboard.png)` |
| Danh sách Hồ sơ Thiết bị Y tế và In tem QR | `![Quản lý Thiết bị và QR](docs/screenshots/02-thiet-bi-qr.png)` |
| Bảo trì, Kiểm định và Báo hỏng Sự cố | `![Bảo trì và Kiểm định](docs/screenshots/03-bao-tri-kiem-dinh.png)` |
| Khấu hao Tài sản và Quy trình Thanh lý 5 bước | `![Khấu hao và Thanh lý](docs/screenshots/04-khau-hao-thanh-ly.png)` |

---

## 8. Kiểm thử, Hạn chế và Hướng phát triển

### 8.1. Phương pháp kiểm thử đã áp dụng
- **Kiểm tra biên dịch và phân tích tĩnh:** Sử dụng `dotnet build` kiểm tra biên dịch Back-end (.NET 8) và `oxlint` cùng `vite build` kiểm tra cú pháp JSX, cảnh báo và đóng gói Front-end.
- **Kiểm thử API qua Swagger và HTTP Request thực tế:** Kiểm chứng luồng đăng nhập cấp JWT Token, thử nghiệm truy cập ẩn danh (xác nhận trả HTTP `401`), kiểm thử vượt quyền vai trò (xác nhận trả HTTP `403`), kiểm thử IDOR giữa các khoa phòng với tài khoản `NhanVienYTe`, và kiểm tra chặn thao tác trên thiết bị `DaThanhLy` (xác nhận trả HTTP `400`).
- **Kiểm thử giao diện trực quan:** Rà soát bố cục Responsive (Sidebar, Header, bảng dữ liệu cuộn ngang, Modal, DatePicker) và luồng xuất Excel, PDF, in ấn biểu mẫu trực tiếp trên trình duyệt.

### 8.2. Hạn chế hiện tại
- Khởi tạo cơ sở dữ liệu hiện kết hợp `EnsureCreated()` cùng các tệp Migration cũ trong thư mục `Migrations/`, chưa có pipeline tự động chạy kiểm thử đơn vị (Unit Test / Integration Test) bằng xUnit hay Vitest.
- Một số thao tác nạp dữ liệu lớn trên trang chi tiết vẫn tải danh sách tối đa `100` hoặc `200` bản ghi vào ô chọn (`Select`) thay vì tìm kiếm phân trang phía máy chủ (Server-side remote search).
- Chưa có cơ chế làm mới Token tự động (Refresh Token), người dùng cần đăng nhập lại khi JWT hết hạn.
- Giao diện chỉ hỗ trợ duy nhất tiếng Việt, chưa cấu hình bộ từ điển đa ngôn ngữ (`react-i18next`).

### 8.3. Hướng phát triển dự kiến
- Bổ sung bộ kiểm thử tự động (xUnit cho `KhauHaoService` cùng các Controller nghiệp vụ, và React Testing Library / Playwright cho giao diện).
- Chuẩn hóa toàn bộ thay đổi cấu trúc SQL Server thông qua quy trình EF Core Migrations thuần nhất khi đưa lên môi trường Production.
- Tích hợp gửi thông báo nhắc hạn kiểm định và bảo trì qua Email hoặc Zalo OA, bổ sung Refresh Token và nhật ký kiểm toán thao tác chi tiết (Audit Log).
- Tích hợp `react-i18next` hỗ trợ chuyển đổi song ngữ Việt và Anh cho các bệnh viện liên kết quốc tế.
