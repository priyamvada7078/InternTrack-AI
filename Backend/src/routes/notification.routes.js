const express = require("express");

const {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  clearNotifications,
} = require("../controllers/notification.controller");

const authMiddleware = require("../middleware/auth.middleware");

const router = express.Router();

// Get notifications
router.get("/", authMiddleware, getNotifications);

// Mark all notifications as read (must be before /:id/read)
router.patch("/read-all", authMiddleware, markAllNotificationsAsRead);

// Mark one notification as read
router.patch("/:id/read", authMiddleware, markNotificationAsRead);

// Clear all notifications
router.delete("/", authMiddleware, clearNotifications);

module.exports = router;
