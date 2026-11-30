ALTER TABLE "Registration"
ADD COLUMN "registrationRound" INTEGER NOT NULL DEFAULT 1;

ALTER TABLE "Settings"
ADD COLUMN "currentRegistrationRound" INTEGER NOT NULL DEFAULT 1;

CREATE INDEX "Registration_registrationRound_idx" ON "Registration"("registrationRound");
