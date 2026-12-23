const multer = require("multer");

// store temp uploaded images in memory
const storage = multer.memoryStorage();

// allow specific image format
const fileFilter = (req, file, cb) => {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.mimetype)) {
    return cb(new Error("Only JPG, PNG and WebP images are allowed."));
  }
  cb(null, true);
};

const uploadedProfilePhoto = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
}).single("photo"); // single : one image with field name photo

module.exports = { uploadedProfilePhoto };
