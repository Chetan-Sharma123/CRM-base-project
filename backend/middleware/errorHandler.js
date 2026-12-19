const fs = require('fs');
const multer = require('multer');

function cleanupUploadedFiles(req) {
  if (req?.file?.path) {
    fs.unlink(req.file.path, () => {});
  }
  if (Array.isArray(req?.files)) {
    for (const file of req.files) {
      if (file?.path) fs.unlink(file.path, () => {});
    }
  } else if (req?.files && typeof req.files === 'object') {
    for (const group of Object.values(req.files)) {
      if (Array.isArray(group)) {
        for (const file of group) {
          if (file?.path) fs.unlink(file.path, () => {});
        }
      }
    }
  }
}

/**
 * Fallback middleware for unmatched API routes.
 */
function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Centralized Express error handler returning uniform JSON error payloads.
 */
function errorHandler(err, req, res, next) {
  cleanupUploadedFiles(req);

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Image size must not exceed 2MB';
    }
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(', ');
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `${duplicateField} already exists`;
  }

  if (statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = { notFound, errorHandler };
