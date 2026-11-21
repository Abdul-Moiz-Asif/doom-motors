const cloudinary = require('cloudinary').v2;
const { Readable } = require('stream');

function assertCloudinaryConfig() {
  const missing = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'].filter(
    (name) => !process.env[name]
  );
  if (missing.length) {
    const error = new Error(`Cloudinary is not configured: missing ${missing.join(', ')}`);
    error.statusCode = 503;
    throw error;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

async function uploadProductImages(files) {
  if (!files.length) return [];
  assertCloudinaryConfig();

  const uploaded = [];
  try {
    for (const file of files) {
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'doom-motors/products', resource_type: 'image' },
          (error, response) => (error ? reject(error) : resolve(response))
        );
        Readable.from(file.buffer).pipe(stream);
      });
      uploaded.push({ url: result.secure_url, publicId: result.public_id });
    }
    return uploaded;
  } catch (error) {
    await deleteProductImages(uploaded);
    throw error;
  }
}

async function deleteProductImages(images) {
  const publicIds = images.map((image) => image.publicId).filter(Boolean);
  if (!publicIds.length) return;
  assertCloudinaryConfig();

  await Promise.all(
    publicIds.map((publicId) => cloudinary.uploader.destroy(publicId, { resource_type: 'image' }))
  );
}

module.exports = { uploadProductImages, deleteProductImages };
