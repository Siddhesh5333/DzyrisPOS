const express = require("express");
const router = express.Router();
const BillSettings = require("../Models/Billing");

// ✅ Get settings for a vendor
router.get("/billSettings/:vendorId", async (req, res) => {
  try {
    const { vendorId } = req.params;
    const settings = await BillSettings.findOne({ vendorId });
    if (!settings) {
      return res.status(404).json({ message: "Settings not found" });
    }
    res.json(settings);
  } catch (err) {
    console.error("❌ Error fetching settings:", err);
    res.status(500).json({ message: "Server error while fetching settings" });
  }
});

// ✅ Save or update settings for a vendor
router.post("/billSettings", async (req, res) => {
  try {
    const { vendorId, logoUrl, fields, display } = req.body;

    if (!vendorId) {
      return res.status(400).json({ message: "vendorId is required" });
    }

    const updated = await BillSettings.findOneAndUpdate(
      { vendorId },
      { vendorId, logoUrl, fields, display },
      { new: true, upsert: true }
    );

    res.json({ message: "✅ Settings saved successfully!", data: updated });
  } catch (err) {
    console.error("❌ Error saving settings:", err);
    res.status(500).json({ message: "Server error while saving settings" });
  }
});

module.exports = router;
