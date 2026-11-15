"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import {
  ShieldAlert,
  ShieldCheck,
  Search,
  Download,
  Filter,
  RefreshCw,
  Lock,
  FileCheck,
  AlertTriangle,
  Clock,
  Eye,
  X,
  FileSpreadsheet,
  FileCode,
  CheckCircle2,
  Calendar,
  Layers,
  Activity,
  History,
  Shield,
  Play,
  Check,
  AlertCircle
} from "lucide-react";
import {
  complianceExportSchema,
  legalHoldSchema,
  releaseHoldSchema,
  validateData,
} from "@/lib/validations";
import { FormFieldError } from "@/components/ui/form-error";

interface ComplianceLogItem {
  id: string;
  event_time_utc: string;
  ingested_time_utc: string;
  event_type: string;
  severity: "INFO" | "WARN" | "ERROR" | "CRITICAL";
  actor_user_id?: string | null;
  actor_role?: string | null;
  target_type?: string | null;
  target_id?: string | null;
  action: string;
  outcome: string;
  source_ip?: string | null;
  user_agent?: string | null;
  request_id?: string | null;
  session_id_hash?: string | null;
  before_value?: any;
  after_value?: any;
  reason?: string | null;
  metadata?: any;
  schema_version: number;
  expires_at: string;
  holds?: Array<{
    hold: {
      hold_id: string;
      name: string;
      status: string;
    };
  }>;
}

interface DailyArchive {
  archive_id: string;
  partition_date: string;
  file_name: string;
  sha256_hash: string;
  prev_sha256_hash: string | null;
  event_count: number;
  first_event_utc: string;
  last_event_utc: string;
  size_bytes: number;
  status: "SEALED" | "VERIFIED" | "TAMPERED";
  verified_at: string | null;
}

interface ComplianceHold {
  hold_id: string;
  name: string;
  reason: string;
  scope_filter?: any;
  created_by: string;
  created_at: string;
  status: "ACTIVE" | "RELEASED";
  released_at?: string | null;
  released_by?: string | null;
  release_reason?: string | null;
  _count?: { logs: number };
}

interface AccessAuditRecord {
  id: string;
  timestamp_utc: string;
  actor_user_id: string | null;
  actor_role: string | null;
  action: string;
  query_params?: any;
  resource_id?: string | null;
  reason?: string | null;
  source_ip?: string | null;
  status: string;
  details?: any;
}

const TRANSIENT_COMPLIANCE_STATUS_CODES = new Set([408, 425, 429, 500, 502, 503, 504]);

async function fetchComplianceJson(input: RequestInfo | URL, init: RequestInit = {}) {
  const maxAttempts = 3;
  let lastError: unknown;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      const response = await fetch(input, {
        ...init,
        cache: "no-store",
        credentials: "same-origin",
      });

      if (!TRANSIENT_COMPLIANCE_STATUS_CODES.has(response.status) || attempt === maxAttempts - 1) {
        return response;
      }
    } catch (error) {
      lastError = error;
      if (attempt === maxAttempts - 1) {
        throw error;
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
  }

  throw lastError ?? new Error("Compliance request failed after multiple attempts");
}

