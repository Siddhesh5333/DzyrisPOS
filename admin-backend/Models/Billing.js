const mongoose = require("mongoose");

const BillSettingsSchema = new mongoose.Schema({
  vendorId: { type: String, required: true, unique: true },
  logoUrl: { type: String },
  fields: { type: Object },   // stores all the form fields
  display: { type: Object },  // stores all switches, including billWithoutGst
}, { timestamps: true });

module.exports = mongoose.model("BillSettings", BillSettingsSchema);
