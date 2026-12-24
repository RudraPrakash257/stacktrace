const Bug = require("../models/bug");

const findById = (id, populate = false) => {
  const q = Bug.findById(id);
  if (populate) {
    q.populate("reporter", "name email avatar")
     .populate("assignee", "name email avatar")
     .populate("comments.author", "name email avatar");
  }
  return q.lean();
};

const create = (dto) => Bug.create(dto);

const updateById = (id, patch) =>
  Bug.findByIdAndUpdate(id, patch, { returnDocument: "after", runValidators: true }).lean();

const softDelete = (id) =>
  Bug.findByIdAndUpdate(id, { deletedAt: new Date() }).lean();

const findByProject = async (projectId, options = {}) => {
  const { cursor, limit = 20, status, severity, assignee } = options;

  const query = { project: projectId };
  if (status) query.status = status;
  if (severity) query.severity = severity;
  if (assignee) query.assignee = assignee;
  if (cursor) query._id = { $lt: cursor };

  const bugs = await Bug.find(query)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .populate("reporter", "name email avatar")
    .populate("assignee", "name email avatar")
    .lean();

  const hasMore = bugs.length > limit;
  if (hasMore) bugs.pop();
  const nextCursor = hasMore ? bugs[bugs.length - 1]._id : null;

  return { bugs, nextCursor, hasMore };
};

const addComment = (bugId, comment) =>
  Bug.findByIdAndUpdate(
    bugId,
    { $push: { comments: comment } },
    { returnDocument: "after" }
  ).lean();

const updateComment = (bugId, commentId, body) =>
  Bug.findOneAndUpdate(
    { _id: bugId, "comments._id": commentId },
    { $set: { "comments.$.body": body, "comments.$.editedAt": new Date() } },
    { returnDocument: "after" }
  ).lean();

const deleteComment = (bugId, commentId) =>
  Bug.findByIdAndUpdate(
    bugId,
    { $pull: { comments: { _id: commentId } } },
    { returnDocument: "after" }
  ).lean();

const countByStatus = (projectId) =>
  Bug.aggregate([
    { $match: { project: require("mongoose").Types.ObjectId.createFromHexString(projectId.toString()), deletedAt: null } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

const countOpenBySeverity = (projectId) =>
  Bug.aggregate([
    { $match: { project: require("mongoose").Types.ObjectId.createFromHexString(projectId.toString()), status: { $in: ["open", "in_progress"] }, deletedAt: null } },
    { $group: { _id: "$severity", count: { $sum: 1 } } },
  ]);

const countOpen = (projectIds) =>
  Bug.countDocuments({ project: { $in: projectIds }, status: { $in: ["open", "in_progress"] }, deletedAt: null });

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
  countByStatus,
  countOpenBySeverity,
};
