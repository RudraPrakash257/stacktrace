const express = require("express");
const router = express.Router({ mergeParams: true }); // mergeParams for :projectId

const { authenticate } = require("../middleware/authenticate");
const { requireProjectRole, requireInProject } = require("../middleware/authorize");
const { findById } = require("../repositories/taskRepository");
const validate = require("../middleware/validate");
const {
  createTaskSchema,
  updateTaskSchema,
  addCommentSchema,
  updateCommentSchema,
  listTasksQuerySchema,
} = require("../validators/task.validator");
const ctrl = require("../controllers/taskController");

// All task routes require authentication + project membership
router.use(authenticate);
router.use(requireProjectRole("owner", "admin", "member", "viewer"));
router.param("taskId", requireInProject(findById, "Task"));

// ─── Task CRUD ────────────────────────────────────────────────────────────────

router.get(
  "/",
  validate(listTasksQuerySchema, "query"),
  ctrl.list
);

router.post(
  "/",
  requireProjectRole("owner", "admin", "member"),
  validate(createTaskSchema),
  ctrl.create
);

router.get("/:taskId", ctrl.getOne);

router.patch(
  "/:taskId",
  requireProjectRole("owner", "admin", "member"),
  validate(updateTaskSchema),
  ctrl.update
);

router.delete(
  "/:taskId",
  requireProjectRole("owner", "admin"),
  ctrl.remove
);

// ─── Task Comments ────────────────────────────────────────────────────────────

router.post(
  "/:taskId/comments",
  requireProjectRole("owner", "admin", "member"),
  validate(addCommentSchema),
  ctrl.addComment
);

router.patch(
  "/:taskId/comments/:commentId",
  validate(updateCommentSchema),
  ctrl.updateComment
);

router.delete("/:taskId/comments/:commentId", ctrl.deleteComment);

module.exports = router;
