const taskRepo = require("../repositories/taskRepository");
const { toUserRef } = require("../utils/dto");
const { NotFoundError, ForbiddenError } = require("../utils/errors");
const eventBus = require("../utils/eventBus");
const { logger } = require("../config/logger");

// ─── DTO shaper ───────────────────────────────────────────────────────────────

const toTaskDTO = (task) => ({
  id: task._id.toString(),
  project: task.project?.toString(),
  title: task.title,
  description: task.description,
  status: task.status,
  priority: task.priority,
  labels: task.labels || [],
  assignees: (task.assignees || []).map((a) =>
    a?._id ? toUserRef(a) : a?.toString()
  ),
  reporter: task.reporter?._id ? toUserRef(task.reporter) : task.reporter?.toString(),
  dueDate: task.dueDate,
  estimatedHours: task.estimatedHours,
  loggedHours: task.loggedHours,
  attachments: task.attachments || [],
  comments: (task.comments || []).map((c) => ({
    id: c._id?.toString(),
    author: c.author?._id ? toUserRef(c.author) : c.author?.toString(),
    body: c.body,
    editedAt: c.editedAt,
    createdAt: c.createdAt,
  })),
  history: task.history || [],
  createdAt: task.createdAt,
  updatedAt: task.updatedAt,
});

// ─── Service methods ──────────────────────────────────────────────────────────

const createTask = async (projectId, dto, userId) => {
  const task = await taskRepo.create({
    ...dto,
    project: projectId,
    reporter: userId,
  });

  eventBus.emit("task.created", {
    task,
    projectId,
    actorId: userId,
  });

  return toTaskDTO(task.toObject ? task.toObject() : task);
};

const getTask = async (taskId) => {
  const task = await taskRepo.findById(taskId, true);
  if (!task) throw new NotFoundError("Task");
  return toTaskDTO(task);
};

const updateTask = async (taskId, dto, userId) => {
  const existing = await taskRepo.findById(taskId);
  if (!existing) throw new NotFoundError("Task");

  // Track field changes for history
  const historyEntries = [];
  const trackable = ["status", "priority", "title", "assignees", "dueDate"];
  for (const field of trackable) {
    if (dto[field] !== undefined) {
      const oldVal = JSON.stringify(existing[field]);
      const newVal = JSON.stringify(dto[field]);
      if (oldVal !== newVal) {
        historyEntries.push({
          field,
          oldValue: existing[field],
          newValue: dto[field],
          changedBy: userId,
        });
      }
    }
  }

  const updated = await taskRepo.updateById(taskId, dto);

  if (historyEntries.length) {
    for (const entry of historyEntries) {
      await taskRepo.addHistoryEntry(taskId, entry);
    }
  }

  if (dto.status && dto.status !== existing.status) {
    eventBus.emit("task.statusChanged", {
      taskId,
      oldStatus: existing.status,
      newStatus: dto.status,
      projectId: existing.project,
      actorId: userId,
    });
  }

  if (dto.assignees) {
    eventBus.emit("task.assigned", {
      taskId,
      projectId: existing.project,
      actorId: userId,
    });
  }

  eventBus.emit("task.updated", { taskId, projectId: existing.project, actorId: userId });

  const populated = await taskRepo.findById(taskId, true);
  return toTaskDTO(populated);
};

const deleteTask = async (taskId, userId) => {
  const task = await taskRepo.findById(taskId);
  if (!task) throw new NotFoundError("Task");

  await taskRepo.softDelete(taskId);
  eventBus.emit("task.deleted", { taskId, projectId: task.project, actorId: userId });
};

const listTasks = async (projectId, filters, options) => {
  const { tasks, nextCursor, hasMore } = await taskRepo.findByProject(
    projectId,
    filters,
    options
  );
  return { tasks: tasks.map(toTaskDTO), nextCursor, hasMore };
};

const addComment = async (taskId, body, userId) => {
  const task = await taskRepo.findById(taskId);
  if (!task) throw new NotFoundError("Task");

  const updated = await taskRepo.addComment(taskId, { author: userId, body });
  eventBus.emit("task.commented", {
    task: updated,
    commentBody: body,
    projectId: task.project,
    actorId: userId,
  });

  return toTaskDTO(updated);
};

const updateComment = async (taskId, commentId, body, userId) => {
  const task = await taskRepo.findById(taskId);
  if (!task) throw new NotFoundError("Task");
  const comment = task.comments?.find((c) => c._id.toString() === commentId);
  if (!comment) throw new NotFoundError("Comment");
  if (comment.author.toString() !== userId) throw new ForbiddenError();

  const updated = await taskRepo.updateComment(taskId, commentId, body);
  return toTaskDTO(updated);
};

const deleteComment = async (taskId, commentId, userId) => {
  const task = await taskRepo.findById(taskId);
  if (!task) throw new NotFoundError("Task");
  const comment = task.comments?.find((c) => c._id.toString() === commentId);
  if (!comment) throw new NotFoundError("Comment");
  if (comment.author.toString() !== userId) throw new ForbiddenError();

  const updated = await taskRepo.deleteComment(taskId, commentId);
  return toTaskDTO(updated);
};

module.exports = {
  createTask,
  getTask,
  updateTask,
  deleteTask,
  listTasks,
  addComment,
  updateComment,
  deleteComment,
};
