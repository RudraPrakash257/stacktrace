// Fixed test values, set before the app reads .env, so tests never reach a real database
Object.assign(process.env, {
  NODE_ENV: "test",
  MONGO_URI: "mongodb://unused.invalid/test",
  JWT_ACCESS_SECRET: "test-only-access-secret-32-characters",
  JWT_REFRESH_SECRET: "test-only-refresh-secret-32-characters",
  REDIS_URL: "",
  EMAIL_USER: "",
  EMAIL_PASS: "",
});
