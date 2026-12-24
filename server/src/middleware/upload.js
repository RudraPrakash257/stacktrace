const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { ValidationError } = require("../utils/errors");

// Ensure upload directory exists
const UPLOAD_DIR = path.join(__dirname, "../../uploads/avatars");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// The extension comes from the checked type, never from the user's file name
const EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const userId = req.user?.id || "unknown";
    cb(null, `avatar-${userId}-${Date.now()}${EXTENSIONS[file.mimetype]}`);
  },
});

const imageFilter = (_req, file, cb) => {
  if (EXTENSIONS[file.mimetype]) {
    cb(null, true);
  } else {
    cb(
      new ValidationError("Only JPEG, PNG, WebP and GIF images are allowed"),
      false
    );
  }
};

const avatarUpload = multer({
  storage,
  fileFilter: imageFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 1,
  },
});

module.exports = { avatarUpload };
