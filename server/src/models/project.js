const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 100
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  description: {
    type: String,
    maxlength: 1000,
    default: null
  },
  status: {
    type: String,
    enum: ['active', 'archived'],
    default: 'active'
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['owner', 'admin', 'member', 'viewer'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  tags: [{
    type: String,
    trim: true
  }],
  visibility: {
    type: String,
    enum: ['private', 'team'],
    default: 'private'
  },
  deletedAt: {
    type: Date,
    default: null,
    select: false
  }
}, {
  timestamps: true
});


projectSchema.index({ 'members.user': 1 });
projectSchema.index({ owner: 1 });
projectSchema.index({ owner: 1, status: 1 });
projectSchema.index({ 'members.user': 1, status: 1 });
projectSchema.index({ deletedAt: 1 });

projectSchema.pre('find', function() {
  this.where({ deletedAt: null });
});

projectSchema.pre('findOne', function() {
  this.where({ deletedAt: null });
});

projectSchema.pre('validate', function() {
  if (!this.slug && this.name) {
    this.slug = this.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now().toString(36);
  }
});

projectSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    delete ret.deletedAt;
    return ret;
  }
});

module.exports = mongoose.model('Project', projectSchema);
