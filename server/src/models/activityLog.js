const mongoose = require("mongoose");

const activityLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    entityType: {
      type: String,
      enum: ["task", "bug", "snippet", "doc", "project", "member"],
      required: true,
    },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
    entityTitle: { type: String }, // denormalized for display
    action: {
      type: String,
      enum: [
        "created", "updated", "deleted",
        "status_changed", "assigned", "commented",
        "invited", "removed", "role_changed",
        "resolved", "archived", "favorited",
      ],
      required: true,
    },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  {
    // No updatedAt needed — activity logs are append-only
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// ── Indexes ───────────────────────────────────────────────────────────────────
activityLogSchema.index({ project: 1, createdAt: -1 }); // project feed
activityLogSchema.index({ actor: 1, createdAt: -1 });    // user activity
activityLogSchema.index({ entityType: 1, entityId: 1 }); // entity history
activityLogSchema.index({ createdAt: -1 });               // global feed

module.exports = mongoose.model("ActivityLog", activityLogSchema);
