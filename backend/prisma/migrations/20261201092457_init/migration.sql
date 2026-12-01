-- CreateTable
CREATE TABLE "CleaningJob" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "originalFilename" TEXT NOT NULL,
    "originalContent" TEXT NOT NULL,
    "cleanedContent" TEXT NOT NULL,
    "changeReport" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "locale" TEXT NOT NULL DEFAULT 'en-IN',
    "dateFormat" TEXT NOT NULL DEFAULT 'YYYY_MM_DD',
    "phoneFormat" TEXT NOT NULL DEFAULT 'PLUS_91_SPACED',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "UserResolution" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "jobId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "originalValue" TEXT NOT NULL,
    "resolvedValue" TEXT NOT NULL,
    "rowIndex" INTEGER NOT NULL,
    "columnName" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UserResolution_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "CleaningJob" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
