import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { requirePermission } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { formatDays, SESSION_LABELS } from "@/lib/utils/labels";
import { groupRegistrationsByAttendanceShift } from "@/lib/utils/attendance";

export const runtime = "nodejs";

function uniqueWorksheetName(name: string, usedNames: Set<string>) {
  const base = name.replace(/[\\/:?*\[\]]/g, " ").trim().slice(0, 31) || "Shift";
  let candidate = base;
  let suffix = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    const ending = ` (${suffix})`;
    candidate = `${base.slice(0, 31 - ending.length)}${ending}`;
    suffix += 1;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

export async function GET() {
  await requirePermission("reports:read");

  const registrations = await prisma.registration.findMany({
    include: { schedule: true },
    orderBy: [{ fullName: "asc" }, { department: "asc" }]
  });
  const shifts = groupRegistrationsByAttendanceShift(registrations);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Bete-Yared Training Center";
  workbook.created = new Date();
  const usedSheetNames = new Set<string>();

  if (shifts.length === 0) {
    workbook.addWorksheet("Attendance").addRow(["No registrations available"]);
  }

  for (const [shiftIndex, shift] of shifts.entries()) {
    const shiftTitle = [
      shift.days.length ? formatDays(shift.days) : "",
      shift.name,
      shift.session ? SESSION_LABELS[shift.session] ?? shift.session : ""
    ].filter(Boolean).join(" - ");
    const sheet = workbook.addWorksheet(uniqueWorksheetName(shiftTitle, usedSheetNames), {
      views: [{ state: "frozen", ySplit: 1 }]
    });
    sheet.columns = [
      { key: "number", width: 10 },
      { key: "name", width: 32 },
      { key: "attendance", width: 18 }
    ];

    sheet.mergeCells("A1:C1");
    const title = sheet.getCell("A1");
    title.value = shiftTitle;
    title.font = { bold: true, size: 14, color: { argb: "FFFFFFFF" } };
    title.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF204B5A" } };
    title.alignment = { vertical: "middle" };
    sheet.getRow(1).height = 28;

    let tableStartRow = 3;
    for (const [instrumentIndex, instrument] of shift.instruments.entries()) {
      sheet.mergeCells(`A${tableStartRow}:C${tableStartRow}`);
      const instrumentHeading = sheet.getCell(`A${tableStartRow}`);
      instrumentHeading.value = instrument.name;
      instrumentHeading.font = { bold: true, color: { argb: "FF204B5A" } };
      instrumentHeading.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEAF1F2" } };
      tableStartRow += 1;

      const tableName = `Shift${shiftIndex + 1}Instrument${instrumentIndex + 1}`;
      sheet.addTable({
        name: tableName,
        ref: `A${tableStartRow}`,
        headerRow: true,
        style: { theme: "TableStyleMedium2", showRowStripes: true },
        columns: [
          { name: "No.", filterButton: true },
          { name: "Participant name", filterButton: true },
          { name: "Attendance", filterButton: false }
        ],
        rows: instrument.registrations.map((registration, index) => [
          index + 1,
          registration.fullName,
          "☐"
        ])
      });
      tableStartRow += instrument.registrations.length + 3;
    }

    if (shift.instruments.length === 0) {
      sheet.addRow(["No participants"]);
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `attendance-${new Date().toISOString().slice(0, 10)}.xlsx`;
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`
    }
  });
}