export default function ComplianceConsolePage() {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<"logs" | "integrity" | "holds" | "retention" | "access">("logs");

  // Logs state
  const [logs, setLogs] = useState<ComplianceLogItem[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [totalLogs, setTotalLogs] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);

  // Filters state
  const [eventTypeFilter, setEventTypeFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [outcomeFilter, setOutcomeFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [datePreset, setDatePreset] = useState<"all" | "today" | "7d" | "30d" | "90d">("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Inspect Event Modal
  const [selectedEvent, setSelectedEvent] = useState<ComplianceLogItem | null>(null);

  // Export Modal
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<"csv" | "jsonl">("csv");
  const [exportReason, setExportReason] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [exportErrors, setExportErrors] = useState<Record<string, string | undefined>>({});

  // Archive & Integrity state
  const [archives, setArchives] = useState<DailyArchive[]>([]);
  const [integritySummary, setIntegritySummary] = useState<any>(null);
  const [loadingIntegrity, setLoadingIntegrity] = useState(false);
  const [integrityCheckRunning, setIntegrityCheckRunning] = useState(false);
  const [integrityReport, setIntegrityReport] = useState<any>(null);

  // Holds state
  const [holds, setHolds] = useState<ComplianceHold[]>([]);
  const [loadingHolds, setLoadingHolds] = useState(false);
  const [isCreateHoldModalOpen, setIsCreateHoldModalOpen] = useState(false);
  const [holdName, setHoldName] = useState("");
  const [holdReason, setHoldReason] = useState("");
  const [holdScopeEventType, setHoldScopeEventType] = useState("");
  const [holdScopeActorId, setHoldScopeActorId] = useState("");
  const [creatingHold, setCreatingHold] = useState(false);
  const [holdActionError, setHoldActionError] = useState("");
  const [createHoldErrors, setCreateHoldErrors] = useState<Record<string, string | undefined>>({});

  // Release Hold Modal
  const [releaseHoldTarget, setReleaseHoldTarget] = useState<ComplianceHold | null>(null);
  const [releaseReason, setReleaseReason] = useState("");
  const [releasingHold, setReleasingHold] = useState(false);
  const [releaseHoldErrors, setReleaseHoldErrors] = useState<Record<string, string | undefined>>({});

  // Retention state
  const [retentionStatus, setRetentionStatus] = useState<any>(null);
  const [loadingRetention, setLoadingRetention] = useState(false);
  const [retentionJobResult, setRetentionJobResult] = useState<any>(null);
  const [runningRetentionJob, setRunningRetentionJob] = useState(false);

  // Access History state
  const [accessHistory, setAccessHistory] = useState<AccessAuditRecord[]>([]);
  const [loadingAccessHistory, setLoadingAccessHistory] = useState(false);

  // Error states
  const [logsError, setLogsError] = useState("");
  const [integrityError, setIntegrityError] = useState("");
  const [holdsError, setHoldsError] = useState("");
  const [retentionError, setRetentionError] = useState("");
  const [accessHistoryError, setAccessHistoryError] = useState("");
  const [releaseHoldError, setReleaseHoldError] = useState("");
  const [sealingArchive, setSealingArchive] = useState(false);
  const [sealArchiveMessage, setSealArchiveMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Handle Preset Dates
  const handleDatePresetChange = (preset: "all" | "today" | "7d" | "30d" | "90d") => {
    setDatePreset(preset);
    setPage(1);
    const now = new Date();
    if (preset === "all") {
      setStartDate("");
      setEndDate("");
    } else if (preset === "today") {
      const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0));
      setStartDate(todayStart.toISOString());
      setEndDate(now.toISOString());
    } else if (preset === "7d") {
      const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      setStartDate(start.toISOString());
      setEndDate(now.toISOString());
    } else if (preset === "30d") {
      const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      setStartDate(start.toISOString());
      setEndDate(now.toISOString());
    } else if (preset === "90d") {
      const start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      setStartDate(start.toISOString());
      setEndDate(now.toISOString());
    }
  };

  // Fetch Logs
  const fetchLogs = useCallback(async () => {
    setLoadingLogs(true);
    setLogsError("");
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
      });

      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);
      if (eventTypeFilter) params.append("eventType", eventTypeFilter);
      if (severityFilter) params.append("severity", severityFilter);
      if (outcomeFilter) params.append("outcome", outcomeFilter);
      if (searchTerm) params.append("searchTerm", searchTerm);

      const res = await fetchComplianceJson(`/api/compliance/logs?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
        setTotalLogs(data.pagination?.total || 0);
        setTotalPages(data.pagination?.totalPages || 1);
      } else {
        const err = await res.json().catch(() => ({}));
        setLogsError(err.error || "Failed to load compliance logs. Please ensure you are logged in as Owner or System Administrator.");
      }
    } catch (e: any) {
      console.error("Failed to load logs:", e);
      setLogsError(e.message || "Failed to load logs");
    } finally {
      setLoadingLogs(false);
    }
  }, [page, pageSize, startDate, endDate, eventTypeFilter, severityFilter, outcomeFilter, searchTerm]);

  // Fetch Integrity
  const fetchIntegrity = useCallback(async () => {
    setLoadingIntegrity(true);
    setIntegrityError("");
    try {
      const res = await fetchComplianceJson("/api/compliance/integrity");
      if (res.ok) {
        const data = await res.json();
        setArchives(data.archives || []);
        setIntegritySummary(data.summary || null);
      } else {
        const err = await res.json().catch(() => ({}));
        setIntegrityError(err.error || "Failed to fetch archive status");
      }
    } catch (e: any) {
      console.error("Failed to fetch archive status:", e);
      setIntegrityError(e.message || "Network error fetching archive status");
    } finally {
      setLoadingIntegrity(false);
    }
  }, []);

  // Fetch Holds
  const fetchHolds = useCallback(async () => {
    setLoadingHolds(true);
    setHoldsError("");
    try {
      const res = await fetchComplianceJson("/api/compliance/holds");
      if (res.ok) {
        const data = await res.json();
        setHolds(data.holds || []);
      } else {
        const err = await res.json().catch(() => ({}));
        setHoldsError(err.error || "Failed to fetch holds");
      }
    } catch (e: any) {
      console.error("Failed to fetch holds:", e);
      setHoldsError(e.message || "Network error fetching holds");
    } finally {
      setLoadingHolds(false);
    }
  }, []);

  // Fetch Retention
  const fetchRetention = useCallback(async () => {
    setLoadingRetention(true);
    setRetentionError("");
    try {
      const res = await fetchComplianceJson("/api/compliance/retention");
      if (res.ok) {
        const data = await res.json();
        setRetentionStatus(data);
      } else {
        const err = await res.json().catch(() => ({}));
        setRetentionError(err.error || "Failed to fetch retention status");
      }
    } catch (e: any) {
      console.error("Failed to fetch retention status:", e);
      setRetentionError(e.message || "Network error fetching retention status");
    } finally {
      setLoadingRetention(false);
    }
  }, []);

  // Fetch Access History
  const fetchAccessHistory = useCallback(async () => {
    setLoadingAccessHistory(true);
    setAccessHistoryError("");
    try {
      const res = await fetchComplianceJson("/api/compliance/access-history");
      if (res.ok) {
        const data = await res.json();
        setAccessHistory(data.records || []);
      } else {
        const err = await res.json().catch(() => ({}));
        setAccessHistoryError(err.error || "Failed to fetch access history");
      }
    } catch (e: any) {
      console.error("Failed to fetch access history:", e);
      setAccessHistoryError(e.message || "Network error fetching access history");
    } finally {
      setLoadingAccessHistory(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "logs") fetchLogs();
    if (activeTab === "integrity") fetchIntegrity();
    if (activeTab === "holds") fetchHolds();
    if (activeTab === "retention") fetchRetention();
    if (activeTab === "access") fetchAccessHistory();
  }, [activeTab, fetchLogs, fetchIntegrity, fetchHolds, fetchRetention, fetchAccessHistory]);

  // Execute Integrity Verification
  const handleRunIntegrityCheck = async () => {
    setIntegrityCheckRunning(true);
    setIntegrityReport(null);
    try {
      const res = await fetch("/api/compliance/integrity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify" }),
      });
      const data = await res.json();
      if (res.ok) {
        setIntegrityReport(data);
      } else {
        setIntegrityReport({ error: data.error || "Integrity verification failed" });
      }
      await fetchIntegrity();
    } catch (e: any) {
      console.error("Error executing integrity check:", e);
      setIntegrityReport({ error: e.message || "Failed to run integrity check" });
    } finally {
      setIntegrityCheckRunning(false);
    }
  };

  // Consolidate Archive
  const handleConsolidateArchive = async () => {
    setSealingArchive(true);
    setSealArchiveMessage(null);
    try {
      const res = await fetch("/api/compliance/integrity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "consolidate", targetDate: new Date().toISOString() }),
      });
      const data = await res.json();
      if (res.ok) {
        setSealArchiveMessage({
          text: data.message || `Successfully sealed today's partition (${data.archive?.event_count ?? 0} events).`,
          type: "success",
        });
      } else {
        setSealArchiveMessage({
          text: data.error || "Failed to seal daily partition",
          type: "error",
        });
      }
      await fetchIntegrity();
    } catch (e: any) {
      console.error("Error consolidating archive:", e);
      setSealArchiveMessage({
        text: e.message || "Network error consolidating archive",
        type: "error",
      });
    } finally {
      setSealingArchive(false);
    }
  };

  // Handle Export
  const handleTriggerExport = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateData(complianceExportSchema, {
      format: exportFormat,
      startDate,
      endDate,
      reason: exportReason,
    });
    if (!validation.success) {
      setExportErrors(validation.errors);
      setExportError(validation.message);
      return;
    }
    setExportErrors({});

    setIsExporting(true);
    setExportError("");

    try {
      const res = await fetch("/api/compliance/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format: exportFormat,
          reason: exportReason.trim(),
          filters: {
            startDate,
            endDate,
            eventType: eventTypeFilter,
            severity: severityFilter,
            outcome: outcomeFilter,
            searchTerm,
          },
          maxRecords: 10000,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        setExportError(err.error || "Failed to generate export");
        setIsExporting(false);
        return;
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `compliance_export_${new Date().toISOString().split("T")[0]}.${exportFormat}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      setIsExportModalOpen(false);
      setExportReason("");
    } catch (err: any) {
      setExportError(err.message || "Failed to download export file");
    } finally {
      setIsExporting(false);
    }
  };

  // Handle Create Hold
  const handleCreateHold = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateData(legalHoldSchema, {
      name: holdName,
      reason: holdReason,
    });
    if (!validation.success) {
      setCreateHoldErrors(validation.errors);
      setHoldActionError(validation.message);
      return;
    }
    setCreateHoldErrors({});

    setCreatingHold(true);
    setHoldActionError("");

    const scopeFilter: any = {};
    if (holdScopeEventType) scopeFilter.eventTypes = [holdScopeEventType.trim()];
    if (holdScopeActorId) scopeFilter.actorUserIds = [holdScopeActorId.trim()];

    try {
      const res = await fetch("/api/compliance/holds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: holdName.trim(),
          reason: holdReason.trim(),
          scopeFilter: Object.keys(scopeFilter).length > 0 ? scopeFilter : undefined,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        setHoldActionError(err.error || "Failed to create hold");
        setCreatingHold(false);
        return;
      }

      setIsCreateHoldModalOpen(false);
      setHoldName("");
      setHoldReason("");
      setHoldScopeEventType("");
      setHoldScopeActorId("");
      await fetchHolds();
    } catch (err: any) {
      setHoldActionError(err.message || "An error occurred");
    } finally {
      setCreatingHold(false);
    }
  };

  // Handle Release Hold
  const handleReleaseHold = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!releaseHoldTarget) {
      setReleaseHoldError("No legal hold selected.");
      return;
    }
    const validation = validateData(releaseHoldSchema, {
      releaseReason: releaseReason,
    });
    if (!validation.success) {
      setReleaseHoldErrors(validation.errors);
      setReleaseHoldError(validation.message);
      return;
    }
    setReleaseHoldErrors({});

    setReleasingHold(true);
    setReleaseHoldError("");
    try {
      const res = await fetch("/api/compliance/holds", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          holdId: releaseHoldTarget.hold_id,
          releaseReason: releaseReason.trim(),
        }),
      });

      if (res.ok) {
        setReleaseHoldTarget(null);
        setReleaseReason("");
        await fetchHolds();
      } else {
        const err = await res.json();
        setReleaseHoldError(err.error || "Failed to release hold");
      }
    } catch (e: any) {
      console.error("Error releasing hold:", e);
      setReleaseHoldError(e.message || "Network error releasing hold");
    } finally {
      setReleasingHold(false);
    }
  };

  // Run Retention Evaluation
  const handleRunRetentionEvaluation = async (dryRun: boolean) => {
    setRunningRetentionJob(true);
    setRetentionJobResult(null);
    try {
      const res = await fetch("/api/compliance/retention", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun }),
      });
      const data = await res.json();
      setRetentionJobResult(data);
      await fetchRetention();
    } catch (e) {
      console.error("Error evaluating retention:", e);
    } finally {
      setRunningRetentionJob(false);
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "CRITICAL":
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-rose-950/80 text-rose-300 border border-rose-800">CRITICAL</span>;
      case "ERROR":
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-amber-950/80 text-amber-300 border border-amber-800">ERROR</span>;
      case "WARN":
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-yellow-950/80 text-yellow-300 border border-yellow-800">WARN</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-950/80 text-blue-300 border border-blue-800">INFO</span>;
    }
  };

  const getOutcomeBadge = (outcome: string) => {
    switch (outcome?.toLowerCase()) {
      case "success":
        return <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-medium"><CheckCircle2 className="w-3 h-3" /> success</span>;
      case "denied":
        return <span className="inline-flex items-center gap-1 text-xs text-rose-400 font-medium"><Lock className="w-3 h-3" /> denied</span>;
      case "failure":
        return <span className="inline-flex items-center gap-1 text-xs text-amber-400 font-medium"><AlertTriangle className="w-3 h-3" /> failure</span>;
      default:
        return <span className="text-xs text-slate-400">{outcome}</span>;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 space-y-6">
      {/* Top Banner & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                90-Day Compliance Log Retention & Audit Console
              </h1>
              <p className="text-sm text-slate-400">
                Authoritative immutable audit repository • Owner & System Administrator access • SHA-256 hash chaining
              </p>
            </div>
          </div>
        </div>

        {/* Security Session Indicator */}
        <div className="flex items-center gap-3 bg-slate-900/90 border border-slate-800 rounded-xl px-4 py-2.5 shadow-sm">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <div className="text-xs">
            <p className="font-semibold text-slate-200">Authorized Session Active: {session?.user?.name || "System Owner"}</p>
            <p className="text-slate-400">Time Zone: UTC (Coordinated Universal Time)</p>
          </div>
        </div>
      </div>

      {/* KPI Cards Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/70 border border-slate-800/80 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Retention Guarantee</p>
            <p className="text-2xl font-bold text-white mt-1">90 Days Min</p>
            <p className="text-xs text-emerald-400 mt-0.5 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" /> Authoritative Central Storage
            </p>
          </div>
          <Clock className="w-8 h-8 text-blue-400/30" />
        </div>

        <div className="bg-slate-900/70 border border-slate-800/80 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Compliance Events</p>
            <p className="text-2xl font-bold text-white mt-1">{totalLogs.toLocaleString()}</p>
            <p className="text-xs text-slate-400 mt-0.5">Matched in current view</p>
          </div>
          <FileCheck className="w-8 h-8 text-emerald-400/30" />
        </div>

        <div className="bg-slate-900/70 border border-slate-800/80 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Legal / Audit Holds</p>
            <p className="text-2xl font-bold text-amber-400 mt-1">
              {holds.filter((h) => h.status === "ACTIVE").length} Active
            </p>
            <p className="text-xs text-slate-400 mt-0.5">Overrides auto-expiration</p>
          </div>
          <Lock className="w-8 h-8 text-amber-400/30" />
        </div>

        <div className="bg-slate-900/70 border border-slate-800/80 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Integrity Digest Chain</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1">
              {archives.filter((a) => a.status === "TAMPERED").length === 0 ? "Verified" : "Tamper Alert"}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">SHA-256 Chained Hashes</p>
          </div>
          <Shield className="w-8 h-8 text-emerald-400/30" />
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex border-b border-slate-800 gap-2">
        <button
          onClick={() => setActiveTab("logs")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "logs"
              ? "border-blue-500 text-blue-400 bg-blue-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700"
          }`}
        >
          <Activity className="w-4 h-4" /> Compliance Event Explorer
        </button>

        <button
          onClick={() => setActiveTab("integrity")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "integrity"
              ? "border-blue-500 text-blue-400 bg-blue-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700"
          }`}
        >
          <Layers className="w-4 h-4" /> Daily Archives & SHA-256 Chain
        </button>

        <button
          onClick={() => setActiveTab("holds")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "holds"
              ? "border-blue-500 text-blue-400 bg-blue-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700"
          }`}
        >
          <Lock className="w-4 h-4" /> Legal & Audit Holds
        </button>

        <button
          onClick={() => setActiveTab("retention")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "retention"
              ? "border-blue-500 text-blue-400 bg-blue-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700"
          }`}
        >
          <Clock className="w-4 h-4" /> Retention Evaluator
        </button>

        <button
          onClick={() => setActiveTab("access")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "access"
              ? "border-blue-500 text-blue-400 bg-blue-500/5"
              : "border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700"
          }`}
        >
          <History className="w-4 h-4" /> Administrative Access Audit Trail
        </button>
      </div>

      {/* Tab 1: Compliance Events Explorer */}
      {activeTab === "logs" && (
        <div className="space-y-4">
          {/* Controls and Filters */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              {/* Date Presets */}
              <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
                <span className="px-2 text-slate-400 flex items-center gap-1"><Calendar className="w-3 h-3" /> UTC Range:</span>
                {(["all", "today", "7d", "30d", "90d"] as const).map((preset) => (
                  <button
                    key={preset}
                    onClick={() => handleDatePresetChange(preset)}
                    className={`px-2.5 py-1 rounded font-medium transition-colors ${
                      datePreset === preset
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {preset === "all" ? "All Time" : preset.toUpperCase()}
                  </button>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => fetchLogs()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? "animate-spin" : ""}`} /> Refresh
                </button>
                <button
                  onClick={() => setIsExportModalOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-500 transition-colors shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" /> Export Authoritative Records
                </button>
              </div>
            </div>

            {/* Filter Inputs Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 pt-2 border-t border-slate-800/80">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search actions, IDs, reasons..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <input
                  type="text"
                  placeholder="Event Type (e.g. AUTHENTICATION_EVENT)"
                  value={eventTypeFilter}
                  onChange={(e) => setEventTypeFilter(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <select
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="">All Severities</option>
                  <option value="INFO">INFO</option>
                  <option value="WARN">WARN</option>
                  <option value="ERROR">ERROR</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>

              <div>
                <select
                  value={outcomeFilter}
                  onChange={(e) => setOutcomeFilter(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="">All Outcomes</option>
                  <option value="success">Success</option>
                  <option value="failure">Failure</option>
                  <option value="denied">Denied</option>
                </select>
              </div>

              <div>
                <button
                  onClick={() => {
                    setPage(1);
                    fetchLogs();
                  }}
                  className="w-full py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Filter className="w-3.5 h-3.5" /> Apply Filters
                </button>
              </div>
            </div>
          </div>

          {/* Logs Error Banner */}
          {logsError && (
            <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{logsError}</span>
            </div>
          )}

          {/* Events Table */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Event Time (UTC)</th>
                    <th className="py-3 px-4">Event Type</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Actor</th>
                    <th className="py-3 px-4">Target</th>
                    <th className="py-3 px-4">Severity</th>
                    <th className="py-3 px-4">Outcome</th>
                    <th className="py-3 px-4">Hold Status</th>
                    <th className="py-3 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {loadingLogs ? (
                    <tr>
                      <td colSpan={9} className="text-center py-10 text-slate-400 font-sans">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-400" />
                        Loading authoritative compliance logs...
                      </td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-10 text-slate-500 font-sans">
                        No compliance events match the specified filter criteria.
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-2.5 px-4 whitespace-nowrap text-slate-200">
                          {new Date(log.event_time_utc).toISOString().replace("T", " ").slice(0, 19)}
                        </td>
                        <td className="py-2.5 px-4 font-sans font-medium text-slate-200">
                          {log.event_type}
                        </td>
                        <td className="py-2.5 px-4 text-blue-300 font-semibold">{log.action}</td>
                        <td className="py-2.5 px-4 text-slate-300 font-sans">
                          {log.actor_user_id ? (
                            <span>
                              {log.actor_user_id} <span className="text-xs text-slate-500">({log.actor_role || "Staff"})</span>
                            </span>
                          ) : (
                            <span className="text-slate-500">SYSTEM</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-slate-400 font-sans">
                          {log.target_type ? `${log.target_type}: ${log.target_id || "-"}` : "-"}
                        </td>
                        <td className="py-2.5 px-4 font-sans">{getSeverityBadge(log.severity)}</td>
                        <td className="py-2.5 px-4 font-sans">{getOutcomeBadge(log.outcome)}</td>
                        <td className="py-2.5 px-4 font-sans">
                          {log.holds && log.holds.length > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-amber-950/80 text-amber-300 border border-amber-800 font-semibold">
                              <Lock className="w-2.5 h-2.5" /> Held ({log.holds.length})
                            </span>
                          ) : (
                            <span className="text-slate-500 text-xs">Standard (90d)</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right font-sans">
                          <button
                            onClick={() => setSelectedEvent(log)}
                            className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-blue-400 transition-colors"
                            title="Inspect Event Payload"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-800 bg-slate-950 text-xs text-slate-400 font-sans">
              <div>
                Showing page {page} of {totalPages} ({totalLogs.toLocaleString()} total authoritative records)
              </div>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Daily Archives & Cryptographic SHA-256 Chain */}
      {activeTab === "integrity" && (
        <div className="space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" /> Tamper-Evident SHA-256 Digest Chaining
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Each day’s compliance events are consolidated into a daily JSONL partition file. The archive digest is cryptographically chained to the prior partition’s SHA-256 hash.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleConsolidateArchive}
                disabled={sealingArchive}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${sealingArchive ? "animate-spin" : ""}`} /> {sealingArchive ? "Sealing..." : "Seal Today’s Partition"}
              </button>
              <button
                onClick={handleRunIntegrityCheck}
                disabled={integrityCheckRunning}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white flex items-center gap-1.5 transition-colors shadow-sm disabled:opacity-50"
              >
                <Play className={`w-3.5 h-3.5 ${integrityCheckRunning ? "animate-spin" : ""}`} /> {integrityCheckRunning ? "Auditing Hash Chain..." : "Run Cryptographic Integrity Check"}
              </button>
            </div>
          </div>

          {/* Seal Archive Feedback Message */}
          {sealArchiveMessage && (
            <div className={`p-4 rounded-xl border text-xs flex items-center gap-2 ${sealArchiveMessage.type === "success" ? "bg-emerald-950/40 border-emerald-800 text-emerald-300" : "bg-rose-950/40 border-rose-800 text-rose-300"}`}>
              {sealArchiveMessage.type === "success" ? <Check className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{sealArchiveMessage.text}</span>
            </div>
          )}

          {/* Integrity Tab Fetch Error */}
          {integrityError && (
            <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{integrityError}</span>
            </div>
          )}

          {/* Realtime Integrity Verification Report */}
          {integrityReport && (
            <div className={`p-4 rounded-xl border ${integrityReport.error ? "bg-rose-950/40 border-rose-800 text-rose-300" : integrityReport.chainValid ? "bg-emerald-950/40 border-emerald-800 text-emerald-300" : "bg-rose-950/40 border-rose-800 text-rose-300"} space-y-2`}>
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm flex items-center gap-2">
                  {integrityReport.error ? (
                    <AlertCircle className="w-4 h-4 text-rose-400" />
                  ) : integrityReport.chainValid ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400" />
                  )}
                  {integrityReport.error ? `Integrity Check Failed: ${integrityReport.error}` : `Integrity Audit Result: ${integrityReport.chainValid ? "ALL PARTITIONS VERIFIED" : "CHAIN INTEGRITY COMPROMISED"}`}
                </span>
                {integrityReport.checkedAtUtc && <span className="text-xs font-mono">{integrityReport.checkedAtUtc}</span>}
              </div>
              {!integrityReport.error && (
                <p className="text-xs">
                  Evaluated {integrityReport.totalArchives ?? 0} daily partitions • {integrityReport.validArchives ?? 0} Valid • {integrityReport.tamperedArchives ?? 0} Tampered/Missing.
                </p>
              )}
            </div>
          )}

          {/* Archives List */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs text-slate-300 font-mono">
              <thead className="bg-slate-950 text-slate-400 font-semibold uppercase font-sans tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Partition Date</th>
                  <th className="py-3 px-4">Archive Filename</th>
                  <th className="py-3 px-4">Events</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4">SHA-256 Digest</th>
                  <th className="py-3 px-4">Prev SHA-256 Chain</th>
                  <th className="py-3 px-4 font-sans">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {loadingIntegrity ? (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-slate-400 font-sans">
                      Loading daily partition metadata...
                    </td>
                  </tr>
                ) : archives.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-slate-500 font-sans">
                      No sealed daily partitions yet. Click &quot;Seal Today&apos;s Partition&quot; to generate the first archive.
                    </td>
                  </tr>
                ) : (
                  archives.map((a) => (
                    <tr key={a.archive_id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 text-slate-200 font-bold">
                        {new Date(a.partition_date).toISOString().split("T")[0]}
                      </td>
                      <td className="py-3 px-4 text-blue-400 font-sans font-medium">{a.file_name}</td>
                      <td className="py-3 px-4 font-sans text-slate-200">{a.event_count.toLocaleString()}</td>
                      <td className="py-3 px-4 font-sans text-slate-400">{(a.size_bytes / 1024).toFixed(1)} KB</td>
                      <td className="py-3 px-4 text-emerald-400 truncate max-w-xs" title={a.sha256_hash}>
                        {a.sha256_hash.slice(0, 16)}...
                      </td>
                      <td className="py-3 px-4 text-slate-500 truncate max-w-xs" title={a.prev_sha256_hash || "GENESIS"}>
                        {a.prev_sha256_hash ? `${a.prev_sha256_hash.slice(0, 16)}...` : "GENESIS (Chain Root)"}
                      </td>
                      <td className="py-3 px-4 font-sans">
                        {a.status === "VERIFIED" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-emerald-950/80 text-emerald-300 border border-emerald-800 font-semibold">
                            <Check className="w-3 h-3" /> VERIFIED
                          </span>
                        )}
                        {a.status === "SEALED" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-blue-950/80 text-blue-300 border border-blue-800 font-semibold">
                            <Lock className="w-3 h-3" /> SEALED
                          </span>
                        )}
                        {a.status === "TAMPERED" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-rose-950/80 text-rose-300 border border-rose-800 font-bold">
                            <AlertCircle className="w-3 h-3" /> TAMPERED
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Legal & Audit Holds */}
      {activeTab === "holds" && (
        <div className="space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Lock className="w-5 h-5 text-amber-400" /> Legal, Audit & Regulatory Holds
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Active holds override the standard 90-day retention purge. Records under an active hold cannot be permanently deleted until the hold is formally released with an audit justification.
              </p>
            </div>
            <button
              onClick={() => setIsCreateHoldModalOpen(true)}
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <Lock className="w-3.5 h-3.5" /> Create Legal / Audit Hold
            </button>
          </div>

          {/* Holds Error Banner */}
          {holdsError && (
            <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{holdsError}</span>
            </div>
          )}

          {/* Holds Table */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Hold Name</th>
                  <th className="py-3 px-4">Reason / Justification</th>
                  <th className="py-3 px-4">Scope Filter</th>
                  <th className="py-3 px-4">Protected Records</th>
                  <th className="py-3 px-4">Created (UTC)</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {loadingHolds ? (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-slate-400">
                      Loading holds...
                    </td>
                  </tr>
                ) : holds.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-slate-500">
                      No active or historical holds created yet.
                    </td>
                  </tr>
                ) : (
                  holds.map((hold) => (
                    <tr key={hold.hold_id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-bold text-white">{hold.name}</td>
                      <td className="py-3 px-4 text-slate-300 max-w-sm">{hold.reason}</td>
                      <td className="py-3 px-4 font-mono text-slate-400">
                        {hold.scope_filter ? JSON.stringify(hold.scope_filter) : "All matching records"}
                      </td>
                      <td className="py-3 px-4 font-semibold text-amber-300">
                        {hold._count?.logs ?? 0} records
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-400">
                        {new Date(hold.created_at).toISOString().split("T")[0]}
                      </td>
                      <td className="py-3 px-4">
                        {hold.status === "ACTIVE" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs bg-amber-950/80 text-amber-300 border border-amber-800 font-bold">
                            <Lock className="w-3 h-3" /> ACTIVE
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs bg-slate-800 text-slate-400 border border-slate-700 font-medium">
                            RELEASED
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {hold.status === "ACTIVE" && (
                          <button
                            onClick={() => {
                              setReleaseHoldTarget(hold);
                              setReleaseReason("");
                            }}
                            className="px-2.5 py-1 bg-slate-800 hover:bg-rose-950/80 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-800 rounded text-xs font-medium transition-colors"
                          >
                            Release Hold
                          </button>
                        )}
                        {hold.status === "RELEASED" && (
                          <span className="text-xs text-slate-500" title={hold.release_reason || ""}>
                            Released by {hold.released_by || "Owner"}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: 90-Day Retention Evaluator */}
      {activeTab === "retention" && (
        <div className="space-y-6">
          {/* Retention Error Banner */}
          {retentionError && (
            <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{retentionError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Policy Parameters */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-400" /> Retention Policy Architecture
              </h2>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400">Minimum Retention Window</span>
                  <span className="font-bold text-white font-mono">90 Days (2,160 Hours)</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400">Timestamp Authority</span>
                  <span className="font-bold text-white font-mono">UTC (Coordinated Universal Time)</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400">Legal Hold Override</span>
                  <span className="font-bold text-amber-400 font-mono">Enabled (Infinite Retention)</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-800">
                  <span className="text-slate-400">Pre-Purge Verification</span>
                  <span className="font-bold text-emerald-400 font-mono">SHA-256 Archive Sealing Required</span>
                </div>
              </div>
            </div>

            {/* Current Metrics */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-emerald-400" /> Current Compliance Pool
              </h2>
              {loadingRetention ? (
                <p className="text-xs text-slate-400">Loading retention metrics...</p>
              ) : (
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-2 border-b border-slate-800">
                    <span className="text-slate-400">Total Authoritative Records</span>
                    <span className="font-bold text-white font-mono">
                      {retentionStatus?.counts?.totalComplianceRecords?.toLocaleString() ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-800">
                    <span className="text-slate-400">Records within 90-Day Active Window</span>
                    <span className="font-bold text-emerald-400 font-mono">
                      {retentionStatus?.counts?.recordsInRetentionWindow?.toLocaleString() ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-800">
                    <span className="text-slate-400">Records Older Than 90 Days</span>
                    <span className="font-bold text-amber-400 font-mono">
                      {retentionStatus?.counts?.recordsOlderThan90Days?.toLocaleString() ?? 0}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Evaluator Actions */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Play className="w-5 h-5 text-blue-400" /> Run Retention Evaluation & Purge Job
            </h2>
            <p className="text-xs text-slate-400">
              Dry-run simulation calculates exact numbers of retained vs eligible records without performing actual deletion.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => handleRunRetentionEvaluation(true)}
                disabled={runningRetentionJob}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                <Play className="w-3.5 h-3.5" /> {runningRetentionJob ? "Evaluating..." : "Run Dry-Run Simulation"}
              </button>

              <button
                onClick={() => {
                  if (confirm("Execute authoritative retention purge for unheld records older than 90 days?")) {
                    handleRunRetentionEvaluation(false);
                  }
                }}
                disabled={runningRetentionJob}
                className="px-4 py-2 rounded-lg bg-rose-900/80 hover:bg-rose-800 border border-rose-700 text-xs font-bold text-rose-200 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                <AlertTriangle className="w-3.5 h-3.5" /> Execute Permanent Expiration Purge
              </button>
            </div>

            {/* Retention Result Box */}
            {retentionJobResult && (
              <div className="mt-4 p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono space-y-2">
                <div className="flex justify-between font-bold text-blue-400">
                  <span>Job Mode: {retentionJobResult.dryRun ? "DRY-RUN SIMULATION" : "PERMANENT PURGE EXECUTED"}</span>
                  <span>{retentionJobResult.evaluatedAtUtc}</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-2 border-t border-slate-800 text-slate-300">
                  <div>Evaluated: <span className="text-white font-bold">{retentionJobResult.totalEvaluated}</span></div>
                  <div>Retained (&lt;90d): <span className="text-emerald-400 font-bold">{retentionJobResult.retainedUnderRetentionPeriod}</span></div>
                  <div>Protected Under Hold: <span className="text-amber-400 font-bold">{retentionJobResult.retainedUnderHold}</span></div>
                  <div>Eligible Purged: <span className="text-rose-400 font-bold">{retentionJobResult.deletedCount || retentionJobResult.eligibleForDeletion}</span></div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 5: Administrative Access Audit Trail */}
      {activeTab === "access" && (
        <div className="space-y-4">
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <History className="w-5 h-5 text-blue-400" /> Administrative Access History Audit Trail
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Every owner search, export request, hold creation, and unauthorized attempt is recorded in a separate immutable access log.
              </p>
            </div>
            <button
              onClick={fetchAccessHistory}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAccessHistory ? "animate-spin" : ""}`} /> Refresh Trail
            </button>
          </div>

          {/* Access History Error Banner */}
          {accessHistoryError && (
            <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{accessHistoryError}</span>
            </div>
          )}

          <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs text-slate-300 font-mono">
              <thead className="bg-slate-950 text-slate-400 font-semibold uppercase font-sans tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Timestamp (UTC)</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Actor ID</th>
                  <th className="py-3 px-4">IP Address</th>
                  <th className="py-3 px-4">Reason / Notes</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {loadingAccessHistory ? (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-slate-400 font-sans">
                      Loading access audit trail...
                    </td>
                  </tr>
                ) : accessHistory.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-slate-500 font-sans">
                      No access records found.
                    </td>
                  </tr>
                ) : (
                  accessHistory.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 text-slate-200">
                        {new Date(rec.timestamp_utc).toISOString().replace("T", " ").slice(0, 19)}
                      </td>
                      <td className="py-3 px-4 font-bold text-blue-300 font-sans">{rec.action}</td>
                      <td className="py-3 px-4 text-slate-300">
                        {rec.actor_user_id || "ANONYMOUS"}
                      </td>
                      <td className="py-3 px-4 text-slate-400">{rec.source_ip || "127.0.0.1"}</td>
                      <td className="py-3 px-4 text-slate-300 font-sans max-w-sm truncate" title={rec.reason || ""}>
                        {rec.reason || "-"}
                      </td>
                      <td className="py-3 px-4 font-sans">
                        {rec.status === "SUCCESS" && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-emerald-950/80 text-emerald-300 border border-emerald-800 font-semibold">
                            SUCCESS
                          </span>
                        )}
                        {rec.status === "DENIED" && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-rose-950/80 text-rose-300 border border-rose-800 font-bold">
                            DENIED
                          </span>
                        )}
                        {rec.status === "ERROR" && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-amber-950/80 text-amber-300 border border-amber-800 font-semibold">
                            ERROR
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Inspect Event Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Eye className="w-4 h-4 text-blue-400" /> Event Inspector: {selectedEvent.event_type}
                </h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5">ID: {selectedEvent.id}</p>
              </div>
              <button
                onClick={() => setSelectedEvent(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase">Timestamp (UTC)</span>
                  <span className="text-slate-200">{selectedEvent.event_time_utc}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase">Severity</span>
                  <span>{getSeverityBadge(selectedEvent.severity)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase">Outcome</span>
                  <span>{getOutcomeBadge(selectedEvent.outcome)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase">Expiration</span>
                  <span className="text-slate-200">{selectedEvent.expires_at ? selectedEvent.expires_at.slice(0, 10) : "-"}</span>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-300 block mb-1">Authoritative JSON Payload</span>
                <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-blue-300 font-mono text-xs overflow-x-auto">
                  {JSON.stringify(selectedEvent, null, 2)}
                </pre>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedEvent(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Export Modal */}
      {isExportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Download className="w-4 h-4 text-blue-400" /> Export Compliance Records
              </h3>
              <button
                onClick={() => setIsExportModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleTriggerExport} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Export File Format</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setExportFormat("csv")}
                    className={`py-2 px-3 rounded-lg border text-left flex items-center gap-2 transition-colors ${
                      exportFormat === "csv"
                        ? "bg-blue-600/20 border-blue-500 text-blue-300 font-semibold"
                        : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <FileSpreadsheet className="w-4 h-4" /> CSV Format
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportFormat("jsonl")}
                    className={`py-2 px-3 rounded-lg border text-left flex items-center gap-2 transition-colors ${
                      exportFormat === "jsonl"
                        ? "bg-blue-600/20 border-blue-500 text-blue-300 font-semibold"
                        : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <FileCode className="w-4 h-4" /> JSON Lines (JSONL)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Mandatory Audit Reason / Justification <span className="text-rose-400">*</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Q3 External Security Audit or Regulatory Inspection"
                  value={exportReason}
                  onChange={(e) => {
                    setExportReason(e.target.value);
                    if (exportErrors.reason) {
                      setExportErrors((prev) => {
                        const { reason, ...rest } = prev;
                        return rest;
                      });
                    }
                  }}
                  className={`w-full p-2.5 bg-slate-950 border rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 ${
                    exportErrors.reason ? "border-rose-500" : "border-slate-800"
                  }`}
                />
                <FormFieldError error={exportErrors.reason} />
                <p className="text-[11px] text-slate-500 mt-1">
                  This reason will be preserved in the immutable Administrative Access Audit Log with your signature.
                </p>
              </div>

              {exportError && (
                <div className="p-2.5 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-300 text-xs">
                  {exportError}
                </div>
              )}

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsExportModalOpen(false)}
                  className="px-3 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isExporting}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold transition-colors disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> {isExporting ? "Generating Export..." : "Download Export"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Hold Modal */}
      {isCreateHoldModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-400" /> Apply Legal / Audit Hold
              </h3>
              <button
                onClick={() => setIsCreateHoldModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateHold} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Hold Title</label>
                <input
                  type="text"
                  placeholder="e.g. 2026 Financial Audit Hold"
                  value={holdName}
                  onChange={(e) => {
                    setHoldName(e.target.value);
                    if (createHoldErrors.name) {
                      setCreateHoldErrors((prev) => {
                        const { name, ...rest } = prev;
                        return rest;
                      });
                    }
                  }}
                  className={`w-full p-2 bg-slate-950 border rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 ${
                    createHoldErrors.name ? "border-rose-500" : "border-slate-800"
                  }`}
                />
                <FormFieldError error={createHoldErrors.name} />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Legal / Regulatory Justification</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Investigation regarding payment chargebacks in Room 304"
                  value={holdReason}
                  onChange={(e) => {
                    setHoldReason(e.target.value);
                    if (createHoldErrors.reason) {
                      setCreateHoldErrors((prev) => {
                        const { reason, ...rest } = prev;
                        return rest;
                      });
                    }
                  }}
                  className={`w-full p-2 bg-slate-950 border rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 ${
                    createHoldErrors.reason ? "border-rose-500" : "border-slate-800"
                  }`}
                />
                <FormFieldError error={createHoldErrors.reason} />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Scope Filter: Event Type (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. PAYMENT_EVENT"
                  value={holdScopeEventType}
                  onChange={(e) => setHoldScopeEventType(e.target.value)}
                  className="w-full p-2 bg-slate-950 border border-slate-800 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Scope Filter: Staff ID (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. STF-001"
                  value={holdScopeActorId}
                  onChange={(e) => setHoldScopeActorId(e.target.value)}
                  className="w-full p-2 bg-slate-950 border border-slate-800 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              {holdActionError && (
                <div className="p-2 rounded bg-rose-950/60 border border-rose-800 text-rose-300 text-xs">
                  {holdActionError}
                </div>
              )}

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateHoldModalOpen(false)}
                  className="px-3 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingHold}
                  className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold transition-colors disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5" /> {creatingHold ? "Creating..." : "Establish Hold"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Release Hold Modal */}
      {releaseHoldTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-rose-400" /> Release Legal Hold: {releaseHoldTarget.name}
              </h3>
              <button
                onClick={() => setReleaseHoldTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReleaseHold} className="space-y-3 text-xs">
              <p className="text-slate-300">
                Releasing this hold will allow matching records to resume standard expiration under the 90-day retention clock.
              </p>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Formal Release Reason / Authorization <span className="text-rose-400">*</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Investigation completed and documented by legal counsel."
                  value={releaseReason}
                  onChange={(e) => {
                    setReleaseReason(e.target.value);
                    if (releaseHoldErrors.releaseReason) {
                      setReleaseHoldErrors((prev) => {
                        const { releaseReason, ...rest } = prev;
                        return rest;
                      });
                    }
                  }}
                  className={`w-full p-2.5 bg-slate-950 border rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-rose-500 ${
                    releaseHoldErrors.releaseReason ? "border-rose-500" : "border-slate-800"
                  }`}
                />
                <FormFieldError error={releaseHoldErrors.releaseReason} />
              </div>

              {releaseHoldError && (
                <div className="p-2.5 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-300 text-xs">
                  {releaseHoldError}
                </div>
              )}

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReleaseHoldTarget(null)}
                  className="px-3 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={releasingHold}
                  className="px-4 py-2 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-bold transition-colors disabled:opacity-50"
                >
                  {releasingHold ? "Releasing..." : "Confirm Release"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
