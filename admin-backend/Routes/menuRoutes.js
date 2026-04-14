const express = require('express');
const multer = require('multer');
const path = require('path');
const MenuItem = require('../Models/MenuItem'); // Ensure this points to your MenuItem model

const router = express.Router();

// Multer storage configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    const fileName = Date.now() + path.extname(file.originalname);
    cb(null, fileName);
  },
});

const upload = multer({ storage });

// Serve static files
router.use('/uploads', express.static(path.join(__dirname, '../../uploads'))); // Update path to match your folder structure
const safeNumber = (val) =>
  val === undefined || val === null || val === "undefined"
    ? undefined
    : Number(val);


// Add Menu Item
router.post('/addMenuItem', upload.single('img'), async (req, res) => {
  try {
    const {
      restaurantId,
      name,
      price,          // (keeping for backward compatibility)
      price500gm,
      price250gm,
      type,
      subType,
      description,
      addOns,
      active,
      restricted,
      new: isNew
    } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: 'No image uploaded' });
    }

    const imgPath = `/uploads/${req.file.filename}`;

    // Parse addOns properly
    let parsedAddOns = [];
    if (addOns) {
      try {
        parsedAddOns = JSON.parse(addOns);
        if (!Array.isArray(parsedAddOns)) {
          throw new Error('addOns must be an array');
        }
      } catch (error) {
        return res.status(400).json({ error: 'Invalid addOns format, must be a JSON array' });
      }
    }

    let parsedCustomUnits = [];

if (req.body.customUnits) {
  try {
    parsedCustomUnits = JSON.parse(req.body.customUnits);
    if (!Array.isArray(parsedCustomUnits)) {
      throw new Error("customUnits must be an array");
    }
  } catch (err) {
    return res.status(400).json({ error: "Invalid customUnits format" });
  }
}


    const newMenuItem = new MenuItem({
      restaurantId,
      name,
price1kg: safeNumber(price),
price500gm: safeNumber(price500gm),
price250gm: safeNumber(price250gm),
customUnits: parsedCustomUnits,
      type,
      subType,
      description,
      imgPath,
      addOns: parsedAddOns,
      active: active === 'true' || active === true,
      restricted: restricted === 'true' || restricted === true,
      new: isNew === 'true' || isNew === true,
    });

    await newMenuItem.save();
    res.status(201).json({ message: 'Menu item added successfully!' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});




// Get Menu Items for a Restaurant
router.get('/getMenuItems', async (req, res) => {
  try {
    const menuItems = await MenuItem.find({ restaurantId: req.query.restaurantId });
    res.json(menuItems);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update Menu Item
router.put('/updateMenuItem/:id', upload.single('img'), async (req, res) => {
  try {
    const { id } = req.params;

    const {
      name,
      description,
      addOns,
      active,
      price250gm,
      price500gm,
      price1kg,
      customUnits, // 🔥 NEW
    } = req.body;

    const menuItem = await MenuItem.findById(id);
    if (!menuItem) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    // ───── BASIC FIELDS ─────
    if (name !== undefined) menuItem.name = name;
    if (description !== undefined) menuItem.description = description;

    // ───── ADD ONS ─────
    if (addOns !== undefined) {
      const parsedAddOns = JSON.parse(addOns);
      if (!Array.isArray(parsedAddOns)) {
        return res.status(400).json({ error: 'addOns must be an array' });
      }
      menuItem.addOns = parsedAddOns;
    }

    // ───── PRICING LOGIC ─────
    if (customUnits !== undefined) {
      // 🔥 CUSTOM UNIT MODE
      const parsedUnits = JSON.parse(customUnits);
      if (!Array.isArray(parsedUnits)) {
        return res.status(400).json({ error: 'customUnits must be an array' });
      }

      menuItem.customUnits = parsedUnits;

      // remove fixed prices
      menuItem.price250gm = undefined;
      menuItem.price500gm = undefined;
      menuItem.price1kg = undefined;
    } else {
      // 🔁 FIXED PRICE MODE
      if (price250gm !== undefined) menuItem.price250gm = price250gm;
      if (price500gm !== undefined) menuItem.price500gm = price500gm;
      if (price1kg !== undefined) menuItem.price1kg = price1kg;

      // remove custom units
      menuItem.customUnits = [];
    }

    // ───── IMAGE ─────
    if (req.file) {
      menuItem.imgPath = `/uploads/${req.file.filename}`;
    }

    // ───── ACTIVE FLAG ─────
    if (active !== undefined) {
      menuItem.active =
        active === 'false' || active === false ? false : true;
    }

    await menuItem.save();
    res.json({
      message: 'Menu item updated successfully',
      imgPath: menuItem.imgPath,
    });
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({ error: error.message });
  }
});


// Delete Menu Item
router.delete('/deleteMenuItem/:id', async (req, res) => {
  try {
    await MenuItem.findByIdAndDelete(req.params.id);
    res.json({ message: 'Menu item deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get All Menu Items for a Vendor
// Get All Menu Items for a Vendor
router.get('/getAllMenuItems', async (req, res) => {
  try {
    const vendorId = req.query.vendorId; // Get vendorId from query
    const menuItems = await MenuItem.find({ vendorId }); // Adjust your schema if necessary res.json(menuItems);
  } catch (error) {
    console.error('Error fetching all menu items:', error);
    res.status(500).json({ message: 'Failed to fetch menu items.' });
  }
});

module.exports = router;
