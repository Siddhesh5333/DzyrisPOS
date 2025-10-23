const mongoose = require("mongoose");

const productPricingSchema = new mongoose.Schema(
  {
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
    pricing: [
      {
        menuItemId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "MenuItem",
          required: true,
        },
        // Purchase Prices
        purchasePrice: { type: Number, default: 0 },
        purchasePrice500: { type: Number, default: 0 },
        purchasePrice250: { type: Number, default: 0 },

        // Sale Prices
        salePrice: { type: Number, required: true, min: 0 },
        salePrice500: { type: Number, default: 0 },
        salePrice250: { type: Number, default: 0 },

        updatedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("ProductPricing", productPricingSchema);
