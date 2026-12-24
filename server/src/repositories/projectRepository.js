const Project = require('../models/project');
const mongoose = require('mongoose');
const escapeRegex = require('../utils/escapeRegex');

const findById = (id, populate = false) => {
  let query = Project.findById(id);
  if (populate) {
    query = query
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar');
  }
  return query.lean();
};

const findBySlug = (slug) => {
  return Project.findOne({ slug }).lean();
};

const create = async (dto) => {
  const project = await Project.create(dto);
  return project.toObject();
};

const updateById = (id, patch) => {
  return Project.findByIdAndUpdate(id, patch, { returnDocument: 'after' }).lean();
};

const softDelete = (id) => {
  return Project.findByIdAndUpdate(id, { deletedAt: new Date() }, { returnDocument: 'after' }).lean();
};

const findUserProjects = async (userId, { status, cursor, limit = 20 }) => {
  const filter = { 'members.user': userId };
  if (status) filter.status = status;
  if (cursor) filter._id = { $lt: cursor };

  const projects = await Project.find(filter)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .populate('owner', 'name email avatar')
    .populate('members.user', 'name email avatar')
    .lean();

  const hasMore = projects.length > limit;
  if (hasMore) {
    projects.pop();
  }
  
  const nextCursor = projects.length > 0 ? projects[projects.length - 1]._id : null;
  return { projects, nextCursor, hasMore };
};

const addMember = (projectId, memberDoc) => {
  return Project.findByIdAndUpdate(
    projectId,
    { $push: { members: memberDoc } },
    { returnDocument: 'after' }
  ).lean();
};

const updateMember = (projectId, userId, role) => {
  return Project.findOneAndUpdate(
    { _id: projectId },
    { $set: { 'members.$[elem].role': role } },
    { arrayFilters: [{ 'elem.user': userId }], returnDocument: 'after' }
  ).lean();
};

const removeMember = (projectId, userId) => {
  return Project.findByIdAndUpdate(
    projectId,
    { $pull: { members: { user: userId } } },
    { returnDocument: 'after' }
  ).lean();
};

const searchProjects = async (query, userId, { cursor, limit = 20 }) => {
  const escaped = escapeRegex(query);
  const filter = {
    'members.user': userId,
    $or: [
      { name: { $regex: escaped, $options: 'i' } },
      { description: { $regex: escaped, $options: 'i' } }
    ]
  };
  
  if (cursor) filter._id = { $lt: cursor };

  const projects = await Project.find(filter)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .lean();

  const hasMore = projects.length > limit;
  if (hasMore) {
    projects.pop();
  }
  
  const nextCursor = projects.length > 0 ? projects[projects.length - 1]._id : null;
  return { projects, nextCursor, hasMore };
};

/** IDs of the projects a user belongs to, optionally only with some roles. */
const findIdsForMember = (userId, roles) =>
  Project.find({ members: { $elemMatch: { user: userId, ...(roles && { role: { $in: roles } }) } } }).distinct('_id');

const countByStatus = (userId) => {
  return Project.aggregate([
    { $match: { 'members.user': new mongoose.Types.ObjectId(userId), deletedAt: null } },
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]);
};

module.exports = {
  findById,
  findBySlug,
  create,
  updateById,
  softDelete,
  findUserProjects,
  addMember,
  updateMember,
  removeMember,
  searchProjects,
  countByStatus,
  findIdsForMember
};
