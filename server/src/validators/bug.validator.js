const { z } = require("zod");

const BUG_SEVERITIES = ["low", "medium", "high", "critical"];
const BUG_STATUSES = ["open", "in_progress", "resolved", "closed", "wontfix"];

const reportBugSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().min(10).max(10000),
  severity: z.enum(BUG_SEVERITIES).default("medium"),
  labels: z.array(z.string().max(30)).max(10).optional(),
  assignee: z.string().length(24, "Invalid user ID").optional(),
});

const updateBugSchema = z.object({
  title: z.string().min(2).max(200).optional(),
  description: z.string().min(10).max(10000).optional(),
  severity: z.enum(BUG_SEVERITIES).optional(),
  status: z.enum(BUG_STATUSES).optional(),
  labels: z.array(z.string().max(30)).max(10).optional(),
  assignee: z.string().length(24, "Invalid user ID").optional().nullable(),
});

const addCommentSchema = z.object({
  body: z.string().min(1).max(5000),
});

const updateCommentSchema = z.object({
  body: z.string().min(1).max(5000),
});

const listBugsQuerySchema = z.object({
  status: z.enum(BUG_STATUSES).optional(),
  severity: z.enum(BUG_SEVERITIES).optional(),
  assignee: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = {
  reportBugSchema,
  updateBugSchema,
  addCommentSchema,
  updateCommentSchema,
  listBugsQuerySchema,
};
