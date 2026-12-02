import { useEffect, useRef, useState } from "react";
import {
  Bell,
  CheckCheck,
  Sparkles,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import { pluralize } from "../../utils/formatters";

// Format notification timestamp
const formatTimeAgo = (date) => {
  if (!date) return "";

  const timestamp = new Date(date).getTime();

  if (Number.isNaN(timestamp)) return "";

  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));

  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${pluralize(Math.floor(seconds / 3600), "hour")} ago`;
  if (seconds < 604800) return `${pluralize(Math.floor(seconds / 86400), "day")} ago`;

  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export default function NotificationPanel({
  isOpen,
  onClose,
  onUnreadCountChange,
  triggerRef,
}) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const panelRef = useRef(null);
  const navigate = useNavigate();

  // Fetch notifications from backend
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;

    const fetchNotifications = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/notifications");

        if (cancelled) return;

        const nextNotifications = response.data.data || [];
        const nextUnread = response.data.unreadCount || 0;
        setNotifications(nextNotifications);
        setUnreadCount(nextUnread);
        if (typeof onUnreadCountChange === "function") {
          onUnreadCountChange(nextUnread);
        }
      } catch (err) {
        if (cancelled) return;

        console.error("Failed to fetch notifications:", err);
        setError("Unable to load notifications.");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchNotifications();

    return () => {
      cancelled = true;
    };
  }, [isOpen, onUnreadCountChange]);

  const updateUnreadCount = (nextCount) => {
    setUnreadCount(nextCount);
    if (typeof onUnreadCountChange === "function") {
      onUnreadCountChange(nextCount);
    }
  };

  // Close on click outside (ignoring trigger button so click doesn't double-toggle)
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (triggerRef?.current && triggerRef.current.contains(e.target)) {
        return;
      }
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose, triggerRef]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Mark one notification as read
  const markAsRead = async (id) => {
    const notification = notifications.find((item) => item._id === id);

    if (!notification || notification.read) return;

    try {
      await api.patch(`/notifications/${id}/read`);

      setNotifications((prev) =>
        prev.map((item) =>
          item._id === id ? { ...item, read: true } : item
        )
      );

      updateUnreadCount(Math.max(0, unreadCount - 1));
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      await api.patch("/notifications/read-all");

      setNotifications((prev) =>
        prev.map((item) => ({ ...item, read: true }))
      );

      updateUnreadCount(0);
    } catch (err) {
      console.error("Failed to mark all notifications as read:", err);
    }
  };

  // Clear all notifications
  const clearAll = async () => {
    try {
      await api.delete("/notifications");

      setNotifications([]);
      updateUnreadCount(0);
    } catch (err) {
      console.error("Failed to clear notifications:", err);
    }
  };

  // Handle notification click
  const handleNotificationClick = async (item) => {
    await markAsRead(item._id);
    onClose();
    if (item.relatedApplication) {
      navigate("/applications", {
        state: { openApplicationId: item.relatedApplication },
      });
    } else {
      navigate("/applications");
    }
  };

  if (!isOpen) return null;

  return (
    <div
      ref={panelRef}
      className="absolute right-0 top-12 z-50 w-80 sm:w-96 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xl shadow-slate-900/10 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40 transition-all animate-in fade-in duration-200"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Notifications
            </h3>

            {unreadCount > 0 && (
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                {unreadCount} new
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}

          {notifications.length > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="text-slate-400 hover:text-rose-500 transition-colors p-1 cursor-pointer"
              title="Clear all"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Notifications List */}
      <div className="mt-2 max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
        {loading ? (
          <div className="py-8 text-center">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Loading notifications...
            </p>
          </div>
        ) : error ? (
          <div className="py-8 text-center">
            <Bell className="mx-auto h-8 w-8 text-rose-400" />
            <p className="mt-2 text-xs font-semibold text-rose-500">
              {error}
            </p>
          </div>
        ) : notifications.length > 0 ? (
          notifications.map((item) => {
            const Icon =
              item.type === "status" ? CheckCircle2 : Sparkles;

            const iconColor =
              item.type === "status"
                ? "bg-teal-50 text-teal-600 dark:bg-teal-950 dark:text-teal-400"
                : "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400";

            return (
              <div
                key={item._id}
                onClick={() => handleNotificationClick(item)}
                className={`flex gap-3 p-3 transition-colors rounded-xl cursor-pointer ${
                  item.read
                    ? "opacity-75 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    : "bg-slate-50/60 hover:bg-slate-100/70 dark:bg-slate-800/40 dark:hover:bg-slate-800/80"
                }`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconColor}`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {item.title}
                    </p>

                    {!item.read && (
                      <span className="h-2 w-2 rounded-full bg-indigo-600 dark:bg-indigo-400 shrink-0" />
                    )}
                  </div>

                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {item.description}
                  </p>

                  <span className="mt-1 block text-[10px] text-slate-400 dark:text-slate-500">
                    {formatTimeAgo(item.createdAt)}
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-8 text-center">
            <Bell className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />

            <p className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              No notifications
            </p>

            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              You're all caught up!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
