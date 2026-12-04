"use client";

import { hasRole, roleLabel } from "@/lib/roles";

import { useEffect, useState, useRef } from "react";
import { 
  Clipboard, 
  Plus, 
  Send, 
  Search, 
  User, 
  Calendar, 
  AlertCircle, 
  CheckCircle,
  RefreshCw,
  Lock,
  MessageSquare,
  MessageSquareCode,
  Radio,
  Flame,
  UtensilsCrossed,
  Sparkles,
  BedDouble,
  Shield,
  Users,
  Check,
  Filter
} from "lucide-react";
import { noticeSchema, staffMessageSchema, validateData } from "@/lib/validations";
import { FormFieldError } from "@/components/ui/form-error";

interface Creator {
  first_name: string;
  last_name: string;
  role: string;
}

interface Notice {
  notice_id: string;
  title: string;
  body: string;
  created_at: string;
  creator: Creator;
}

interface StaffMember {
  staff_id: string;
  first_name: string;
  last_name: string;
  role: string;
  department: string;
}

interface StaffMessage {
  message_id: string;
  sender_id: string;
  recipient_id: string | null;
  department: string | null;
  content: string;
  is_urgent: boolean;
  created_at: string;
  sender: StaffMember;
  recipient?: StaffMember | null;
}

export default function NoticeBoard() {
  // Navigation tabs: 'bulletin' (official announcements) vs 'comms' (staff internal messages)
  const [activeTab, setActiveTab] = useState<"bulletin" | "comms">("comms");

  // Notices state
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loadingNotices, setLoadingNotices] = useState(true);

  // Messages state
  const [messages, setMessages] = useState<StaffMessage[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(true);

  // Session & user
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [userStaffId, setUserStaffId] = useState<string | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [commsFilter, setCommsFilter] = useState<string>("ALL"); // 'ALL', 'URGENT', 'KITCHEN', 'HOUSEKEEPING', 'FRONT_DESK', 'MANAGEMENT', 'DIRECT'

  // Feedback states
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Publish Notice form states (Managers/Owners)
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeBody, setNoticeBody] = useState("");
  const [publishingNotice, setPublishingNotice] = useState(false);
  const [noticeErrors, setNoticeErrors] = useState<Record<string, string | undefined>>({});

  // Post Staff Message form states (All Staff)
  const [msgContent, setMsgContent] = useState("");
  const [msgTargetType, setMsgTargetType] = useState<"DEPT" | "DIRECT">("DEPT");
  const [msgDepartment, setMsgDepartment] = useState("ALL");
  const [msgRecipientId, setMsgRecipientId] = useState("");
  const [msgIsUrgent, setMsgIsUrgent] = useState(false);
  const [sendingMsg, setSendingMsg] = useState(false);
  const [msgErrors, setMsgErrors] = useState<Record<string, string | undefined>>({});

  // Auto-refresh interval ref
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    fetchSession();
    fetchNotices();
    fetchMessages();

    // Auto-poll messages every 6 seconds for live team updates
    pollingRef.current = setInterval(() => {
      fetchMessages(false);
    }, 6000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  const fetchSession = async () => {
    try {
      const res = await fetch("/api/auth/session");
      if (res.ok) {
        const session = await res.json();
        if (session?.user) {
          setUserRole(session.user.role);
          setUserName(session.user.name);
          setUserStaffId(session.user.staff_id);
        }
      }
    } catch (err) {
      console.error("Failed to fetch session client-side:", err);
    }
  };

  const fetchNotices = async () => {
    try {
      const res = await fetch("/api/notices");
      if (res.ok) {
        const data = await res.json();
        setNotices(data);
      } else {
        setError("Failed to fetch bulletin notices.");
      }
    } catch (err) {
      console.error("Network error when loading notice bulletin:", err);
    } finally {
      setLoadingNotices(false);
    }
  };

  const fetchMessages = async (showLoading = true) => {
    if (showLoading) setLoadingMessages(true);
    try {
      const res = await fetch("/api/messages");
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
        if (data.staffList) setStaffList(data.staffList);
      }
    } catch (err) {
      console.error("Failed to fetch internal messages:", err);
    } finally {
      if (showLoading) setLoadingMessages(false);
    }
  };

  const handlePublishNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const validation = validateData(noticeSchema, { title: noticeTitle, body: noticeBody });
    if (!validation.success) {
      setNoticeErrors(validation.errors);
      setError(validation.message);
      return;
    }

    setNoticeErrors({});
    setPublishingNotice(true);

    try {
      const res = await fetch("/api/notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: validation.data.title, body: validation.data.body }),
      });

      if (res.ok) {
        setSuccess(`Official notice "${noticeTitle}" published successfully!`);
        setNoticeTitle("");
        setNoticeBody("");
        setNoticeErrors({});
        fetchNotices();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to publish notice.");
      }
    } catch (err) {
      setError("Network error publishing notice.");
    } finally {
      setPublishingNotice(false);
    }
  };

  const handleSendStaffMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const validation = validateData(staffMessageSchema, {
      content: msgContent,
      targetType: msgTargetType,
      department: msgTargetType === "DEPT" ? msgDepartment : undefined,
      recipient_id: msgTargetType === "DIRECT" ? msgRecipientId : undefined,
      is_urgent: msgIsUrgent,
    });

    if (!validation.success) {
      setMsgErrors(validation.errors);
      setError(validation.message);
      return;
    }

    setMsgErrors({});
    setSendingMsg(true);

    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: validation.data.content,
          department: validation.data.targetType === "DEPT" ? validation.data.department : null,
          recipient_id: validation.data.targetType === "DIRECT" ? validation.data.recipient_id : null,
          is_urgent: validation.data.is_urgent,
        }),
      });

      if (res.ok) {
        setSuccess(msgIsUrgent ? "🚨 Urgent alert dispatched to team!" : "Internal message sent successfully!");
        setMsgContent("");
        setMsgIsUrgent(false);
        setMsgErrors({});
        fetchMessages(false);
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("notification-refresh"));
        }
      } else {
        const data = await res.json();
        setError(data.error || "Failed to send message.");
      }
    } catch (err) {
      setError("Network error sending staff message.");
    } finally {
      setSendingMsg(false);
    }
  };

  const isPublisher = hasRole(userRole, ["Owner"]) || userRole === "Manager";

  // Filtered Notices
  const filteredNotices = notices.filter(
    (notice) =>
      notice.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      notice.body.toLowerCase().includes(searchQuery.toLowerCase()) ||
      `${notice.creator.first_name} ${notice.creator.last_name}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
  );

  // Filtered Messages
  const filteredMessages = messages.filter((msg) => {
    const matchesSearch =
      msg.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      `${msg.sender.first_name} ${msg.sender.last_name}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (commsFilter === "URGENT") return msg.is_urgent;
    if (commsFilter === "DIRECT") return Boolean(msg.recipient_id);
    if (commsFilter !== "ALL") return msg.department === commsFilter;

    return true;
  });

  const getRoleBadgeClasses = (role: string) => {
    switch (role) {
      case "SystemAdmin":
      case "Owner":
        return "bg-purple-50 text-purple-700 dark:bg-purple-950/30 dark:text-purple-300 border-purple-200 dark:border-purple-800";
      case "Manager":
        return "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800";
      case "Receptionist":
        return "bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300 border-blue-200 dark:border-blue-800";
      case "Cooker":
        return "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300 border-amber-200 dark:border-amber-800";
      case "Cleaner":
        return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800";
      default:
        return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700";
    }
  };

  const getDepartmentLabel = (dept: string | null, recipient?: StaffMember | null) => {
    if (recipient) {
      return `Direct to ${recipient.first_name} (${recipient.role})`;
    }
    switch (dept) {
      case "KITCHEN":
        return "🍳 Kitchen";
      case "HOUSEKEEPING":
        return "🧹 Housekeeping";
      case "FRONT_DESK":
        return "🛎️ Front Desk";
      case "MANAGEMENT":
        return "👔 Management";
      case "ALL":
      default:
        return "👥 All Staff";
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-2xl text-white shadow-xl border border-indigo-900/40">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-500/20 rounded-xl border border-indigo-500/30">
            <Clipboard className="h-8 w-8 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Notice Bulletin & Team Comms</h2>
            <p className="text-indigo-200/70 text-sm mt-0.5">
              Official hotel announcements and real-time internal staff messaging.
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            fetchNotices();
            fetchMessages();
          }}
          disabled={loadingNotices || loadingMessages}
          className="p-3 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-xl transition-colors disabled:opacity-50 self-start sm:self-center cursor-pointer"
          title="Refresh Feed"
        >
          <RefreshCw className={`h-5 w-5 ${loadingNotices || loadingMessages ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab("comms")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === "comms"
              ? "bg-white dark:bg-slate-950 text-blue-600 dark:text-blue-400 shadow-sm border border-slate-200/60 dark:border-slate-800"
              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          Internal Staff Comms
          <span className="px-1.5 py-0.2 bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 rounded-full text-[10px] font-extrabold">
            {messages.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("bulletin")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === "bulletin"
              ? "bg-white dark:bg-slate-950 text-blue-600 dark:text-blue-400 shadow-sm border border-slate-200/60 dark:border-slate-800"
              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <Radio className="h-4 w-4" />
          Official Announcements
          <span className="px-1.5 py-0.2 bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 rounded-full text-[10px] font-extrabold">
            {notices.length}
          </span>
        </button>
      </div>

      {/* Global Alerts */}
      {error && (
        <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900 p-4 rounded-xl text-rose-700 dark:text-rose-400 text-sm flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900 p-4 rounded-xl text-emerald-700 dark:text-emerald-400 text-sm flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 1: INTERNAL STAFF COMMS (ALL STAFF ROLES) */}
      {/* ======================================================== */}
      {activeTab === "comms" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left Column: Messages Feed */}
          <div className="lg:col-span-2 space-y-4">
            {/* Search & Channel Filters */}
            <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm space-y-3">
              <div className="relative">
                <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search internal messages or staff..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/50 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              {/* Department filter chips */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { key: "ALL", label: "All Comms" },
                    { key: "URGENT", label: "🚨 Urgent", urgent: true },
                    { key: "KITCHEN", label: "🍳 Kitchen" },
                    { key: "HOUSEKEEPING", label: "🧹 Housekeeping" },
                    { key: "FRONT_DESK", label: "🛎️ Front Desk" },
                    { key: "MANAGEMENT", label: "👔 Management" },
                    { key: "DIRECT", label: "👤 Direct" },
                  ].map((chip) => (
                    <button
                      key={chip.key}
                      onClick={() => setCommsFilter(chip.key)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                        commsFilter === chip.key
                          ? chip.urgent
                            ? "bg-rose-600 text-white border-rose-600"
                            : "bg-blue-600 text-white border-blue-600"
                          : "bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900"
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>Auto-clears after 24h</span>
                </div>
              </div>
            </div>

            {/* Messages Stream */}
            {loadingMessages ? (
              <div className="py-20 text-center text-xs text-slate-400">Loading live team comms...</div>
            ) : filteredMessages.length === 0 ? (
              <div className="text-center py-16 text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-2xl space-y-2">
                <MessageSquare className="h-8 w-8 text-slate-300 mx-auto" />
                <p className="font-semibold text-sm">No internal messages in this channel</p>
                <p className="text-xs text-slate-500">Use the dispatch panel to send an internal team update.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredMessages.map((msg) => (
                  <div
                    key={msg.message_id}
                    className={`p-5 rounded-2xl border transition-all space-y-3 bg-white dark:bg-slate-950 shadow-sm ${
                      msg.is_urgent
                        ? "border-rose-300 dark:border-rose-900/60 bg-rose-50/20 dark:bg-rose-950/10"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    {/* Header: Sender info + Channel badge + Timestamp */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {/* Avatar */}
                        <div className="h-7 w-7 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-xs font-bold text-slate-700 dark:text-slate-300">
                          {msg.sender.first_name.charAt(0)}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-xs text-slate-800 dark:text-slate-100">
                              {msg.sender.first_name} {msg.sender.last_name}
                            </span>
                            <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold border ${getRoleBadgeClasses(msg.sender.role)}`}>
                              {roleLabel(msg.sender.role)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {msg.is_urgent && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-900 animate-pulse">
                            🚨 URGENT
                          </span>
                        )}

                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200/60 dark:border-slate-800">
                          {getDepartmentLabel(msg.department, msg.recipient)}
                        </span>

                        <span className="text-[10px] text-slate-400">
                          {new Date(msg.created_at).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </div>

                    {/* Message Body */}
                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap pl-9">
                      {msg.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Dispatch Staff Message Composer */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <Send className="h-4 w-4 text-blue-600" />
                <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                  Send Staff Message
                </h3>
              </div>

              <form onSubmit={handleSendStaffMessage} noValidate className="space-y-3">
                {/* Target Type Toggle */}
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Recipient Target
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setMsgTargetType("DEPT")}
                      className={`py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                        msgTargetType === "DEPT"
                          ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-900"
                          : "bg-slate-50 dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      🏢 Department / Channel
                    </button>
                    <button
                      type="button"
                      onClick={() => setMsgTargetType("DIRECT")}
                      className={`py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                        msgTargetType === "DIRECT"
                          ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-900"
                          : "bg-slate-50 dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      👤 Direct Staff Member
                    </button>
                  </div>
                </div>

                {/* Target Selector */}
                {msgTargetType === "DEPT" ? (
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Target Channel
                    </label>
                    <select
                      value={msgDepartment}
                      onChange={(e) => {
                        setMsgDepartment(e.target.value);
                        if (msgErrors.department) setMsgErrors(prev => ({ ...prev, department: undefined }));
                      }}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl text-xs bg-slate-50 dark:bg-slate-900/50 outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                    >
                      <option value="ALL">👥 All Staff (General Announcement)</option>
                      <option value="KITCHEN">🍳 Kitchen (Cookers & F&B)</option>
                      <option value="HOUSEKEEPING">🧹 Housekeeping (Cleaners & Room Tasks)</option>
                      <option value="FRONT_DESK">🛎️ Front Desk (Receptionists)</option>
                      <option value="MANAGEMENT">👔 Management & Administration</option>
                    </select>
                    <FormFieldError error={msgErrors.department} />
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Choose Staff Member *
                    </label>
                    <select
                      value={msgRecipientId}
                      onChange={(e) => {
                        setMsgRecipientId(e.target.value);
                        if (msgErrors.recipient_id) setMsgErrors(prev => ({ ...prev, recipient_id: undefined }));
                      }}
                      className={`w-full px-3 py-2 border rounded-xl text-xs bg-slate-50 dark:bg-slate-900/50 outline-none focus:ring-2 focus:ring-blue-500 font-semibold ${
                        msgErrors.recipient_id ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      <option value="">Select recipient...</option>
                      {staffList
                        .filter((s) => s.staff_id !== userStaffId)
                        .map((staff) => (
                          <option key={staff.staff_id} value={staff.staff_id}>
                            {staff.first_name} {staff.last_name} ({staff.role} - {staff.department})
                          </option>
                        ))}
                    </select>
                    <FormFieldError error={msgErrors.recipient_id} />
                  </div>
                )}

                {/* Message Content */}
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Message *
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Type message, request, or operational update..."
                    value={msgContent}
                    onChange={(e) => {
                      setMsgContent(e.target.value);
                      if (msgErrors.content) setMsgErrors(prev => ({ ...prev, content: undefined }));
                    }}
                    className={`w-full px-3 py-2 border rounded-xl text-xs bg-slate-50 dark:bg-slate-900/50 outline-none focus:ring-2 focus:ring-blue-500 resize-none ${
                      msgErrors.content ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                  <FormFieldError error={msgErrors.content} />
                </div>

                {/* Urgent Alert Switch */}
                <div className="flex items-center justify-between p-3 bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 rounded-xl">
                  <div className="flex items-center gap-2">
                    <Flame className="h-4 w-4 text-rose-600" />
                    <div>
                      <p className="text-xs font-bold text-rose-700 dark:text-rose-300">Mark as Urgent Alert</p>
                      <p className="text-[10px] text-rose-500 dark:text-rose-400">Triggers high priority notification</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={msgIsUrgent}
                    onChange={(e) => setMsgIsUrgent(e.target.checked)}
                    className="h-4 w-4 rounded border-rose-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                  />
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={sendingMsg}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50 ${
                    msgIsUrgent
                      ? "bg-rose-600 hover:bg-rose-700 text-white"
                      : "bg-blue-600 hover:bg-blue-700 text-white"
                  }`}
                >
                  <Send className="h-3.5 w-3.5" />
                  {sendingMsg ? "Sending Message..." : msgIsUrgent ? "Dispatch Urgent Alert" : "Send Staff Message"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: OFFICIAL BULLETINS (MANAGEMENT PUBLISHING) */}
      {/* ======================================================== */}
      {activeTab === "bulletin" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left Column: List of notices */}
          <div className="lg:col-span-2 space-y-6">
            {/* Search bar */}
            <div className="relative bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 rounded-xl shadow-sm">
              <Search className="absolute left-6 top-5.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search official announcements..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-transparent text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            {/* Notices Feed */}
            {loadingNotices ? (
              <div className="py-20 text-center text-slate-400">Loading notices feed...</div>
            ) : filteredNotices.length === 0 ? (
              <div className="text-center py-20 text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-2xl">
                <MessageSquareCode className="h-10 w-10 text-slate-350 mx-auto mb-2" />
                <p className="font-semibold text-sm">No announcements posted</p>
                <p className="text-xs text-slate-500 mt-1">Check back later for updates or new notices.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredNotices.map((notice) => (
                  <div
                    key={notice.notice_id}
                    className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-4 hover:shadow-md transition-shadow relative overflow-hidden group"
                  >
                    {/* Decorative indicator corner */}
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-indigo-600"></div>

                    <div className="space-y-2">
                      <h3 className="text-lg font-bold text-slate-850 dark:text-slate-100 tracking-tight">
                        {notice.title}
                      </h3>
                      <p className="text-sm text-slate-650 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {notice.body}
                      </p>
                    </div>

                    {/* Notice Author Metadata Footer */}
                    <div className="border-t border-slate-100 dark:border-slate-900 pt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-450">
                      <div className="flex items-center gap-1.5">
                        <div className="h-5 w-5 rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                          <User className="h-3 w-3" />
                        </div>
                        <span className="font-semibold text-slate-700 dark:text-slate-350">
                          {notice.creator.first_name} {notice.creator.last_name}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${getRoleBadgeClasses(notice.creator.role)}`}>
                          {roleLabel(notice.creator.role)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>
                          {new Date(notice.created_at).toLocaleDateString([], {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Publishing panel */}
          <div className="space-y-6">
            {isPublisher ? (
              <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-4">
                <h3 className="font-bold text-base text-slate-800 dark:text-slate-100 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <Plus className="h-5 w-5 text-indigo-600" />
                  Publish Announcement
                </h3>

                <form onSubmit={handlePublishNotice} noValidate className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                      Notice Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Schedule Maintenance"
                      value={noticeTitle}
                      onChange={(e) => {
                        setNoticeTitle(e.target.value);
                        if (noticeErrors.title) setNoticeErrors(prev => ({ ...prev, title: undefined }));
                      }}
                      className={`w-full px-3 py-2 border rounded-lg text-sm bg-transparent outline-none focus:ring-2 focus:ring-indigo-500 ${
                        noticeErrors.title ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                      }`}
                    />
                    <FormFieldError error={noticeErrors.title} />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                      Notice Content <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={6}
                      placeholder="Provide details about the announcement..."
                      value={noticeBody}
                      onChange={(e) => {
                        setNoticeBody(e.target.value);
                        if (noticeErrors.body) setNoticeErrors(prev => ({ ...prev, body: undefined }));
                      }}
                      className={`w-full px-3 py-2 border rounded-lg text-sm bg-transparent outline-none focus:ring-2 focus:ring-indigo-500 resize-none ${
                        noticeErrors.body ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                      }`}
                    ></textarea>
                    <FormFieldError error={noticeErrors.body} />
                  </div>

                  <button
                    type="submit"
                    disabled={publishingNotice}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                    {publishingNotice ? "Publishing..." : "Publish to Bulletin"}
                  </button>
                </form>
              </div>
            ) : (
              <div className="bg-slate-50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl text-center space-y-4">
                <div className="mx-auto h-10 w-10 rounded-full bg-slate-100 dark:bg-slate-900/60 flex items-center justify-center text-slate-500 dark:text-slate-450 border border-slate-200/50">
                  <Lock className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200">Restricted Panel</h4>
                  <p className="text-xs text-slate-500 px-4">
                    Only System Administrators, Managers, and Owners are authorized to publish official notices onto the bulletin board.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
