const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');

require('dotenv').config({path: [`${__dirname}/../.env`]});

// Import routes
const userRoutes = require('./user');
const authRoutes = require('./auth');
const restaurantRoutes = require('./RestaurantRoutes');
const menuRoutes = require('./menuRoutes');
const vendorRoutes = require('./VendorRoutes');
const productPricing = require('./ProductPricingRoutes');
const orderRoutes = require('./orderRoutes');
const inventoryRoutes = require('./InventoryRoutes');
const productionRoutes = require('./ProductionRoutes');
const customerPricing = require('./customerPricing');
const vendorInventory = require('./vendorInventory');
const payment = require('./payment');
const deliveryAddress = require('./saveVendorAddress');
const profileprice = require('./profilePriceRoutes');
const billing = require('./billingRoutes');
const gst = require('./gstRoutes');

const app = express();
const PORT = process.env.PORT || 4100;

// // CORS configuration
// const corsOptions = {
//   origin: ['http://localhost:4200', 'http://localhost:4300'], // Replace with your frontend's URL
//   methods: ['GET', 'POST', 'PUT', 'DELETE'],
//   allowedHeaders: ['Content-Type', 'Authorization'],
//   credentials: true,
// };

// CORS configuration
const corsOptions = {
  origin: ['https://dev.digitalexamregistration.com', 'https://devadmin.digitalexamregistration.com'], // Replace with your frontend's URL
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
};

app.use(cors(corsOptions));

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Static file serving
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/menuitems', express.static(path.join(__dirname, 'menuitems')));

// MongoDB connection
mongoose.set('strictQuery', true);
mongoose
  .connect('mongodb://localhost:27017/Restaurant-Admins', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.error('MongoDB connection error:', err));

// Routes
app.use('/api', userRoutes);
app.use('/api', authRoutes);
app.use('/api', restaurantRoutes);
app.use('/api', menuRoutes);
app.use('/api', vendorRoutes);
app.use('/api', productPricing);
app.use('/api', orderRoutes);
app.use('/api', inventoryRoutes);
app.use('/api', productionRoutes);
app.use('/api', customerPricing);
app.use('/api', vendorInventory);
app.use('/api', payment);
app.use('/api', deliveryAddress);
app.use('/api', profileprice);
app.use('/api', billing);
app.use('/api', gst)

// Default route
app.get('/', (req, res) => {
  res.send('Welcome to the Restaurant Admin API!');
});

// 404 Error handling
app.use((req, res, next) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
