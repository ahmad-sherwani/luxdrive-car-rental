
const User = require("../models/User");
const path = require("path");
const fs = require("fs");

const profileFolder = path.join(__dirname, "../uploads/profiles");

const deleteOldProfilePhoto = (filename) => {
  if (!filename || path.basename(filename) !== filename) return;

  const oldPath = path.join(profileFolder, filename);

  if (fs.existsSync(oldPath)) {
    fs.unlink(oldPath, () => {});
  }
};

// Submit identity verification documents
const submitVerification = async (req, res) => {
  try {
    const files = req.files || {};

    const profilePhoto = files.profilePhoto?.[0];
    const aadhaarDocument = files.aadhaarDocument?.[0];
    const drivingLicenseDocument = files.drivingLicenseDocument?.[0];

    if (!profilePhoto || !aadhaarDocument || !drivingLicenseDocument) {
      const uploadedFiles = Object.values(files).flat();

      uploadedFiles.forEach((file) => {
        if (file.path && fs.existsSync(file.path)) {
          fs.unlink(file.path, () => {});
        }
      });

      return res.status(400).json({
        success: false,
        message:
          "Please upload your profile photo, Aadhaar document and driving licence.",
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const oldProfilePhoto = user.profilePhoto;

    user.profilePhoto = profilePhoto.filename;
    user.aadhaarDocument = aadhaarDocument.filename;
    user.drivingLicenseDocument = drivingLicenseDocument.filename;

    user.verificationStatus = "pending";
    user.verificationRejectionReason = "";
    user.verificationSubmittedAt = new Date();
    user.verificationReviewedAt = null;

    await user.save();

    if (oldProfilePhoto !== profilePhoto.filename) {
      deleteOldProfilePhoto(oldProfilePhoto);
    }

    return res.status(200).json({
      success: true,
      message: "Documents submitted successfully. Waiting for admin approval.",
      verificationStatus: user.verificationStatus,
    });
  } catch (error) {
    console.error("Verification submission error:", error);

    const uploadedFiles = Object.values(req.files || {}).flat();

    uploadedFiles.forEach((file) => {
      if (file.path && fs.existsSync(file.path)) {
        fs.unlink(file.path, () => {});
      }
    });

    return res.status(500).json({
      success: false,
      message: "Unable to submit verification documents.",
    });
  }
};

// Upload or update profile photo independently
const uploadProfilePhoto = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a profile photo.",
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      fs.unlink(req.file.path, () => {});

      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const oldProfilePhoto = user.profilePhoto;

    user.profilePhoto = req.file.filename;

    await user.save();

    if (oldProfilePhoto !== req.file.filename) {
      deleteOldProfilePhoto(oldProfilePhoto);
    }

    return res.status(200).json({
      success: true,
      message: "Profile photo updated successfully.",
      profilePhoto: `/uploads/profiles/${user.profilePhoto}`,
    });
  } catch (error) {
    console.error("Profile photo upload error:", error);

    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlink(req.file.path, () => {});
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update profile photo.",
    });
  }
};

module.exports = {
  submitVerification,
  uploadProfilePhoto,
};