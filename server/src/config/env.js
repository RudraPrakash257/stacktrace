const { z } = require("zod");

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().default(5000),

  // MongoDB
  MONGO_URI: z.string().url("MONGO_URI must be a valid URI"),

  // JWT
  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must be ≥ 32 chars"),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, "JWT_REFRESH_SECRET must be ≥ 32 chars"),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),

  // CORS
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  CLIENT_URL: z.string().default("http://localhost:5173"),

  // Redis (optional — graceful degradation if not set)
  REDIS_URL: z.string().optional(),

  // Email
  EMAIL_HOST: z.string().default("smtp.ethereal.email"),
  EMAIL_PORT: z.coerce.number().default(587),
  EMAIL_USER: z.string().optional(),
  EMAIL_PASS: z.string().optional(),
  EMAIL_FROM: z.string().default("StackTrace <noreply@stacktrace.dev>"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const formatted = parsed.error.errors
    .map((e) => `  • ${e.path.join(".")}: ${e.message}`)
    .join("\n");
  console.error("\n❌ Invalid environment variables:\n" + formatted + "\n");
  process.exit(1);
}

module.exports = parsed.data;
