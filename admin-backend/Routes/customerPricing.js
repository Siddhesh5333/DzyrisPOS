const express = require('express');
const mongoose = require('mongoose');
const Vendor = require('../Models/Vendor');
const Restaurant = require('../Models/ProductPricing');
const MenuItem = require('../Models/MenuItem');
const CustomerProductPricing = require('../Models/CustomerPricing'); // Ensure this points to your Vendor model

const router = express.Router();

router.post('/addCustomerProductPricing', async (req, res) => {
  try {
    const { vendorId, customerName, customerContact, pricingData } = req.body;

    // Validate required fields
    if (!vendorId || !customerName || !customerContact || !Array.isArray(pricingData) || pricingData.length === 0) {
      return res.status(400).json({ message: "Missing required fields or pricingData is empty" });
    }

    // Log incoming data for debugging
    console.log("Received pricingData:", JSON.stringify(pricingData, null, 2));

    // Transform pricingData
    const transformedPricingData = pricingData.map(restaurant => ({
      restaurantId: restaurant.restaurantId,
      items: restaurant.items.map(item => ({
        menuItemId: item.itemId, // Rename itemId to menuItemId
        itemName: item.itemName,
        salePrice: Number(item.salePrice) || 0 // Ensure salePrice is a number
      }))
    }));

    const newPricing = new CustomerProductPricing({
      vendorId,
      customerName,
      customerContact,
      pricingData: transformedPricingData
    });

    await newPricing.save();

    res.status(201).json({ message: "Customer-specific pricing saved successfully" });
  } catch (error) {
    console.error("Error in /addCustomerProductPricing:", error);
    res.status(500).json({ message: "Error saving customer-specific pricing." });
  }
});



  router.put('/updateCustomerProductPricing/:customerId', async (req, res) => {
    try {
      const { customerId } = req.params;
      const { vendorId, restaurantId, customerName, customerContact, pricingData } = req.body;
  
      if (!vendorId || !restaurantId || !customerName || !customerContact || !pricingData || pricingData.length === 0) {
        return res.status(400).json({ message: "Missing required fields or pricingData is empty" });
      }
  
      const updated = await CustomerProductPricing.findByIdAndUpdate(
        customerId,
        {
          vendorId,
          restaurantId,
          customerName,
          customerContact,
          pricingData,
        },
        { new: true }
      );
  
      if (!updated) {
        return res.status(404).json({ message: "Customer pricing record not found" });
      }
  
      res.status(200).json({ message: "Customer pricing updated successfully", data: updated });
    } catch (error) {
      console.error("Update error:", error);
      res.status(500).json({ message: "Error updating customer pricing data." });
    }
  });
  
  
  router.get('/getCustomerProductPricing', async (req, res) => {
    try {
        const { vendorId, restaurantId, customerName } = req.query;

        // Build query dynamically based on provided query parameters
        const query = {};
        if (vendorId) query.vendorId = vendorId;
        if (restaurantId) query.restaurantId = restaurantId;
        if (customerName) query.customerName = customerName;

        const customerPricing = await CustomerProductPricing.find(query);

        if (customerPricing.length === 0) {
            return res.status(404).json({ message: "No customer pricing data found" });
        }

        res.status(200).json(customerPricing);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error fetching customer-specific pricing data." });
    }
});

router.get('/getCustomerPrices/:vendorId/:restaurantId', async (req, res) => {
  try {
    const { vendorId, restaurantId } = req.params;

    const query = {};
    if (vendorId && vendorId !== 'null') query.vendorId = vendorId;
    if (restaurantId && restaurantId !== 'null') query.restaurantId = restaurantId;

    const customers = await CustomerProductPricing.find(query).select('customerName customerContact');

    const uniqueCustomers = customers.reduce((acc, curr) => {
      const exists = acc.find(c => c.customerName === curr.customerName && c.customerContact === curr.customerContact);
      if (!exists) acc.push(curr);
      return acc;
    }, []);

    res.status(200).json(uniqueCustomers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch customer data" });
  }
});


router.get('/getCustomerPrices/:vendorId/:restaurantId/:customerId', async (req, res) => {
  const { vendorId, restaurantId, customerId } = req.params;

  try {
    const record = await CustomerPricing.findOne({
      vendorId: new mongoose.Types.ObjectId(vendorId),
      restaurantId: new mongoose.Types.ObjectId(restaurantId),
      _id: new mongoose.Types.ObjectId(customerId)
    });

    if (!record) {
      return res.status(404).json({ message: 'Customer pricing data not found' });
    }

    res.json({
      customerName: record.customerName,
      customerContact: record.customerContact,
      pricingData: record.pricingData
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

  

module.exports = router;
