import { requirePermission } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { formatDays, SESSION_LABELS } from "@/lib/utils/labels";
import { groupRegistrationsByAttendanceShift } from "@/lib/utils/attendance";
import { AttendanceBrowser } from "./attendance-browser";

export const dynamic = "force-dynamic";

export default async function AdminAttendancePage() {
  await requirePermission("reports:read");

  const registrations = await prisma.registration.findMany({
    include: { schedule: true },
    orderBy: [{ fullName: "asc" }, { department: "asc" }]
  });
  const shifts = groupRegistrationsByAttendanceShift(registrations);
  const attendanceShifts = shifts.map((shift) => ({
    id: shift.id,
    title: [
      shift.days.length ? formatDays(shift.days) : "",
      shift.name,
      shift.session ? SESSION_LABELS[shift.session] ?? shift.session : ""
    ].filter(Boolean).join(" · "),
    time: shift.startTime && shift.endTime
      ? `${shift.startTime}–${shift.endTime}`
      : null,
    instruments: shift.instruments.map((instrument) => ({
      name: instrument.name,
      registrations: instrument.registrations.map(({ id, fullName }) => ({ id, fullName }))
    }))
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Attendance</h1>
          <p className="mt-1 text-sm text-ink-900/60">
            Participants are grouped by shift and instrument.
          </p>
        </div>
        <a
          href="/api/admin/attendance/excel"
          className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
        >
          Download Attendance (Excel)
        </a>
      </div>

      <AttendanceBrowser shifts={attendanceShifts} />
    </div>
  );
}
