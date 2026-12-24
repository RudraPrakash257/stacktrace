const mongoose = require("mongoose");

const docSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: [true, "Document title is required"],
      trim: true,
      maxlength: [300, "Title must be at most 300 characters"],
    },
    content: {
      type: String,
      default: "",
      maxlength: [500000, "Content exceeds 500KB limit"],
    },
    type: {
      type: String,
      enum: ["page", "readme", "wiki", "runbook", "adr", "other"],
      default: "page",
    },
    tags: [{ type: String, trim: true }],
    // Users who can co-edit this document
    collaborators: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    // Version history snapshot (last 10 versions stored)
    versions: [
      {
        content: String,
        savedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        savedAt: { type: Date, default: Date.now },
      },
    ],
    // Soft delete
    deletedAt: { type: Date, default: null, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v;
        delete ret.deletedAt;
        return ret;
      },
    },
  }
);

// ── Indexes ───────────────────────────────────────────────────────────────────
docSchema.index({ project: 1, type: 1 });
docSchema.index({ project: 1, author: 1 });
docSchema.index({ project: 1, _id: -1 });
docSchema.index({ project: 1, tags: 1 });
docSchema.index({ deletedAt: 1 });
docSchema.index({ title: "text", content: "text", tags: "text" });

docSchema.pre(/^find/, function () {
  if (!this.getFilter().deletedAt) this.where({ deletedAt: null });
});

module.exports = mongoose.model("Doc", docSchema);
