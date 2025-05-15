const mongoose = require('mongoose');

// Customer Product Pricing Schema
const CustomerPricingSchema = new mongoose.Schema({
  vendorId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Vendor', // Reference to Vendor model
    required: true 
  },
  customerName: { 
    type: String, 
    required: true, 
    trim: true 
  },
  customerContact: { 
    type: String,  // Changed to String for contact number handling
    required: true 
  },
  pricingData: [{  // An array of pricing details by restaurant
    restaurantId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Restaurant', // Reference to Restaurant model
      required: true 
    },
    items: [{  // List of items for each restaurant
      menuItemId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'MenuItem', // Reference to MenuItem model
        required: true 
      },
      itemName: { 
        type: String, 
        required: true 
      },
      salePrice: { 
        type: Number, 
        required: true 
      }
    }]
  }]
}, { timestamps: true }); // Automatically adds createdAt and updatedAt timestamps

module.exports = mongoose.model('CustomerPricing', CustomerPricingSchema);
