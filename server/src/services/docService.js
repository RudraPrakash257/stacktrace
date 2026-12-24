const docRepo = require("../repositories/docRepository");
const { toUserRef } = require("../utils/dto");
const { NotFoundError, ForbiddenError } = require("../utils/errors");
const eventBus = require("../utils/eventBus");

const toDocDTO = (doc) => ({
  id: doc._id.toString(),
  project: doc.project?.toString(),
  author: doc.author?._id ? toUserRef(doc.author) : doc.author?.toString(),
  title: doc.title,
  content: doc.content,
  type: doc.type,
  tags: doc.tags || [],
  collaborators: (doc.collaborators || []).map((c) =>
    c?._id ? toUserRef(c) : c?.toString()
  ),
  versions: (doc.versions || []).map((v) => ({
    savedBy: v.savedBy?.toString(),
    savedAt: v.savedAt,
  })),
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

const createDoc = async (projectId, dto, userId) => {
  const doc = await docRepo.create({ ...dto, project: projectId, author: userId });
  eventBus.emit("doc.created", { doc, projectId, actorId: userId });
  return toDocDTO(doc.toObject ? doc.toObject() : doc);
};

const getDoc = async (docId) => {
  const doc = await docRepo.findById(docId, true);
  if (!doc) throw new NotFoundError("Document");
  return toDocDTO(doc);
};

const updateDoc = async (docId, dto, userId) => {
  const doc = await docRepo.findById(docId);
  if (!doc) throw new NotFoundError("Document");

  // Check edit permission: author or collaborator
  const isAuthor = doc.author.toString() === userId;
  const isCollaborator = doc.collaborators?.some((c) => c.toString() === userId);
  if (!isAuthor && !isCollaborator) throw new ForbiddenError();

  // If content is being changed, save a version snapshot
  if (dto.content !== undefined && dto.content !== doc.content) {
    await docRepo.saveVersion(docId, dto.content, userId);
  }

  await docRepo.updateById(docId, dto);
  eventBus.emit("doc.updated", { docId, projectId: doc.project, actorId: userId });
  return toDocDTO(await docRepo.findById(docId, true));
};

const deleteDoc = async (docId, userId, projectRole) => {
  const doc = await docRepo.findById(docId);
  if (!doc) throw new NotFoundError("Document");
  const canDelete = doc.author.toString() === userId || ["owner", "admin"].includes(projectRole);
  if (!canDelete) throw new ForbiddenError();
  await docRepo.softDelete(docId);
  eventBus.emit("doc.deleted", { docId, projectId: doc.project, actorId: userId });
};

const listDocs = async (projectId, options) => {
  const { docs, nextCursor, hasMore } = await docRepo.findByProject(projectId, options);
  return { docs: docs.map(toDocDTO), nextCursor, hasMore };
};

const searchDocs = async (query, projectId, options) => {
  const { docs, nextCursor, hasMore } = await docRepo.search(query, projectId, options);
  return { docs: docs.map(toDocDTO), nextCursor, hasMore };
};

const addCollaborator = async (docId, userId, requesterId) => {
  const doc = await docRepo.findById(docId);
  if (!doc) throw new NotFoundError("Document");
  if (doc.author.toString() !== requesterId) throw new ForbiddenError();
  await docRepo.addCollaborator(docId, userId);
  return getDoc(docId);
};

const removeCollaborator = async (docId, userId, requesterId) => {
  const doc = await docRepo.findById(docId);
  if (!doc) throw new NotFoundError("Document");
  if (doc.author.toString() !== requesterId) throw new ForbiddenError();
  await docRepo.removeCollaborator(docId, userId);
  return getDoc(docId);
};

module.exports = {
  createDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  listDocs,
  searchDocs,
  addCollaborator,
  removeCollaborator,
};
