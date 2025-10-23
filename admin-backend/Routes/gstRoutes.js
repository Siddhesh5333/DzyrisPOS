const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");

// ─── GST Schema ─────────────────────────
const gstSchema = new mongoose.Schema({
  sgst: { type: Number, required: true },
  cgst: { type: Number, required: true },
  igst: { type: Number, required: true },
  state: { type: String, required: true, unique: true }, // unique per state
  createdAt: { type: Date, default: Date.now },
});

const GST = mongoose.model("GST", gstSchema);

// ─── Routes ───────────────────────────

// Save or Update GST Configuration for a state
router.post("/gst", async (req, res) => {
  try {
    const { sgst, cgst, igst, state } = req.body;

    if (sgst === undefined || cgst === undefined || igst === undefined || !state) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Update if state exists, else create new
    const gstConfig = await GST.findOneAndUpdate(
      { state },
      { sgst, cgst, igst, createdAt: new Date() },
      { new: true, upsert: true }
    );

    res.status(200).json({ message: "GST Configuration saved", data: gstConfig });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get Latest GST Configuration for a state
router.get("/gst/:state", async (req, res) => {
  try {
    const { state } = req.params;
    const gstConfig = await GST.findOne({ state }).sort({ createdAt: -1 });
    if (!gstConfig) {
      return res.status(404).json({ message: "GST config not found for this state" });
    }
    res.status(200).json(gstConfig);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get All GST Configurations
router.get("/gst", async (req, res) => {
  try {
    const configs = await GST.find().sort({ createdAt: -1 });
    res.status(200).json(configs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
