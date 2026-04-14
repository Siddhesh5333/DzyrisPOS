const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const Vendor = require('../Models/Vendor');
const Restaurant = require('../Models/Restaurant');
const MenuItem = require('../Models/MenuItem');
const ProductPricing = require('../Models/ProductPricing');

/* ───────────────────────────────
   Add / Update Product Pricing
─────────────────────────────── */
router.post("/addProductPricing", async (req, res) => {
  const { vendorId, restaurantId, pricingData } = req.body;

  if (!vendorId || !restaurantId || !Array.isArray(pricingData)) {
    return res.status(400).json({ message: "Invalid payload" });
  }

  try {
    // Validate vendor & restaurant
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) return res.status(404).json({ message: "Vendor not found" });

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) return res.status(404).json({ message: "Restaurant not found" });

    // 🔥 GROUP BY menuItemId
    const groupedPricing = {};

    pricingData.forEach(item => {
      const {
        menuItemId,
        unit,
        purchasePrice,
        salePrice
      } = item;

      if (!menuItemId || !unit) return;

      if (!groupedPricing[menuItemId]) {
        groupedPricing[menuItemId] = {
          menuItemId: new mongoose.Types.ObjectId(menuItemId),
          units: [],
          updatedAt: new Date(),
        };
      }

      groupedPricing[menuItemId].units.push({
        unit,
        purchasePrice: Number(purchasePrice) || 0,
        salePrice: Number(salePrice) || 0,
      });
    });

    // 🔁 Convert object → array
    const normalizedPricing = Object.values(groupedPricing);

    // 🔄 UPSERT
    let pricingDoc = await ProductPricing.findOne({
      vendorId,
      restaurantId,
    });

    if (pricingDoc) {
      pricingDoc.pricing = normalizedPricing;
      await pricingDoc.save();
    } else {
      await ProductPricing.create({
        vendorId,
        restaurantId,
        pricing: normalizedPricing,
      });
    }

    return res.status(200).json({
      message: "Product pricing saved successfully",
    });

  } catch (error) {
    console.error("Pricing save error:", error);
    return res.status(500).json({
      message: "Error saving pricing",
      error: error.message,
    });
  }
});


/* ───────────────────────────────
   Get Product Pricing
─────────────────────────────── */
router.get('/getProductPricing', async (req, res) => {
  const { vendorId, restaurantId } = req.query;

  if (!vendorId || !restaurantId) {
    return res.status(400).json({ message: 'Vendor ID and Restaurant ID are required.' });
  }

  try {
    const productPricing = await ProductPricing.findOne({
      vendorId,
      restaurantId,
    }).populate('pricing.menuItemId', 'name'); // fetch menu item names

    if (!productPricing) {
      return res.status(200).json({ pricing: [] }); // ✅ return empty array instead of 404
    }

    return res.status(200).json({ pricing: productPricing.pricing });
  } catch (error) {
    console.error('Error fetching product pricing:', error);
    return res.status(500).json({ message: 'Error fetching product pricing' });
  }
});

module.exports = router;
