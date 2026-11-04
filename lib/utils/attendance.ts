import { Registration, Schedule } from "@prisma/client";

export type AttendanceRegistration = Registration & { schedule: Schedule | null };

export type AttendanceShift = {
  id: string;
  name: string;
  days: string[];
  session: string | null;
  startTime: string | null;
  endTime: string | null;
  instruments: {
    name: string;
    registrations: AttendanceRegistration[];
  }[];
};

export function groupRegistrationsByAttendanceShift(
  registrations: AttendanceRegistration[]
): AttendanceShift[] {
  const shifts = new Map<string, {
    id: string;
    name: string;
    days: string[];
    session: string | null;
    startTime: string | null;
    endTime: string | null;
    instruments: Map<string, AttendanceRegistration[]>;
  }>();

  for (const registration of registrations) {
    const { schedule } = registration;
    const id = schedule?.id ?? (registration.preferredTime
      ? `preferred-${registration.preferredTime}`
      : "unassigned");
    const shift = shifts.get(id) ?? {
      id,
      name: schedule?.name ?? (registration.preferredTime
        ? `Preferred time: ${registration.preferredTime}`
        : "Unassigned"),
      days: schedule?.days ?? [],
      session: schedule?.session ?? null,
      startTime: schedule?.startTime ?? null,
      endTime: schedule?.endTime ?? null,
      instruments: new Map<string, AttendanceRegistration[]>()
    };
    const instrument = registration.department ?? "Instrument not specified";
    const members = shift.instruments.get(instrument) ?? [];
    members.push(registration);
    shift.instruments.set(instrument, members);
    shifts.set(id, shift);
  }

  return Array.from(shifts.values())
    .map((shift) => ({
      ...shift,
      instruments: Array.from(shift.instruments.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, members]) => ({
          name,
          registrations: members.sort((a, b) => a.fullName.localeCompare(b.fullName))
        }))
    }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}
