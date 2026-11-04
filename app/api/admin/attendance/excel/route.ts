import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { PUBLIC_REGISTRATION_INSTRUMENTS } from "@/components/registration/types";
import { requirePermission } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { formatDays, SESSION_LABELS } from "@/lib/utils/labels";

export const runtime = "nodejs";

export async function GET(request: Request) {
  await requirePermission("reports:read");

  const searchParams = new URL(request.url).searchParams;
  const instrument = searchParams.get("instrument");
  const scheduleId = searchParams.get("scheduleId");
  if (
    !instrument ||
    !PUBLIC_REGISTRATION_INSTRUMENTS.includes(
      instrument as (typeof PUBLIC_REGISTRATION_INSTRUMENTS)[number]
    ) ||
    !scheduleId
  ) {
    return NextResponse.json({ error: "Select a valid instrument and shift." }, { status: 400 });
  }

  const schedule = await prisma.schedule.findUnique({ where: { id: scheduleId } });
  if (!schedule) {
    return NextResponse.json({ error: "The selected shift was not found." }, { status: 404 });
  }

  const registrations = await prisma.registration.findMany({
    where: {
      applicantType: "STUDENT",
      packageType: "REGULAR",
      department: instrument,
      scheduleId
    },
    select: { fullName: true },
    orderBy: { fullName: "asc" }
  });
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Bete-Yared Training Center";
  workbook.created = new Date();
  const shiftTitle = [
    schedule.days.length ? formatDays(schedule.days) : "",
    schedule.name,
    SESSION_LABELS[schedule.session] ?? schedule.session
  ].filter(Boolean).join(" · ");
  const sheet = workbook.addWorksheet(schedule.name.slice(0, 31) || "Shift", {
    views: [{ state: "frozen", ySplit: 2 }]
  });
  sheet.columns = [
    { key: "number", width: 10 },
    { key: "name", width: 32 }
  ];
  sheet.mergeCells("A1:B1");
  const title = sheet.getCell("A1");
  title.value = `${shiftTitle} - ${instrument}`;
  title.font = { bold: true, size: 14, color: { argb: "FFFFFFFF" } };
  title.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF204B5A" } };
  title.alignment = { vertical: "middle" };
  sheet.getRow(1).height = 28;
  sheet.addTable({
    name: "AttendanceList",
    ref: "A2",
    headerRow: true,
    style: { theme: "TableStyleMedium2", showRowStripes: true },
    columns: [
      { name: "No.", filterButton: true },
      { name: "Participant name", filterButton: true }
    ],
    rows: registrations.map((registration, index) => [index + 1, registration.fullName])
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const safeInstrument = instrument.replace(/[^\p{L}\p{N}-]+/gu, "-");
  const safeShift = schedule.name.replace(/[^\p{L}\p{N}-]+/gu, "-");
  const filename = `attendance-${safeInstrument}-${safeShift}-${new Date().toISOString().slice(0, 10)}.xlsx`;
  const encodedFilename = encodeURIComponent(filename).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`
  );
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="attendance-${new Date().toISOString().slice(0, 10)}.xlsx"; filename*=UTF-8''${encodedFilename}`
    }
  });
}
