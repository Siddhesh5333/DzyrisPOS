const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
  vendorId: { type: String, required: true },
  name: { type: String, required: true },       // name inside each address
  address: { type: String, required: true },
  phone: { type: String, required: true },
  isSelected: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Address', addressSchema);
