const ActivityLog = require("../models/activityLog");

const create = (dto) => ActivityLog.create(dto);

const findByProject = async (projectId, options = {}) => {
  const { cursor, limit = 30 } = options;
  const query = { project: projectId, ...(cursor && { _id: { $lt: cursor } }) };
  const logs = await ActivityLog.find(query)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .populate("actor", "name email avatar")
    .lean();

  const hasMore = logs.length > limit;
  if (hasMore) logs.pop();
  const nextCursor = hasMore ? logs[logs.length - 1]._id : null;
  return { logs, nextCursor, hasMore };
};

const findByEntity = (entityType, entityId, limit = 20) =>
  ActivityLog.find({ entityType, entityId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate("actor", "name email avatar")
    .lean();

const findByUser = async (userId, options = {}) => {
  const { cursor, limit = 20 } = options;
  const query = { actor: userId, ...(cursor && { _id: { $lt: cursor } }) };
  const logs = await ActivityLog.find(query)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .lean();
  const hasMore = logs.length > limit;
  if (hasMore) logs.pop();
  const nextCursor = hasMore ? logs[logs.length - 1]._id : null;
  return { logs, nextCursor, hasMore };
};

module.exports = { create, findByProject, findByEntity, findByUser };
