const mongoose = require("mongoose");

// ─── Shared sub-schemas ───────────────────────────────────────────────────────

const commentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, required: true, maxlength: 5000 },
    editedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const attachmentSchema = new mongoose.Schema({
  url: { type: String, required: true },
  name: { type: String, required: true },
  size: { type: Number },
  mimetype: { type: String },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  uploadedAt: { type: Date, default: Date.now },
});

const historyEntrySchema = new mongoose.Schema({
  field: { type: String, required: true },
  oldValue: { type: mongoose.Schema.Types.Mixed },
  newValue: { type: mongoose.Schema.Types.Mixed },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  changedAt: { type: Date, default: Date.now },
});

// ─── Task Schema ──────────────────────────────────────────────────────────────

const taskSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
      maxlength: [200, "Title must be at most 200 characters"],
    },
    description: { type: String, maxlength: 10000, default: null },
    status: {
      type: String,
      enum: ["todo", "in_progress", "in_review", "done", "cancelled"],
      default: "todo",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    labels: [{ type: String, trim: true }],
    assignees: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    dueDate: { type: Date, default: null },
    estimatedHours: { type: Number, default: null, min: 0 },
    loggedHours: { type: Number, default: 0, min: 0 },
    attachments: [attachmentSchema],
    comments: [commentSchema],
    history: [historyEntrySchema],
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
taskSchema.index({ project: 1, status: 1 });
taskSchema.index({ project: 1, assignees: 1 });
taskSchema.index({ project: 1, dueDate: 1 });
taskSchema.index({ project: 1, priority: 1 });
taskSchema.index({ project: 1, _id: -1 }); // cursor pagination
taskSchema.index({ deletedAt: 1 });

// ── Soft-delete pre-query hook ────────────────────────────────────────────────
taskSchema.pre(/^find/, function () {
  if (!this.getFilter().deletedAt) this.where({ deletedAt: null });
});

module.exports = mongoose.model("Task", taskSchema);
