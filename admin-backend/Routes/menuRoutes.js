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

    const newMenuItem = new MenuItem({
      restaurantId,
      name,
      price1kg: price || 0,      // ✅ main 1kg price
      price500gm: price500gm || 0,
      price250gm: price250gm || 0,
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
    const { name, price, description, addOns, active } = req.body;

    const menuItem = await MenuItem.findById(id);
    if (!menuItem) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    // Update fields
    if (name) menuItem.name = name;
    if (price) menuItem.price = price;
    if (description) menuItem.description = description;

    // Handle addOns JSON parsing
    let parsedAddOns = [];
    if (addOns) {
      try {
        parsedAddOns = JSON.parse(addOns);
        if (!Array.isArray(parsedAddOns)) {
          throw new Error('addOns must be an array');
        }
        menuItem.addOns = parsedAddOns;
      } catch (error) {
        return res.status(400).json({ error: 'Invalid addOns format, must be a JSON array' });
      }
    }

    // Handle image upload
    if (req.file) {
      menuItem.imgPath = `/uploads/${req.file.filename}`;
    }

    // Handle active status (convert string to boolean if needed)
    if (active !== undefined) {
      menuItem.active = active === 'false' || active === false ? false : true;
    }

    await menuItem.save();
    res.json({ message: 'Menu item updated successfully' });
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
