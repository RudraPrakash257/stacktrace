// RBAC middleware factory.
// requireProjectRole(...roles) - loads project from DB (or cache), checks if req.user is a member with one of the specified roles.
// requireGlobalRole(...roles) - checks req.user.role against allowed roles.

const Project = require('../models/project');
const { ForbiddenError, NotFoundError } = require('../utils/errors');
const cache = require('../utils/cache');

const ROLE_HIERARCHY = { owner: 4, admin: 3, member: 2, viewer: 1 };

// requireProjectRole('owner', 'admin') — user must have owner OR admin role in the project
const requireProjectRole = (...roles) => async (req, res, next) => {
  try {
    const projectId = req.params.projectId || req.params.id;
    const userId = req.user.id;

    // Cache the member list
    const cacheKey = 'project:members:' + projectId;
    let members = await cache.get(cacheKey);

    if (!members) {
      const project = await Project.findById(projectId).select('members owner deletedAt').lean();
      if (!project) throw new NotFoundError('Project');
      members = project.members;
      await cache.set(cacheKey, members, 300); // 5 min TTL
    }

    const memberEntry = members.find(m => m.user.toString() === userId);
    if (!memberEntry) throw new ForbiddenError('You are not a member of this project');

    const hasRole = roles.includes(memberEntry.role);
    if (!hasRole) throw new ForbiddenError(`Required role: ${roles.join(' or ')}`);

    req.projectRole = memberEntry.role; // attach for downstream use
    next();
  } catch (err) {
    next(err);
  }
};

const requireGlobalRole = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(new ForbiddenError(`Required global role: ${roles.join(' or ')}`));
  }
  next();
};

// For router.param: the item must belong to the project in the URL. Without this, a member of
// one project could reach another project's items through their own project's URL.
const requireInProject = (findById, name) => async (req, _res, next, id) => {
  try {
    const item = await findById(id);
    if (item?.project?.toString() !== req.params.projectId) throw new NotFoundError(name);
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { requireProjectRole, requireGlobalRole, requireInProject };
