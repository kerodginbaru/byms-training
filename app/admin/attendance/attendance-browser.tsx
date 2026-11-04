"use client";

import { useState } from "react";

type AttendanceBrowserData = {
  id: string;
  title: string;
  time: string | null;
  registrations: { id: string; fullName: string }[];
}[];

type AttendanceInstrument = {
  name: string;
  count: number;
  shifts: AttendanceBrowserData;
};

export function AttendanceBrowser({ instruments }: { instruments: AttendanceInstrument[] }) {
  const [selectedInstrumentName, setSelectedInstrumentName] = useState<string | null>(null);
  const [selectedShiftId, setSelectedShiftId] = useState<string | null>(null);
  const selectedInstrument = instruments.find(({ name }) => name === selectedInstrumentName);
  const selectedShift = selectedInstrument?.shifts.find(({ id }) => id === selectedShiftId);

  if (selectedInstrument && selectedShift) {
    return (
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={() => setSelectedShiftId(null)}
              className="text-sm font-medium text-brand-700 hover:underline"
            >
              ← {selectedInstrument.name} shifts
            </button>
            <h2 className="mt-2 text-xl font-bold text-ink-900">{selectedShift.title}</h2>
            {selectedShift.time && (
              <p className="mt-1 text-sm text-ink-900/60">{selectedShift.time}</p>
            )}
          </div>
          <a
            href={`/api/admin/attendance/excel?instrument=${encodeURIComponent(selectedInstrument.name)}&scheduleId=${encodeURIComponent(selectedShift.id)}`}
            className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
          >
            Download this shift (Excel)
          </a>
        </div>

        <section className="rounded-2xl border border-brand-100 bg-white p-5">
          <div className="overflow-x-auto rounded-lg border border-brand-100">
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-50 text-xs uppercase text-ink-900/60">
                <tr>
                  <th className="w-20 px-4 py-3">No.</th>
                  <th className="px-4 py-3">Participant name</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-50">
                {selectedShift.registrations.map((registration, index) => (
                  <tr key={registration.id}>
                    <td className="px-4 py-3">{index + 1}</td>
                    <td className="px-4 py-3">{registration.fullName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </section>
    );
  }

  if (selectedInstrument) {
    return (
      <section className="space-y-5">
        <div>
          <button
            type="button"
            onClick={() => setSelectedInstrumentName(null)}
            className="text-sm font-medium text-brand-700 hover:underline"
          >
            ← All instruments
          </button>
          <h2 className="mt-2 text-xl font-bold text-ink-900">{selectedInstrument.name} shifts</h2>
        </div>
        {selectedInstrument.shifts.length === 0 ? (
          <p className="rounded-xl border border-dashed border-brand-200 bg-white p-6 text-sm text-ink-900/60">
            No regular student registrations for this instrument.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {selectedInstrument.shifts.map((shift) => (
              <button
                key={shift.id}
                type="button"
                onClick={() => setSelectedShiftId(shift.id)}
                className="rounded-2xl border border-brand-100 bg-white p-5 text-left shadow-sm transition hover:border-brand-300 hover:shadow-md"
              >
                <span className="block text-lg font-bold text-ink-900">{shift.title}</span>
                {shift.time && <span className="mt-1 block text-sm text-ink-900/60">{shift.time}</span>}
                <span className="mt-3 block text-sm text-ink-900/60">
                  {shift.registrations.length} student{shift.registrations.length === 1 ? "" : "s"}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {instruments.map((instrument) => (
        <button
          key={instrument.name}
          type="button"
          onClick={() => setSelectedInstrumentName(instrument.name)}
          className="rounded-2xl border border-brand-100 bg-white p-5 text-left shadow-sm transition hover:border-brand-300 hover:shadow-md"
        >
          <span className="block text-lg font-bold text-ink-900">{instrument.name}</span>
          <span className="mt-2 block text-sm text-ink-900/60">
            {instrument.count} regular student{instrument.count === 1 ? "" : "s"}
          </span>
          <span className="mt-4 block text-sm font-medium text-brand-700">Choose instrument →</span>
        </button>
      ))}
    </div>
  );
}
