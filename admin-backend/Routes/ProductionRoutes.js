const express = require('express');
const router = express.Router();
const Production = require('../Models/Production'); // Ensure you have a Production model
const MenuItem = require('../Models/MenuItem');
const Inventory = require('../Models/Inventory');
const mongoose = require('mongoose');

// Route to save production entry
router.post("/addproduction", async (req, res) => {
  console.log("Received Production Payload:", req.body);

  const { date, productionid, batch, restaurantId, vendorId, quantities } = req.body;

  if (!date || !productionid || !batch || !restaurantId || !vendorId || !quantities) {
    return res.status(400).json({ message: "Missing required fields", received: req.body });
  }

  try {
    const parsedDate = parseDateString(date);

    if (await Production.findOne({ productionid })) {
      return res.status(400).json({ message: "Production ID already exists." });
    }

    if (await Production.findOne({ batch })) {
      return res.status(400).json({ message: "Batch code already exists." });
    }

    const newProduction = new Production({
      date: parsedDate,
      productionid,
      batch,
      restaurantId,
      vendorId,
      quantities,
    });
    await newProduction.save();

    // find existing doc for this vendor + restaurant + batch
    let inventory = await Inventory.findOne({ vendorId, restaurantId, batch });

    if (!inventory) {
      inventory = new Inventory({
        vendorId,
        restaurantId,
        batch,
        stock: [],
      });
    }

    Object.keys(quantities).forEach((itemId) => {
      const { kg = 0, gm500 = 0 } = quantities[itemId];
      const menuItemId = new mongoose.Types.ObjectId(itemId);
      const producedGrams = kg * 1000 + gm500 * 500;

      inventory.stock.push({
        menuItemId,
        stock1kg: kg,
        stock500gm: gm500,
        inStockGrams: producedGrams,
        batch,
        productionDate: parsedDate,
      });
    });

    inventory.lastUpdated = new Date();
    await inventory.save();

    res.status(201).json({
      message: "✅ Production entry created and batch-wise inventory updated successfully.",
    });
  } catch (error) {
    console.error("Error saving production:", error);
    res.status(500).json({ message: "Server error", error });
  }
});

function parseDateString(dateStr) {
  const [day, month, year] = dateStr.split("/");
  const fullYear = year.length === 2 ? "20" + year : year;
  return new Date(`${fullYear}-${month}-${day}`);
}



router.get("/getProductions", async (req, res) => {
  try {
    const { vendorId } = req.query;

    if (!vendorId) {
      return res.status(400).json({ message: "Vendor ID is required." });
    }

    // Fetch productions only for the vendor
    const productions = await Production.find({ vendorId }).populate("restaurantId", "name");

    if (!productions || productions.length === 0) {
      return res.json([]); // Return empty array safely
    }

    // ✅ Gather all unique item IDs safely
    const allItemIds = [
      ...new Set(
        productions.flatMap((p) =>
          p.quantities ? Array.from(p.quantities.keys()) : []
        )
      ),
    ];

    // ✅ Fetch menu item names
    const menuItems = await MenuItem.find({ _id: { $in: allItemIds } });
    const itemMap = Object.fromEntries(menuItems.map((m) => [m._id.toString(), m.name]));

    // ✅ Build formatted result
    const updatedProductions = productions.map((production) => {
      const formattedQuantities = {};

      if (production.quantities) {
        production.quantities.forEach((value, key) => {
          formattedQuantities[itemMap[key] || key] = {
            "1 kg": value.kg || 0,
            "500 gm": value.gm500 || 0,
          };
        });
      }

      return {
        _id: production._id,
        date: production.date,
        productionid: production.productionid,
        batch: production.batch,
        restaurant: production.restaurantId?.name || "Unknown",
        quantities: formattedQuantities,
      };
    });

    res.json(updatedProductions);
  } catch (error) {
    console.error("Error fetching productions:", error.message);
    res.status(500).json({ message: error.message });
  }
});


// ✅ Get all productions (for super admin)
router.get("/getProduction", async (req, res) => {
  try {
    const productions = await Production.find().populate("restaurantId", "name");

    if (!productions || productions.length === 0) {
      return res.json([]);
    }

    const allItemIds = [
      ...new Set(
        productions.flatMap((p) =>
          p.quantities ? Array.from(p.quantities.keys()) : []
        )
      ),
    ];

    const menuItems = await MenuItem.find({ _id: { $in: allItemIds } });
    const itemMap = Object.fromEntries(menuItems.map((m) => [m._id.toString(), m.name]));

    const updatedProductions = productions.map((production) => {
      const formattedQuantities = {};

      if (production.quantities) {
        production.quantities.forEach((value, key) => {
          formattedQuantities[itemMap[key] || key] = {
            "1 kg": value.kg || 0,
            "500 gm": value.gm500 || 0,
          };
        });
      }

      return {
        _id: production._id,
        date: production.date,
        productionid: production.productionid,
        batch: production.batch,
        restaurant: production.restaurantId?.name || "Unknown",
        quantities: formattedQuantities,
      };
    });

    res.json(updatedProductions);
  } catch (error) {
    console.error("Error fetching productions:", error.message);
    res.status(500).json({ message: error.message });
  }
});
module.exports = router;
