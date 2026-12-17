
const authService = require('../services/auth.service');
const profileService = require('../services/profile.service');
const catalogService = require('../services/catalog.service');
const uploadService = require('../services/upload.service');
const HttpError = require('../utils/http-error');

// ======================================================
// CONSTANTS
// ======================================================

/**
 * MIME types accepted for profile images and course thumbnails.
 */
const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp'
];

/**
 * MIME types accepted for lesson materials.
 */
const ALLOWED_MATERIAL_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp'
];

/**
 * Maximum allowed lesson material title length.
 */
const MAX_TITLE_LENGTH = 200;

// ======================================================
// FILE VALIDATION HELPER
// ======================================================

/**
 * Validate an uploaded file using its detected MIME type.
 *
 * @param {Object} file - Uploaded file object.
 * @param {string[]} allowedTypes - Accepted MIME types.
 * @param {string} errorMessage - Error message for unsupported files.
 * @returns {string} The validated MIME type.
 * @throws {HttpError} If the uploaded file is invalid.
 */
const validateUploadedFile = (
  file,
  allowedTypes,
  errorMessage
) => {
  // Ensure that a file buffer exists.
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw new HttpError(
      400,
      'Please select a valid file to upload.'
    );
  }

  // Reject empty files.
  if (file.buffer.length === 0) {
    throw new HttpError(
      400,
      'The uploaded file is empty.'
    );
  }

  // Use the MIME type detected from the actual file content.
  const mimeType = file.detectedMimeType;

  // Reject unsupported or undetected file types.
  if (!mimeType || !allowedTypes.includes(mimeType)) {
    throw new HttpError(
      415,
      errorMessage
    );
  }

  // Ensure the detected MIME type matches the declared MIME type.
  if (file.mimetype !== mimeType) {
    throw new HttpError(
      415,
      'File content does not match its declared MIME type.'
    );
  }

  return mimeType;
};

// ======================================================
// IMAGE UPLOAD HELPER
// ======================================================

/**
 * Upload a validated image to Cloudinary.
 *
 * @param {Object} file - Uploaded image file.
 * @param {string} folder - Cloudinary destination folder.
 * @returns {Promise<Object>} Uploaded Cloudinary asset information.
 */
const uploadImage = async (file, folder) => {
  // Validate the image before sending it to Cloudinary.
  validateUploadedFile(
    file,
    ALLOWED_IMAGE_TYPES,
    'Only JPG, PNG and WEBP images are allowed.'
  );

  // Upload the image using Cloudinary image resource settings.
  return uploadService.uploadToCloudinary(file, {
    folder,
    resourceType: 'image',
    deliveryType: 'upload'
  });
};

// ======================================================
// CLOUDINARY CLEANUP HELPER
// ======================================================

/**
 * Delete a Cloudinary asset when a database operation fails.
 *
 * @param {Object|null} asset - Cloudinary asset information.
 * @returns {Promise<void>}
 */
const cleanupCloudinaryFile = async (asset) => {
  // Nothing to delete if the asset or its public ID is missing.
  if (!asset || !asset.publicId) {
    return;
  }

  try {
    // Delete the uploaded asset using its Cloudinary identifiers.
    await uploadService.deleteFromCloudinary(
      asset.publicId,
      asset.resourceType,
      asset.deliveryType
    );
  } catch (error) {
    // Log cleanup failures without replacing the original error.
    console.error(
      'Cloudinary cleanup failed:',
      error.message
    );
  }
};

// ======================================================
// AVATAR UPLOAD
// POST /uploads/avatar
// ======================================================

/**
 * Upload and replace the authenticated user's profile image.
 *
 * @route POST /uploads/avatar
 * @access Authenticated user
 */
exports.uploadAvatar = async (req, res) => {
  // Ensure that the request belongs to an authenticated user.
  if (!req.user || !req.user.user_id) {
    throw new HttpError(
      401,
      'Authentication is required.'
    );
  }

  // Upload the new profile image to Cloudinary.
  const result = await uploadImage(
    req.file,
    'edulearn/avatars'
  );

  let avatarData;

  try {
    // Save the new avatar information in the user's profile.
    avatarData = await profileService.replaceAvatar(
      req.user.user_id,
      {
        secureUrl: result.secureUrl,
        publicId: result.publicId,
        resourceType: result.resourceType,
        deliveryType: result.deliveryType
      }
    );
  } catch (error) {
    // Remove the newly uploaded image if the database update fails.
    await cleanupCloudinaryFile(result);
    throw error;
  }

  // Delete the previous avatar only after the database update succeeds.
  const previous = avatarData.previousAsset;

  if (
    previous &&
    previous.publicId &&
    previous.publicId !== result.publicId
  ) {
    await cleanupCloudinaryFile(previous);
  }

  // Return the updated profile information.
  return res.status(200).json({
    success: true,
    message: 'Profile image uploaded successfully.',
    data: {
      profile: avatarData.profile
    }
  });
};

