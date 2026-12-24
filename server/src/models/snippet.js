const mongoose = require("mongoose");
const { v4: uuidv4 } = require("uuid");

const snippetSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      default: null,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: [true, "Snippet title is required"],
      trim: true,
      maxlength: [200, "Title must be at most 200 characters"],
    },
    description: { type: String, maxlength: 2000, default: null },
    code: {
      type: String,
      required: [true, "Code is required"],
      maxlength: [100000, "Code exceeds 100KB limit"],
    },
    language: {
      type: String,
      required: [true, "Language is required"],
      trim: true,
      lowercase: true,
    },
    tags: [{ type: String, trim: true, lowercase: true }],
    // Users who have favorited this snippet
    favoritedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    // Public sharing
    isPublic: { type: Boolean, default: false },
    shareToken: {
      type: String,
      default: () => uuidv4(),
      unique: true,
    },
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
snippetSchema.index({ project: 1, language: 1 });
snippetSchema.index({ project: 1, author: 1 });
snippetSchema.index({ author: 1, _id: -1 });

snippetSchema.index({ tags: 1 });
snippetSchema.index({ deletedAt: 1 });
// Text index for full-text search
snippetSchema.index(
  { title: "text", description: "text", tags: "text" },
  { language_override: "textSearchLanguage" }
);

snippetSchema.pre(/^find/, function () {
  if (!this.getFilter().deletedAt) this.where({ deletedAt: null });
});

// Virtual: favoriteCount
snippetSchema.virtual("favoriteCount").get(function () {
  return this.favoritedBy?.length || 0;
});

module.exports = mongoose.model("Snippet", snippetSchema);
