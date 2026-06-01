"use client";

import { useEffect, useState } from "react";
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
  MessageSquareCode
} from "lucide-react";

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

export default function NoticeBoard() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Session state to check roles client-side
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);

  // Search filter
  const [searchQuery, setSearchQuery] = useState("");

  // Publish form states
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    fetchSession();
    fetchNotices();
  }, []);

  const fetchSession = async () => {
    try {
      const res = await fetch("/api/auth/session");
      if (res.ok) {
        const session = await res.json();
        if (session && session.user) {
          setUserRole(session.user.role);
          setUserName(session.user.name);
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
      setError("Network error when loading notice bulletin.");
    } finally {
      setLoading(false);
    }
  };

  const handlePublishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      setError("Please fill out both the title and body of the notice.");
      return;
    }

    setPublishing(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body }),
      });

      if (res.ok) {
        setSuccess(`Notice "${title}" published successfully!`);
        setTitle("");
        setBody("");
        fetchNotices();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to publish notice.");
      }
    } catch (err) {
      setError("Network error publishing notice.");
    } finally {
      setPublishing(false);
    }
  };

  const isPublisher = userRole === "Owner" || userRole === "Manager";

  // Filtered notices
  const filteredNotices = notices.filter(
    (notice) =>
      notice.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      notice.body.toLowerCase().includes(searchQuery.toLowerCase()) ||
      `${notice.creator.first_name} ${notice.creator.last_name}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-slate-900 to-indigo-950 p-6 rounded-2xl text-white shadow-lg border border-indigo-900/30">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-500/20 rounded-xl border border-indigo-500/30">
            <Clipboard className="h-8 w-8 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Staff Notice Bulletin</h2>
            <p className="text-indigo-200/70 text-sm mt-0.5">Official board for hotel announcements and internal communication.</p>
          </div>
        </div>

        <button
          onClick={() => {
            setLoading(true);
            fetchNotices();
          }}
          disabled={loading}
          className="p-3 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-xl transition-colors disabled:opacity-50 self-start sm:self-center"
          title="Refresh Notice Board"
        >
          <RefreshCw className={`h-5 w-5 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Global Alerts */}
      {error && (
        <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900 p-4 rounded-xl text-rose-700 dark:text-rose-400 text-sm flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900 p-4 rounded-xl text-emerald-700 dark:text-emerald-400 text-sm flex items-center gap-2">
          <CheckCircle className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column: List of notices */}
        <div className="lg:col-span-2 space-y-6">
          {/* Search bar */}
          <div className="relative bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 rounded-xl shadow-sm">
            <Search className="absolute left-6 top-5.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search announcements..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-250 dark:border-slate-800 rounded-lg bg-transparent text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          {/* Notices Feed */}
          {loading ? (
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
                  <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-600"></div>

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
                      <div className="h-5 w-5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                        <User className="h-3 w-3" />
                      </div>
                      <span className="font-semibold text-slate-700 dark:text-slate-350">
                        {notice.creator.first_name} {notice.creator.last_name}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 text-[10px] font-bold text-slate-500">
                        {notice.creator.role}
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
                          minute: "2-digit"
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
                <Plus className="h-5 w-5 text-blue-600" />
                Publish Announcement
              </h3>

              <form onSubmit={handlePublishSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Notice Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Schedule Maintenance"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-250 dark:border-slate-800 rounded-lg text-sm bg-transparent outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Notice Content <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={6}
                    placeholder="Provide details about the announcement..."
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-250 dark:border-slate-800 rounded-lg text-sm bg-transparent outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    required
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={publishing}
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  {publishing ? "Publishing..." : "Publish to Bulletin"}
                </button>
              </form>
            </div>
          ) : (
            <div className="bg-slate-50 dark:bg-slate-900/30 border border-slate-250 dark:border-slate-800 p-6 rounded-2xl text-center space-y-4">
              <div className="mx-auto h-10 w-10 rounded-full bg-slate-100 dark:bg-slate-900/60 flex items-center justify-center text-slate-550 dark:text-slate-450 border border-slate-200/50">
                <Lock className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200">Restricted Panel</h4>
                <p className="text-xs text-slate-500 px-4">
                  Only Managers and Owners are authorized to publish notices onto the bulletin board.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
