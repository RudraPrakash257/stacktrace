const taskService = require("../services/taskService");
const asyncHandler = require("../utils/asyncHandler");


// POST /api/v1/projects/:projectId/tasks
const create = asyncHandler(async (req, res) => {
  const task = await taskService.createTask(
    req.params.projectId,
    req.body,
    req.user.id
  );
  res.status(201).json({ success: true, data: { task } });
});

// GET /api/v1/projects/:projectId/tasks
const list = asyncHandler(async (req, res) => {
  const filters = {
    status: req.query.status,
    priority: req.query.priority,
    assignee: req.query.assignee,
  };
  const options = {
    cursor: req.query.cursor,
    limit: parseInt(req.query.limit) || 20,
  };
  const result = await taskService.listTasks(
    req.params.projectId,
    filters,
    options
  );
  res.status(200).json({ success: true, data: result });
});

// GET /api/v1/projects/:projectId/tasks/:taskId
const getOne = asyncHandler(async (req, res) => {
  const task = await taskService.getTask(req.params.taskId);
  res.status(200).json({ success: true, data: { task } });
});

// PATCH /api/v1/projects/:projectId/tasks/:taskId
const update = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(
    req.params.taskId,
    req.body,
    req.user.id
  );
  res.status(200).json({ success: true, data: { task } });
});

// DELETE /api/v1/projects/:projectId/tasks/:taskId
const remove = asyncHandler(async (req, res) => {
  await taskService.deleteTask(req.params.taskId, req.user.id);
  res.status(204).send();
});

// POST /api/v1/projects/:projectId/tasks/:taskId/comments
const addComment = asyncHandler(async (req, res) => {
  const task = await taskService.addComment(
    req.params.taskId,
    req.body.body,
    req.user.id
  );
  res.status(201).json({ success: true, data: { task } });
});

// PATCH /api/v1/projects/:projectId/tasks/:taskId/comments/:commentId
const updateComment = asyncHandler(async (req, res) => {
  const task = await taskService.updateComment(
    req.params.taskId,
    req.params.commentId,
    req.body.body,
    req.user.id
  );
  res.status(200).json({ success: true, data: { task } });
});

// DELETE /api/v1/projects/:projectId/tasks/:taskId/comments/:commentId
const deleteComment = asyncHandler(async (req, res) => {
  const task = await taskService.deleteComment(
    req.params.taskId,
    req.params.commentId,
    req.user.id
  );
  res.status(200).json({ success: true, data: { task } });
});

module.exports = {
  create,
  list,
  getOne,
  update,
  remove,
  addComment,
  updateComment,
  deleteComment,
};
