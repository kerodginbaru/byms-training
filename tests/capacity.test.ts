import { describe, it, expect } from "vitest";

/**
 * This test documents and exercises the concurrency-safety contract of
 * createRegistration() against a REAL Postgres database. It is skipped by
 * default because it requires DATABASE_URL to point at a disposable test
 * database (never run against production data).
 *
 * To run: set TEST_DATABASE_URL and remove `.skip`, then:
 *   npx prisma migrate deploy
 *   npx vitest run tests/capacity.test.ts
 */
describe.skip("createRegistration concurrency", () => {
  it("scopes capacity and duplicate checks to the active round", async () => {
    const { prisma } = await import("@/lib/db");
    const { createRegistration, getScheduleAvailability } = await import("@/lib/services/registration");

    const schedule = await prisma.schedule.create({
      data: {
        name: `Concurrency Test ${Date.now()}`,
        days: ["MON"],
        session: "MORNING",
        startTime: "08:00",
        endTime: "09:00",
        capacity: 5,
        isActive: true
      }
    });

    await prisma.settings.upsert({
      where: { id: 1 },
      create: { id: 1, currentRegistrationRound: 2, registrationOpen: true, duplicatePhoneScheduleBlock: true },
      update: { currentRegistrationRound: 2, registrationOpen: true, duplicatePhoneScheduleBlock: true }
    });

    const testPrefix = `capacity-${Date.now()}`;
    await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        prisma.registration.create({
          data: {
            registrationRound: 1,
            registrationNumber: `${testPrefix}-old-${i}`,
            fullName: `Previous Round User ${i}`,
            phone: `25191${String(1000000 + i).padStart(7, "0")}`,
            applicantType: "EMPLOYEE",
            department: "በገና",
            scheduleId: schedule.id
          }
        })
      )
    );

    const uploadedFiles = await Promise.all(
      Array.from({ length: 10 }).map(() =>
        prisma.uploadedFile.create({
          data: { kind: "DOCUMENT", storageKey: `test-${Math.random()}`, originalFilename: "r.pdf", mimeType: "application/pdf", size: 1 }
        })
      )
    );

    const submissions = uploadedFiles.map((f, i) =>
      createRegistration({
        fullName: `Concurrent User ${i}`,
        phone: `25191${String(1000000 + i).padStart(7, "0")}`,
        christianName: "Gabriel",
        teseto: "በገና",
        confessorParish: "GUBRE_TRINITY",
        confessorName: "Abba Yared",
        applicantType: "EMPLOYEE",
        studentYear: null,
        department: "በገና",
        packageType: "REGULAR",
        scheduleId: schedule.id,
        preferredTime: null,
        receiptFileId: f.id,
        agreedToRegulations: true
      }).then(
        () => "ok",
        () => "rejected"
      )
    );

    const results = await Promise.all(submissions);
    const successCount = results.filter((r) => r === "ok").length;

    expect(successCount).toBe(5); // exactly `capacity`, never more

    const finalCount = await prisma.registration.count({
      where: { scheduleId: schedule.id, registrationRound: 2 }
    });
    expect(finalCount).toBe(5);

    const currentAvailability = await getScheduleAvailability();
    const currentSchedule = currentAvailability.find((item) => item.id === schedule.id);
    expect(currentSchedule?.registeredByDepartment["በገና"]).toBe(5);
  });
});