const express = require('express');
const mongoose = require('mongoose');
const VendorInventory = require('../Models/VendorInventory'); // No destructuring
const MenuItem = require('../Models/MenuItem'); // Corrected import

const router = express.Router();

// POST request to add/update vendor inventory
router.post('/addVendorInventory', async (req, res) => {
  try {
    const { vendorId, restaurantId, menuItemId, quantity } = req.body;

    // Validation: Ensure all required fields are provided
    if (!vendorId || !restaurantId || !menuItemId || quantity === undefined) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    // Find the menu item to ensure it exists
    const menuItem = await MenuItem.findById(menuItemId);
    if (!menuItem) {
      return res.status(404).json({ message: 'Menu item not found.' });
    }

    // Check if inventory record already exists
    let inventory = await VendorInventory.findOne({ vendorId, restaurantId, menuItemId });

    if (inventory) {
      // If inventory exists, update the quantity
      inventory.quantity += quantity;
      await inventory.save();
      return res.status(200).json({ message: 'Vendor inventory updated successfully.', inventory });
    } else {
      // If inventory does not exist, create a new inventory record
      inventory = new VendorInventory({
        vendorId,
        restaurantId,
        menuItemId,
        quantity
      });

      await inventory.save();
      return res.status(201).json({ message: 'Vendor inventory added successfully.', inventory });
    }
  } catch (error) {
    console.error('Error adding/updating vendor inventory:', error);
    return res.status(500).json({ message: 'Server error. Please try again later.' });
  }
});

router.post('/reduceVendorInventory', async (req, res) => {
  try {
    const { vendorId, restaurantId, itemId, quantity } = req.body;

    // Validate input
    if (!vendorId || !restaurantId || !itemId || typeof quantity !== 'number') {
      return res.status(400).json({ message: 'Missing or invalid required fields.' });
    }

    // Find inventory record using the exact field names
    const inventory = await VendorInventory.findOne({ 
      vendorId, 
      restaurantId, 
      menuItemId: itemId 
    });

    if (!inventory) {
      return res.status(404).json({ message: `Inventory item not found.` });
    }

    // Check for sufficient stock
    if (inventory.quantity < quantity) {
      return res.status(400).json({ message: `Insufficient stock for item ${itemId}` });
    }

    // Deduct quantity and save
    inventory.quantity -= quantity;  // Update the quantity field
    inventory.markModified('quantity'); // Mark the 'quantity' field as modified to ensure it's saved
    await inventory.save();

    return res.status(200).json({ message: 'Vendor inventory updated successfully.' });
  } catch (error) {
    console.error('Error reducing vendor inventory:', error);
    return res.status(500).json({ message: 'Server error. Please try again later.' });
  }
});


router.get('/getVendorStock', async (req, res) => {
    try {
      const { restaurantId, vendorId } = req.query;
  
      if (!restaurantId || !vendorId) {
        return res.status(400).json({ message: 'Missing restaurantId or vendorId' });
      }
  
      const stock = await VendorInventory.find({
        restaurantId,
        vendorId
      }).populate('menuItemId'); // Populate full menu item details
  
      // Format response if needed
      res.status(200).json({ stock });
    } catch (error) {
      console.error('Error in getVendorStock:', error);
      res.status(500).json({ message: 'Server error while fetching vendor stock' });
    }
  });

module.exports = router;
