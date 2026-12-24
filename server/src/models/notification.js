const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: [
        "task_assigned",
        "bug_assigned",
        "mention",
        "project_invite",
        "comment",
        "status_changed",
        "bug_resolved",
      ],
      required: true,
    },
    title: { type: String, required: true },
    body: { type: String, required: true },
    // Contextual links so the frontend can navigate to the source
    metadata: {
      projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project" },
      taskId: { type: mongoose.Schema.Types.ObjectId, ref: "Task" },
      bugId: { type: mongoose.Schema.Types.ObjectId, ref: "Bug" },
      actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      actorName: { type: String },
    },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
    // Soft delete (for cleanup jobs)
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
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 }); // inbox
notificationSchema.index({ recipient: 1, createdAt: -1 });              // all notifications
notificationSchema.index({ deletedAt: 1 });                             // cleanup job

notificationSchema.pre(/^find/, function () {
  if (!this.getFilter().deletedAt) this.where({ deletedAt: null });
});

module.exports = mongoose.model("Notification", notificationSchema);
