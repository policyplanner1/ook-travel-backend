const fs = require('fs');
const path = require('path');
const multer = require('multer');

const profilePictureDir = path.join(__dirname, '..', 'uploads', 'profile-pictures');

const sanitizeFileName = (fileName = 'profile-picture') => {
  const extension = path.extname(fileName).toLowerCase();
  const baseName = path.basename(fileName, extension);

  const safeBaseName = baseName
    .replace(/[^a-zA-Z0-9-_ ]+/g, '')
    .trim()
    .replace(/\s+/g, '_') || 'profile-picture';

  const safeExtension = extension.replace(/[^a-z0-9.]/g, '');
  return `${safeBaseName}_${Date.now()}${safeExtension}`;
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(profilePictureDir, { recursive: true });
    cb(null, profilePictureDir);
  },
  filename: (_req, file, cb) => {
    cb(null, sanitizeFileName(file.originalname));
  },
});

const fileFilter = (_req, file, cb) => {
  if (file.mimetype && file.mimetype.startsWith('image/')) {
    return cb(null, true);
  }

  return cb(new Error('Only image files are allowed'));
};

module.exports = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});
