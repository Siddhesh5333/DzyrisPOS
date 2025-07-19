const express = require('express');
const User = require('../Models/User');
const router = express.Router();

// Add User
router.post('/addUser', async (req, res) => {
  const { username, password, role, vendorId } = req.body;

  // Validate request data
  if (!username || !password || !role) {
    return res.status(400).json({ error: 'Username, password, and role are required.' });
  }

  if (['vendor', 'vendorSale', 'employee'].includes(role) && !vendorId) {
    return res.status(400).json({ error: 'Vendor ID is required for vendor, vendorSale, or employee roles.' });
  }

  try {
    const newUser = new User({
      username,
      password,
      role,
      vendorId: ['vendor', 'vendorSale', 'employee'].includes(role) ? vendorId : undefined,
    });

    await newUser.save();
    res.status(201).json({ message: 'User added successfully' });
  } catch (err) {
    console.error('Error saving user:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// routes/userRoutes.js (or wherever you keep your routes)
router.put('/changeVendorPassword/:vendorId', async (req, res) => {
  try {
    const { vendorId } = req.params;
    const { oldPassword, newPassword } = req.body;

    // ✅ Validate input
    if (!oldPassword || !newPassword) {
      return res.status(400).json({ message: "Old and new passwords are required." });
    }

    // ✅ Find the user by vendorId
    const user = await User.findOne({ vendorId });
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    // ✅ Compare old password (since you’re storing plain text now)
    if (user.password !== oldPassword) {
      return res.status(400).json({ message: "Current password is incorrect." });
    }

    // ✅ Update password
    user.password = newPassword;
    await user.save();

    res.json({ message: "Password updated successfully!" });
  } catch (err) {
    console.error("❌ Error changing password:", err);
    res.status(500).json({ message: "Server error while changing password." });
  }
});


router.get('/getUsers', async (req, res) => {
  try {
    const users = await User.find().select('-password');  // Do not return password field
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/checkUsername', async (req, res) => {
  try {
    const reqUsername = req.body.username;
    const user = await User.findOne({username: reqUsername}).select('-password');  // Do not return password field
    if (user.username === reqUsername) {
     return res.json({isUsernameUnique: false});
    }

    res.json({isUsernameUnique: true});
  } catch (err) {
    res.json({ isUsernameUnique: true });
  }
});
// Get All Users
router.get('/getCartuser', async (req, res) => {
  try {
    const username = req.headers['username']; // Extract username from headers
    if (!username) {
      return res.status(400).json({ error: "Username is missing" });
    }

    const user = await User.findOne({ username }).select('-password'); // Find user by username
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(user); // Return user data
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// Delete User
router.delete('/deleteUser/:id', async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
