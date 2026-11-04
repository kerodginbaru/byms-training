import { requirePermission } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { formatDays, SESSION_LABELS } from "@/lib/utils/labels";
import { groupRegistrationsByAttendanceShift } from "@/lib/utils/attendance";

export const dynamic = "force-dynamic";

export default async function AdminAttendancePage() {
  await requirePermission("reports:read");

  const registrations = await prisma.registration.findMany({
    include: { schedule: true },
    orderBy: [{ fullName: "asc" }, { department: "asc" }]
  });
  const shifts = groupRegistrationsByAttendanceShift(registrations);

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

      {shifts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-brand-200 bg-white p-6 text-sm text-ink-900/60">
          No registrations are available for attendance.
        </div>
      ) : shifts.map((shift) => (
        <section key={shift.id} className="rounded-2xl border border-brand-100 bg-white p-5">
          <div className="mb-4 border-b border-brand-50 pb-3">
            <h2 className="text-lg font-bold text-ink-900">
              {shift.days.length ? `${formatDays(shift.days)} · ` : ""}
              {shift.name}
              {shift.session ? ` · ${SESSION_LABELS[shift.session] ?? shift.session}` : ""}
            </h2>
            {shift.startTime && shift.endTime && (
              <p className="mt-1 text-sm text-ink-900/60">
                {shift.startTime}–{shift.endTime}
              </p>
            )}
          </div>

          <div className="space-y-5">
            {shift.instruments.map((instrument) => (
              <div key={instrument.name}>
                <h3 className="mb-2 font-semibold text-ink-900">{instrument.name}</h3>
                <div className="overflow-x-auto rounded-lg border border-brand-100">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-brand-50 text-xs uppercase text-ink-900/60">
                      <tr>
                        <th className="px-4 py-3">#</th>
                        <th className="px-4 py-3">Name</th>
                        <th className="px-4 py-3">Attendance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-50">
                      {instrument.registrations.map((registration, index) => (
                        <tr key={registration.id}>
                          <td className="px-4 py-3">{index + 1}</td>
                          <td className="px-4 py-3">{registration.fullName}</td>
                          <td className="px-4 py-3 text-lg" aria-label="Attendance checkbox">☐</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
