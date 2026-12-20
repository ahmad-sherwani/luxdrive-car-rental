
const Car = require("../models/Car");
const fs = require("fs");
const path = require("path");

const getCars = async (req, res) => {
  try {
    const cars = await Car.find();

    res.status(200).json({
      success: true,
      count: cars.length,
      cars,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const getCarById = async (req, res) => {
  try {
    const car = await Car.findById(req.params.id);

    if (!car) {
      return res.status(404).json({
        success: false,
        message: "Car not found",
      });
    }

    res.status(200).json({
      success: true,
      car,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const createCar = async (req, res) => {
  try {
    const carData = { ...req.body };

    if (req.file) {
      carData.images = [`/uploads/cars/${req.file.filename}`];
    } else if (typeof carData.images === "string") {
      carData.images = [carData.images];
    }

    if (typeof carData.isAvailable === "string") {
      carData.isAvailable = carData.isAvailable === "true";
    }

    const car = await Car.create(carData);

    res.status(201).json({
      success: true,
      message: "Car added successfully",
      car,
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlink(req.file.path, () => {});
    }

    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const updateCar = async (req, res) => {
  try {
    const car = await Car.findById(req.params.id);

    if (!car) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlink(req.file.path, () => {});
      }

      return res.status(404).json({
        success: false,
        message: "Car not found",
      });
    }

    const updateData = { ...req.body };

    if (req.file) {
      updateData.images = [`/uploads/cars/${req.file.filename}`];
    } else if (typeof updateData.images === "string") {
      updateData.images = [updateData.images];
    }

    if (typeof updateData.isAvailable === "string") {
      updateData.isAvailable = updateData.isAvailable === "true";
    }

    Object.assign(car, updateData);
    await car.save();

    res.status(200).json({
      success: true,
      message: "Car updated successfully",
      car,
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlink(req.file.path, () => {});
    }

    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const deleteCar = async (req, res) => {
  try {
    const car = await Car.findById(req.params.id);

    if (!car) {
      return res.status(404).json({
        success: false,
        message: "Car not found",
      });
    }

    await Car.findByIdAndDelete(req.params.id);

    // Remove locally stored car images.
    car.images.forEach((image) => {
      if (image.startsWith("/uploads/cars/")) {
        const imagePath = path.join(
          __dirname,
          "../uploads/cars",
          path.basename(image)
        );

        if (fs.existsSync(imagePath)) {
          fs.unlink(imagePath, () => {});
        }
      }
    });

    res.status(200).json({
      success: true,
      message: "Car deleted successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getCars,
  getCarById,
  createCar,
  updateCar,
  deleteCar,
};
