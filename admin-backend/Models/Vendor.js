// models/Vendor.js
const mongoose = require('mongoose');

const vendorSchema = new mongoose.Schema({
  email: { type: String, required: true },
  mobile: { type: String, required: true },
  phone: { type: String },
  vendorId: { type: String, required: true, unique: true },
  vendorName: { type: String, required: true },
  vendorAddress: { type: String, required: true },
  state: { type: String, required: true },
  city: { type: String, required: true },
  gstIn: { type: String, default: null, sparse: true },
  paymentModes: {
    cod: { type: Boolean, default: true },
    online: { type: Boolean, default: false }
  }
});

vendorSchema.index(
  { gstIn: 1 },
  {
    unique: true,
    partialFilterExpression: { gstIn: { $type: 'string', $ne: '' } }
  }
);

const Vendor = mongoose.model('Vendor', vendorSchema);

module.exports = Vendor;
