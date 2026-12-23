const cloudinary = require("cloudinary").v2;
cloudinary.config(process.env.CLOUDINARY_URL);
console.log("Cloudinary config check:", {
  urlExists: Boolean(process.env.CLOUDINARY_URL),
  cloudName: cloudinary.config().cloud_name,
  apiKeyExists: Boolean(cloudinary.config().api_key),
});

module.exports = cloudinary;
