const { z } = require("zod");

const DOC_TYPES = ["page", "readme", "wiki", "runbook", "adr", "other"];


const createDocSchema = z.object({
  title: z.string().min(2).max(200),
  content: z.string().max(500000).default(""),
  type: z.enum(DOC_TYPES).default("page"),
  tags: z.array(z.string().max(30)).max(20).optional(),
});

const updateDocSchema = z.object({
  title: z.string().min(2).max(200).optional(),
  content: z.string().max(500000).optional(),
  type: z.enum(DOC_TYPES).optional(),
  tags: z.array(z.string().max(30)).max(20).optional(),
});

const collaboratorSchema = z.object({
  userId: z.string().length(24, "Invalid user ID"),
});

const listDocsQuerySchema = z.object({
  type: z.enum(DOC_TYPES).optional(),
  tag: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const searchDocsQuerySchema = z.object({
  q: z.string().min(1).max(200),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = {
  createDocSchema,
  updateDocSchema,
  collaboratorSchema,
  listDocsQuerySchema,
  searchDocsQuerySchema,
};
