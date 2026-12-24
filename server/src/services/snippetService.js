const snippetRepo = require("../repositories/snippetRepository");
const projectRepo = require("../repositories/projectRepository");
const { toUserRef } = require("../utils/dto");
const { NotFoundError, ForbiddenError } = require("../utils/errors");
const eventBus = require("../utils/eventBus");

const toSnippetDTO = (s) => ({
  id: s._id.toString(),
  project: s.project?.toString() || null,
  author: s.author?._id ? toUserRef(s.author) : s.author?.toString(),
  title: s.title,
  description: s.description,
  code: s.code,
  language: s.language,
  tags: s.tags || [],
  favoriteCount: s.favoritedBy?.length || 0,
  isPublic: s.isPublic,
  shareToken: s.isPublic ? s.shareToken : undefined,
  createdAt: s.createdAt,
  updatedAt: s.updatedAt,
});

/** MongoDB filter for what a user may see: their own, public ones, and their projects'. */
const visibleTo = async (userId) => ({
  $or: [
    { author: userId },
    { isPublic: true },
    { project: { $in: await projectRepo.findIdsForMember(userId) } },
  ],
});

const assertCanSee = async (snippet, userId) => {
  const authorId = (snippet.author?._id || snippet.author)?.toString();
  if (snippet.isPublic || authorId === userId) return;
  const projectIds = snippet.project ? await projectRepo.findIdsForMember(userId) : [];
  if (!projectIds.some((id) => id.equals(snippet.project))) throw new ForbiddenError();
};

const assertCanAddTo = async (projectId, userId) => {
  if (!projectId) return;
  const projectIds = await projectRepo.findIdsForMember(userId, ["owner", "admin", "member"]);
  if (!projectIds.some((id) => id.equals(projectId))) throw new ForbiddenError();
};

const createSnippet = async (dto, userId) => {
  await assertCanAddTo(dto.project, userId);
  const snippet = await snippetRepo.create({ ...dto, author: userId });
  eventBus.emit("snippet.created", {
    snippet,
    projectId: dto.project,
    actorId: userId,
  });
  return toSnippetDTO(snippet.toObject ? snippet.toObject() : snippet);
};

const getSnippet = async (snippetId, userId) => {
  const snippet = await snippetRepo.findById(snippetId, true);
  if (!snippet) throw new NotFoundError("Snippet");
  await assertCanSee(snippet, userId);
  return toSnippetDTO(snippet);
};

const getByShareToken = async (token) => {
  const snippet = await snippetRepo.findByShareToken(token);
  if (!snippet) throw new NotFoundError("Snippet");
  return toSnippetDTO(snippet);
};

const updateSnippet = async (snippetId, dto, userId) => {
  const snippet = await snippetRepo.findById(snippetId);
  if (!snippet) throw new NotFoundError("Snippet");
  if (snippet.author.toString() !== userId) throw new ForbiddenError();
  await assertCanAddTo(dto.project, userId);

  await snippetRepo.updateById(snippetId, dto);
  const updated = await snippetRepo.findById(snippetId, true);
  return toSnippetDTO(updated);
};

const deleteSnippet = async (snippetId, userId) => {
  const snippet = await snippetRepo.findById(snippetId);
  if (!snippet) throw new NotFoundError("Snippet");
  if (snippet.author.toString() !== userId) throw new ForbiddenError();
  await snippetRepo.softDelete(snippetId);
};

const listSnippets = async (projectId, userId, options) => {
  const { snippets, nextCursor, hasMore } = await snippetRepo.findByProject(projectId, await visibleTo(userId), options);
  return { snippets: snippets.map(toSnippetDTO), nextCursor, hasMore };
};

const searchSnippets = async (query, projectId, userId, options) => {
  const { snippets, nextCursor, hasMore } = await snippetRepo.search(query, projectId, await visibleTo(userId), options);
  return { snippets: snippets.map(toSnippetDTO), nextCursor, hasMore };
};

const toggleFavorite = async (snippetId, userId) => {
  const snippet = await snippetRepo.findById(snippetId);
  if (!snippet) throw new NotFoundError("Snippet");
  await assertCanSee(snippet, userId);
  const updated = await snippetRepo.toggleFavorite(snippetId, userId);
  return toSnippetDTO(updated);
};

const getUserFavorites = async (userId, options) => {
  const { snippets, nextCursor, hasMore } = await snippetRepo.findUserFavorites(userId, await visibleTo(userId), options);
  return { snippets: snippets.map(toSnippetDTO), nextCursor, hasMore };
};

module.exports = {
  createSnippet,
  getSnippet,
  getByShareToken,
  updateSnippet,
  deleteSnippet,
  listSnippets,
  searchSnippets,
  toggleFavorite,
  getUserFavorites,
};
