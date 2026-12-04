"use client";

import { canManageStaff, hasRole, roleLabel, STAFF_ROLES } from "@/lib/roles";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { createStaffSchema, validateData } from "@/lib/validations";
import { FormFieldError } from "@/components/ui/form-error";
import {
  Users,
  Plus,
  Search,
  CheckCircle,
  XCircle,
  RefreshCw,
  AlertTriangle,
  Mail,
  Phone,
  Calendar,
  Briefcase,
  DollarSign,
  UserPlus,
  Clock,
  History
} from "lucide-react";

interface Staff {
  staff_id: string;
  username: string;
  role: string;
  first_name: string;
  last_name: string;
  hire_date: string;
  department: string;
  contact_number: string;
  email: string;
  salary: number;
  is_active: boolean;
}

export default function StaffManagement() {
  const { data: session } = useSession();
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRole, setSelectedRole] = useState("all");

  // Form Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Form Fields
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [department, setDepartment] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [email, setEmail] = useState("");
  const [salary, setSalary] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  // Attendance History Modal State
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyStaff, setHistoryStaff] = useState<Staff | null>(null);
  const [historyLogs, setHistoryLogs] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const handleViewHistory = async (staff: Staff) => {
    setHistoryStaff(staff);
    setShowHistoryModal(true);
    setHistoryLoading(true);
    setHistoryError("");
    setHistoryLogs([]);
    try {
      const res = await fetch(`/api/staff/attendance?staff_id=${staff.staff_id}&limit=30`);
      if (res.ok) {
        const logs = await res.json();
        setHistoryLogs(logs);
      } else {
        setHistoryError("Failed to fetch attendance history.");
      }
    } catch (err) {
      setHistoryError("Network error when loading history logs.");
    } finally {
      setHistoryLoading(false);
    }
  };

  const fetchStaff = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/staff");
      if (res.ok) {
        const data = await res.json();
        setStaffList(data);
      } else {
        setError("Failed to fetch staff list.");
      }
    } catch (err) {
      setError("Network error when loading staff directory.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  // Determine allowed roles for creation
  const currentUserRole = session?.user?.role || "";
  const allowedRoles = STAFF_ROLES
    .filter((role) => canManageStaff(currentUserRole, role))
    .map((role) => ({ value: role, label: roleLabel(role) }));

  // Automatically pre-select first allowed role
  useEffect(() => {
    if (allowedRoles.length > 0) {
      setRole(allowedRoles[0].value);
    }
  }, [currentUserRole]);

  const handleToggleActive = async (staffId: string, currentStatus: boolean) => {
    setError("");
    setSuccessMsg("");

    if (staffId === session?.user?.staff_id) {
      setError("You cannot deactivate your own account.");
      return;
    }

    try {
      const res = await fetch(`/api/staff/${staffId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !currentStatus }),
      });

      if (res.ok) {
        setSuccessMsg(`Account status updated successfully!`);
        fetchStaff();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to update staff status.");
      }
    } catch (err) {
      setError("Network error updating staff account status.");
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    const validation = validateData(createStaffSchema, {
      username,
      password,
      role,
      first_name: firstName,
      last_name: lastName,
      department,
      contact_number: contactNumber,
      email,
      salary,
    });

    if (!validation.success) {
      setFieldErrors(validation.errors);
      setFormError(validation.message);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: validation.data.username,
          password: validation.data.password,
          role: validation.data.role,
          first_name: validation.data.first_name,
          last_name: validation.data.last_name,
          department: validation.data.department,
          contact_number: validation.data.contact_number,
          email: validation.data.email,
          salary: validation.data.salary,
        }),
      });

      if (res.ok) {
        setSuccessMsg(`New staff member "${firstName} ${lastName}" created successfully!`);
        setShowAddModal(false);
        // Reset form
        setUsername("");
        setPassword("");
        setFirstName("");
        setLastName("");
        setDepartment("");
        setContactNumber("");
        setEmail("");
        setSalary("");
        setFieldErrors({});
        fetchStaff();
      } else {
        const data = await res.json();
        setFormError(data.error || "Failed to create staff member.");
      }
    } catch (err) {
      setFormError("Network error when saving staff member.");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredStaff = staffList.filter((staff) => {
    const nameStr = `${staff.first_name} ${staff.last_name} ${staff.username}`.toLowerCase();
    const matchesSearch = nameStr.includes(searchQuery.toLowerCase());
    const matchesRole = selectedRole === "all" || staff.role === selectedRole;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Title & Action Headers */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Users className="h-6 w-6 text-blue-600" />
            Staff Directory & Administration
          </h2>
          <p className="text-slate-500 dark:text-slate-400">
            View profiles, toggle status accounts, and register new hotel employees.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-sm transition-all"
        >
          <UserPlus className="h-5 w-5" />
          Add Staff Member
        </button>
      </div>

      {/* Messages */}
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

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row md:items-center gap-4 bg-white dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search staff by name or username..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
          />
        </div>

        <div className="w-full md:w-48">
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
          >
            <option value="all">All Roles</option>
            <option value="SystemAdmin">System Administrator</option>
            <option value="Owner">Owner</option>
            <option value="Manager">Manager</option>
            <option value="Receptionist">Receptionist</option>
            <option value="Cooker">Cooker</option>
            <option value="Cleaner">Cleaner</option>
          </select>
        </div>
      </div>

      {/* Staff Tabular Grid */}
      <div className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex h-[30vh] items-center justify-center gap-2">
            <RefreshCw className="h-6 w-6 animate-spin text-blue-600" />
            <p className="text-sm font-medium text-slate-500">Querying staff accounts...</p>
          </div>
        ) : filteredStaff.length === 0 ? (
          <div className="text-center py-12">
            <Users className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-800 mb-3" />
            <p className="text-slate-500 dark:text-slate-400 font-medium">No staff members found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="px-6 py-4">Name / ID</th>
                  <th className="px-6 py-4">Role & Dept</th>
                  <th className="px-6 py-4">Contact</th>
                  <th className="px-6 py-4">Salary</th>
                  <th className="px-6 py-4">Hire Date</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filteredStaff.map((staff) => (
                  <tr key={staff.staff_id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          {staff.first_name} {staff.last_name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          @{staff.username} • {staff.staff_id}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                          hasRole(staff.role, ["Owner", "Manager"])
                            ? "bg-purple-50 text-purple-700 dark:bg-purple-950/20 dark:text-purple-400 border border-purple-200 dark:border-purple-900"
                            : "bg-blue-50 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400 border border-blue-200 dark:border-blue-900"
                        }`}>
                          {roleLabel(staff.role)}
                        </span>
                        <p className="text-xs text-slate-500 mt-1">{staff.department}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1 text-xs">
                        <p className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          {staff.email}
                        </p>
                        <p className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {staff.contact_number}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-700 dark:text-slate-300">
                      Rs. {staff.salary.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
                      {new Date(staff.hire_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                        staff.is_active
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400"
                          : "bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400"
                      }`}>
                        {staff.is_active ? (
                          <>
                            <CheckCircle className="h-3 w-3" /> Active
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3 w-3" /> Suspended
                          </>
                        )}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end items-center gap-2">
                        <button
                          onClick={() => handleViewHistory(staff)}
                          className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all"
                          title="View Attendance History"
                        >
                          <History className="h-3.5 w-3.5" />
                          History
                        </button>
                        {staff.staff_id === session?.user?.staff_id ? (
                          <span className="text-xs text-slate-400 italic">Current User</span>
                        ) : !canManageStaff(currentUserRole, staff.role) ? (
                          <span className="text-xs text-slate-400 italic">Locked</span>
                        ) : (
                          <button
                            onClick={() => handleToggleActive(staff.staff_id, staff.is_active)}
                            className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all ${
                              staff.is_active
                                ? "border-rose-200 dark:border-rose-950 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 dark:text-rose-400"
                                : "border-emerald-200 dark:border-emerald-950 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400"
                            }`}
                          >
                            {staff.is_active ? "Suspend" : "Activate"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Staff Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
              <h3 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-blue-600" />
                Register Staff Member
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-bold"
              >
                ✖
              </button>
            </div>

            <form onSubmit={handleCreateStaff} noValidate className="p-6 space-y-4">
              {formError && (
                <div className="flex items-center gap-2 p-3 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 text-xs border border-rose-100 dark:border-rose-950 rounded-lg">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Grid 2-col */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">First Name *</label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      if (fieldErrors.first_name) setFieldErrors(prev => ({ ...prev, first_name: undefined }));
                    }}
                    placeholder="e.g. John"
                    className={`w-full px-3 py-2 border rounded-xl bg-slate-50 dark:bg-slate-900/50 focus:outline-none text-xs ${
                      fieldErrors.first_name ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                  <FormFieldError error={fieldErrors.first_name} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Last Name *</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => {
                      setLastName(e.target.value);
                      if (fieldErrors.last_name) setFieldErrors(prev => ({ ...prev, last_name: undefined }));
                    }}
                    placeholder="e.g. Doe"
                    className={`w-full px-3 py-2 border rounded-xl bg-slate-50 dark:bg-slate-900/50 focus:outline-none text-xs ${
                      fieldErrors.last_name ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                  <FormFieldError error={fieldErrors.last_name} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Username *</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (fieldErrors.username) setFieldErrors(prev => ({ ...prev, username: undefined }));
                    }}
                    placeholder="Username for login"
                    className={`w-full px-3 py-2 border rounded-xl bg-slate-50 dark:bg-slate-900/50 focus:outline-none text-xs ${
                      fieldErrors.username ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                  <FormFieldError error={fieldErrors.username} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Password *</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors(prev => ({ ...prev, password: undefined }));
                    }}
                    placeholder="Password for login"
                    className={`w-full px-3 py-2 border rounded-xl bg-slate-50 dark:bg-slate-900/50 focus:outline-none text-xs ${
                      fieldErrors.password ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                  <FormFieldError error={fieldErrors.password} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Role *</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/50 focus:outline-none text-xs"
                  >
                    {allowedRoles.map((roleOpt) => (
                      <option key={roleOpt.value} value={roleOpt.value}>
                        {roleOpt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Department *</label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => {
                      setDepartment(e.target.value);
                      if (fieldErrors.department) setFieldErrors(prev => ({ ...prev, department: undefined }));
                    }}
                    placeholder="e.g. Management, Kitchen"
                    className={`w-full px-3 py-2 border rounded-xl bg-slate-50 dark:bg-slate-900/50 focus:outline-none text-xs ${
                      fieldErrors.department ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                  <FormFieldError error={fieldErrors.department} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Email Address *</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors(prev => ({ ...prev, email: undefined }));
                    }}
                    placeholder="e.g. john@hotel.com"
                    className={`w-full px-3 py-2 border rounded-xl bg-slate-50 dark:bg-slate-900/50 focus:outline-none text-xs ${
                      fieldErrors.email ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                  <FormFieldError error={fieldErrors.email} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500">Contact Number *</label>
                  <input
                    type="text"
                    value={contactNumber}
                    onChange={(e) => {
                      setContactNumber(e.target.value);
                      if (fieldErrors.contact_number) setFieldErrors(prev => ({ ...prev, contact_number: undefined }));
                    }}
                    placeholder="Contact digits"
                    className={`w-full px-3 py-2 border rounded-xl bg-slate-50 dark:bg-slate-900/50 focus:outline-none text-xs ${
                      fieldErrors.contact_number ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                  <FormFieldError error={fieldErrors.contact_number} />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-500">Salary (Monthly Rs.) *</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-semibold">Rs.</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={salary}
                    onChange={(e) => {
                      setSalary(e.target.value);
                      if (fieldErrors.salary) setFieldErrors(prev => ({ ...prev, salary: undefined }));
                    }}
                    placeholder="3500.00"
                    className={`w-full pl-9 pr-3 py-2 border rounded-xl bg-slate-50 dark:bg-slate-900/50 focus:outline-none text-xs ${
                      fieldErrors.salary ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                </div>
                <FormFieldError error={fieldErrors.salary} />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-900 mt-6">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-600 dark:text-slate-400 font-semibold text-xs hover:bg-slate-50 dark:hover:bg-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-xs transition-all disabled:opacity-50"
                >
                  {submitting ? "Registering..." : "Register Staff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Attendance History Modal */}
      {showHistoryModal && historyStaff && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-blue-500/10 text-blue-600 rounded-lg">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-200">
                    Attendance History
                  </h3>
                  <p className="text-[11px] text-slate-400 font-medium">
                    Last 30 days for {historyStaff.first_name} {historyStaff.last_name} ({historyStaff.staff_id})
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setShowHistoryModal(false); setHistoryStaff(null); }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-bold transition-colors"
              >
                ✖
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
              {historyLoading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2">
                  <RefreshCw className="h-6 w-6 animate-spin text-blue-600" />
                  <p className="text-xs text-slate-400 font-medium">Retrieving attendance logs...</p>
                </div>
              ) : historyError ? (
                <div className="flex items-center gap-2 p-4 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 text-xs border border-rose-100 dark:border-rose-950 rounded-xl">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{historyError}</span>
                </div>
              ) : historyLogs.length === 0 ? (
                <div className="text-center py-10 text-slate-400 italic text-xs border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/20">
                  No attendance records logged for this employee in the last 30 days.
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Summary Metric Cards */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-3 rounded-xl text-center">
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Present</p>
                      <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                        {historyLogs.filter(l => l.status === "present").length}
                      </p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-3 rounded-xl text-center">
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Late</p>
                      <p className="text-lg font-bold text-amber-500 mt-0.5">
                        {historyLogs.filter(l => l.status === "late").length}
                      </p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-3 rounded-xl text-center">
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Absent</p>
                      <p className="text-lg font-bold text-rose-500 mt-0.5">
                        {historyLogs.filter(l => l.status === "absent").length}
                      </p>
                    </div>
                  </div>

                  {/* Logs Table */}
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
                    <div className="max-h-60 overflow-y-auto">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-50 dark:bg-slate-900 text-[10px] uppercase font-bold text-slate-500 tracking-wider sticky top-0 z-10 border-b border-slate-200 dark:border-slate-800">
                          <tr>
                            <th className="px-4 py-2.5">Date</th>
                            <th className="px-4 py-2.5">Clock In</th>
                            <th className="px-4 py-2.5">Clock Out</th>
                            <th className="px-4 py-2.5">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-xs">
                          {historyLogs.map((log) => (
                            <tr key={log.att_id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                              <td className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300">
                                {new Date(log.date).toLocaleDateString([], {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric"
                                })}
                              </td>
                              <td className="px-4 py-3 font-mono">
                                {log.status === "absent" ? (
                                  <span className="text-slate-450">00:00</span>
                                ) : (
                                  new Date(log.clock_in).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit"
                                  })
                                )}
                              </td>
                              <td className="px-4 py-3 font-mono">
                                {log.status === "absent" ? (
                                  <span className="text-slate-450">00:00</span>
                                ) : log.clock_out ? (
                                  new Date(log.clock_out).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit"
                                  })
                                ) : (
                                  <span className="text-amber-500 font-sans font-semibold">Active</span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <span className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                                  log.status === "present"
                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900"
                                    : log.status === "late"
                                    ? "bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400 border-amber-200 dark:border-amber-900"
                                    : "bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-450 border-rose-200 dark:border-rose-900"
                                }`}>
                                  {log.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => { setShowHistoryModal(false); setHistoryStaff(null); }}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 rounded-xl text-slate-700 dark:text-slate-300 font-bold text-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
