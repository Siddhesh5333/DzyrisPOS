const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema({
  restaurantId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  type: { type: String, required: true },
  status: { type: String, required: true },
  imgPath: { type: String, required: true },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  default: { type: Boolean, default: false }  // ✅ Add this line
});

module.exports = mongoose.model('Restaurant', restaurantSchema);
