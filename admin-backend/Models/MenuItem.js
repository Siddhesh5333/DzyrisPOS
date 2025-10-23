const { v4: uuidv4 } = require("uuid");
const mongoose = require("mongoose");

const menuItemSchema = new mongoose.Schema({
  id: { type: String, unique: true, default: uuidv4 }, // Unique identifier
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant", required: true },
  name: { type: String, required: true },
  type: { type: String, required: true },
  subType: { type: String },
  description: { type: String, required: true },
  // Multiple prices for packet sizes
  price1kg: { type: Number, required: true },
  price500gm: { type: Number, required: true },
  price250gm: { type: Number, required: true },
  imgPath: { type: String, required: true },
  addOns: { type: Array, default: [] },
  active: { type: Boolean, default: true },   // Active/Inactive
  restricted: { type: Boolean, default: false },
  new: { type: Boolean, default: false },
});

module.exports = mongoose.model("MenuItem", menuItemSchema);
