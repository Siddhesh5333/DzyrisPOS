const mongoose = require("mongoose");

const InventorySchema = new mongoose.Schema({
  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Vendor",
    required: true,
  },
  restaurantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Restaurant",
    required: true,
  },
  batch: {
    type: String,
    required: true,
  },

  // 🔥 SAME STRUCTURE AS PRODUCTION
  quantities: {
    type: Map,
    of: {
      type: Map,
      of: Number,
    },
    default: {},
  },

  lastUpdated: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Inventory", InventorySchema);