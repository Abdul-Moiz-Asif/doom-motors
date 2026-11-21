const multer = require('multer');

const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, callback) {
    if (!allowedImageTypes.has(file.mimetype)) {
      const error = new Error('Only JPEG, PNG, and WEBP images are allowed');
      error.statusCode = 400;
      return callback(error);
    }
    return callback(null, true);
  },
});

module.exports = upload;
