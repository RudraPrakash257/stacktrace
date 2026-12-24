const bugService = require("../services/bugService");
const asyncHandler = require("../utils/asyncHandler");


// POST /api/v1/projects/:projectId/bugs
const report = asyncHandler(async (req, res) => {
  const bug = await bugService.reportBug(
    req.params.projectId,
    req.body,
    req.user.id
  );
  res.status(201).json({ success: true, data: { bug } });
});

// GET /api/v1/projects/:projectId/bugs
const list = asyncHandler(async (req, res) => {
  const options = {
    status: req.query.status,
    severity: req.query.severity,
    assignee: req.query.assignee,
    cursor: req.query.cursor,
    limit: parseInt(req.query.limit) || 20,
  };
  const result = await bugService.listBugs(req.params.projectId, options);
  res.status(200).json({ success: true, data: result });
});

// GET /api/v1/projects/:projectId/bugs/:bugId
const getOne = asyncHandler(async (req, res) => {
  const bug = await bugService.getBug(req.params.bugId);
  res.status(200).json({ success: true, data: { bug } });
});

// PATCH /api/v1/projects/:projectId/bugs/:bugId
const update = asyncHandler(async (req, res) => {
  const bug = await bugService.updateBug(
    req.params.bugId,
    req.body,
    req.user.id
  );
  res.status(200).json({ success: true, data: { bug } });
});

// DELETE /api/v1/projects/:projectId/bugs/:bugId
const remove = asyncHandler(async (req, res) => {
  await bugService.deleteBug(req.params.bugId, req.user.id);
  res.status(204).send();
});

// POST /api/v1/projects/:projectId/bugs/:bugId/comments
const addComment = asyncHandler(async (req, res) => {
  const bug = await bugService.addComment(
    req.params.bugId,
    req.body.body,
    req.user.id
  );
  res.status(201).json({ success: true, data: { bug } });
});

// PATCH /api/v1/projects/:projectId/bugs/:bugId/comments/:commentId
const updateComment = asyncHandler(async (req, res) => {
  const bug = await bugService.updateComment(
    req.params.bugId,
    req.params.commentId,
    req.body.body,
    req.user.id
  );
  res.status(200).json({ success: true, data: { bug } });
});

// DELETE /api/v1/projects/:projectId/bugs/:bugId/comments/:commentId
const deleteComment = asyncHandler(async (req, res) => {
  const bug = await bugService.deleteComment(
    req.params.bugId,
    req.params.commentId,
    req.user.id
  );
  res.status(200).json({ success: true, data: { bug } });
});

module.exports = {
  report,
  list,
  getOne,
  update,
  remove,
  addComment,
  updateComment,
  deleteComment,
};
