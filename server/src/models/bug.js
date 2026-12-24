const mongoose = require("mongoose");

const screenshotSchema = new mongoose.Schema({
  url: { type: String, required: true },
  name: { type: String },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  uploadedAt: { type: Date, default: Date.now },
});

const commentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, required: true, maxlength: 5000 },
    editedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const bugSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    title: {
      type: String,
      required: [true, "Bug title is required"],
      trim: true,
      maxlength: [200, "Title must be at most 200 characters"],
    },
    description: {
      type: String,
      required: [true, "Bug description is required"],
      maxlength: 10000,
    },
    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    status: {
      type: String,
      enum: ["open", "in_progress", "resolved", "closed", "wontfix"],
      default: "open",
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    screenshots: [screenshotSchema],
    comments: [commentSchema],
    resolution: {
      summary: { type: String, default: null },
      resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
      resolvedAt: { type: Date, default: null },
    },
    labels: [{ type: String, trim: true }],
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
bugSchema.index({ project: 1, status: 1 });
bugSchema.index({ project: 1, severity: 1 });
bugSchema.index({ project: 1, assignee: 1 });
bugSchema.index({ project: 1, reporter: 1 });
bugSchema.index({ project: 1, _id: -1 });
bugSchema.index({ deletedAt: 1 });

bugSchema.pre(/^find/, function () {
  if (!this.getFilter().deletedAt) this.where({ deletedAt: null });
});

module.exports = mongoose.model("Bug", bugSchema);
