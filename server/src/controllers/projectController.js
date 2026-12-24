const projectService = require('../services/projectService');
const asyncHandler = require('../utils/asyncHandler');


const create = asyncHandler(async (req, res) => {
  const result = await projectService.create(req.user.id, req.body);
  res.status(201).json({ success: true, data: { project: result } });
});

const getById = asyncHandler(async (req, res) => {
  const result = await projectService.getById(req.params.projectId, req.user.id);
  res.status(200).json({ success: true, data: { project: result } });
});

const update = asyncHandler(async (req, res) => {
  const result = await projectService.update(req.params.projectId, req.body);
  res.status(200).json({ success: true, data: { project: result } });
});

const archive = asyncHandler(async (req, res) => {
  const result = await projectService.archive(req.params.projectId);
  res.status(200).json({ success: true, data: { project: result } });
});

const getMyProjects = asyncHandler(async (req, res) => {
  const options = {
    status: req.query.status,
    cursor: req.query.cursor,
    limit: parseInt(req.query.limit) || 20
  };
  const result = await projectService.getMyProjects(req.user.id, options);
  res.status(200).json({ success: true, data: result });
});

const inviteMember = asyncHandler(async (req, res) => {
  const role = req.body.role || 'member';
  const result = await projectService.inviteMember(req.params.projectId, req.body.email, role, req.user.id);
  res.status(200).json({ success: true, data: result });
});

const updateMemberRole = asyncHandler(async (req, res) => {
  const result = await projectService.updateMemberRole(req.params.projectId, req.params.userId, req.body.role);
  res.status(200).json({ success: true, data: { project: result } });
});

const removeMember = asyncHandler(async (req, res) => {
  const result = await projectService.removeMember(req.params.projectId, req.params.userId, req.user.id);
  res.status(200).json({ success: true, data: result });
});

const search = asyncHandler(async (req, res) => {
  const options = {
    cursor: req.query.cursor,
    limit: parseInt(req.query.limit) || 20
  };
  const result = await projectService.search(req.query.q, req.user.id, options);
  res.status(200).json({ success: true, data: result });
});

const getStats = asyncHandler(async (req, res) => {
  const result = await projectService.getStats(req.user.id);
  res.status(200).json({ success: true, data: result });
});

module.exports = {
  create,
  getById,
  update,
  archive,
  getMyProjects,
  inviteMember,
  updateMemberRole,
  removeMember,
  search,
  getStats
};
