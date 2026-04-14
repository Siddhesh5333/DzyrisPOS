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
    return res.status(400).json({ message: "Missing required fields" });
  }

  try {
    const [day, month, year] = date.split("/");
const fullYear = year.length === 2 ? "20" + year : year;
const parsedDate = new Date(`${fullYear}-${month}-${day}`);


    if (await Production.findOne({ productionid })) {
      return res.status(400).json({ message: "Production ID already exists." });
    }

    if (await Production.findOne({ batch })) {
      return res.status(400).json({ message: "Batch code already exists." });
    }

   // Convert plain object → Map of Map
// Convert plain object → Map of Map
const quantitiesMap = new Map();

Object.entries(quantities).forEach(([itemId, unitObj]) => {
  quantitiesMap.set(itemId, new Map(Object.entries(unitObj)));
});

// Save inventory using SAME structure
let inventory = await Inventory.findOne({ vendorId, restaurantId, batch });

const production = new Production({
  date: parsedDate,
  productionid,
  batch,
  restaurantId,
  vendorId,
  quantities: quantitiesMap,
});

await production.save();

if (!inventory) {
  inventory = new Inventory({
    vendorId,
    restaurantId,
    batch,
    quantities: new Map(),
  });
}

Object.entries(quantities).forEach(([itemId, unitObj]) => {
  if (!inventory.quantities.has(itemId)) {
    inventory.quantities.set(itemId, new Map());
  }

  const existingUnits = inventory.quantities.get(itemId);

  Object.entries(unitObj).forEach(([unitLabel, qty]) => {
    const currentQty = existingUnits.get(unitLabel) || 0;
    existingUnits.set(unitLabel, currentQty + qty);
  });
});

inventory.lastUpdated = new Date();
await inventory.save();
    res.status(201).json({
      message: "✅ Production entry created and inventory updated successfully.",
    });
  } catch (error) {
    console.error("Error saving production:", error);
    res.status(500).json({ message: "Server error", error });
  }
});




router.get("/getProductions", async (req, res) => {
  try {
    const { vendorId } = req.query;

    if (!vendorId) {
      return res.status(400).json({ message: "Vendor ID is required." });
    }

    const productions = await Production.find({ vendorId })
      .populate("restaurantId", "name");

    if (!productions || productions.length === 0) {
      return res.json([]);
    }

   const formattedProductions = productions.map((production) => ({
  _id: production._id,
  date: production.date,
  productionid: production.productionid,
  batch: production.batch,
  restaurant: production.restaurantId?.name || "Unknown",
  quantities: production.quantities
    ? Object.fromEntries(
        Array.from(production.quantities.entries()).map(([itemId, unitMap]) => [
          itemId,
          Object.fromEntries(unitMap),
        ])
      )
    : {},
}));


    res.json(formattedProductions);
  } catch (error) {
    console.error("Error fetching productions:", error.message);
    res.status(500).json({ message: error.message });
  }
});



// ✅ Get all productions (for super admin)
router.get("/getProduction", async (req, res) => {
  try {
    const productions = await Production.find()
      .populate("restaurantId", "name");

    if (!productions || productions.length === 0) {
      return res.json([]);
    }

    const updatedProductions = productions.map((production) => ({
      _id: production._id,
      date: production.date,
      productionid: production.productionid,
      batch: production.batch,
      restaurant: production.restaurantId?.name || "Unknown",
      quantities: production.quantities || {}, // ✅ RETURN AS-IS
    }));

    res.json(updatedProductions);
  } catch (error) {
    console.error("Error fetching productions:", error.message);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
