const projectRepo = require('../repositories/projectRepository');
const userRepo = require('../repositories/userRepository');
const taskRepo = require('../repositories/taskRepository');
const bugRepo = require('../repositories/bugRepository');
const snippetRepo = require('../repositories/snippetRepository');
const cache = require('../utils/cache');
const eventBus = require('../utils/eventBus');
const { logger } = require('../config/logger');
const { ForbiddenError, NotFoundError, ConflictError } = require('../utils/errors');
const { toUserRef } = require('../utils/dto');

const toProjectDTO = (p, requestingUserId) => {
  const members = (p.members || []).map(m => ({
    user: m.user?._id ? toUserRef(m.user) : m.user?.toString(),
    role: m.role,
    joinedAt: m.joinedAt
  }));
  let myRole;
  if (requestingUserId) {
    const membership = (p.members || []).find(m =>
      (m.user?._id?.toString() || m.user?.toString()) === requestingUserId.toString()
    );
    myRole = membership?.role || null;
  }
  return {
    id: p._id.toString(),
    name: p.name,
    slug: p.slug,
    description: p.description,
    status: p.status,
    owner: p.owner?._id ? toUserRef(p.owner) : p.owner?.toString(),
    members,
    myRole,
    tags: p.tags,
    visibility: p.visibility,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt
  };
};

/** A project change can alter the member list and every member's project list. */
const clearProjectCache = async (projectId) => {
  await cache.del('project:members:' + projectId);
  await cache.delPattern('projects:user:*');
};

const create = async (userId, dto) => {
  const projectDto = {
    ...dto,
    owner: userId,
    members: [{ user: userId, role: 'owner' }]
  };
  
  const project = await projectRepo.create(projectDto);
  eventBus.emit('project.created', project);
  
  // Invalidate project list cache for this user
  await cache.delPattern('projects:user:' + userId + ':*');

  return toProjectDTO(project, userId);
};

const getById = async (projectId, userId) => {
  const project = await projectRepo.findById(projectId, true);
  if (!project) throw new NotFoundError('Project');
  
  const isMember = project.members.some(m => m.user?._id?.toString() === userId || m.user?.toString() === userId);
  if (!isMember) throw new ForbiddenError('Not a member of this project');
  
  return toProjectDTO(project, userId);
};

const update = async (projectId, dto) => {
  const project = await projectRepo.updateById(projectId, dto);
  if (!project) throw new NotFoundError('Project');
  
  await clearProjectCache(projectId);
  return toProjectDTO(project);
};

const archive = async (projectId) => {
  const project = await projectRepo.updateById(projectId, { status: 'archived' });
  if (!project) throw new NotFoundError('Project');
  
  await clearProjectCache(projectId);
  return toProjectDTO(project);
};

const getMyProjects = async (userId, options) => {
  const cacheKey = 'projects:user:' + userId + ':' + JSON.stringify(options);
  
  const result = await cache.remember(cacheKey, 120, () => projectRepo.findUserProjects(userId, options));
  
  return {
    projects: result.projects.map(p => toProjectDTO(p, userId)),
    nextCursor: result.nextCursor,
    hasMore: result.hasMore
  };
};

const inviteMember = async (projectId, email, role, invitedBy) => {
  const user = await userRepo.findByEmail(email);
  if (!user) throw new NotFoundError('User');
  
  const project = await projectRepo.findById(projectId);
  if (!project) throw new NotFoundError('Project');
  
  const alreadyMember = project.members.some(m => m.user.toString() === user._id.toString());
  if (alreadyMember) throw new ConflictError('User is already a member');
  
  await projectRepo.addMember(projectId, { user: user._id, role });
  await clearProjectCache(projectId);
  
  eventBus.emit('project.memberInvited', { projectId, userId: user._id, role, invitedBy });
  
  return { message: 'Member invited successfully' };
};

const updateMemberRole = async (projectId, userId, role) => {
  const existing = await projectRepo.findById(projectId);
  if (!existing) throw new NotFoundError('Project');
  if (existing.owner.toString() === userId) {
    throw new ForbiddenError("The owner's role cannot be changed");
  }

  const project = await projectRepo.updateMember(projectId, userId, role);
  
  await clearProjectCache(projectId);
  return toProjectDTO(project);
};

const removeMember = async (projectId, userId, removedBy) => {
  const project = await projectRepo.findById(projectId);
  if (!project) throw new NotFoundError('Project');
  
  if (project.owner.toString() === userId) {
    throw new ForbiddenError('Cannot remove the project owner');
  }
  
  await projectRepo.removeMember(projectId, userId);
  await clearProjectCache(projectId);
  
  return { message: 'Member removed successfully' };
};

const search = async (query, userId, options) => {
  const result = await projectRepo.searchProjects(query, userId, options);
  
  return {
    projects: result.projects.map(p => toProjectDTO(p, userId)),
    nextCursor: result.nextCursor,
    hasMore: result.hasMore
  };
};

/** Dashboard totals across every project the user belongs to. */
const getStats = async (userId) => {
  const projectIds = await projectRepo.findIdsForMember(userId);
  const [openTasks, openBugs, snippets] = await Promise.all([
    taskRepo.countOpen(projectIds),
    bugRepo.countOpen(projectIds),
    snippetRepo.countByAuthor(userId),
  ]);
  return { openTasks, openBugs, snippets };
};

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
