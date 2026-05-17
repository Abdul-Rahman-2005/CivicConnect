/**
 * Secure Upload Validation Middleware
 * Validates file types, sizes, and content headers before Cloudinary upload.
 */

const ALLOWED_MIME_TYPES = [
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'video/mp4', 'video/webm',
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

function validateUpload(req, res, next) {
  if (!req.file) return next();

  const { mimetype, size, originalname } = req.file;

  // Check mime type
  if (!ALLOWED_MIME_TYPES.includes(mimetype)) {
    return res.status(400).json({
      message: `File type "${mimetype}" is not allowed. Accepted: ${ALLOWED_MIME_TYPES.join(', ')}`,
    });
  }

  // Check file size
  if (size > MAX_FILE_SIZE) {
    return res.status(400).json({
      message: `File too large (${(size / 1024 / 1024).toFixed(1)}MB). Maximum: 10MB`,
    });
  }

  // Check extension matches mime type
  const ext = (originalname || '').split('.').pop().toLowerCase();
  const validExtensions = {
    'image/jpeg': ['jpg', 'jpeg'],
    'image/png': ['png'],
    'image/webp': ['webp'],
    'image/gif': ['gif'],
    'video/mp4': ['mp4'],
    'video/webm': ['webm'],
  };

  const allowed = validExtensions[mimetype] || [];
  if (allowed.length > 0 && !allowed.includes(ext)) {
    return res.status(400).json({
      message: `File extension ".${ext}" doesn't match content type "${mimetype}".`,
    });
  }

  next();
}

module.exports = { validateUpload, ALLOWED_MIME_TYPES, MAX_FILE_SIZE };
