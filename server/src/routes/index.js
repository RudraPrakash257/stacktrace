const express = require("express");
const { apiLimiter } = require("../middleware/rateLimiter");

const router = express.Router();

// Apply global API rate limiting to all /api/v1/* routes
router.use(apiLimiter);

// ─── Module routers ───────────────────────────────────────────────────────────

router.use("/auth",     require("./authroutes"));
router.use("/users",    require("./userRoutes"));
router.use("/snippets", require("./snippetRoutes"));

// Project router + project-scoped sub-resources
// mergeParams is set on task/bug/doc routers so they inherit :projectId
const projectRouter = require("./projectRoutes");
router.use("/projects", projectRouter);

projectRouter.use("/:projectId/tasks",   require("./taskRoutes"));
projectRouter.use("/:projectId/bugs",    require("./bugRoutes"));
projectRouter.use("/:projectId/docs",    require("./docRoutes"));

module.exports = router;
