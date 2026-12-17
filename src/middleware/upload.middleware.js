
const multer = require('multer');
const HttpError = require('../utils/http-error');

// ======================================================
// ALLOWED FILE TYPES
// ======================================================

const allowedMimeTypes = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf'
];

const maxFileSize = 10 * 1024 * 1024;

// ======================================================
// FILE TYPE MODULE
// file-type v22 is ESM-only.
// Use dynamic import in CommonJS.
// ======================================================

let fileTypeModulePromise = null;

const getFileTypeModule = () => {
  if (!fileTypeModulePromise) {
    fileTypeModulePromise = import('file-type');
  }

  return fileTypeModulePromise;
};

// ======================================================
// MULTER STORAGE
// ======================================================

const storage = multer.memoryStorage();

// ======================================================
// FILE FILTER
// ======================================================

const fileFilter = (req, file, callback) => {
  if (!allowedMimeTypes.includes(file.mimetype)) {
    return callback(
      new HttpError(
        415,
        'Unsupported file type. Only JPG, PNG, WEBP and PDF are allowed.'
      )
    );
  }

  callback(null, true);
};

// ======================================================
// MULTER CONFIGURATION
// ======================================================

const upload = multer({
  storage,
  fileFilter,

  limits: {
    fileSize: maxFileSize,
    files: 1,
    fields: 5,
    fieldNameSize: 100,
    fieldSize: 10 * 1024,
    parts: 6
  }
});

// ======================================================
// FILE SIGNATURE VALIDATION
// ======================================================

const validateFileSignature = async (req, res, next) => {
  try {
    if (!req.file) {
      return next();
    }

    // Validate uploaded file buffer.
    if (
      !Buffer.isBuffer(req.file.buffer) ||
      req.file.buffer.length === 0
    ) {
      throw new HttpError(
        400,
        'Uploaded file is empty or invalid.'
      );
    }

    // Load ESM-only file-type package dynamically.
    const { fileTypeFromBuffer } =
      await getFileTypeModule();

    // Detect actual file type from binary signature.
    const detectedType = await fileTypeFromBuffer(
      req.file.buffer
    );

    if (!detectedType) {
      throw new HttpError(
        415,
        'Unable to identify the uploaded file type.'
      );
    }

    // Validate detected MIME type.
    if (!allowedMimeTypes.includes(detectedType.mime)) {
      throw new HttpError(
        415,
        'File content does not match an allowed file type.'
      );
    }

    // Compare actual MIME with browser-provided MIME.
    if (detectedType.mime !== req.file.mimetype) {
      throw new HttpError(
        415,
        'File MIME type does not match its actual content.'
      );
    }

    // Save trusted file detection results.
    req.file.detectedMimeType = detectedType.mime;
    req.file.detectedExtension = detectedType.ext;

    return next();

  } catch (error) {
    return next(error);
  }
};

// ======================================================
// UPLOAD ERROR HANDLING
// ======================================================

const handleUploadError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {

    if (error.code === 'LIMIT_FILE_SIZE') {
      return next(
        new HttpError(
          413,
          'File size exceeds the maximum allowed size of 10 MB.'
        )
      );
    }

    if (error.code === 'LIMIT_FILE_COUNT') {
      return next(
        new HttpError(
          400,
          'Only one file can be uploaded at a time.'
        )
      );
    }

    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return next(
        new HttpError(
          400,
          'Unexpected file field. Use the field name "file".'
        )
      );
    }

    if (
      error.code === 'LIMIT_FIELD_COUNT' ||
      error.code === 'LIMIT_PART_COUNT'
    ) {
      return next(
        new HttpError(
          400,
          'Too many form fields were submitted.'
        )
      );
    }

    if (error.code === 'LIMIT_FIELD_VALUE') {
      return next(
        new HttpError(
          400,
          'A form field exceeds the allowed size.'
        )
      );
    }

    return next(
      new HttpError(
        400,
        'File upload failed validation.'
      )
    );
  }

  return next(error);
};

// ======================================================
// UPLOAD MIDDLEWARE FACTORY
// ======================================================

const uploadSingle = (fieldName = 'file') => {
  return [
    (req, res, next) => {
      upload.single(fieldName)(req, res, (error) => {
        if (error) {
          return handleUploadError(
            error,
            req,
            res,
            next
          );
        }

        return next();
      });
    },

    validateFileSignature
  ];
};

// ======================================================
// EXPORTS
// ======================================================

module.exports = {
  single: uploadSingle
};
