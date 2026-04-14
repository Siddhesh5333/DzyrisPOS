const express = require("express");
const crypto = require("crypto");
const { Cashfree, CFEnvironment } = require("cashfree-pg");

const router = express.Router();

// 🔑 Cashfree init
const cashfree = new Cashfree(
  CFEnvironment.SANDBOX,
  process.env.CLIENT_ID,
  process.env.CLIENT_SECRET
);

// 🔹 Order ID generator
function generateOrderId() {
  return crypto.randomBytes(8).toString("hex");
}

// 🔹 Create order
async function createOrder({
  orderId,
  vendorId,
  vendorName,
  mobile,
  email,
  total
}) {
  const orderRequest = {
    order_id: orderId,
    order_amount: Number(total),
    order_currency: "INR",
    customer_details: {
      customer_id: vendorId,
      customer_name: vendorName,
      customer_phone: mobile,
      customer_email: email,
    }
  };

  const response = await cashfree.PGCreateOrder(orderRequest);
  return response.data;
}

// 🔹 PAYMENT INIT
router.post("/payment", async (req, res) => {
  try {
    const {
      vendorId,
      vendorName,
      mobile,
      email,
      total
    } = req.body;

    if (!vendorId || !mobile || !total) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const orderId = generateOrderId();

    const orderData = await createOrder({
      orderId,
      vendorId,
      vendorName,
      mobile,
      email,
      total
    });

    return res.status(200).json(orderData);

  } catch (error) {
    console.error("Cashfree Payment Error:", error?.response?.data || error);

    return res.status(500).json({
      message: "Payment initialization failed",
      error: error?.response?.data || error.message
    });
  }
});

// 🔹 VERIFY PAYMENT
router.post("/verify", async (req, res) => {
  try {
    const { orderId } = req.body;

    const response = await cashfree.PGOrderFetchPayments(orderId);

    return res.status(200).json(response.data);

  } catch (error) {
    console.error("Verify Error:", error?.response?.data || error);
    return res.status(500).json({
      message: "Verification failed",
      error: error?.response?.data || error.message
    });
  }
});

module.exports = router;
