const docService = require("../services/docService");
const asyncHandler = require("../utils/asyncHandler");


// POST /api/v1/projects/:projectId/docs
const create = asyncHandler(async (req, res) => {
  const doc = await docService.createDoc(
    req.params.projectId,
    req.body,
    req.user.id
  );
  res.status(201).json({ success: true, data: { doc } });
});

// GET /api/v1/projects/:projectId/docs
const list = asyncHandler(async (req, res) => {
  const options = {
    type: req.query.type,
    tag: req.query.tag,
    cursor: req.query.cursor,
    limit: parseInt(req.query.limit) || 20,
  };
  const result = await docService.listDocs(req.params.projectId, options);
  res.status(200).json({ success: true, data: result });
});

// GET /api/v1/projects/:projectId/docs/search
const search = asyncHandler(async (req, res) => {
  const options = {
    cursor: req.query.cursor,
    limit: parseInt(req.query.limit) || 20,
  };
  const result = await docService.searchDocs(
    req.query.q,
    req.params.projectId,
    options
  );
  res.status(200).json({ success: true, data: result });
});

// GET /api/v1/projects/:projectId/docs/:docId
const getOne = asyncHandler(async (req, res) => {
  const doc = await docService.getDoc(req.params.docId);
  res.status(200).json({ success: true, data: { doc } });
});

// PATCH /api/v1/projects/:projectId/docs/:docId
const update = asyncHandler(async (req, res) => {
  const doc = await docService.updateDoc(
    req.params.docId,
    req.body,
    req.user.id
  );
  res.status(200).json({ success: true, data: { doc } });
});

// DELETE /api/v1/projects/:projectId/docs/:docId
const remove = asyncHandler(async (req, res) => {
  await docService.deleteDoc(req.params.docId, req.user.id, req.projectRole);
  res.status(204).send();
});

// POST /api/v1/projects/:projectId/docs/:docId/collaborators
const addCollaborator = asyncHandler(async (req, res) => {
  const doc = await docService.addCollaborator(
    req.params.docId,
    req.body.userId,
    req.user.id
  );
  res.status(200).json({ success: true, data: { doc } });
});

// DELETE /api/v1/projects/:projectId/docs/:docId/collaborators/:userId
const removeCollaborator = asyncHandler(async (req, res) => {
  const doc = await docService.removeCollaborator(
    req.params.docId,
    req.params.userId,
    req.user.id
  );
  res.status(200).json({ success: true, data: { doc } });
});

module.exports = {
  create,
  list,
  search,
  getOne,
  update,
  remove,
  addCollaborator,
  removeCollaborator,
};
