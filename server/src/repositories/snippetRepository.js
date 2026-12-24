const Snippet = require("../models/snippet");

const findById = (id, populate = false) => {
  const q = Snippet.findById(id);
  if (populate) q.populate("author", "name email avatar");
  return q.lean();
};

const findByShareToken = (token) =>
  Snippet.findOne({ shareToken: token, isPublic: true }).populate("author", "name email avatar").lean();

const create = (dto) => Snippet.create(dto);

const updateById = (id, patch) =>
  Snippet.findByIdAndUpdate(id, patch, { returnDocument: "after", runValidators: true }).lean();

const softDelete = (id) =>
  Snippet.findByIdAndUpdate(id, { deletedAt: new Date() }).lean();

const findByProject = async (projectId, visible, options = {}) => {
  const { cursor, limit = 20, language, author, tag } = options;

  const query = { ...visible };
  if (projectId) query.project = projectId;
  if (language) query.language = language;
  if (author) query.author = author;
  if (tag) query.tags = tag;
  if (cursor) query._id = { $lt: cursor };

  const snippets = await Snippet.find(query)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .populate("author", "name email avatar")
    .lean();

  const hasMore = snippets.length > limit;
  if (hasMore) snippets.pop();
  const nextCursor = hasMore ? snippets[snippets.length - 1]._id : null;

  return { snippets, nextCursor, hasMore };
};

const search = async (queryText, projectId, visible, options = {}) => {
  const { cursor, limit = 20 } = options;
  const filter = {
    ...visible,
    $text: { $search: queryText },
    ...(projectId && { project: projectId }),
    ...(cursor && { _id: { $lt: cursor } }),
  };
  const snippets = await Snippet.find(filter, { score: { $meta: "textScore" } })
    .sort({ score: { $meta: "textScore" }, _id: -1 })
    .limit(limit + 1)
    .populate("author", "name email avatar")
    .lean();

  const hasMore = snippets.length > limit;
  if (hasMore) snippets.pop();
  const nextCursor = hasMore ? snippets[snippets.length - 1]._id : null;
  return { snippets, nextCursor, hasMore };
};

const toggleFavorite = async (snippetId, userId) => {
  const snippet = await Snippet.findById(snippetId).lean();
  if (!snippet) return null;
  const isFav = (snippet.favoritedBy || []).some((id) => id.toString() === userId.toString());
  const update = isFav
    ? { $pull: { favoritedBy: userId } }
    : { $addToSet: { favoritedBy: userId } };
  return Snippet.findByIdAndUpdate(snippetId, update, { returnDocument: "after" }).lean();
};

const findUserFavorites = async (userId, visible, options = {}) => {
  const { cursor, limit = 20 } = options;
  const query = { ...visible, favoritedBy: userId, ...(cursor && { _id: { $lt: cursor } }) };
  const snippets = await Snippet.find(query)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .populate("author", "name email avatar")
    .lean();
  const hasMore = snippets.length > limit;
  if (hasMore) snippets.pop();
  const nextCursor = hasMore ? snippets[snippets.length - 1]._id : null;
  return { snippets, nextCursor, hasMore };
};

const countByAuthor = (userId) => Snippet.countDocuments({ author: userId, deletedAt: null });

module.exports = {
  countByAuthor,
  findById,
  findByShareToken,
  create,
  updateById,
  softDelete,
  findByProject,
  search,
  toggleFavorite,
  findUserFavorites,
};
