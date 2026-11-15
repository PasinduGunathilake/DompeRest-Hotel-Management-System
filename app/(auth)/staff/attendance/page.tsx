"use client";

import { hasRole, tracksAttendance } from "@/lib/roles";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  UserCheck,
  Search,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Clock,
  User,
  LogOut,
  X,
} from "lucide-react";
import { recordAttendanceSchema, clockOutEditSchema, validateData } from "@/lib/validations";
import { FormFieldError } from "@/components/ui/form-error";

interface Attendance {
  att_id: string;
  staff_id: string;
  date: string;
  status: string;
  clock_in: string;
  clock_out: string | null;
  staff: {
    first_name: string;
    last_name: string;
    role: string;
    department: string;
  };
}

interface StaffListItem {
  staff_id: string;
  first_name: string;
  last_name: string;
  role: string;
  department: string;
}

export default function AttendanceLogs() {
  const { data: session } = useSession();
  const [logs, setLogs] = useState<Attendance[]>([]);
  const [staffList, setStaffList] = useState<StaffListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [limit, setLimit] = useState(100);

  // New entry form states
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [formStaffId, setFormStaffId] = useState("");
  const [formDate, setFormDate] = useState("");
  const [formStatus, setFormStatus] = useState("present");
  const [formClockIn, setFormClockIn] = useState("");
  const [formClockOut, setFormClockOut] = useState("");

  // Clock-out edit state (inline row editing)
  const [editingAttId, setEditingAttId] = useState<string | null>(null);
  const [editClockOutTime, setEditClockOutTime] = useState("");
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState("");

  const userRole = session?.user?.role || "";
  const canManageAttendance = hasRole(userRole, ["Owner"]) || userRole === "Manager" || userRole === "Receptionist";

  const fetchAttendanceData = async () => {
    if (!canManageAttendance) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/staff/attendance?limit=${limit}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      } else {
        setError("Failed to fetch attendance logs.");
      }
    } catch (err) {
      setError("Network error when loading attendance history.");
    } finally {
      setLoading(false);
    }
  };

  const fetchStaffList = async () => {
    if (!canManageAttendance) return;
    try {
      const res = await fetch("/api/staff");
      if (res.ok) {
        const data = await res.json();
        const filtered = data.filter((stf: any) => tracksAttendance(stf.role));
        setStaffList(filtered);
        if (filtered.length > 0) {
          if (hasRole(session?.user?.role, ["Owner"])) {
            setFormStaffId(filtered[0].staff_id);
          } else {
            setFormStaffId(session?.user?.staff_id || filtered[0].staff_id);
          }
        }
      }
    } catch (err) {
      console.error("Failed to fetch staff list for attendance selection:", err);
    }
  };

  useEffect(() => {
    fetchAttendanceData();
    fetchStaffList();

    const todayStr = new Date().toISOString().split("T")[0];
    setFormDate(todayStr);
    setFormStaffId(hasRole(session?.user?.role, ["Owner"]) ? "" : (session?.user?.staff_id || ""));

    const now = new Date();
    const pad = (n: number) => (n < 10 ? "0" + n : n);
    setFormClockIn(`${pad(now.getHours())}:${pad(now.getMinutes())}`);
  }, [userRole]);

  const isAbsent = formStatus === "absent";

  const handleSubmitAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSuccessMsg("");

    const targetStaffId = canManageAttendance ? formStaffId : session?.user?.staff_id;
    const validation = validateData(recordAttendanceSchema, {
      staff_id: targetStaffId,
      date: formDate,
      status: formStatus,
      clock_in: isAbsent ? undefined : formClockIn,
      clock_out: isAbsent ? undefined : formClockOut,
    });

    if (!validation.success) {
      setFieldErrors(validation.errors);
      setFormError(validation.message);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const dateParts = formDate.split("-");
      const year = parseInt(dateParts[0]);
      const month = parseInt(dateParts[1]) - 1;
      const day = parseInt(dateParts[2]);

      let clockInISO: string | null = null;
      let clockOutISO: string | null = null;

      if (!isAbsent) {
        const clockInDate = new Date(year, month, day);
        if (formClockIn) {
          const [hours, minutes] = formClockIn.split(":");
          clockInDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        }
        clockInISO = clockInDate.toISOString();

        if (formClockOut) {
          const clockOutDate = new Date(year, month, day);
          const [hours, minutes] = formClockOut.split(":");
          clockOutDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);
          clockOutISO = clockOutDate.toISOString();
        }
      }

      const res = await fetch("/api/staff/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          staff_id: targetStaffId,
          date: formDate,
          status: formStatus,
          clock_in: clockInISO,
          clock_out: clockOutISO,
        }),
      });

      if (res.ok) {
        setSuccessMsg("Attendance log updated successfully!");
        setFormClockOut("");
        setFieldErrors({});
        fetchAttendanceData();
      } else {
        const data = await res.json();
        setFormError(data.error || "Failed to submit attendance log.");
      }
    } catch (err) {
      setFormError("Network error when saving attendance log.");
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Clock-Out inline edit handler ───
  const handleStartClockOutEdit = (log: Attendance) => {
    setEditingAttId(log.att_id);
    // Default to current time
    const now = new Date();
    const pad = (n: number) => (n < 10 ? "0" + n : n);
    setEditClockOutTime(`${pad(now.getHours())}:${pad(now.getMinutes())}`);
    setEditError("");
    setError("");
    setSuccessMsg("");
  };

  const handleCancelClockOutEdit = () => {
    setEditingAttId(null);
    setEditClockOutTime("");
    setEditError("");
  };

  const handleSaveClockOut = async (log: Attendance) => {
    const validation = validateData(clockOutEditSchema, { clock_out: editClockOutTime });
    if (!validation.success) {
      setEditError(validation.message);
      return;
    }
    setEditError("");
    setEditSubmitting(true);
    setError("");
    setSuccessMsg("");

    try {
      // Build clock_out date from the log's date + the time entered
      const logDate = new Date(log.date);
      const [hours, minutes] = editClockOutTime.split(":");
      const clockOutDate = new Date(
        logDate.getFullYear(),
        logDate.getMonth(),
        logDate.getDate(),
        parseInt(hours),
        parseInt(minutes),
        0,
        0
      );

      const res = await fetch("/api/staff/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          staff_id: log.staff_id,
          date: log.date,
          clock_out: clockOutDate.toISOString(),
        }),
      });

      if (res.ok) {
        setSuccessMsg(
          `Clock-out recorded for ${log.staff.first_name} ${log.staff.last_name} at ${editClockOutTime}.`
        );
        setEditingAttId(null);
        setEditClockOutTime("");
        fetchAttendanceData();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to save clock-out time.");
      }
    } catch (err) {
      setError("Network error saving clock-out time.");
    } finally {
      setEditSubmitting(false);
    }
  };

  const filteredLogs = logs.filter((log) => {
    const staffName =
      `${log.staff.first_name} ${log.staff.last_name} ${log.staff_id}`.toLowerCase();
    return staffName.includes(searchQuery.toLowerCase());
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Title Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <UserCheck className="h-6 w-6 text-blue-600" />
          Attendance Recording Desk
        </h2>
        <p className="text-slate-500 dark:text-slate-400">
          {canManageAttendance
            ? "Track shift logs, manage clock-in / clock-out times, and adjust manual attendance entries."
            : "Record shift attendance details directly to your employee log files."}
        </p>
      </div>

      {/* Message alerts */}
      {successMsg && (
        <div className="flex items-center gap-3 p-4 rounded-xl border border-emerald-100 dark:border-emerald-950 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 text-sm">
          <CheckCircle className="h-5 w-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl border border-rose-100 dark:border-rose-950 bg-rose-50/50 dark:bg-rose-950/10 text-rose-700 dark:text-rose-400 text-sm">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Two Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance Submission Form */}
        <div className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 lg:col-span-1">
          <h3 className="font-bold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
            <Clock className="h-5 w-5 text-blue-500" />
            Log Attendance Entry
          </h3>

          <form onSubmit={handleSubmitAttendance} noValidate className="space-y-4">
            {formError && (
              <div className="flex items-center gap-2 p-3 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 text-xs border border-rose-100 dark:border-rose-950 rounded-lg">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Select Staff Member (Visible only to authorized roles) */}
            {canManageAttendance ? (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-500">
                  Employee *
                </label>
                <select
                  value={formStaffId}
                  onChange={(e) => {
                    setFormStaffId(e.target.value);
                    if (fieldErrors.staff_id) setFieldErrors(prev => ({ ...prev, staff_id: undefined }));
                  }}
                  className={`w-full px-3 py-2 border rounded-xl bg-slate-50 dark:bg-slate-900/50 focus:outline-none text-xs ${
                    fieldErrors.staff_id ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <option value="">Select staff member...</option>
                  {staffList.map((stf) => (
                    <option key={stf.staff_id} value={stf.staff_id}>
                      {stf.first_name} {stf.last_name} ({stf.role})
                    </option>
                  ))}
                </select>
                <FormFieldError error={fieldErrors.staff_id} />
              </div>
            ) : (
              <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-900 text-xs">
                <p className="text-slate-500 font-medium">
                  Logging attendance for:
                </p>
                <p className="font-bold text-slate-850 dark:text-slate-200 mt-1">
                  {session?.user?.name} ({session?.user?.role})
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-500">
                  Date *
                </label>
                <input
                  type="date"
                  value={formDate}
                  onChange={(e) => {
                    setFormDate(e.target.value);
                    if (fieldErrors.date) setFieldErrors(prev => ({ ...prev, date: undefined }));
                  }}
                  className={`w-full px-3 py-2 border rounded-xl bg-slate-50 dark:bg-slate-900/50 focus:outline-none text-xs ${
                    fieldErrors.date ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                  }`}
                />
                <FormFieldError error={fieldErrors.date} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-500">
                  Status
                </label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/50 focus:outline-none text-xs"
                >
                  <option value="present">Present</option>
                  <option value="late">Late</option>
                  <option value="absent">Absent</option>
                </select>
              </div>
            </div>

            {isAbsent ? (
              <div className="p-3 bg-rose-50/50 dark:bg-rose-950/10 border border-rose-100 dark:border-rose-950 rounded-xl text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Clock-in / clock-out times are not required for absent entries.</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">
                    Clock-In Time *
                  </label>
                  <input
                    type="time"
                    value={formClockIn}
                    onChange={(e) => {
                      setFormClockIn(e.target.value);
                      if (fieldErrors.clock_in) setFieldErrors(prev => ({ ...prev, clock_in: undefined }));
                    }}
                    className={`w-full px-3 py-2 border rounded-xl bg-slate-50 dark:bg-slate-900/50 focus:outline-none text-xs ${
                      fieldErrors.clock_in ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                  <FormFieldError error={fieldErrors.clock_in} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">
                    Clock-Out (Optional)
                  </label>
                  <input
                    type="time"
                    value={formClockOut}
                    onChange={(e) => {
                      setFormClockOut(e.target.value);
                      if (fieldErrors.clock_out) setFieldErrors(prev => ({ ...prev, clock_out: undefined }));
                    }}
                    className={`w-full px-3 py-2 border rounded-xl bg-slate-50 dark:bg-slate-900/50 focus:outline-none text-xs ${
                      fieldErrors.clock_out ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                  <FormFieldError error={fieldErrors.clock_out} />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all mt-4 disabled:opacity-50"
            >
              {submitting ? "Saving record..." : "Submit Attendance"}
            </button>
          </form>
        </div>

        {/* Attendance List Logs Table (Visible only to authorized roles) */}
        {canManageAttendance ? (
          <div className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 lg:col-span-2 flex flex-col">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
              <h3 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-blue-500" />
                Employee Attendance Log Sheet
              </h3>

              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter by name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/50 focus:outline-none text-xs"
                />
              </div>
            </div>

            {loading ? (
              <div className="flex flex-1 h-[20vh] items-center justify-center gap-2">
                <RefreshCw className="h-5 w-5 animate-spin text-blue-600" />
                <span className="text-xs text-slate-500">
                  Querying records...
                </span>
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="text-center py-12 flex-1">
                <User className="mx-auto h-10 w-10 text-slate-350 dark:text-slate-800 mb-2" />
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  No attendance logs found.
                </p>
              </div>
            ) : (
              <div className="flex-1 min-h-0">
                {/* Desktop View: Table Layout */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-900 bg-slate-50/50 dark:bg-slate-900/50 font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <th className="px-4 py-3">Employee</th>
                        <th className="px-4 py-3">Dept & Role</th>
                        <th className="px-4 py-3">Shift Date</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Clock-In</th>
                        <th className="px-4 py-3">Clock-Out</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-slate-700 dark:text-slate-300">
                      {filteredLogs.map((log) => (
                        <tr
                          key={log.att_id}
                          className={`hover:bg-slate-50/50 dark:hover:bg-slate-900/10 ${
                            editingAttId === log.att_id
                              ? "bg-amber-50/30 dark:bg-amber-950/5"
                              : ""
                          }`}
                        >
                          <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-105">
                            {log.staff.first_name} {log.staff.last_name}
                            <p className="text-[10px] text-slate-400">
                              ID: {log.staff_id}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            {log.staff.department}
                            <p className="text-[10px] text-slate-450">
                              {log.staff.role}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            {new Date(log.date).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                                log.status === "present"
                                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400"
                                  : log.status === "late"
                                  ? "bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400"
                                  : "bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400"
                              }`}
                            >
                              {log.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-semibold">
                            {log.status === "absent"
                              ? <span className="text-slate-400">00:00</span>
                              : new Date(log.clock_in).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                          </td>
                          <td className="px-4 py-3">
                            {log.status === "absent" ? (
                              <span className="font-semibold text-slate-400">00:00</span>
                            ) : editingAttId === log.att_id ? (
                              <div className="space-y-1">
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="time"
                                    value={editClockOutTime}
                                    onChange={(e) => {
                                      setEditClockOutTime(e.target.value);
                                      if (editError) setEditError("");
                                    }}
                                    className={`px-2 py-1 border rounded-lg bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 text-xs w-24 ${
                                      editError ? "border-rose-500 ring-1 ring-rose-500/25" : "border-blue-300 dark:border-blue-800"
                                    }`}
                                    autoFocus
                                  />
                                  <button
                                    onClick={() => handleSaveClockOut(log)}
                                    disabled={editSubmitting || !editClockOutTime}
                                    className="p-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg disabled:opacity-40 transition-colors"
                                    title="Save clock-out"
                                  >
                                    <CheckCircle className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    onClick={handleCancelClockOutEdit}
                                    className="p-1 bg-slate-200 dark:bg-slate-800 hover:bg-slate-350 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-400 rounded-lg transition-colors"
                                    title="Cancel"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <FormFieldError error={editError} />
                              </div>
                            ) : (
                              <span className="font-semibold">
                                {log.clock_out
                                  ? new Date(log.clock_out).toLocaleTimeString(
                                      [],
                                      { hour: "2-digit", minute: "2-digit" }
                                    )
                                  : "—"}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {log.status === "absent" ? (
                              <span className="text-[10px] text-slate-400 italic">N/A</span>
                            ) : (
                              <>
                                {!log.clock_out && editingAttId !== log.att_id && (
                                  <button
                                    onClick={() => handleStartClockOutEdit(log)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 rounded-lg text-[10px] font-semibold hover:bg-amber-100 dark:hover:bg-amber-950/40 transition-colors"
                                  >
                                    <LogOut className="h-3 w-3" />
                                    Clock Out
                                  </button>
                                )}
                                {log.clock_out && editingAttId !== log.att_id && (
                                  <button
                                    onClick={() => handleStartClockOutEdit(log)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 rounded-lg text-[10px] font-medium hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
                                  >
                                    Edit
                                  </button>
                                )}
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile View: Card-based Layout */}
                <div className="md:hidden space-y-3">
                  {filteredLogs.map((log) => (
                    <div
                      key={log.att_id}
                      className={`p-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3 relative ${
                        editingAttId === log.att_id
                          ? "bg-amber-50/20 dark:bg-amber-950/5 ring-1 ring-amber-300 dark:ring-amber-900"
                          : ""
                      }`}
                    >
                      {/* Top row: Employee Name and Status */}
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-semibold text-slate-800 dark:text-slate-100 text-sm">
                            {log.staff.first_name} {log.staff.last_name}
                          </h4>
                          <p className="text-[10px] text-slate-450 mt-0.5">
                            ID: {log.staff_id} • {log.staff.role} ({log.staff.department})
                          </p>
                        </div>
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                            log.status === "present"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400"
                              : log.status === "late"
                              ? "bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400"
                              : "bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400"
                          }`}
                        >
                          {log.status}
                        </span>
                      </div>

                      {/* Middle row: Shift details */}
                      <div className="grid grid-cols-3 gap-2 text-[10px] border-t border-b border-slate-100 dark:border-slate-800/60 py-2">
                        <div>
                          <span className="text-slate-400 block font-medium">Shift Date</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {new Date(log.date).toLocaleDateString()}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-medium">Clock-In</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {log.status === "absent"
                              ? "00:00"
                              : new Date(log.clock_in).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-medium">Clock-Out</span>
                          {editingAttId === log.att_id ? (
                            <div className="flex items-center gap-1 mt-0.5">
                              <input
                                type="time"
                                value={editClockOutTime}
                                onChange={(e) => setEditClockOutTime(e.target.value)}
                                className="px-1.5 py-0.5 border border-blue-300 dark:border-blue-800 rounded-md bg-white dark:bg-slate-900 text-[10px] w-20"
                                autoFocus
                              />
                            </div>
                          ) : (
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                              {log.status === "absent"
                                ? "00:00"
                                : log.clock_out
                                ? new Date(log.clock_out).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                : "—"}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Bottom row: actions */}
                      <div className="flex justify-end items-center gap-2 pt-1">
                        {log.status === "absent" ? (
                          <span className="text-[10px] text-slate-450 italic">N/A</span>
                        ) : editingAttId === log.att_id ? (
                          <>
                            <button
                              onClick={() => handleSaveClockOut(log)}
                              disabled={editSubmitting || !editClockOutTime}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-semibold disabled:opacity-40 transition-colors flex items-center gap-1"
                            >
                              <CheckCircle className="h-3 w-3" />
                              Save
                            </button>
                            <button
                              onClick={handleCancelClockOutEdit}
                              className="px-2.5 py-1 bg-slate-200 dark:bg-slate-800 hover:bg-slate-305 text-slate-700 dark:text-slate-300 rounded-lg text-[10px] transition-colors flex items-center gap-1"
                            >
                              <X className="h-3 w-3" />
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            {!log.clock_out && (
                              <button
                                onClick={() => handleStartClockOutEdit(log)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 rounded-lg text-[10px] font-semibold hover:bg-amber-100 dark:hover:bg-amber-950/40 transition-colors"
                              >
                                <LogOut className="h-3 w-3" />
                                Clock Out
                              </button>
                            )}
                            {log.clock_out && (
                              <button
                                onClick={() => handleStartClockOutEdit(log)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 dark:border-slate-800 text-slate-550 dark:text-slate-400 rounded-lg text-[10px] font-medium hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
                              >
                                Edit
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-950 dark:to-slate-900/40 rounded-2xl border border-blue-100 dark:border-slate-800 p-6 lg:col-span-2 text-slate-600 dark:text-slate-350 text-sm">
            <h3 className="font-bold text-slate-850 dark:text-slate-100 flex items-center gap-2 mb-3">
              <Clock className="h-5 w-5 text-indigo-500" />
              Automated Work Shift System
            </h3>
            <p className="mb-3 leading-relaxed">
              Your attendance records are logged automatically each time you
              access the Grand HMS portal.
            </p>
            <p className="leading-relaxed">
              If you need to adjust clock logs, verify missed shifts, or correct
              times, use the manual log form on this page to register details.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
