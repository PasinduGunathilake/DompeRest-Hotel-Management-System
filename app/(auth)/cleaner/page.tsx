"use client";

import { useEffect, useState } from "react";
import {
  Sparkles,
  Play,
  CheckCircle2,
  AlertTriangle,
  Clock,
  RefreshCw,
  HandMetal,
} from "lucide-react";

interface Room {
  room_number: string;
  room_type: string;
  floor: number;
}

interface CleaningTask {
  task_id: string;
  room_id: string;
  assigned_to: string | null;
  status: "pending" | "assigned" | "in_progress" | "done";
  priority: number; // 0: Standard, 1: Medium, 2: Urgent
  notes: string | null;
  created_at: string;
  room: Room;
  cleaner?: {
    first_name: string;
    last_name: string;
  } | null;
}

export default function CleanerDashboard() {
  const [tasks, setTasks] = useState<CleaningTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/cleaner/tasks");
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      } else {
        setError("Failed to fetch assigned cleaning tasks.");
      }
    } catch (err) {
      setError("Network error when loading task list.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (
    taskId: string,
    nextStatus: "in_progress" | "done"
  ) => {
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/cleaner/tasks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task_id: taskId,
          status: nextStatus,
        }),
      });

      if (res.ok) {
        setSuccess(
          nextStatus === "in_progress"
            ? "Task started! Room status updated to Cleaning In Progress."
            : "Task completed! Notification sent to reception."
        );
        fetchTasks();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to update task.");
      }
    } catch (err) {
      setError("Network error updating task.");
    }
  };

  const getPriorityLabel = (priority: number) => {
    switch (priority) {
      case 2:
        return {
          text: "URGENT",
          classes:
            "bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400 border-rose-200 dark:border-rose-900",
        };
      case 1:
        return {
          text: "MEDIUM",
          classes:
            "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400 border-amber-200 dark:border-amber-900",
        };
      default:
        return {
          text: "STANDARD",
          classes:
            "bg-slate-50 text-slate-700 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-800",
        };
    }
  };

  const getStatusBadge = (task: CleaningTask) => {
    if (task.status === "pending") {
      return {
        text: "UNASSIGNED",
        classes:
          "bg-violet-50 text-violet-700 dark:bg-violet-950/30 dark:text-violet-400 border-violet-200 dark:border-violet-900",
      };
    }
    if (task.status === "in_progress") {
      return {
        text: "IN PROGRESS",
        classes:
          "bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400 border-blue-200 dark:border-blue-900",
      };
    }
    return {
      text: "ASSIGNED",
      classes:
        "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900",
    };
  };

  return (
    <div className="max-w-md mx-auto space-y-6 px-1">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
            Cleaning Worklist
          </h2>
          <p className="text-xs text-slate-500">
            Your assigned room cleaning schedule.
          </p>
        </div>
        <button
          onClick={fetchTasks}
          className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 transition-colors"
          title="Refresh task list"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900 p-4 rounded-xl text-red-700 dark:text-red-400 text-xs flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900 p-4 rounded-xl text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {success}
        </div>
      )}

      {/* Task Stack */}
      {loading ? (
        <div className="py-20 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
          <RefreshCw className="h-5 w-5 animate-spin text-blue-500" />
          Updating cleaning tasks...
        </div>
      ) : tasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-950">
          <Sparkles className="h-8 w-8 text-blue-500 mb-2 animate-pulse" />
          <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
            All Rooms Cleaned!
          </h3>
          <p className="text-xs text-slate-500 px-6 mt-1">
            No pending or active cleaning tasks currently assigned to you.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {tasks.map((task) => {
            const priorityBadge = getPriorityLabel(task.priority);
            const statusBadge = getStatusBadge(task);
            const isUrgent = task.priority === 2;
            const isPending = task.status === "pending";

            return (
              <div
                key={task.task_id}
                className={`bg-white dark:bg-slate-950 border rounded-2xl p-5 shadow-sm relative space-y-4 transition-all ${
                  isUrgent
                    ? "border-rose-200 dark:border-rose-950 ring-2 ring-rose-500/10"
                    : isPending
                    ? "border-violet-200 dark:border-violet-950 ring-1 ring-violet-500/10"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-2xl font-bold tracking-tight text-slate-850 dark:text-slate-50">
                      Room {task.room.room_number}
                    </span>
                    <span className="block text-xs text-slate-400 mt-0.5">
                      {task.room.room_type} • Floor {task.room.floor}
                    </span>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold border ${priorityBadge.classes}`}
                    >
                      {priorityBadge.text}
                    </span>
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold border ${statusBadge.classes}`}
                    >
                      {statusBadge.text}
                    </span>
                  </div>
                </div>

                {/* Notes */}
                {task.notes && (
                  <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                    <span className="block font-semibold text-[10px] text-slate-400 uppercase tracking-wider mb-1">
                      Task Notes
                    </span>
                    {task.notes}
                  </div>
                )}

                {/* Footer and Action button controls */}
                <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-900 pt-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      {new Date(task.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  {isPending ? (
                    <button
                      onClick={() =>
                        handleUpdateStatus(task.task_id, "in_progress")
                      }
                      className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      <HandMetal className="h-3.5 w-3.5" />
                      Pick Up & Start
                    </button>
                  ) : task.status === "assigned" ? (
                    <button
                      onClick={() =>
                        handleUpdateStatus(task.task_id, "in_progress")
                      }
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Start Cleaning
                    </button>
                  ) : (
                    <button
                      onClick={() => handleUpdateStatus(task.task_id, "done")}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
