const express = require('express');
const projectController = require('../controllers/projectController');
const { authenticate } = require('../middleware/authenticate');
const validate = require('../middleware/validate');
const { requireProjectRole } = require('../middleware/authorize');
const {
  createProjectSchema,
  searchProjectsSchema,
  updateProjectSchema,
  inviteMemberSchema,
  updateMemberRoleSchema
} = require('../validators/project.validator');

const router = express.Router();

router.use(authenticate);

router.post('/', validate(createProjectSchema), projectController.create);
router.get('/', projectController.getMyProjects);
router.get('/search', validate(searchProjectsSchema, 'query'), projectController.search);
router.get('/stats', projectController.getStats);
router.get('/:projectId', projectController.getById);

router.patch('/:projectId', requireProjectRole('owner', 'admin'), validate(updateProjectSchema), projectController.update);
router.post('/:projectId/archive', requireProjectRole('owner'), projectController.archive);
router.post('/:projectId/members', requireProjectRole('owner', 'admin'), validate(inviteMemberSchema), projectController.inviteMember);
router.patch('/:projectId/members/:userId', requireProjectRole('owner', 'admin'), validate(updateMemberRoleSchema), projectController.updateMemberRole);
router.delete('/:projectId/members/:userId', requireProjectRole('owner', 'admin'), projectController.removeMember);

module.exports = router;
