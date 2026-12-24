const express = require("express");
const router = express.Router();

const { authenticate } = require("../middleware/authenticate");
const validate = require("../middleware/validate");
const {
  createSnippetSchema,
  updateSnippetSchema,
  listSnippetsQuerySchema,
  searchSnippetsQuerySchema,
} = require("../validators/snippet.validator");
const ctrl = require("../controllers/snippetController");

// ─── Public (no auth) ─────────────────────────────────────────────────────────

// Share-token view — accessible without login
router.get("/share/:token", ctrl.getByShareToken);

// ─── Authenticated routes ─────────────────────────────────────────────────────

router.use(authenticate);

router.get("/search", validate(searchSnippetsQuerySchema, "query"), ctrl.search);
router.get("/favorites", ctrl.getFavorites);

router.get("/", validate(listSnippetsQuerySchema, "query"), ctrl.list);
router.post("/", validate(createSnippetSchema), ctrl.create);

router.get("/:snippetId", ctrl.getOne);
router.patch("/:snippetId", validate(updateSnippetSchema), ctrl.update);
router.delete("/:snippetId", ctrl.remove);
router.post("/:snippetId/favorite", ctrl.toggleFavorite);

module.exports = router;
