const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const ProfilePrice = require("../Models/ProfilePrice");

/**
 * POST /api/saveProfilePrices
 * Body: { restaurantId, prices: [ { itemId, profile1, profile2, profile3 }, … ] }
 */
router.post("/saveProfilePrices", async (req, res) => {
  try {
    const { restaurantId, prices = [] } = req.body;
    if (!restaurantId || !prices.length) {
      return res.status(400).json({ msg: "restaurantId and prices are required" });
    }

    /* upsert each item */
    const ops = prices.map((p) => ({
      updateOne: {
        filter: { restaurantId, itemId: p.itemId },
        update:  { $set: { ...p, restaurantId } },
        upsert: true,
      },
    }));

    await ProfilePrice.bulkWrite(ops);
    res.json({ msg: "Profile prices saved" });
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

    /* Fetch all profile‑price docs for this restaurant */
    const prices = await ProfilePrice.find({ restaurantId })
      .select("itemId profile1 profile2 profile3") // keep only what we need
      .lean();

    res.json(prices); // front end expects an array
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

module.exports = router;