// ======================================================
// COURSE THUMBNAIL UPLOAD
// POST /uploads/courses/:courseId/thumbnail
// ======================================================

/**
 * Upload and update a course thumbnail.
 *
 * @route POST /uploads/courses/:courseId/thumbnail
 * @access Authorized instructor or administrator
 */
exports.uploadCourseThumbnail = async (req, res) => {
  const { courseId } = req.params;

  // Ensure that the request belongs to an authenticated user.
  if (!req.user || !req.user.user_id) {
    throw new HttpError(
      401,
      'Authentication is required.'
    );
  }

  // Validate the course ID parameter.
  if (!courseId) {
    throw new HttpError(
      400,
      'Course ID is required.'
    );
  }

  // Verify that the user has permission to access this course.
  await catalogService.assertCourseAccess(
    courseId,
    req.user
  );

  // Upload the new course thumbnail.
  const result = await uploadImage(
    req.file,
    'edulearn/course-thumbnails'
  );

  try {
    // Save the Cloudinary image URL in the course record.
    const course = await catalogService.updateCourse(
      courseId,
      {
        thumbnail_url: result.secureUrl
      },
      req.user,
      req
    );

    // Return the updated course information.
    return res.status(200).json({
      success: true,
      message: 'Course thumbnail uploaded successfully.',
      data: {
        course
      }
    });
  } catch (error) {
    // Remove the uploaded thumbnail if the database update fails.
    await cleanupCloudinaryFile(result);
    throw error;
  }
};

// ======================================================
// LESSON MATERIAL UPLOAD
// POST /uploads/lessons/:lessonId/materials
// ======================================================

/**
 * Upload a PDF or image as a lesson material.
 *
 * @route POST /uploads/lessons/:lessonId/materials
 * @access Authorized instructor or administrator
 */
exports.uploadLessonMaterial = async (req, res) => {
  const { lessonId } = req.params;
  const file = req.file;

  // Ensure that the request belongs to an authenticated user.
  if (!req.user || !req.user.user_id) {
    throw new HttpError(
      401,
      'Authentication is required.'
    );
  }

  // Validate the lesson ID parameter.
  if (!lessonId) {
    throw new HttpError(
      400,
      'Lesson ID is required.'
    );
  }

  // Validate the uploaded PDF or image file.
  const mimeType = validateUploadedFile(
    file,
    ALLOWED_MATERIAL_TYPES,
    'Only PDF, JPG, PNG and WEBP files are allowed.'
  );

  // Use the provided title or fall back to the original filename.
  const title = String(
    req.body.title || file.originalname || ''
  ).trim();

  // Ensure that the lesson material has a title.
  if (!title) {
    throw new HttpError(
      400,
      'Lesson material title is required.'
    );
  }

  // Enforce the maximum title length.
  if (title.length > MAX_TITLE_LENGTH) {
    throw new HttpError(
      400,
      `Lesson material title cannot exceed ${MAX_TITLE_LENGTH} characters.`
    );
  }

  // Use position 1 when no position is provided.
  const rawPosition = req.body.position;

  const position =
    rawPosition === undefined || rawPosition === ''
      ? 1
      : Number(rawPosition);

  // Ensure that the position is a positive integer.
  if (
    !Number.isSafeInteger(position) ||
    position < 1
  ) {
    throw new HttpError(
      400,
      'Position must be a positive integer.'
    );
  }

  // Verify that the authenticated user can manage this lesson.
  await catalogService.assertLessonAccess(
    lessonId,
    req.user
  );

  // PDFs require the raw resource type; images use the image type.
  const isPdf = mimeType === 'application/pdf';
  const resourceType = isPdf ? 'raw' : 'image';

  // Upload the lesson material to Cloudinary.
  const result = await uploadService.uploadToCloudinary(
    file,
    {
      folder: 'edulearn/lesson-materials',
      resourceType,
      deliveryType: 'authenticated'
    }
  );

  try {
    // Save the uploaded material information in the database.
    const material = await catalogService.manageLessonChild(
      'material',
      lessonId,
      {
        title,
        material_type: isPdf ? 'document' : 'image',
        file_url: result.secureUrl,
        cloudinary_public_id: result.publicId,
        cloudinary_resource_type: result.resourceType,
        cloudinary_delivery_type: result.deliveryType,
        mime_type: mimeType,
        file_size_bytes: result.bytes,
        position
      },
      req.user
    );

    // Return HTTP 201 because a new lesson material was created.
    return res.status(201).json({
      success: true,
      message: 'Lesson material uploaded successfully.',
      data: {
        material
      }
    });
  } catch (error) {
    // Remove the uploaded file if the database operation fails.
    await cleanupCloudinaryFile(result);
    throw error;
  }
};
