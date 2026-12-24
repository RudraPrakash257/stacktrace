const Notification = require("../models/notification");

const create = (dto) => Notification.create(dto);

const findByRecipient = async (userId, options = {}) => {
  const { cursor, limit = 20, unreadOnly = false } = options;
  const query = { recipient: userId };
  if (unreadOnly) query.isRead = false;
  if (cursor) query._id = { $lt: cursor };

  const notifications = await Notification.find(query)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .lean();

  const hasMore = notifications.length > limit;
  if (hasMore) notifications.pop();
  const nextCursor = hasMore ? notifications[notifications.length - 1]._id : null;
  return { notifications, nextCursor, hasMore };
};

const markRead = (id, userId) =>
  Notification.findOneAndUpdate(
    { _id: id, recipient: userId },
    { isRead: true, readAt: new Date() },
    { returnDocument: "after" }
  ).lean();

const markAllRead = (userId) =>
  Notification.updateMany(
    { recipient: userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

const countUnread = (userId) =>
  Notification.countDocuments({ recipient: userId, isRead: false });

/** For cleanup job: soft-delete read notifications older than n days */
const archiveOld = (days = 90) => {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return Notification.updateMany(
    { isRead: true, createdAt: { $lt: cutoff } },
    { $set: { deletedAt: new Date() } }
  );
};

module.exports = {
  create,
  findByRecipient,
  markRead,
  markAllRead,
  countUnread,
  archiveOld,
};
