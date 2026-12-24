const { z } = require('zod');

const updateProfileSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  bio: z.string().max(500).optional(),
  skills: z.array(z.string()).optional(),
  githubUrl: z.union([z.string().url(), z.literal('')]).optional(),
  location: z.string().optional(),
  websiteUrl: z.union([z.string().url(), z.literal('')]).optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string()
    .min(8)
    .regex(/[a-z]/, 'Must contain lowercase')
    .regex(/[A-Z]/, 'Must contain uppercase')
    .regex(/[0-9]/, 'Must contain digit'),
  confirmPassword: z.string(),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword']
});

const searchUsersSchema = z.object({
  q: z.string().min(2),
  limit: z.coerce.number().int().min(1).max(50).default(10)
});

module.exports = {
  updateProfileSchema,
  changePasswordSchema,
  searchUsersSchema
};
