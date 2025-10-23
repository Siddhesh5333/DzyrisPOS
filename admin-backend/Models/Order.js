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
      previousQty: { type: Number, default: null }, // ✅ Track old qty
      totalPrice: { type: Number, required: true },
      imgPath: { type: String },
    },
  ],
  customerName: { type: String, default: "" },
  customerContact: { type: String, default: "" }, // ✅ Allow empty string instead of Number
  paymentMode: { type: String, default: "" },
  subtotal: { type: Number, required: true },
  taxes: [
    {
      gstType: { type: String, required: true },  // ✅ match payload ("CGST", "SGST")
      rate: { type: Number, required: true },
      amount: { type: Number, required: true },
    },
  ],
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
  additionalCharges: [
    {
      label: { type: String, required: true },
      amount: { type: Number, required: true },
    },
  ],
});

module.exports = mongoose.model("Order", orderSchema);
