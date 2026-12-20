
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { randomUUID } = require("crypto");


const folders = {
  profilePhoto: path.join(__dirname, "../uploads/profiles"),
  aadhaarDocument: path.join(__dirname, "../private_uploads/identity"),
  drivingLicenseDocument: path.join(__dirname, "../private_uploads/identity"),
  carImage: path.join(__dirname, "../uploads/cars"),
};

Object.values(folders).forEach((folder) => {
  fs.mkdirSync(folder, { recursive: true });
});

const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const documentTypes = [...imageTypes, "application/pdf"];

const allowedExtensions = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "application/pdf": ["pdf"],
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = folders[file.fieldname];

    if (!folder) {
      return cb(new Error("Unexpected upload field."));
    }

    cb(null, folder);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${randomUUID()}${extension}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes =
    file.fieldname === "aadhaarDocument" ||
    file.fieldname === "drivingLicenseDocument"
      ? documentTypes
      : imageTypes;

  if (!allowedTypes.includes(file.mimetype)) {
    return cb(new Error("Unsupported file type."));
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 3,
  },
});

const removeUploadedFiles = (req) => {
  const files = [
    ...(req.files ? Object.values(req.files).flat() : []),
    ...(req.file ? [req.file] : []),
  ];

  files.forEach((file) => {
    if (file.path && fs.existsSync(file.path)) {
      fs.unlink(file.path, () => {});
    }
  });
};

const validateUploadedFiles = async (req) => {
  const files = [
    ...(req.files ? Object.values(req.files).flat() : []),
    ...(req.file ? [req.file] : []),
  ];

  for (const file of files) {
    const { fileTypeFromFile } = await import("file-type");
    const detected = await fileTypeFromFile(file.path);

    if (!detected) {
      throw new Error("Unable to verify uploaded file format.");
    }

    const isDocument =
      file.fieldname === "aadhaarDocument" ||
      file.fieldname === "drivingLicenseDocument";

    const allowedTypes = isDocument ? documentTypes : imageTypes;

    if (!allowedTypes.includes(detected.mime)) {
      throw new Error("Uploaded file content is not an allowed format.");
    }

    const actualExtension = path
      .extname(file.originalname)
      .toLowerCase()
      .replace(".", "");

    const validExtensions = allowedExtensions[detected.mime] || [];

    if (!validExtensions.includes(actualExtension)) {
      throw new Error("File extension does not match its actual format.");
    }

    if (file.mimetype !== detected.mime) {
      throw new Error("File MIME type does not match its actual format.");
    }
  }
};

const secureUpload = (multerMiddleware) => {
  return (req, res, next) => {
    multerMiddleware(req, res, async (uploadError) => {
      if (uploadError) {
        removeUploadedFiles(req);
        return next(uploadError);
      }

      try {
        await validateUploadedFiles(req);
        next();
      } catch (validationError) {
        removeUploadedFiles(req);
        next(validationError);
      }
    });
  };
};

const verificationUpload = secureUpload(
  upload.fields([
    { name: "profilePhoto", maxCount: 1 },
    { name: "aadhaarDocument", maxCount: 1 },
    { name: "drivingLicenseDocument", maxCount: 1 },
  ])
);

// Upload only one profile photo
const profilePhotoUpload = secureUpload(
  upload.single("profilePhoto")
);

// Upload car image
const carImageUpload = secureUpload(
  upload.single("carImage")
);

module.exports = {
  verificationUpload,
  profilePhotoUpload,
  carImageUpload,
};