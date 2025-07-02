const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, unique: true, required: true },
  cart: [
    {
      vendorId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: "Vendor",
      },
      restaurantId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Restaurant",
      },
      name: { type: String, required: true },
      price: { type: Number, required: true },
      quantity: { type: Number, required: true },
      previousQty: { type: Number, default: null }, // ✅ NEW FIELD to track old quantity
      totalPrice: { type: Number, required: true },
      imgPath: { type: String },
    },
  ],
  customerName: { type: String },
  customerContact: { type: Number },
  paymentMode: { type: String },
  subtotal: { type: Number },
  taxes: { type: Number },
  total: { type: Number, required: true },
  date: { type: Date, required: true },
  priceType: {
    type: String,
    enum: ["sale", "purchase"],
    required: true,
  },
  status: {
    type: String,
    enum: [
      "booked",
      "accepted",
      "confirmed",
      "processing",
      "packed",
      "shipped",
      "delivered",
      "cancelled",
      "received",
    ],
    default: "booked",
  },
});

module.exports = mongoose.model("Order", orderSchema);
