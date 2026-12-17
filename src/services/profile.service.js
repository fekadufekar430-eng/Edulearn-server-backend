
const { query, withTransaction } = require('../config/database');
const HttpError = require('../utils/http-error');
const authService = require('./auth.service');

// Replaces the user's current avatar with a new Cloudinary asset.
async function replaceAvatar(userId, asset) {
  // Validate the user ID and required Cloudinary asset information.
  if (
    !userId ||
    !asset ||
    !asset.publicId ||
    !asset.secureUrl ||
    !asset.resourceType ||
    !asset.deliveryType
  ) {
    throw new HttpError(400, 'Valid avatar information is required.');
  }

  // Lock the user record, save the old asset details, and update the avatar.
  // The transaction ensures the database changes are applied together.
  const previousAsset = await withTransaction(async (connection) => {
    const [users] = await connection.execute(
      `SELECT avatar_cloudinary_public_id,
              avatar_cloudinary_resource_type,
              avatar_cloudinary_delivery_type
       FROM users
       WHERE user_id = ? AND deleted_at IS NULL
       FOR UPDATE`,
      [userId]
    );

    if (!users.length) {
      throw new HttpError(404, 'User not found.');
    }

    // Keep the previous Cloudinary details for possible cleanup.
    const oldAvatar = {
      publicId: users[0].avatar_cloudinary_public_id,
      resourceType: users[0].avatar_cloudinary_resource_type,
      deliveryType: users[0].avatar_cloudinary_delivery_type
    };

    // Save the new avatar URL and Cloudinary asset identifiers.
    await connection.execute(
      `UPDATE users
       SET avatar_url = ?,
           avatar_cloudinary_public_id = ?,
           avatar_cloudinary_resource_type = ?,
           avatar_cloudinary_delivery_type = ?
       WHERE user_id = ? AND deleted_at IS NULL`,
      [
        asset.secureUrl,
        asset.publicId,
        asset.resourceType,
        asset.deliveryType,
        userId
      ]
    );

    return oldAvatar;
  });

  // Retrieve the updated profile after the transaction succeeds.
  const profile = await authService.getProfile(userId);

  return {
    profile,
    previousAsset
  };
}

// Retrieves the user's stored Cloudinary avatar information.
async function getAvatarAsset(userId) {
  const rows = await query(
    `SELECT avatar_cloudinary_public_id,
            avatar_cloudinary_resource_type,
            avatar_cloudinary_delivery_type
     FROM users
     WHERE user_id = ? AND deleted_at IS NULL
     LIMIT 1`,
    [userId]
  );

  if (!rows.length) {
    throw new HttpError(404, 'User not found.');
  }

  // Return the asset identifiers needed for Cloudinary operations.
  return {
    publicId: rows[0].avatar_cloudinary_public_id,
    resourceType: rows[0].avatar_cloudinary_resource_type,
    deliveryType: rows[0].avatar_cloudinary_delivery_type
  };
}

// Export avatar service methods for use by controllers.
module.exports = {
  replaceAvatar,
  getAvatarAsset
};
