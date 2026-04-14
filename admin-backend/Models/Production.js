const mongoose = require("mongoose");

const ProductionSchema = new mongoose.Schema({
  stock: [
    {
      menuItemId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'MenuItem',
      },
      quantity: Number
    }
  ],
  date: { type: Date, required: true }, // store as Date not String
  productionid: { type: String, required: true, unique: true },
  batch: { type: String, required: true, unique: true },
  restaurantId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: "Restaurant",
  },
  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: "Vendor",
  },

  // quantities: Map<itemId, Map<unitLabel, quantity>>
  quantities: {
    type: Map,
    of: {
      type: Map,
      of: Number,
    },
    required: true,
  },
});

module.exports = mongoose.model("Production", ProductionSchema);
