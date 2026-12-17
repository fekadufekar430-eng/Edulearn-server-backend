
const { v2: cloudinary } = require('cloudinary');
const env = require('./environment');

// Check whether all required Cloudinary credentials are configured.
if (
  !env.cloudinary.cloudName ||
  !env.cloudinary.apiKey ||
  !env.cloudinary.apiSecret
) {
  // Stop application startup if Cloudinary credentials are missing in production.
  if (env.isProduction) {
    throw new Error(
      'Cloudinary configuration is missing.'
    );
  }
}

// Configure the Cloudinary SDK using environment credentials.
cloudinary.config({
  cloud_name: env.cloudinary.cloudName,
  api_key: env.cloudinary.apiKey,
  api_secret: env.cloudinary.apiSecret,
  secure: true
});

// Export the configured Cloudinary instance for use in other modules.
module.exports = cloudinary;
