const { cloudinary } = require('../config/cloudinary');

/**
 * Delete a file from Cloudinary
 * @param {string} publicId - The public_id of the file to delete
 * @param {string} resourceType - The type of resource (image/video/raw)
 */
exports.deleteMedia = async (publicId, resourceType = 'image') => {
  try {
    if (!publicId) return;
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (err) {
    console.error(`Failed to delete media ${publicId}:`, err.message);
  }
};
