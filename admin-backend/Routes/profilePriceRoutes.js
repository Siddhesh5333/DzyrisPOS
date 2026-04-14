const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const ProfilePrice = require("../Models/ProfilePrice");

router.post("/saveProfilePrices", async (req, res) => {
  try {
    const { restaurantId, prices = [] } = req.body;
    if (!restaurantId || !prices.length) {
      return res.status(400).json({ msg: "restaurantId and prices are required" });
    }

    // Group by itemId
    const grouped = {};
    prices.forEach((p) => {
      if (!grouped[p.itemId]) grouped[p.itemId] = [];
      grouped[p.itemId].push({
        unit: p.unit,
        profile1: p.profile1 || 0,
        profile2: p.profile2 || 0,
        profile3: p.profile3 || 0,
      });
    });

    // Upsert one doc per itemId
    const ops = Object.keys(grouped).map((itemId) => ({
      updateOne: {
        filter: { restaurantId, itemId },
        update: { $set: { restaurantId, itemId, units: grouped[itemId] } },
        upsert: true,
      },
    }));

    await ProfilePrice.bulkWrite(ops);
    res.json({ msg: "Profile prices saved successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

router.get("/getProfilePrices", async (req, res) => {
  try {
    const { restaurantId } = req.query;
    if (!restaurantId)
      return res
        .status(400)
        .json({ msg: "`restaurantId` query parameter is required" });

    const prices = await ProfilePrice.find({ restaurantId })
      .select("itemId units")
      .lean();

    res.json(prices);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

module.exports = router;
