const cloudinary = require('../config/cloudinary');
const HttpError = require('../utils/http-error');

// Maximum allowed upload size: 10 MB.
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Supported Cloudinary resource types.
const ALLOWED_RESOURCE_TYPES = [
  'image',
  'raw'
];

// Supported Cloudinary delivery types.
const ALLOWED_DELIVERY_TYPES = [
  'upload',
  'authenticated'
];

// Allowed image formats.
const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp'
];

// Allowed document formats for raw uploads.
const ALLOWED_RAW_MIME_TYPES = [
  'application/pdf'
];

// Validate the uploaded file and its Cloudinary options.
const validateUploadInput = (file, options = {}) => {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw new HttpError(
      400,
      'A valid file must be provided.'
    );
  }

  if (file.buffer.length === 0) {
    throw new HttpError(
      400,
      'The uploaded file is empty.'
    );
  }

  if (file.buffer.length > MAX_FILE_SIZE) {
    throw new HttpError(
      413,
      'File size cannot exceed 10 MB.'
    );
  }

  // Apply default Cloudinary settings when options are omitted.
  const resourceType = options.resourceType || 'image';
  const deliveryType = options.deliveryType || 'upload';

  if (!ALLOWED_RESOURCE_TYPES.includes(resourceType)) {
    throw new HttpError(
      400,
      'Invalid Cloudinary resource type.'
    );
  }

  if (!ALLOWED_DELIVERY_TYPES.includes(deliveryType)) {
    throw new HttpError(
      400,
      'Invalid Cloudinary delivery type.'
    );
  }

  // Prefer the MIME type detected from the actual file contents.
  const mimeType = file.detectedMimeType || file.mimetype;

  if (
    resourceType === 'image' &&
    !ALLOWED_IMAGE_MIME_TYPES.includes(mimeType)
  ) {
    throw new HttpError(
      415,
      'Only JPG, PNG and WEBP images are supported.'
    );
  }

  if (
    resourceType === 'raw' &&
    !ALLOWED_RAW_MIME_TYPES.includes(mimeType)
  ) {
    throw new HttpError(
      415,
      'Only PDF documents are supported for raw uploads.'
    );
  }

  // Validate the destination folder before sending the file.
  if (
    typeof options.folder !== 'undefined' &&
    (
      typeof options.folder !== 'string' ||
      options.folder.trim().length === 0 ||
      options.folder.length > 200
    )
  ) {
    throw new HttpError(
      400,
      'Invalid Cloudinary upload folder.'
    );
  }

  return {
    resourceType,
    deliveryType,
    folder: options.folder
      ? options.folder.trim()
      : 'edulearn'
  };
};

// Upload a validated file to Cloudinary using an upload stream.
const uploadToCloudinary = async (file, options = {}) => {
  const validated = validateUploadInput(file, options);

  // Configure the Cloudinary asset storage behavior.
  const uploadOptions = {
    folder: validated.folder,
    resource_type: validated.resourceType,
    type: validated.deliveryType,
    overwrite: false,
    unique_filename: true,
    use_filename: false,
    invalidate: false
  };

  return new Promise((resolve, reject) => {
    let settled = false;

    // Prevent the promise from being resolved or rejected more than once.
    const rejectOnce = (error) => {
      if (settled) return;

      settled = true;
      reject(error);
    };

    const resolveOnce = (result) => {
      if (settled) return;

      settled = true;
      resolve(result);
    };

    let stream;

    try {
      // Create a Cloudinary upload stream.
      stream = cloudinary.uploader.upload_stream(
        uploadOptions,
        (error, result) => {
          if (error) {
            console.error('❌ Real Cloudinary Error:', {
              http_code: error.http_code,
              message: error.message,
              name: error.name
            });
            return rejectOnce(
              new HttpError(
                502,
                error.message || 'Cloudinary upload failed.'
              )
            );
          }

          // Ensure Cloudinary returned the required asset information.
          if (
            !result ||
            !result.public_id ||
            !result.secure_url ||
            !result.resource_type
          ) {
            return rejectOnce(
              new HttpError(
                502,
                'Cloudinary returned an invalid upload result.'
              )
            );
          }

          // Confirm that the returned asset matches the requested settings.
          if (
            result.resource_type !== validated.resourceType ||
            result.type !== validated.deliveryType
          ) {
            return rejectOnce(
              new HttpError(
                502,
                'Cloudinary returned unexpected asset information.'
              )
            );
          }

          // Return the asset details needed by the database layer.
          resolveOnce({
            publicId: result.public_id,
            secureUrl: result.secure_url,
            resourceType: result.resource_type,
            deliveryType: result.type,
            format: result.format || null,
            bytes: result.bytes,
            originalFilename: file.originalname || null
          });
        }
      );

      // Handle errors emitted by the upload stream.
      stream.on('error', () => {
        rejectOnce(
          new HttpError(
            502,
            'Cloudinary upload stream failed.'
          )
        );
      });

      // Send the uploaded file buffer to Cloudinary.
      stream.end(file.buffer);
    } catch (error) {
      rejectOnce(
        new HttpError(
          502,
          'Unable to start Cloudinary upload.'
        )
      );
    }
  });
};

