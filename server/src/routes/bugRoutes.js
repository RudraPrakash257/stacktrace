const express = require("express");
const router = express.Router({ mergeParams: true }); // mergeParams for :projectId

const { authenticate } = require("../middleware/authenticate");
const { requireProjectRole, requireInProject } = require("../middleware/authorize");
const { findById } = require("../repositories/bugRepository");
const validate = require("../middleware/validate");
const {
  reportBugSchema,
  updateBugSchema,
  addCommentSchema,
  updateCommentSchema,
  listBugsQuerySchema,
} = require("../validators/bug.validator");
const ctrl = require("../controllers/bugController");

// All bug routes require authentication + project membership
router.use(authenticate);
router.use(requireProjectRole("owner", "admin", "member", "viewer"));
router.param("bugId", requireInProject(findById, "Bug"));

// ─── Bug CRUD ─────────────────────────────────────────────────────────────────

router.get(
  "/",
  validate(listBugsQuerySchema, "query"),
  ctrl.list
);

router.post(
  "/",
  requireProjectRole("owner", "admin", "member"),
  validate(reportBugSchema),
  ctrl.report
);

router.get("/:bugId", ctrl.getOne);

router.patch(
  "/:bugId",
  requireProjectRole("owner", "admin", "member"),
  validate(updateBugSchema),
  ctrl.update
);

router.delete(
  "/:bugId",
  requireProjectRole("owner", "admin"),
  ctrl.remove
);

// ─── Bug Comments ─────────────────────────────────────────────────────────────

router.post(
  "/:bugId/comments",
  requireProjectRole("owner", "admin", "member"),
  validate(addCommentSchema),
  ctrl.addComment
);

router.patch(
  "/:bugId/comments/:commentId",
  validate(updateCommentSchema),
  ctrl.updateComment
);

router.delete("/:bugId/comments/:commentId", ctrl.deleteComment);

module.exports = router;
