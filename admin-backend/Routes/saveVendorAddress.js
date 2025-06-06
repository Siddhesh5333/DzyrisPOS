const express = require('express');
const router = express.Router();
const Address = require('../Models/Address');

router.post('/saveVendorDeliveryAddresses', async (req, res) => {
  try {
    const { vendorId, addresses } = req.body;

    if (!vendorId || !Array.isArray(addresses) || addresses.length === 0) {
      return res.status(400).json({ message: 'Invalid request body' });
    }

    // Validate each address
    for (const addr of addresses) {
      if (
        !addr.name ||
        !addr.address ||
        !addr.phone ||
        typeof addr.isSelected !== 'boolean'
      ) {
        return res.status(400).json({ message: 'Invalid address format' });
      }
    }

    // Fetch existing addresses from DB
    const existingAddresses = await Address.find({ vendorId });

    // Map existing addresses by unique key (e.g. 'address' string)
    const existingMap = new Map();
    existingAddresses.forEach(doc => existingMap.set(doc.address, doc));

    // Addresses to keep track of DB IDs to keep after update
    const idsToKeep = [];

    // Iterate over incoming addresses to insert or update
    for (const addr of addresses) {
      const existing = existingMap.get(addr.address);

      if (existing) {
        // Update existing
        existing.name = addr.name;
        existing.phone = addr.phone;
        existing.isSelected = addr.isSelected;
        await existing.save();
        idsToKeep.push(existing._id.toString());
      } else {
        // Insert new address
        const newDoc = new Address({
          vendorId,
          name: addr.name,
          address: addr.address,
          phone: addr.phone,
          isSelected: addr.isSelected,
        });
        const saved = await newDoc.save();
        idsToKeep.push(saved._id.toString());
      }
    }

    // Delete addresses not in incoming list (cleanup)
    const toDelete = existingAddresses
      .filter(doc => !idsToKeep.includes(doc._id.toString()))
      .map(doc => doc._id);

    if (toDelete.length > 0) {
      await Address.deleteMany({ _id: { $in: toDelete } });
    }

    res.status(200).json({ message: 'Addresses saved/updated successfully' });

  } catch (error) {
    console.error('Error saving addresses:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/getVendorDeliveryAddresses/:vendorId', async (req, res) => {
  try {
    const { vendorId } = req.params;

    if (!vendorId) {
      return res.status(400).json({ message: 'Vendor ID is required' });
    }

    const addresses = await Address.find({ vendorId });

    res.status(200).json(addresses);
  } catch (error) {
    console.error('Error fetching addresses:', error);
    res.status(500).json({ message: 'Server error' });
  }
});
module.exports = router;
