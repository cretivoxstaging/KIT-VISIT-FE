export interface XlsxColumn {
  header: string;
  key: string;
  width: number;
  align?: "left" | "center" | "right";
}

export interface XlsxExportOptions {
  fileName: string;
  sheetName: string;
  title: string;
  subtitle: string;
  columns: XlsxColumn[];
  rows: Array<Array<string | number>>;
  statusColumnIndex?: number;
}

/**
 * Generates and downloads a styled `.xlsx` workbook with frozen header, borders, and status coloring.
 */
export async function exportStyledXlsx({
  fileName,
  sheetName,
  title,
  subtitle,
  columns,
  rows,
  statusColumnIndex,
}: XlsxExportOptions): Promise<void> {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Kit Digital Admin — Cretivox";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sheetName, {
    views: [{ state: "frozen", ySplit: 4 }],
  });

  const lastColLetter = String.fromCharCode(64 + columns.length);
  sheet.mergeCells(`A1:${lastColLetter}1`);
  const titleCell = sheet.getCell("A1");
  titleCell.value = title;
  titleCell.font = {
    name: "Plus Jakarta Sans",
    size: 14,
    bold: true,
    color: { argb: "FF0F172A" },
  };
  titleCell.alignment = { vertical: "middle", horizontal: "left" };
  sheet.getRow(1).height = 26;

  sheet.mergeCells(`A2:${lastColLetter}2`);
  const metaCell = sheet.getCell("A2");
  metaCell.value = subtitle;
  metaCell.font = {
    name: "Plus Jakarta Sans",
    size: 10,
    color: { argb: "FF64748B" },
  };
  sheet.getRow(2).height = 18;
  sheet.getRow(3).height = 8;

  sheet.columns = columns.map((c) => ({ key: c.key, width: c.width }));

  const headerRow = sheet.getRow(4);
  headerRow.height = 26;
  columns.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = {
      name: "Plus Jakarta Sans",
      size: 10,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1D4ED8" },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: col.align ?? "left",
    };
    cell.border = {
      top: { style: "thin", color: { argb: "FF1E40AF" } },
      bottom: { style: "thin", color: { argb: "FF1E40AF" } },
      left: { style: "thin", color: { argb: "FF1E40AF" } },
      right: { style: "thin", color: { argb: "FF1E40AF" } },
    };
  });

  rows.forEach((values, idx) => {
    const row = sheet.getRow(5 + idx);
    row.height = 22;
    const isEven = idx % 2 === 1;

    values.forEach((val, colIdx) => {
      const cell = row.getCell(colIdx + 1);
      cell.value = val;
      cell.font = {
        name: "Plus Jakarta Sans",
        size: 10,
        bold: colIdx === 1 || colIdx === statusColumnIndex,
        color: { argb: "FF0F172A" },
      };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: isEven ? "FFF8FAFC" : "FFFFFFFF" },
      };
      cell.alignment = {
        vertical: "middle",
        horizontal: columns[colIdx]?.align ?? "left",
      };
      cell.border = {
        top: { style: "thin", color: { argb: "FFE2E8F0" } },
        bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        right: { style: "thin", color: { argb: "FFE2E8F0" } },
      };

      if (colIdx === statusColumnIndex) {
        const text = String(val).toLowerCase();
        if (text === "selesai" || text === "aktif" || text === "tersedia") {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFECFDF5" },
          };
          cell.font = { ...cell.font, color: { argb: "FF059669" } };
        } else if (
          text === "sebagian" ||
          text === "maintenance" ||
          text === "nonaktif"
        ) {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFFFFBEB" },
          };
          cell.font = { ...cell.font, color: { argb: "FFB45309" } };
        } else {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFEFF6FF" },
          };
          cell.font = { ...cell.font, color: { argb: "FF1D4ED8" } };
        }
      }
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
