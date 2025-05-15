const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ['SuperAdmin', 'admin', 'vendorSale', 'vendor', 'employee'],
    required: true,
  },
  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: function () {
      return ['vendor', 'vendorSale', 'employee'].includes(this.role);
    },
  },
});

mongoose.models = {};
const User = mongoose.model('User', userSchema);
module.exports = User;
