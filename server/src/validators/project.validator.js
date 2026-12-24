const { z } = require('zod');

const createProjectSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(1000).optional(),
  tags: z.array(z.string()).optional(),
  visibility: z.enum(['private', 'team']).optional()
});

const updateProjectSchema = createProjectSchema.partial();

const inviteMemberSchema = z.object({
  email: z.string().email(),
  role: z.enum(['admin', 'member', 'viewer']).optional().default('member')
});

const updateMemberRoleSchema = z.object({
  role: z.enum(['admin', 'member', 'viewer'])
});

const searchProjectsSchema = z.object({
  q: z.string().min(1).max(200),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

module.exports = {
  searchProjectsSchema,
  createProjectSchema,
  updateProjectSchema,
  inviteMemberSchema,
  updateMemberRoleSchema
};
