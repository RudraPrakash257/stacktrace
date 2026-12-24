const snippetService = require("../services/snippetService");
const asyncHandler = require("../utils/asyncHandler");


// POST /api/v1/snippets
const create = asyncHandler(async (req, res) => {
  const snippet = await snippetService.createSnippet(req.body, req.user.id);
  res.status(201).json({ success: true, data: { snippet } });
});

// GET /api/v1/snippets  (user's own + public)
const list = asyncHandler(async (req, res) => {
  const options = {
    language: req.query.language,
    tag: req.query.tag,
    cursor: req.query.cursor,
    limit: parseInt(req.query.limit) || 20,
  };
  // For project-scoped listing use project query param
  const projectId = req.query.project || null;
  const result = await snippetService.listSnippets(projectId, req.user.id, options);
  res.status(200).json({ success: true, data: result });
});

// GET /api/v1/snippets/search
const search = asyncHandler(async (req, res) => {
  const options = {
    cursor: req.query.cursor,
    limit: parseInt(req.query.limit) || 20,
  };
  const result = await snippetService.searchSnippets(
    req.query.q,
    req.query.project || null,
    req.user.id,
    options
  );
  res.status(200).json({ success: true, data: result });
});

// GET /api/v1/snippets/favorites
const getFavorites = asyncHandler(async (req, res) => {
  const options = {
    cursor: req.query.cursor,
    limit: parseInt(req.query.limit) || 20,
  };
  const result = await snippetService.getUserFavorites(req.user.id, options);
  res.status(200).json({ success: true, data: result });
});

// GET /api/v1/snippets/share/:token  (public, no auth)
const getByShareToken = asyncHandler(async (req, res) => {
  const snippet = await snippetService.getByShareToken(req.params.token);
  res.status(200).json({ success: true, data: { snippet } });
});

// GET /api/v1/snippets/:snippetId
const getOne = asyncHandler(async (req, res) => {
  const snippet = await snippetService.getSnippet(
    req.params.snippetId,
    req.user.id
  );
  res.status(200).json({ success: true, data: { snippet } });
});

// PATCH /api/v1/snippets/:snippetId
const update = asyncHandler(async (req, res) => {
  const snippet = await snippetService.updateSnippet(
    req.params.snippetId,
    req.body,
    req.user.id
  );
  res.status(200).json({ success: true, data: { snippet } });
});

// DELETE /api/v1/snippets/:snippetId
const remove = asyncHandler(async (req, res) => {
  await snippetService.deleteSnippet(req.params.snippetId, req.user.id);
  res.status(204).send();
});

// POST /api/v1/snippets/:snippetId/favorite
const toggleFavorite = asyncHandler(async (req, res) => {
  const snippet = await snippetService.toggleFavorite(
    req.params.snippetId,
    req.user.id
  );
  res.status(200).json({ success: true, data: { snippet } });
});

module.exports = {
  create,
  list,
  search,
  getFavorites,
  getByShareToken,
  getOne,
  update,
  remove,
  toggleFavorite,
};
