import * as XLSX from 'xlsx';
import dayjs from 'dayjs';

/**
 * Tiện ích xuất file Excel (.xlsx) chuẩn Bộ Y Tế và nghiệp vụ quản lý tài sản bệnh viện:
 * - Tiêu đề cơ quan chủ quản, tiêu đề báo cáo in hoa nổi bật, thời gian và cán bộ lập.
 * - Tự động căn chỉnh độ rộng cột (Column Widths) với đệm an toàn, chống tràn chữ và dứt điểm lỗi ####### trên các cột ngày tháng, số tiền.
 * - Cấu hình độ cao hàng (Row Heights) tạo độ thoáng, trang nhã chuẩn biểu mẫu tài chính - vật tư y tế.
 * - Hợp nhất ô (Cell Merges) cho phần tiêu đề, tổng hợp số liệu và 3 khối chữ ký lãnh đạo.
 * - Bật sẵn hiển thị lưới ô (Show Gridlines) trên mọi phiên bản Excel / WPS / Google Sheets.
 */
export const exportStyledExcel = ({
  fileName = 'BaoCao_MediAsset',
  sheetName = 'Dữ Liệu',
  title = 'BÁO CÁO THỐNG KÊ TRANG THIẾT BỊ Y TẾ',
  subTitle = 'BỆNH VIỆN ĐA KHOA MEDIASSET • PHÒNG VẬT TƯ VÀ TRANG THIẾT BỊ Y TẾ',
  author = 'Kiều Đức Anh',
  headers = [],
  data = [],
  columnWidths = [],
  summaryRows = [],
  signatures = true,
}) => {
  const wb = XLSX.utils.book_new();
  const totalCols = Math.max(headers.length, 6);

  // 1. Xây dựng cấu trúc mảng 2 chiều cho bảng tính (AOA)
  const wsData = [
    [subTitle.toUpperCase()],
    ['HỆ THỐNG QUẢN LÝ VÒNG ĐỜI VÀ ĐỊNH DANH TRANG THIẾT BỊ Y TẾ MEDIASSETVN'],
    [],
    [title.toUpperCase()],
    [`Thời gian lập: ${dayjs().format('DD/MM/YYYY HH:mm')}  |  Cán bộ lập biểu: ${author}  |  Đơn vị: Phòng Vật tư - TTBYT`],
    [],
    headers,
    ...data,
  ];

  const headerRowIndex = 6;
  const dataStartIndex = 7;
  const dataEndIndex = dataStartIndex + data.length - 1;

  // 2. Thêm các dòng tổng kết (nếu có)
  const summaryStartRowIndex = wsData.length;
  if (summaryRows && summaryRows.length > 0) {
    wsData.push([]);
    summaryRows.forEach((row) => {
      wsData.push(Array.isArray(row) ? row : [row]);
    });
  }

  // 3. Thêm khu vực chữ ký 3 bên chuẩn thông tư Bộ Y Tế
  let sigDateRowIndex = -1;
  let sigTitleRowIndex = -1;
  let sigSubRowIndex = -1;
  let sigNameRowIndex = -1;

  if (signatures) {
    const s1Col = 0;
    const s2Col = Math.floor(totalCols / 3);
    const s3Col = Math.floor((totalCols * 2) / 3);

    const makeRow = (val1, val2, val3) => {
      const r = new Array(totalCols).fill('');
      r[s1Col] = val1 || '';
      r[s2Col] = val2 || '';
      r[s3Col] = val3 || '';
      return r;
    };

    const dateRow = new Array(totalCols).fill('');
    dateRow[s3Col] = `Hà Nội, ngày ${dayjs().format('DD')} tháng ${dayjs().format('MM')} năm ${dayjs().format('YYYY')}`;

    wsData.push([]);
    wsData.push(dateRow);
    sigDateRowIndex = wsData.length - 1;

    wsData.push(makeRow('NGƯỜI LẬP BIỂU', 'TRƯỞNG PHÒNG VẬT TƯ TTBYT', 'GIÁM ĐỐC BỆNH VIỆN'));
    sigTitleRowIndex = wsData.length - 1;

    wsData.push(makeRow('(Ký và ghi rõ họ tên)', '(Ký và ghi rõ họ tên)', '(Ký tên, đóng dấu)'));
    sigSubRowIndex = wsData.length - 1;

    wsData.push([]);
    wsData.push([]);
    wsData.push([]);

    wsData.push(makeRow(author, 'ThS. Trần Quang Minh', 'PGS.TS. Lê Đình Hoàng'));
    sigNameRowIndex = wsData.length - 1;
  }

  // Khởi tạo Worksheet từ mảng dữ liệu
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // 4. Thiết lập căn chỉnh độ rộng cột (Column Widths)
  const cols = headers.map((h, colIdx) => {
    const hText = h ? h.toString() : '';
    let maxContentLen = hText.length;

    // Duyệt qua toàn bộ dữ liệu cột để tìm độ dài lớn nhất
    data.forEach((row) => {
      const val = row[colIdx];
      if (val !== undefined && val !== null) {
        const strVal = val.toString();
        if (strVal.length > maxContentLen) {
          maxContentLen = strVal.length;
        }
      }
    });

    // Thêm khoảng đệm an toàn (safety buffer) chống lỗi hiển thị font tiếng Việt
    let optimalWidth = maxContentLen + 5;

    // Quy định kích thước tối thiểu theo tính chất trường dữ liệu
    const lowerH = hText.toLowerCase();
    if (lowerH === 'stt') {
      optimalWidth = Math.max(optimalWidth, 7);
    } else if (lowerH.includes('ngày') || lowerH.includes('date') || lowerH.includes('thời gian')) {
      // Cột ngày tháng luôn cần tối thiểu 16 ký tự để tuyệt đối không bị lỗi #######
      optimalWidth = Math.max(optimalWidth, 18);
    } else if (lowerH.includes('mã') || lowerH.includes('serial') || lowerH.includes('model')) {
      optimalWidth = Math.max(optimalWidth, 20);
    } else if (lowerH.includes('tên') || lowerH.includes('thiết bị')) {
      optimalWidth = Math.max(optimalWidth, 36);
    } else if (lowerH.includes('giá') || lowerH.includes('tiền') || lowerH.includes('chi phí')) {
      optimalWidth = Math.max(optimalWidth, 22);
    } else if (lowerH.includes('trạng thái') || lowerH.includes('điều kiện') || lowerH.includes('khoa')) {
      optimalWidth = Math.max(optimalWidth, 26);
    } else {
      optimalWidth = Math.max(optimalWidth, 14);
    }

    // Nếu người dùng có cấu hình riêng, ưu tiên giá trị lớn hơn
    const customWidth = columnWidths && columnWidths[colIdx] ? columnWidths[colIdx] : 0;
    const finalWidth = Math.max(optimalWidth, customWidth);

    return { wch: Math.min(finalWidth, 60) };
  });
  ws['!cols'] = cols;

  // 5. Cấu hình độ cao hàng (Row Heights) chuyên nghiệp
  const rows = [];
  rows[0] = { hpt: 20 }; // Subtitle đơn vị chủ quản
  rows[1] = { hpt: 18 }; // Tên hệ thống
  rows[2] = { hpt: 10 }; // Cách dòng
  rows[3] = { hpt: 30 }; // Tên báo cáo chính (chữ to, nổi bật)
  rows[4] = { hpt: 20 }; // Thời gian và cán bộ lập
  rows[5] = { hpt: 12 }; // Cách dòng trước bảng
  rows[headerRowIndex] = { hpt: 28 }; // Tiêu đề bảng

  // Dữ liệu nội dung
  for (let r = dataStartIndex; r <= dataEndIndex; r++) {
    rows[r] = { hpt: 22 };
  }

  if (signatures) {
    if (sigDateRowIndex >= 0) rows[sigDateRowIndex] = { hpt: 22 };
    if (sigTitleRowIndex >= 0) rows[sigTitleRowIndex] = { hpt: 24 };
    if (sigSubRowIndex >= 0) rows[sigSubRowIndex] = { hpt: 18 };
    if (sigNameRowIndex >= 0) rows[sigNameRowIndex] = { hpt: 24 };
  }
  ws['!rows'] = rows;

  // 6. Cấu hình Hợp nhất ô (Cell Merges)
  const merges = [
    // Hợp nhất tiêu đề cấp trên và tên hệ thống
    { s: { r: 0, c: 0 }, e: { r: 0, c: totalCols - 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: totalCols - 1 } },
    // Hợp nhất tên báo cáo chính và dòng meta
    { s: { r: 3, c: 0 }, e: { r: 3, c: totalCols - 1 } },
    { s: { r: 4, c: 0 }, e: { r: 4, c: totalCols - 1 } },
  ];

  // Hợp nhất các dòng tổng kết (nếu có)
  if (summaryRows && summaryRows.length > 0) {
    let rIdx = summaryStartRowIndex + 1; // bỏ qua dòng trống
    summaryRows.forEach(() => {
      merges.push({ s: { r: rIdx, c: 0 }, e: { r: rIdx, c: totalCols - 1 } });
      rIdx++;
    });
  }

  // Hợp nhất khối chữ ký 3 bên
  if (signatures && sigTitleRowIndex >= 0) {
    const s1End = Math.floor(totalCols / 3) - 1;
    const s2Start = Math.floor(totalCols / 3);
    const s2End = Math.floor((totalCols * 2) / 3) - 1;
    const s3Start = Math.floor((totalCols * 2) / 3);
    const s3End = totalCols - 1;

    // Ngày tháng góc phải
    merges.push({ s: { r: sigDateRowIndex, c: s3Start }, e: { r: sigDateRowIndex, c: s3End } });

    // 3 chức danh
    merges.push({ s: { r: sigTitleRowIndex, c: 0 }, e: { r: sigTitleRowIndex, c: s1End } });
    merges.push({ s: { r: sigTitleRowIndex, c: s2Start }, e: { r: sigTitleRowIndex, c: s2End } });
    merges.push({ s: { r: sigTitleRowIndex, c: s3Start }, e: { r: sigTitleRowIndex, c: s3End } });

    // 3 hướng dẫn ký
    merges.push({ s: { r: sigSubRowIndex, c: 0 }, e: { r: sigSubRowIndex, c: s1End } });
    merges.push({ s: { r: sigSubRowIndex, c: s2Start }, e: { r: sigSubRowIndex, c: s2End } });
    merges.push({ s: { r: sigSubRowIndex, c: s3Start }, e: { r: sigSubRowIndex, c: s3End } });

    // 3 họ tên cán bộ
    merges.push({ s: { r: sigNameRowIndex, c: 0 }, e: { r: sigNameRowIndex, c: s1End } });
    merges.push({ s: { r: sigNameRowIndex, c: s2Start }, e: { r: sigNameRowIndex, c: s2End } });
    merges.push({ s: { r: sigNameRowIndex, c: s3Start }, e: { r: sigNameRowIndex, c: s3End } });
  }

  ws['!merges'] = merges;

  // 7. Cấu hình hiển thị lưới ô (Show Gridlines)
  ws['!views'] = [{ showGridLines: true }];

  // 8. Đóng gói Workbook và tải về
  XLSX.utils.book_append_sheet(wb, ws, sheetName.substring(0, 31));

  const safeFileName = `${fileName}_${dayjs().format('YYYYMMDD_HHmm')}.xlsx`;
  XLSX.writeFile(wb, safeFileName);
  return safeFileName;
};
