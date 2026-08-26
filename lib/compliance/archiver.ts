import fs from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";
import { computeSha256 } from "./sanitizer";
import { ArchiveIntegrityResult } from "./types";

const ARCHIVE_DIR = path.join(process.cwd(), "storage", "compliance", "archives");

/**
 * Ensures archive storage directory exists
 */
function ensureArchiveDir() {
  if (!fs.existsSync(ARCHIVE_DIR)) {
    fs.mkdirSync(ARCHIVE_DIR, { recursive: true });
  }
}

/**
 * Consolidates compliance logs for a specific UTC date into a sealed daily JSONL archive
 * with a SHA-256 cryptographic digest chained to the previous day's archive digest.
 */
export async function consolidateDailyArchive(targetDate: Date) {
  ensureArchiveDir();

  const startUtc = new Date(Date.UTC(targetDate.getUTCFullYear(), targetDate.getUTCMonth(), targetDate.getUTCDate(), 0, 0, 0, 0));
  const endUtc = new Date(Date.UTC(targetDate.getUTCFullYear(), targetDate.getUTCMonth(), targetDate.getUTCDate(), 23, 59, 59, 999));
  const dateStr = startUtc.toISOString().split("T")[0]; // YYYY-MM-DD

  const logs = await prisma.complianceLog.findMany({
    where: {
      event_time_utc: {
        gte: startUtc,
        lte: endUtc,
      },
    },
    orderBy: { event_time_utc: "asc" },
  });

  if (logs.length === 0) {
    return {
      success: true,
      message: `No compliance events found for date ${dateStr}. Partition skipped.`,
      partitionDate: dateStr,
      eventCount: 0,
    };
  }

  // Get the most recent previous archive to chain hashes
  const previousArchive = await prisma.complianceDailyArchive.findFirst({
    where: {
      partition_date: { lt: startUtc },
    },
    orderBy: { partition_date: "desc" },
  });

  const prevSha256 = previousArchive ? previousArchive.sha256_hash : null;

  // Format into JSONL
  const jsonlLines = logs.map((log) => JSON.stringify({
    ...log,
    event_time_utc: log.event_time_utc ? log.event_time_utc.toISOString() : new Date().toISOString(),
    ingested_time_utc: log.ingested_time_utc ? log.ingested_time_utc.toISOString() : new Date().toISOString(),
    expires_at: log.expires_at ? log.expires_at.toISOString() : null,
  }));
  const fileContent = jsonlLines.join("\n") + "\n";
  const fileName = `audit-${dateStr}.jsonl`;
  const tempFileName = `${fileName}.tmp`;
  const tempFilePath = path.join(ARCHIVE_DIR, tempFileName);
  const targetFilePath = path.join(ARCHIVE_DIR, fileName);

  // 1. Atomic write using .tmp
  fs.writeFileSync(tempFilePath, fileContent, "utf8");

  // 2. Compute SHA-256
  const sha256Hash = computeSha256(fileContent);
  const sizeBytes = Buffer.byteLength(fileContent, "utf8");

  // 3. Rename atomically
  fs.renameSync(tempFilePath, targetFilePath);

  // 4. Update or create partition record in database
  const archive = await prisma.complianceDailyArchive.upsert({
    where: { partition_date: startUtc },
    update: {
      file_name: fileName,
      sha256_hash: sha256Hash,
      prev_sha256_hash: prevSha256,
      event_count: logs.length,
      first_event_utc: logs[0].event_time_utc,
      last_event_utc: logs[logs.length - 1].event_time_utc,
      size_bytes: sizeBytes,
      status: "SEALED",
      verified_at: new Date(),
    },
    create: {
      partition_date: startUtc,
      file_name: fileName,
      sha256_hash: sha256Hash,
      prev_sha256_hash: prevSha256,
      event_count: logs.length,
      first_event_utc: logs[0].event_time_utc,
      last_event_utc: logs[logs.length - 1].event_time_utc,
      size_bytes: sizeBytes,
      status: "SEALED",
      verified_at: new Date(),
    },
  });

  return {
    success: true,
    archive,
  };
}

/**
 * Runs an integrity audit across all sealed daily archives:
 * 1. Checks file existence
 * 2. Re-computes SHA-256 and compares to stored hash
 * 3. Verifies SHA-256 chain to detect tampering or missing partitions
 */
export async function runIntegrityAudit(): Promise<ArchiveIntegrityResult> {
  ensureArchiveDir();

  const archives = await prisma.complianceDailyArchive.findMany({
    orderBy: { partition_date: "asc" },
  });

  const details: ArchiveIntegrityResult["details"] = [];
  let validArchives = 0;
  let tamperedArchives = 0;
  let chainValid = true;
  let prevComputedHash: string | null = null;

  for (const archive of archives) {
    const partitionDateStr = archive.partition_date.toISOString().split("T")[0];
    const filePath = path.join(ARCHIVE_DIR, archive.file_name);

    if (!fs.existsSync(filePath)) {
      tamperedArchives++;
      chainValid = false;
      await prisma.complianceDailyArchive.update({
        where: { archive_id: archive.archive_id },
        data: { status: "TAMPERED" },
      });

      details.push({
        partitionDate: partitionDateStr,
        fileName: archive.file_name,
        expectedHash: archive.sha256_hash,
        computedHash: "FILE_MISSING",
        prevHash: archive.prev_sha256_hash,
        status: "TAMPERED",
        eventCount: archive.event_count,
        sizeBytes: archive.size_bytes,
        error: "Authoritative archive file is missing from storage path",
      });
      continue;
    }

    const content = fs.readFileSync(filePath, "utf8");
    const computedHash = computeSha256(content);

    let isTampered = false;
    let errorMessage: string | undefined;

    // Check payload hash match
    if (computedHash !== archive.sha256_hash) {
      isTampered = true;
      errorMessage = "Cryptographic SHA-256 mismatch detected! Content was altered.";
    }

    // Check chain link
    if (prevComputedHash && archive.prev_sha256_hash !== prevComputedHash) {
      isTampered = true;
      chainValid = false;
      errorMessage = errorMessage
        ? `${errorMessage} In addition, cryptographic chain is broken.`
        : "Cryptographic hash chain is broken or out of sequence.";
    }

    if (isTampered) {
      tamperedArchives++;
      await prisma.complianceDailyArchive.update({
        where: { archive_id: archive.archive_id },
        data: { status: "TAMPERED" },
      });

      details.push({
        partitionDate: partitionDateStr,
        fileName: archive.file_name,
        expectedHash: archive.sha256_hash,
        computedHash,
        prevHash: archive.prev_sha256_hash,
        status: "TAMPERED",
        eventCount: archive.event_count,
        sizeBytes: archive.size_bytes,
        error: errorMessage,
      });
    } else {
      validArchives++;
      await prisma.complianceDailyArchive.update({
        where: { archive_id: archive.archive_id },
        data: { status: "VERIFIED", verified_at: new Date() },
      });

      details.push({
        partitionDate: partitionDateStr,
        fileName: archive.file_name,
        expectedHash: archive.sha256_hash,
        computedHash,
        prevHash: archive.prev_sha256_hash,
        status: "VERIFIED",
        eventCount: archive.event_count,
        sizeBytes: archive.size_bytes,
      });
    }

    prevComputedHash = archive.sha256_hash;
  }

  return {
    checkedAtUtc: new Date().toISOString(),
    totalArchives: archives.length,
    validArchives,
    tamperedArchives,
    missingPartitions: [],
    chainValid,
    details,
  };
}
