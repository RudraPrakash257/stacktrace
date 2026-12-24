const { z } = require("zod");

const TASK_STATUSES = ["todo", "in_progress", "in_review", "done", "cancelled"];
const TASK_PRIORITIES = ["low", "medium", "high", "critical"];

const createTaskSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().max(5000).optional(),
  status: z.enum(TASK_STATUSES).default("todo"),
  priority: z.enum(TASK_PRIORITIES).default("medium"),
  labels: z.array(z.string().max(30)).max(10).optional(),
  assignees: z.array(z.string().length(24, "Invalid user ID")).optional(),
  dueDate: z.coerce.date().optional(),
  estimatedHours: z.number().min(0).max(9999).optional(),
});

const updateTaskSchema = createTaskSchema.partial();

const addCommentSchema = z.object({
  body: z.string().min(1).max(5000),
});

const updateCommentSchema = z.object({
  body: z.string().min(1).max(5000),
});

const listTasksQuerySchema = z.object({
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  assignee: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = {
  createTaskSchema,
  updateTaskSchema,
  addCommentSchema,
  updateCommentSchema,
  listTasksQuerySchema,
};
