const multer = require("multer");

// Temporarily store uploaded files in memory
const storage = multer.memoryStorage();

// Validate file type
const fileFilter = (req, file, cb) => {

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "video/mp4",
        "video/webm"
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Only JPG, PNG, WEBP, MP4 and WEBM files are allowed"));
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,

    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1
    }
});

module.exports = upload;