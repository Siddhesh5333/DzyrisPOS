const mongoose = require('mongoose');

const InventorySchema = new mongoose.Schema({
  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true,
  },
  restaurantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true,
  },
  batch: {
    type: String,
    required: true, // each document corresponds to a batch
  },
  stock: [
    {
      menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
      stock1kg: { type: Number, default: 0 },
      stock500gm: { type: Number, default: 0 },
      inStockGrams: { type: Number, default: 0 },
      batch: { type: String },
      productionDate: { type: Date },
    },
  ],
  lastUpdated: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Inventory', InventorySchema);
