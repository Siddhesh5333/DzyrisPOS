const mongoose = require('mongoose');

const consumedOrderIdSchema = new mongoose.Schema({
    orderId: { type: String, unique: true, required: true },
    date: { type: Date, required: true },
});

module.exports = mongoose.model('ConsumedOrderId', consumedOrderIdSchema);