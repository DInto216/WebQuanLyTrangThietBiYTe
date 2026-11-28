import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

/**
 * Xuất một phần tử DOM bất kỳ ra file PDF (.pdf) và tự động tải về máy tính
 * Hỗ trợ tự động chia trang A4 (Landscape hoặc Portrait)
 * 
 * @param {string|HTMLElement} elementOrId - ID của phần tử hoặc phần tử DOM
 * @param {string} fileName - Tên file PDF khi tải về
 * @param {object} options - Cấu hình { landscape: true|false, title: string }
 */
export async function exportElementToPdf(elementOrId, fileName = 'BaoCao_TrangThietBiYTe', options = {}) {
  const el = typeof elementOrId === 'string' ? document.getElementById(elementOrId) : elementOrId;
  if (!el) {
    throw new Error(`Không tìm thấy phần tử DOM: ${elementOrId}`);
  }

  const landscape = options.landscape !== false;
  const orientation = landscape ? 'landscape' : 'portrait';

  // Tạm thời kích hoạt bảng in chuyên dụng và ẩn bảng web nếu có
  const screenTables = el.querySelectorAll('.screen-only-table');
  const printTables = el.querySelectorAll('.print-report-table');
  const noPrintEls = el.querySelectorAll('.no-print');

  screenTables.forEach((t) => (t.style.display = 'none'));
  printTables.forEach((t) => (t.style.display = 'table'));
  noPrintEls.forEach((t) => (t.style.display = 'none'));

  try {
    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      windowWidth: landscape ? 1400 : 1000,
    });

    const pdf = new jsPDF({
      orientation,
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidth = landscape ? 297 : 210;
    const pageHeight = landscape ? 210 : 297;
    const margin = 8;
    const contentWidth = pageWidth - margin * 2;
    const totalPdfHeight = (canvas.height * contentWidth) / canvas.width;
    const usablePageHeight = pageHeight - margin * 2;

    // Nếu vừa vặn trên 1 trang
    if (totalPdfHeight <= usablePageHeight) {
      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', margin, margin, contentWidth, totalPdfHeight);
    } else {
      // Chia thành nhiều trang A4 liền mạch
      const pageCanvasHeight = (usablePageHeight * canvas.width) / contentWidth;
      let renderedHeight = 0;
      let pageIndex = 0;

      while (renderedHeight < canvas.height) {
        if (pageIndex > 0) {
          pdf.addPage();
        }

        const sliceCanvas = document.createElement('canvas');
        sliceCanvas.width = canvas.width;
        sliceCanvas.height = Math.min(pageCanvasHeight, canvas.height - renderedHeight);

        const ctx = sliceCanvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
        ctx.drawImage(
          canvas,
          0,
          renderedHeight,
          canvas.width,
          sliceCanvas.height,
          0,
          0,
          canvas.width,
          sliceCanvas.height
        );

        const sliceData = sliceCanvas.toDataURL('image/png');
        const slicePdfHeight = (sliceCanvas.height * contentWidth) / canvas.width;
        pdf.addImage(sliceData, 'PNG', margin, margin, contentWidth, slicePdfHeight);

        renderedHeight += pageCanvasHeight;
        pageIndex++;
      }
    }

    const cleanFileName = fileName.toLowerCase().endsWith('.pdf') ? fileName : `${fileName}.pdf`;
    pdf.save(cleanFileName);
    return true;
  } finally {
    // Phục hồi lại style hiển thị ban đầu
    screenTables.forEach((t) => (t.style.display = ''));
    printTables.forEach((t) => (t.style.display = ''));
    noPrintEls.forEach((t) => (t.style.display = ''));
  }
}

/**
 * In tài liệu / báo cáo chuẩn A4 không bị phụ thuộc vào margin của sidebar hoặc modal
 * Sử dụng iframe biệt lập để in chuẩn 100% chiều rộng, không bị cắt góc
 * 
 * @param {string|HTMLElement} elementOrId - ID hoặc phần tử DOM
 * @param {object} options - { title: string, landscape: boolean }
 */
