const express = require("express");
const router = express.Router({ mergeParams: true }); // mergeParams for :projectId

const { authenticate } = require("../middleware/authenticate");
const { requireProjectRole, requireInProject } = require("../middleware/authorize");
const { findById } = require("../repositories/docRepository");
const validate = require("../middleware/validate");
const {
  createDocSchema,
  updateDocSchema,
  collaboratorSchema,
  listDocsQuerySchema,
  searchDocsQuerySchema,
} = require("../validators/doc.validator");
const ctrl = require("../controllers/docController");

// All doc routes require authentication + project membership
router.use(authenticate);
router.use(requireProjectRole("owner", "admin", "member", "viewer"));
router.param("docId", requireInProject(findById, "Document"));

// ─── Doc CRUD ─────────────────────────────────────────────────────────────────

router.get("/search", validate(searchDocsQuerySchema, "query"), ctrl.search);

router.get("/", validate(listDocsQuerySchema, "query"), ctrl.list);

router.post(
  "/",
  requireProjectRole("owner", "admin", "member"),
  validate(createDocSchema),
  ctrl.create
);

router.get("/:docId", ctrl.getOne);

router.patch(
  "/:docId",
  requireProjectRole("owner", "admin", "member"),
  validate(updateDocSchema),
  ctrl.update
);

router.delete(
  "/:docId",
  requireProjectRole("owner", "admin", "member"),
  ctrl.remove
);

// ─── Collaborators ────────────────────────────────────────────────────────────

router.post(
  "/:docId/collaborators",
  requireProjectRole("owner", "admin", "member"),
  validate(collaboratorSchema),
  ctrl.addCollaborator
);

router.delete(
  "/:docId/collaborators/:userId",
  requireProjectRole("owner", "admin", "member"),
  ctrl.removeCollaborator
);

module.exports = router;
