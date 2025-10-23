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
router.post('/addProductPricing', async (req, res) => {
  const { vendorId, restaurantId, pricingData } = req.body;

  if (!vendorId || !restaurantId || !Array.isArray(pricingData) || pricingData.length === 0) {
    return res.status(400).json({ message: 'Vendor, restaurant, and pricing data are required.' });
  }

  try {
    const vendorObjectId = new mongoose.Types.ObjectId(vendorId);
    const restaurantObjectId = new mongoose.Types.ObjectId(restaurantId);

    const vendor = await Vendor.findById(vendorObjectId);
    if (!vendor) return res.status(404).json({ message: 'Vendor not found.' });

    const restaurant = await Restaurant.findById(restaurantObjectId);
    if (!restaurant) return res.status(404).json({ message: 'Restaurant not found.' });

    // ✅ Map all fields (base, 500g, 250g)
    const updatedPricingData = pricingData.map((item) => {
      const {
        menuItemId,
        purchasePrice,
        purchasePrice500,
        purchasePrice250,
        salePrice,
        salePrice500,
        salePrice250,
      } = item;

      if (!menuItemId || salePrice === undefined) {
        throw new Error('Menu item ID and sale price are required.');
      }

      return {
        menuItemId: new mongoose.Types.ObjectId(menuItemId),
        purchasePrice: parseFloat(purchasePrice) || 0,
        purchasePrice500: parseFloat(purchasePrice500) || 0,
        purchasePrice250: parseFloat(purchasePrice250) || 0,
        salePrice: parseFloat(salePrice) || 0,
        salePrice500: parseFloat(salePrice500) || 0,
        salePrice250: parseFloat(salePrice250) || 0,
        updatedAt: new Date(),
      };
    });

    // Check if a document exists already
    let productPricing = await ProductPricing.findOne({
      vendorId: vendorObjectId,
      restaurantId: restaurantObjectId,
    });

    if (productPricing) {
      productPricing.pricing = updatedPricingData; // overwrite
      await productPricing.save();
    } else {
      productPricing = new ProductPricing({
        vendorId: vendorObjectId,
        restaurantId: restaurantObjectId,
        pricing: updatedPricingData,
      });
      await productPricing.save();
    }

    return res.status(200).json({ message: 'Product pricing saved successfully.' });
  } catch (error) {
    console.error('Error saving product pricing:', error);
    return res.status(500).json({
      message: 'Error saving product pricing.',
      error: error.message || 'Unknown error occurred.',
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