// Delete an existing asset from Cloudinary.
const deleteFromCloudinary = async (
  publicId,
  resourceType = 'image',
  deliveryType = 'upload'
) => {
  if (
    typeof publicId !== 'string' ||
    !publicId.trim()
  ) {
    throw new HttpError(
      400,
      'A valid Cloudinary public ID is required.'
    );
  }

  if (!ALLOWED_RESOURCE_TYPES.includes(resourceType)) {
    throw new HttpError(
      400,
      'Invalid Cloudinary resource type.'
    );
  }

  if (!ALLOWED_DELIVERY_TYPES.includes(deliveryType)) {
    throw new HttpError(
      400,
      'Invalid Cloudinary delivery type.'
    );
  }

  try {
    // Request Cloudinary to delete the specified asset.
    const result = await cloudinary.uploader.destroy(
      publicId.trim(),
      {
        resource_type: resourceType,
        type: deliveryType,
        invalidate: true
      }
    );

    // Accept successful deletion or an asset that no longer exists.
    if (
      !result ||
      !['ok', 'not found'].includes(result.result)
    ) {
      throw new HttpError(
        502,
        'Cloudinary asset deletion could not be confirmed.'
      );
    }

    return result;
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }

    throw new HttpError(
      502,
      'Cloudinary asset deletion failed.'
    );
  }
};

// Generate a temporary authenticated download URL for private assets.
const createPrivateDownloadUrl = (
  publicId,
  format,
  resourceType = 'raw'
) => {
  if (
    typeof publicId !== 'string' ||
    !publicId.trim()
  ) {
    throw new HttpError(
      400,
      'A valid Cloudinary public ID is required.'
    );
  }

  if (
    typeof format !== 'string' ||
    !/^[a-zA-Z0-9]+$/.test(format)
  ) {
    throw new HttpError(
      400,
      'A valid file format is required.'
    );
  }

  if (!ALLOWED_RESOURCE_TYPES.includes(resourceType)) {
    throw new HttpError(
      400,
      'Invalid Cloudinary resource type.'
    );
  }

  try {
    // Set the download link expiration time to five minutes.
    const expiresAt = Math.floor(Date.now() / 1000) + 300;

    const downloadUrl = cloudinary.utils.private_download_url(
      publicId.trim(),
      format.toLowerCase(),
      {
        resource_type: resourceType,
        type: 'authenticated',
        expires_at: expiresAt,
        attachment: true
      }
    );

    // Ensure Cloudinary generated a valid HTTPS download URL.
    if (
      typeof downloadUrl !== 'string' ||
      !downloadUrl.startsWith('https://')
    ) {
      throw new Error('Invalid private download URL.');
    }

    return downloadUrl;
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }

    throw new HttpError(
      502,
      'Unable to generate a secure download URL.'
    );
  }
};

// Export the upload, deletion, and private download functions.
module.exports = {
  uploadToCloudinary,
  deleteFromCloudinary,
  createPrivateDownloadUrl
};