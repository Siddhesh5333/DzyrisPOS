const mongoose = require("mongoose");

const profilePriceSchema = new mongoose.Schema(
  {
    restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant", required: true, index: true },
    itemId:       { type: mongoose.Schema.Types.ObjectId, ref: "MenuItem",   required: true, index: true },
    profile1:     { type: Number, required: true },
    profile2:     { type: Number, required: true },
    profile3:     { type: Number, required: true },
  },
  { timestamps: true }
);

/* ensure one doc per (restaurant,item) */
profilePriceSchema.index({ restaurantId: 1, itemId: 1 }, { unique: true });

module.exports = mongoose.model("ProfilePrice", profilePriceSchema);
