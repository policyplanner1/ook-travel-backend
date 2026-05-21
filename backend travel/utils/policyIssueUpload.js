const fs = require('fs');
const path = require('path');
const multer = require('multer');

const bulkUploadDir = path.join(__dirname, '..', 'uploads', 'policy-issue', 'bulk');

const sanitizeFileName = (fileName = 'document') => {
  const extension = path.extname(fileName);
  const baseName = path.basename(fileName, extension);

  const safeBaseName = baseName
    .replace(/[^a-zA-Z0-9-_ ]+/g, '')
    .trim()
    .replace(/\s+/g, '_') || 'document';

  const safeExtension = extension.replace(/[^a-zA-Z0-9.]/g, '');
  return `${safeBaseName}_${Date.now()}${safeExtension}`;
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(bulkUploadDir, { recursive: true });
    cb(null, bulkUploadDir);
  },
  filename: (_req, file, cb) => {
    cb(null, sanitizeFileName(file.originalname));
  },
});

module.exports = multer({ storage });
