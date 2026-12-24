const Doc = require("../models/doc");

const MAX_VERSIONS = 10;

const findById = (id, populate = false) => {
  const q = Doc.findById(id);
  if (populate) q.populate("author", "name email avatar").populate("collaborators", "name email avatar");
  return q.lean();
};

const create = (dto) => Doc.create(dto);

const updateById = (id, patch) =>
  Doc.findByIdAndUpdate(id, patch, { returnDocument: "after", runValidators: true }).lean();

const softDelete = (id) =>
  Doc.findByIdAndUpdate(id, { deletedAt: new Date() }).lean();

const findByProject = async (projectId, options = {}) => {
  const { cursor, limit = 20, type, tag } = options;

  const query = { project: projectId };
  if (type) query.type = type;
  if (tag) query.tags = tag;
  if (cursor) query._id = { $lt: cursor };

  const docs = await Doc.find(query)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .populate("author", "name email avatar")
    .lean();

  const hasMore = docs.length > limit;
  if (hasMore) docs.pop();
  const nextCursor = hasMore ? docs[docs.length - 1]._id : null;

  return { docs, nextCursor, hasMore };
};

const search = async (queryText, projectId, options = {}) => {
  const { cursor, limit = 20 } = options;
  const filter = {
    $text: { $search: queryText },
    project: projectId,
    ...(cursor && { _id: { $lt: cursor } }),
  };
  const docs = await Doc.find(filter, { score: { $meta: "textScore" } })
    .sort({ score: { $meta: "textScore" }, _id: -1 })
    .limit(limit + 1)
    .lean();

  const hasMore = docs.length > limit;
  if (hasMore) docs.pop();
  const nextCursor = hasMore ? docs[docs.length - 1]._id : null;
  return { docs, nextCursor, hasMore };
};

/**
 * Save a new version snapshot. Maintains a rolling window of MAX_VERSIONS.
 */
const saveVersion = async (docId, content, userId) => {
  const doc = await Doc.findById(docId).select("versions content").lean();
  if (!doc) return;

  const versions = doc.versions || [];
  versions.push({ content: doc.content, savedBy: userId, savedAt: new Date() });

  // Keep only the last MAX_VERSIONS
  const trimmed = versions.slice(-MAX_VERSIONS);

  return Doc.findByIdAndUpdate(
    docId,
    { $set: { content, versions: trimmed } },
    { returnDocument: "after" }
  ).lean();
};

const addCollaborator = (docId, userId) =>
  Doc.findByIdAndUpdate(docId, { $addToSet: { collaborators: userId } }).lean();

const removeCollaborator = (docId, userId) =>
  Doc.findByIdAndUpdate(docId, { $pull: { collaborators: userId } }).lean();

module.exports = {
  findById,
  create,
  updateById,
  softDelete,
  findByProject,
  search,
  saveVersion,
  addCollaborator,
  removeCollaborator,
};
