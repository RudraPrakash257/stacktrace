const bugRepo = require("../repositories/bugRepository");
const { toUserRef } = require("../utils/dto");
const { NotFoundError, ForbiddenError } = require("../utils/errors");
const eventBus = require("../utils/eventBus");

const toBugDTO = (bug) => ({
  id: bug._id.toString(),
  project: bug.project?.toString(),
  title: bug.title,
  description: bug.description,
  severity: bug.severity,
  status: bug.status,
  reporter: bug.reporter?._id ? toUserRef(bug.reporter) : bug.reporter?.toString(),
  assignee: bug.assignee?._id ? toUserRef(bug.assignee) : (bug.assignee?.toString() || null),
  screenshots: bug.screenshots || [],
  comments: (bug.comments || []).map((c) => ({
    id: c._id?.toString(),
    author: c.author?._id ? toUserRef(c.author) : c.author?.toString(),
    body: c.body,
    editedAt: c.editedAt,
    createdAt: c.createdAt,
  })),
  resolution: bug.resolution,
  labels: bug.labels || [],
  createdAt: bug.createdAt,
  updatedAt: bug.updatedAt,
});

// ─── Service methods ──────────────────────────────────────────────────────────

const reportBug = async (projectId, dto, userId) => {
  const bug = await bugRepo.create({ ...dto, project: projectId, reporter: userId });
  eventBus.emit("bug.reported", { bug, projectId, actorId: userId });
  return toBugDTO(bug.toObject ? bug.toObject() : bug);
};

const getBug = async (bugId) => {
  const bug = await bugRepo.findById(bugId, true);
  if (!bug) throw new NotFoundError("Bug");
  return toBugDTO(bug);
};

const updateBug = async (bugId, dto, userId) => {
  const existing = await bugRepo.findById(bugId);
  if (!existing) throw new NotFoundError("Bug");

  await bugRepo.updateById(bugId, dto);

  if (dto.status && dto.status !== existing.status) {
    const isResolved = dto.status === "resolved";
    if (isResolved) {
      await bugRepo.updateById(bugId, {
        "resolution.resolvedBy": userId,
        "resolution.resolvedAt": new Date(),
      });
      eventBus.emit("bug.resolved", { bugId, projectId: existing.project, actorId: userId });
    }
    eventBus.emit("bug.statusChanged", {
      bugId,
      oldStatus: existing.status,
      newStatus: dto.status,
      projectId: existing.project,
      actorId: userId,
    });
  }

  if (dto.assignee && dto.assignee !== existing.assignee?.toString()) {
    eventBus.emit("bug.assigned", { bugId, projectId: existing.project, actorId: userId });
  }

  const updated = await bugRepo.findById(bugId, true);
  return toBugDTO(updated);
};

const deleteBug = async (bugId, userId) => {
  const bug = await bugRepo.findById(bugId);
  if (!bug) throw new NotFoundError("Bug");
  await bugRepo.softDelete(bugId);
  eventBus.emit("bug.deleted", { bugId, projectId: bug.project, actorId: userId });
};

const listBugs = async (projectId, options) => {
  const { bugs, nextCursor, hasMore } = await bugRepo.findByProject(projectId, options);
  return { bugs: bugs.map(toBugDTO), nextCursor, hasMore };
};

const addComment = async (bugId, body, userId) => {
  const bug = await bugRepo.findById(bugId);
  if (!bug) throw new NotFoundError("Bug");
  const updated = await bugRepo.addComment(bugId, { author: userId, body });
  eventBus.emit("bug.commented", { bug: updated, projectId: bug.project, actorId: userId });
  return toBugDTO(updated);
};

const updateComment = async (bugId, commentId, body, userId) => {
  const bug = await bugRepo.findById(bugId);
  if (!bug) throw new NotFoundError("Bug");
  const comment = bug.comments?.find((c) => c._id.toString() === commentId);
  if (!comment) throw new NotFoundError("Comment");
  if (comment.author.toString() !== userId) throw new ForbiddenError();
  const updated = await bugRepo.updateComment(bugId, commentId, body);
  return toBugDTO(updated);
};

const deleteComment = async (bugId, commentId, userId) => {
  const bug = await bugRepo.findById(bugId);
  if (!bug) throw new NotFoundError("Bug");
  const comment = bug.comments?.find((c) => c._id.toString() === commentId);
  if (!comment) throw new NotFoundError("Comment");
  if (comment.author.toString() !== userId) throw new ForbiddenError();
  const updated = await bugRepo.deleteComment(bugId, commentId);
  return toBugDTO(updated);
};

module.exports = {
  reportBug,
  getBug,
  updateBug,
  deleteBug,
  listBugs,
  addComment,
  updateComment,
  deleteComment,
};
