const Task = require("../models/task");

/**
 * TaskRepository — all Mongoose calls for Task model.
 * Services never touch Task directly.
 */

const findById = (id, populate = false) => {
  const q = Task.findById(id);
  if (populate) {
    q.populate("reporter", "name email avatar")
     .populate("assignees", "name email avatar")
     .populate("comments.author", "name email avatar");
  }
  return q.lean();
};

const create = (dto) => Task.create(dto);

const updateById = (id, patch) =>
  Task.findByIdAndUpdate(id, patch, { returnDocument: "after", runValidators: true }).lean();

const softDelete = (id) =>
  Task.findByIdAndUpdate(id, { deletedAt: new Date() }).lean();

/**
 * Cursor-based paginated task list for a project.
 * cursor: last _id seen (returns records with _id < cursor)
 */
const findByProject = async (projectId, filters = {}, options = {}) => {
  const { cursor, limit = 20 } = options;
  const { status, priority, assignee, label } = filters;

  const query = { project: projectId };
  if (status) query.status = status;
  if (priority) query.priority = priority;
  if (assignee) query.assignees = assignee;
  if (label) query.labels = label;
  if (cursor) query._id = { $lt: cursor };

  const tasks = await Task.find(query)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .populate("reporter", "name email avatar")
    .populate("assignees", "name email avatar")
    .lean();

  const hasMore = tasks.length > limit;
  if (hasMore) tasks.pop();
  const nextCursor = hasMore ? tasks[tasks.length - 1]._id : null;

  return { tasks, nextCursor, hasMore };
};

const addComment = (taskId, comment) =>
  Task.findByIdAndUpdate(
    taskId,
    { $push: { comments: comment } },
    { returnDocument: "after" }
  ).lean();

const updateComment = (taskId, commentId, body) =>
  Task.findOneAndUpdate(
    { _id: taskId, "comments._id": commentId },
    { $set: { "comments.$.body": body, "comments.$.editedAt": new Date() } },
    { returnDocument: "after" }
  ).lean();

const deleteComment = (taskId, commentId) =>
  Task.findByIdAndUpdate(
    taskId,
    { $pull: { comments: { _id: commentId } } },
    { returnDocument: "after" }
  ).lean();

const addHistoryEntry = (taskId, entry) =>
  Task.findByIdAndUpdate(taskId, { $push: { history: entry } }).lean();

const countByStatus = (projectId) =>
  Task.aggregate([
    { $match: { project: require("mongoose").Types.ObjectId.createFromHexString(projectId.toString()), deletedAt: null } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

const countOverdue = (projectId) =>
  Task.countDocuments({
    project: projectId,
    status: { $nin: ["done", "cancelled"] },
    dueDate: { $lt: new Date() },
    deletedAt: null,
  });

const countOpen = (projectIds) =>
  Task.countDocuments({ project: { $in: projectIds }, status: { $nin: ["done", "cancelled"] }, deletedAt: null });

module.exports = {
  countOpen,
  findById,
  create,
  updateById,
  softDelete,
  findByProject,
  addComment,
  updateComment,
  deleteComment,
  addHistoryEntry,
  countByStatus,
  countOverdue,
};
