const multer = require("multer");

// Configure in-memory storage so raw PDF files are never stored unnecessarily on disk
const storage = multer.memoryStorage();

// Maximum file size: 5 MB in bytes
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// File filter checking MIME type and file extension
const fileFilter = (req, file, cb) => {
  const isPdfMime = file.mimetype === "application/pdf";
  const isPdfExt = file.originalname.toLowerCase().endsWith(".pdf");

  if (isPdfMime || isPdfExt) {
    cb(null, true);
  } else {
    const error = new Error("Invalid file type. Only PDF documents are allowed.");
    error.code = "INVALID_FILE_TYPE";
    cb(error, false);
  }
};

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
  },
  fileFilter,
});

/**
 * Middleware that handles single resume PDF upload, enforces the 5 MB limit,
 * and validates the actual binary content (magic bytes %PDF-).
 */
const uploadResume = (req, res, next) => {
  const uploadSingle = upload.single("resume");

  uploadSingle(req, res, (err) => {
    if (err) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          success: false,
          message: "File size exceeds the 5 MB limit. Please upload a smaller PDF.",
        });
      }

      if (err.code === "INVALID_FILE_TYPE") {
        return res.status(400).json({
          success: false,
          message: err.message,
        });
      }

      return res.status(400).json({
        success: false,
        message: err.message || "Failed to upload file.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a resume file in PDF format.",
      });
    }

    // Deep content validation: verify PDF magic bytes (%PDF-)
    // Valid PDF files must begin with header: %PDF- (hex: 0x25, 0x50, 0x44, 0x46, 0x2d)
    const buffer = req.file.buffer;
    if (!buffer || buffer.length < 5) {
      return res.status(400).json({
        success: false,
        message: "The uploaded file is empty or corrupted.",
      });
    }

    const header = buffer.subarray(0, 5).toString("utf8");
    if (!header.startsWith("%PDF-")) {
      return res.status(400).json({
        success: false,
        message: "Invalid file content. The uploaded file is not a valid PDF document.",
      });
    }

    next();
  });
};

module.exports = {
  uploadResume,
  MAX_FILE_SIZE,
};