export function printHtmlElement(elementOrId, options = {}) {
  const el = typeof elementOrId === 'string' ? document.getElementById(elementOrId) : elementOrId;
  if (!el) {
    console.error('Không tìm thấy phần tử in:', elementOrId);
    window.print();
    return;
  }

  const title = options.title || 'In Báo Cáo Trang Thiết Bị Y Tế';
  const landscape = options.landscape !== false;

  // Tạo iframe tạm thời biệt lập hoàn toàn khỏi layout web
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.top = '-9999px';
  iframe.style.left = '-9999px';
  iframe.style.width = '1400px';
  iframe.style.height = '1000px';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="utf-8" />
      <title>${title}</title>
      <style>
        @page {
          size: A4 ${landscape ? 'landscape' : 'portrait'};
          margin: 8mm 10mm;
        }
        * {
          box-sizing: border-box;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        html, body {
          margin: 0;
          padding: 0;
          background: #ffffff !important;
          color: #0f172a !important;
          font-family: 'Times New Roman', Times, serif;
          font-size: 10.5pt;
          line-height: 1.35;
        }
        .no-print {
          display: none !important;
        }
        .screen-only-table {
          display: none !important;
        }
        .print-report-table {
          display: table !important;
          width: 100% !important;
          border-collapse: collapse !important;
          table-layout: fixed !important;
          margin-top: 10px !important;
          font-size: 8.5pt !important;
        }
        .print-report-table th, .print-report-table td {
          border: 1px solid #1e293b !important;
          padding: 5px 4px !important;
          word-wrap: break-word !important;
          overflow-wrap: break-word !important;
          line-height: 1.25 !important;
        }
        .print-report-table th {
          background-color: #f1f5f9 !important;
          font-weight: bold !important;
          text-align: center !important;
        }
        table {
          page-break-inside: auto;
        }
        tr {
          page-break-inside: avoid;
          page-break-after: auto;
        }
        thead {
          display: table-header-group;
        }
        tfoot {
          display: table-footer-group;
        }
        .signature-area {
          page-break-inside: avoid !important;
          margin-top: 25px !important;
        }
        /* Grid flex layout cho phần tiêu đề và chữ ký */
        .ant-row {
          display: flex !important;
          flex-flow: row wrap !important;
          width: 100% !important;
        }
        .ant-col-6 {
          flex: 0 0 25% !important;
          max-width: 25% !important;
        }
        .ant-col-8 {
          flex: 0 0 33.33333333% !important;
          max-width: 33.33333333% !important;
        }
        .ant-col-12 {
          flex: 0 0 50% !important;
          max-width: 50% !important;
        }
        .ant-col-24 {
          flex: 0 0 100% !important;
          max-width: 100% !important;
        }
        .ant-descriptions {
          width: 100%;
          margin-bottom: 12px;
          border-collapse: collapse;
        }
        .ant-descriptions-view {
          border: 1px solid #cbd5e1;
        }
        .ant-descriptions-row {
          border-bottom: 1px solid #cbd5e1;
        }
        .ant-descriptions-item-label, .ant-descriptions-item-content {
          padding: 6px 10px;
          font-size: 9.5pt;
          vertical-align: middle;
        }
        .ant-descriptions-item-label {
          background: #f8fafc;
          font-weight: 600;
          color: #334155;
          border-right: 1px solid #cbd5e1;
          width: 22%;
        }
        .ant-tag {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 8.5pt;
          font-weight: 600;
          border: 1px solid #cbd5e1;
          margin: 2px;
        }
      </style>
    </head>
    <body>
      ${el.innerHTML}
    </body>
    </html>
  `);
  doc.close();

  // Đợi render font và layout rồi kích hoạt in
  setTimeout(() => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(() => {
      if (document.body.contains(iframe)) {
        document.body.removeChild(iframe);
      }
    }, 2000);
  }, 400);
}
