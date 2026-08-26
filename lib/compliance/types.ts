export type ComplianceSeverityType = "INFO" | "WARN" | "ERROR" | "CRITICAL";

export type ComplianceOutcomeType = "success" | "failure" | "denied";

export interface ComplianceLogEventInput {
  eventType: string;
  severity?: ComplianceSeverityType;
  actorUserId?: string | null;
  actorRole?: string | null;
  targetType?: string | null;
  targetId?: string | null;
  action: string;
  outcome?: ComplianceOutcomeType;
  sourceIp?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
  sessionIdHash?: string | null;
  beforeValue?: any;
  afterValue?: any;
  reason?: string | null;
  metadata?: Record<string, any> | null;
  eventTimeUtc?: Date;
  retentionDays?: number; // Defaults to 90
}

export interface ComplianceLogFilterParams {
  startDate?: string; // ISO or YYYY-MM-DD
  endDate?: string;
  eventType?: string;
  severity?: ComplianceSeverityType;
  actorUserId?: string;
  actorRole?: string;
  targetType?: string;
  targetId?: string;
  outcome?: ComplianceOutcomeType;
  requestId?: string;
  searchTerm?: string;
  holdId?: string;
  page?: number;
  pageSize?: number;
  sortBy?: "event_time_utc" | "severity" | "event_type";
  sortOrder?: "asc" | "desc";
}

export interface ComplianceExportRequest {
  format: "csv" | "jsonl";
  reason: string;
  filters: ComplianceLogFilterParams;
  maxRecords?: number;
}

export interface ComplianceHoldInput {
  name: string;
  reason: string;
  scopeFilter?: {
    eventTypes?: string[];
    actorUserIds?: string[];
    targetTypes?: string[];
    targetIds?: string[];
    dateFrom?: string;
    dateTo?: string;
  };
}

export interface ArchiveIntegrityResult {
  checkedAtUtc: string;
  totalArchives: number;
  validArchives: number;
  tamperedArchives: number;
  missingPartitions: string[];
  chainValid: boolean;
  details: Array<{
    partitionDate: string;
    fileName: string;
    expectedHash: string;
    computedHash: string;
    prevHash: string | null;
    status: "SEALED" | "VERIFIED" | "TAMPERED";
    eventCount: number;
    sizeBytes: number;
    error?: string;
  }>;
}

export interface RetentionEvaluationResult {
  evaluatedAtUtc: string;
  retentionDaysConfigured: number;
  dryRun: boolean;
  totalEvaluated: number;
  retainedUnderRetentionPeriod: number;
  retainedUnderHold: number;
  eligibleForDeletion: number;
  deletedCount: number;
  errors: string[];
}
