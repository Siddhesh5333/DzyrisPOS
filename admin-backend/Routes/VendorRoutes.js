const express = require('express');
const mongoose = require('mongoose');
const Vendor = require('../Models/Vendor'); // Ensure this points to your Vendor model
const User = require('../Models/User'); // Ensure this points to your Vendor model

const router = express.Router();

// Add Vendor route
router.post('/addVendor', async (req, res) => {
  console.log("Received data:", req.body); // Log form data

  try {
    const {
      email,
      mobile,
      phone,
      vendorId,
      vendorName,
      vendorAddress,
      state,
      city,
      gstIn,
    } = req.body;

    // Validate that all required fields are provided
    if (!email || !mobile || !city || !vendorId || !vendorName || !vendorAddress || !state) {
      return res.status(400).json({ error: "All fields (vendorId, emailId, mobileNumber, city, vendorName, vendorAddress, state) are required" });
    }

    // Create a new Vendor document (mapping frontend fields to backend model)
    const newVendor = new Vendor({
      email,
      mobile,
      phone,
      vendorId,
      vendorName,
      vendorAddress,
      state,
      city,
      gstIn,
      paymentModes: req.body.paymentModes || { cod: false, online: false }

    });

    // Save to database
    await newVendor.save();
    return res.status(201).json({ message: "Vendor added successfully!", vendor: newVendor });
  } catch (error) {
    console.error("Error adding vendor:", error);
    return res.status(500).json({ error: "Error adding vendor: " + error.message });
  }
});



// Edit Vendor route
router.put('/editVendor/:vendorId', async (req, res) => {
  console.log("Editing vendor with ID:", req.params.vendorId);

  try {
    const { vendorId } = req.params;
    const vendor = await Vendor.findOne({ vendorId: vendorId }); // Use vendorId for finding the vendor

    if (!vendor) {
      return res.status(404).json({ error: "Vendor not found" });
    }

    // Update vendor details if new values are provided
    const {       
      email,
      mobile,
      phone,
      vendorName,
      vendorAddress,
      state,
      city,
      gstIn, paymentModes } = req.body;

    vendor.email = email || vendor.email,
    vendor.mobile = mobile || vendor.mobile,
    vendor.phone = phone || vendor.phone,
    vendor.vendorName = vendorName || vendor.vendorName;
    vendor.vendorAddress = vendorAddress || vendor.vendorAddress;
    vendor.state = state || vendor.state;
    vendor.city = city || vendor.city;
    vendor.gstIn = gstIn || vendor.gstIn;
    vendor.paymentModes.cod = paymentModes.cod;
    vendor.paymentModes.online = paymentModes.online;

    // Save updated vendor
    await vendor.save();
    res.json({ message: "Vendor updated successfully", vendor });
  } catch (error) {
    console.error("Error updating vendor:", error);
    res.status(500).json({ error: "Error updating vendor: " + error.message });
  }
});

// Get All Vendors
router.get('/getVendor', async (req, res) => {
  try {
    const vendors = await Vendor.find(); // Get all vendors from DB
    if (vendors.length === 0) {
      return res.status(404).json({ message: "No vendors found" });
    }
    res.json(vendors); // Send the vendor list in response
  } catch (err) {
    console.error("Error fetching vendors:", err);
    res.status(500).json({ error: "Error fetching vendors: " + err.message });
  }
});

// Get All Vendors
router.get('/getVendor/:id', async (req, res) => {
  try {
    const vendorId = req?.params?.id
    const id = new mongoose.Types.ObjectId(vendorId)
    const vendor = await Vendor.findOne({ _id: id }); // Get all vendors from DB
    if (vendor.length === 0) {
      return res.status(404).json({ message: "No vendors found" });
    }
    res.json(vendor); // Send the vendor list in response
  } catch (err) {
    console.error("Error fetching vendors:", err);
    res.status(500).json({ error: "Error fetching vendors: " + err.message });
  }
});

// Get All Vendors
router.post('/checkGst', async (req, res) => {
  try {
    const reqGst = req.body.gstIn;
    const vendor = await Vendor.findOne({ gstIn: reqGst }); // Get all vendor from DB
    if (reqGst !== "" && vendor.gstIn === reqGst) {
      return res.json({ isGstUnique: false });
    }
    res.json({ isGstUnique: true }); // Send the vendor list in response
  } catch (err) {
    console.error("Error fetching vendors:", err);
    res.json({ isGstUnique: true });
  }
});

// Delete Vendor
router.delete('/deleteVendor/:id', async (req, res) => {
  try {
    const vendor = await Vendor.findByIdAndDelete(req.params.id);
    if (!vendor) {
      return res.status(404).json({ error: "Vendor not found" });
    }
    res.json({ message: 'Vendor deleted successfully' });
  } catch (err) {
    console.error("Error deleting vendor:", err);
    res.status(500).json({ error: "Error deleting vendor: " + err.message });
  }
});

module.exports = router;
