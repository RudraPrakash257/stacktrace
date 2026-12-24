const { z } = require("zod");

const LANGUAGES = [
  "javascript", "typescript", "python", "java", "c", "cpp", "csharp", "go",
  "rust", "ruby", "php", "swift", "kotlin", "scala", "r", "shell", "sql",
  "html", "css", "json", "yaml", "xml", "markdown", "plaintext", "other",
];

const createSnippetSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().max(1000).optional(),
  code: z.string().min(1).max(100000),
  language: z.enum(LANGUAGES),
  tags: z.array(z.string().max(30)).max(10).optional(),
  isPublic: z.boolean().default(false),
  project: z.string().length(24, "Invalid project ID").optional(),
});

const updateSnippetSchema = createSnippetSchema.partial();

const listSnippetsQuerySchema = z.object({
  language: z.enum(LANGUAGES).optional(),
  tag: z.string().optional(),
  project: z.string().length(24, "Invalid project ID").optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const searchSnippetsQuerySchema = z.object({
  q: z.string().min(1).max(200),
  project: z.string().length(24, "Invalid project ID").optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = {
  createSnippetSchema,
  updateSnippetSchema,
  listSnippetsQuerySchema,
  searchSnippetsQuerySchema,
};
