using MediAssetVN.API.Data;
using MediAssetVN.API.Models;
using MediAssetVN.API.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using System.Text.Json.Serialization;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

// Cấu hình CORS giới hạn danh sách nguồn Front-end được phép kết nối
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>();
if (allowedOrigins == null || allowedOrigins.Length == 0)
{
    allowedOrigins = new[] { "http://localhost:5173", "http://127.0.0.1:5173" };
}

builder.Services.AddCors(options =>
{
    options.AddPolicy("MediAssetCors", policy =>
    {
        policy.WithOrigins(allowedOrigins)
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials();
    });
});

// Đăng ký ApplicationDbContext và đọc chuỗi kết nối từ cấu hình hoặc biến môi trường
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
if (string.IsNullOrWhiteSpace(connectionString))
{
    throw new InvalidOperationException("Chưa cấu hình chuỗi kết nối cơ sở dữ liệu DefaultConnection trong appsettings.Development.json hoặc biến môi trường.");
}

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(connectionString));

// Đăng ký dịch vụ tính khấu hao theo chuẩn Dependency Injection (AddScoped)
builder.Services.AddScoped<IKhauHaoService, KhauHaoService>();

// Đăng ký dịch vụ sinh mã QR định danh cho thiết bị y tế
builder.Services.AddScoped<IQRCodeService, QRCodeService>();

// Đăng ký bộ nhớ đệm OTP và dịch vụ gửi email khôi phục mật khẩu cùng cảnh báo sự cố
builder.Services.AddMemoryCache();
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<IAlertEmailService, AlertEmailService>();
builder.Services.AddHostedService<AlertEmailBackgroundService>();

// Cấu hình ASP.NET Core Identity kèm chính sách mật khẩu mạnh và khóa đăng nhập sai nhiều lần
builder.Services.AddIdentity<ApplicationUser, IdentityRole>(options =>
{
    options.Password.RequireDigit = true;
    options.Password.RequiredLength = 8;
    options.Password.RequireNonAlphanumeric = true;
    options.Password.RequireUppercase = true;
    options.Password.RequireLowercase = true;
    options.User.RequireUniqueEmail = true;
    options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
    options.Lockout.MaxFailedAccessAttempts = 5;
    options.Lockout.AllowedForNewUsers = true;
})
.AddEntityFrameworkStores<ApplicationDbContext>()
.AddDefaultTokenProviders();

// Cấu hình JWT Authentication, bắt buộc khóa bí mật từ cấu hình hoặc biến môi trường (tối thiểu 32 byte)
var jwtKey = builder.Configuration["Jwt:Key"];
if (string.IsNullOrWhiteSpace(jwtKey))
{
    throw new InvalidOperationException("Chưa cấu hình Jwt:Key trong appsettings.Development.json hoặc biến môi trường.");
}
if (Encoding.UTF8.GetByteCount(jwtKey) < 32)
{
    throw new InvalidOperationException("Khóa bí mật Jwt:Key phải có độ dài tối thiểu 32 byte (256 bit).");
}

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.RequireHttpsMetadata = !builder.Environment.IsDevelopment();
    options.SaveToken = true;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = builder.Configuration["Jwt:Issuer"] ?? "MediAssetVN.API",
        ValidAudience = builder.Configuration["Jwt:Audience"] ?? "MediAssetVN.Client",
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
        ClockSkew = TimeSpan.Zero
    };
});

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles;
        options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
    });

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "MediAssetVN API - Quản lý Trang Thiết Bị Y Tế",
        Version = "v1",
        Description = "Hệ thống Quản lý Vòng đời và Định danh Trang thiết bị Y tế trên nền tảng .NET 8"
    });

    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "Bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Nhập JWT token theo định dạng: Bearer {token}"
    });

    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

// Khởi tạo dữ liệu mẫu nếu database đang trống
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    try
    {
        var context = services.GetRequiredService<ApplicationDbContext>();
        DbInitializer.Initialize(context);

        var userManager = services.GetRequiredService<UserManager<ApplicationUser>>();
        var roleManager = services.GetRequiredService<RoleManager<IdentityRole>>();
        await DbInitializer.SeedIdentityAsync(userManager, roleManager, context);
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogError(ex, "Đã xảy ra lỗi trong quá trình khởi tạo dữ liệu mẫu (Seeder).");
    }
}

// Bật Swagger API Documentation trong môi trường Development
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "MediAssetVN API v1 (.NET 8)");
        c.RoutePrefix = "swagger";
    });
}

app.UseCors("MediAssetCors");
app.UseStaticFiles();

// Chỉ chuyển hướng HTTPS khi không ở môi trường Development cục bộ để tránh lỗi cổng
if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

// Trang chủ hiển thị trạng thái API và các liên kết kiểm tra nhanh
app.MapGet("/", () => Results.Content(@"
<!DOCTYPE html>
<html lang='vi'>
<head>
    <meta charset='UTF-8'>
    <title>MediAssetVN - API Server Đang Hoạt Động</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f0f2f5; margin: 0; padding: 40px; color: #262626; }
        .card { max-width: 680px; margin: 0 auto; background: #fff; border-radius: 12px; padding: 32px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); border-top: 5px solid #0f4c81; }
        h1 { color: #0f4c81; font-size: 24px; margin-top: 0; }
        .status { display: inline-block; background: #52c41a; color: #fff; padding: 4px 12px; border-radius: 20px; font-weight: bold; font-size: 13px; margin-bottom: 20px; }
        ul { list-style: none; padding: 0; }
        li { margin: 12px 0; }
        a { color: #1677ff; text-decoration: none; font-weight: 500; font-size: 15px; }
        a:hover { text-decoration: underline; }
        .tag { font-family: monospace; background: #f5f5f5; padding: 2px 8px; border-radius: 4px; font-size: 13px; color: #595959; margin-left: 8px; }
    </style>
</head>
<body>
    <div class='card'>
        <div class='status'>ONLINE - MÁY CHỦ SẴN SÀNG</div>
        <h1>MediAssetVN API Server</h1>
        <p>Hệ thống Back-end Quản lý Trang thiết bị Y tế đang hoạt động bình thường trên cổng <code>5010</code>.</p>
        <hr style='border: none; border-top: 1px solid #f0f0f0; margin: 24px 0;' />
        <h3>Liên kết tra cứu và tài liệu API:</h3>
        <ul>
            <li><a href='/swagger' target='_blank'>Giao diện Tài liệu API Swagger (.NET 8)</a> <span class='tag'>/swagger</span></li>
            <li><a href='/api/ThietBi' target='_blank'>API Danh sách Thiết bị Y tế</a> <span class='tag'>GET /api/ThietBi</span></li>
            <li><a href='/api/ThietBi/thong-ke' target='_blank'>API Thống kê Trạng thái Thiết bị</a> <span class='tag'>GET /api/ThietBi/thong-ke</span></li>
            <li><a href='/api/KhoaPhong' target='_blank'>API Danh sách Khoa / Phòng</a> <span class='tag'>GET /api/KhoaPhong</span></li>
            <li><a href='/swagger/v1/swagger.json' target='_blank'>Đặc tả Swagger JSON</a> <span class='tag'>/swagger/v1/swagger.json</span></li>
        </ul>
        <hr style='border: none; border-top: 1px solid #f0f0f0; margin: 24px 0;' />
        <p style='font-size: 13px; color: #8c8c8c;'>Front-end React: <a href='http://localhost:5173' target='_blank'>http://localhost:5173</a></p>
    </div>
</body>
</html>
", "text/html; charset=utf-8"));

app.Run();
