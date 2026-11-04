import { requirePermission } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { formatDays, SESSION_LABELS } from "@/lib/utils/labels";
import { PUBLIC_REGISTRATION_INSTRUMENTS } from "@/components/registration/types";
import { AttendanceBrowser } from "./attendance-browser";

export const dynamic = "force-dynamic";

export default async function AdminAttendancePage() {
  await requirePermission("reports:read");

  const registrations = await prisma.registration.findMany({
    where: {
      applicantType: "STUDENT",
      packageType: "REGULAR",
      department: { in: [...PUBLIC_REGISTRATION_INSTRUMENTS] },
      scheduleId: { not: null }
    },
    include: { schedule: true },
    orderBy: [{ fullName: "asc" }]
  });
  const instrumentGroups = new Map(
    PUBLIC_REGISTRATION_INSTRUMENTS.map((name) => [name, new Map<string, {
      id: string;
      title: string;
      time: string | null;
      registrations: { id: string; fullName: string }[];
    }>()])
  );

  for (const registration of registrations) {
    const schedule = registration.schedule;
    const instrumentName = PUBLIC_REGISTRATION_INSTRUMENTS.find(
      (name) => name === registration.department
    );
    if (!schedule || !instrumentName) continue;

    const scheduleGroups = instrumentGroups.get(instrumentName);
    if (!scheduleGroups) continue;
    const shift = scheduleGroups.get(schedule.id) ?? {
      id: schedule.id,
      title: [
        schedule.days.length ? formatDays(schedule.days) : "",
        schedule.name,
        SESSION_LABELS[schedule.session] ?? schedule.session
      ].filter(Boolean).join(" · "),
      time: `${schedule.startTime}–${schedule.endTime}`,
      registrations: []
    };
    shift.registrations.push({ id: registration.id, fullName: registration.fullName });
    scheduleGroups.set(schedule.id, shift);
  }

  const attendanceInstruments = PUBLIC_REGISTRATION_INSTRUMENTS.map((name) => {
    const shifts = Array.from(instrumentGroups.get(name)?.values() ?? [])
      .sort((a, b) => a.title.localeCompare(b.title));
    return {
      name,
      count: shifts.reduce((total, shift) => total + shift.registrations.length, 0),
      shifts
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Attendance</h1>
          <p className="mt-1 text-sm text-ink-900/60">
            Attendance lists include regular student registrations only.
          </p>
        </div>
      </div>

      <AttendanceBrowser instruments={attendanceInstruments} />
    </div>
  );
}
