"use client";

import { useState } from "react";

type AttendanceBrowserData = {
  id: string;
  title: string;
  time: string | null;
  instruments: {
    name: string;
    registrations: { id: string; fullName: string }[];
  }[];
}[];

export function AttendanceBrowser({ shifts }: { shifts: AttendanceBrowserData }) {
  const [selectedShiftId, setSelectedShiftId] = useState<string | null>(null);
  const [selectedInstrumentName, setSelectedInstrumentName] = useState<string | null>(null);
  const selectedShift = shifts.find((shift) => shift.id === selectedShiftId);
  const visibleInstruments = selectedShift?.instruments.length && selectedShift.instruments.length > 2
    ? selectedShift.instruments.filter((instrument) => instrument.name === selectedInstrumentName)
    : selectedShift?.instruments ?? [];

  if (selectedShift) {
    return (
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={() => {
                setSelectedShiftId(null);
                setSelectedInstrumentName(null);
              }}
              className="text-sm font-medium text-brand-700 hover:underline"
            >
              ← All shifts
            </button>
            <h2 className="mt-2 text-xl font-bold text-ink-900">{selectedShift.title}</h2>
            {selectedShift.time && (
              <p className="mt-1 text-sm text-ink-900/60">{selectedShift.time}</p>
            )}
          </div>
        </div>

        {selectedShift.instruments.length > 2 && (
          <div className="max-w-sm">
            <label htmlFor="attendance-instrument" className="mb-1 block text-sm font-medium text-ink-900">
              Select instrument
            </label>
            <select
              id="attendance-instrument"
              value={selectedInstrumentName ?? ""}
              onChange={(event) => setSelectedInstrumentName(event.target.value || null)}
              className="w-full rounded-lg border border-brand-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Choose an instrument</option>
              {selectedShift.instruments.map((instrument) => (
                <option key={instrument.name} value={instrument.name}>
                  {instrument.name} ({instrument.registrations.length})
                </option>
              ))}
            </select>
          </div>
        )}

        {visibleInstruments.map((instrument) => (
          <section key={instrument.name} className="rounded-2xl border border-brand-100 bg-white p-5">
            <h3 className="mb-3 font-semibold text-ink-900">
              {instrument.name}
              <span className="ml-2 text-sm font-normal text-ink-900/50">
                ({instrument.registrations.length})
              </span>
            </h3>
            <div className="overflow-x-auto rounded-lg border border-brand-100">
              <table className="w-full text-left text-sm">
                <thead className="bg-brand-50 text-xs uppercase text-ink-900/60">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-50">
                  {instrument.registrations.map((registration) => (
                    <tr key={registration.id}>
                      <td className="px-4 py-3">{registration.fullName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </section>
    );
  }

  return shifts.length === 0 ? (
    <div className="rounded-xl border border-dashed border-brand-200 bg-white p-6 text-sm text-ink-900/60">
      No registrations are available for attendance.
    </div>
  ) : (
    <div className="grid gap-4 sm:grid-cols-2">
      {shifts.map((shift) => (
        <button
          key={shift.id}
          type="button"
          onClick={() => {
            setSelectedShiftId(shift.id);
            setSelectedInstrumentName(null);
          }}
          className="rounded-2xl border border-brand-100 bg-white p-5 text-left shadow-sm transition hover:border-brand-300 hover:shadow-md"
        >
          <span className="block text-lg font-bold text-ink-900">{shift.title}</span>
          {shift.time && (
            <span className="mt-1 block text-sm text-ink-900/60">{shift.time}</span>
          )}
          <span className="mt-4 block text-xs font-semibold uppercase tracking-wide text-ink-900/50">
            Instruments
          </span>
          <span className="mt-2 flex flex-wrap gap-2">
            {shift.instruments.map((instrument) => (
              <span
                key={instrument.name}
                className="rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-800"
              >
                {instrument.name} · {instrument.registrations.length}
              </span>
            ))}
          </span>
          <span className="mt-4 block text-sm font-medium text-brand-700">View attendance →</span>
        </button>
      ))}
    </div>
  );
}
