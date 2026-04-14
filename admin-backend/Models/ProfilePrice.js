const mongoose = require("mongoose");

const unitSchema = new mongoose.Schema({
  unit: { type: String, required: true },
  profile1: { type: Number, default: 0 },
  profile2: { type: Number, default: 0 },
  profile3: { type: Number, default: 0 },
});

const profilePriceSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
    },
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MenuItem",
      required: true,
    },
    units: [unitSchema], // 👈 array of units with prices
  },
  { timestamps: true }
);

module.exports = mongoose.model("ProfilePrice", profilePriceSchema);
