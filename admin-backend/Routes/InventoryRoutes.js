const express = require('express');
const mongoose = require('mongoose');
const Order = require("../Models/Order");
const Inventory = require('../Models/Inventory');
const Restaurant = require('../Models/Restaurant');

const router = express.Router();

// Add or update inventory stock (without vendor ID)
router.post("/updateStock", async (req, res) => {
  try {
    const { restaurantId, stockUpdates } = req.body;

    // Validate input
    if (!restaurantId || !Array.isArray(stockUpdates) || stockUpdates.length === 0) {
      return res.status(400).json({ error: "Missing or invalid required fields." });
    }

    if (!mongoose.Types.ObjectId.isValid(restaurantId)) {
      return res.status(400).json({ error: "Invalid restaurantId format." });
    }

    console.log("📥 Received Stock Update Request:", JSON.stringify(req.body, null, 2));

    let updateCount = 0;

    for (const item of stockUpdates) {
      if (!item.itemId || typeof item.inStock !== "number") {
        console.warn(`⚠️ Skipping invalid item:`, item);
        continue; // Skip invalid items
      }

      console.log(`🔄 Updating stock for Item ID: ${item.itemId}, Quantity: ${item.inStock}`);

      const updateResult = await Inventory.updateOne(
        { restaurantId, "stock.menuItemId": item.itemId },
        { $set: { "stock.$.inStock": item.inStock } } // Replace the stock instead of incrementing
      );

      console.log("✅ Update Result:", updateResult);

      if (updateResult.modifiedCount > 0) {
        updateCount++;
      }
    }

    if (updateCount === 0) {
      return res.status(404).json({ error: "No stock updated. Items not found." });
    }

    res.status(200).json({ message: `Stock updated for ${updateCount} items.` });
  } catch (error) {
    console.error("❌ Error updating stock:", error);
    res.status(500).json({ error: "Failed to update stock", details: error.message });
  }
});

router.put("/updateStock", async (req, res) => {
  try {
    const { restaurantId, stockUpdates } = req.body;

    if (!restaurantId || !Array.isArray(stockUpdates) || stockUpdates.length === 0) {
      return res.status(400).json({ error: "Missing or invalid required fields." });
    }

    if (!mongoose.Types.ObjectId.isValid(restaurantId)) {
      return res.status(400).json({ error: "Invalid restaurantId format." });
    }

    console.log("📥 Received Stock Update Request:", JSON.stringify(req.body, null, 2));

    // Try to find existing inventory for the restaurant
    let inventory = await Inventory.findOne({ restaurantId });

    // If inventory does not exist, create a new one
    if (!inventory) {
      console.log("📦 Inventory not found. Creating new inventory...");
      inventory = new Inventory({ restaurantId, stock: [] });
    }

    let updateCount = 0;

    for (const item of stockUpdates) {
      if (!item.itemId || typeof item.inStock !== "number") {
        console.warn(`⚠️ Skipping invalid item:`, item);
        continue;
      }

      console.log(`🔄 Updating stock for Item ID: ${item.itemId}, Quantity: ${item.inStock}`);

      const existingStockIndex = inventory.stock.findIndex(
        (stockItem) => stockItem.menuItemId.toString() === item.itemId
      );

      if (existingStockIndex !== -1) {
        // Update existing stock (increment or decrement)
        inventory.stock[existingStockIndex].inStock += item.inStock;
      } else {
        // Add new stock item
        inventory.stock.push({ menuItemId: item.itemId, inStock: item.inStock });
      }

      updateCount++;
    }

    await inventory.save();

    if (updateCount === 0) {
      return res.status(404).json({ error: "No valid stock items processed." });
    }

    res.status(200).json({ message: `Stock updated for ${updateCount} items.` });
  } catch (error) {
    console.error("❌ Error updating stock:", error);
    res.status(500).json({ error: "Failed to update stock", details: error.message });
  }
});


// Get stock data for a restaurant (without vendor ID)
router.get("/getStock", async (req, res) => {
  const { restaurantId } = req.query;

  if (!restaurantId) {
    return res.status(400).json({ message: "Restaurant ID is required." });
  }

  try {
    // ✅ Fetch all inventory documents for this restaurant (all batches)
    const inventories = await Inventory.find({ restaurantId }).populate("stock.menuItemId", "name");

    if (!inventories.length) {
      return res.status(404).json({ message: "No stock found for this restaurant." });
    }

    // ✅ Aggregate total stock for each menuItemId
    const totalStockMap = {};

    inventories.forEach((inventory) => {
      inventory.stock.forEach((item) => {
        const itemId = item.menuItemId._id.toString();

        if (!totalStockMap[itemId]) {
          totalStockMap[itemId] = {
            menuItemId: item.menuItemId._id,
            name: item.menuItemId.name,
            stock1kg: 0,
            stock500gm: 0,
            inStockGrams: 0,
            batches: [], // 👈 Optional: to show per-batch details
          };
        }

        // ✅ Add up totals
        totalStockMap[itemId].stock1kg += item.stock1kg;
        totalStockMap[itemId].stock500gm += item.stock500gm;
        totalStockMap[itemId].inStockGrams += item.inStockGrams;

        // ✅ Keep batch-wise info
        totalStockMap[itemId].batches.push({
          batch: item.batch || inventory.batch,
          stock1kg: item.stock1kg,
          stock500gm: item.stock500gm,
          inStockGrams: item.inStockGrams,
          productionDate: item.productionDate,
        });
      });
    });

    // ✅ Convert object to array for response
    const stockSummary = Object.values(totalStockMap);

    return res.status(200).json({
      message: "Stock fetched successfully",
      totalItems: stockSummary.length,
      stock: stockSummary,
    });
  } catch (error) {
    console.error("Error fetching stock:", error);
    return res.status(500).json({ message: "Error fetching stock.", error });
  }
});


module.exports = router;
