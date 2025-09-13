const express = require("express");
const crypto = require("crypto");
const Order = require("../Models/Order");
const Inventory = require("../Models/Inventory"); // adjust path if different
const VendorInventory = require('../Models/VendorInventory');
const { generateNextOrderId } = require("../utils/generate-next-order-id");

const router = express.Router();

// Place an order
router.post("/placeOrder", async (req, res) => {
  try {
    const { cart, subtotal, taxes, total, date, priceType, customerName, customerContact, paymentMode, orderNumber } = req.body;

    for (const item of cart) {
      if (!item.vendorId || !item.imgPath) {
        return res.status(400).json({ error: "Cart items must include vendorId and imgPath." });
      }
    }

    // Generate a unique order number
    // const orderNumber = crypto.randomBytes(6).toString("hex").toUpperCase();

    // Create the new order
    const newOrder = new Order({
      orderNumber,
      cart,
      subtotal,
      taxes,
      total,
      date: new Date(date),
      priceType,
      customerName,
      customerContact,
      paymentMode
    });
    await newOrder.save();
    res.status(201).json({ message: "Order placed successfully!", order: newOrder });
  } catch (error) {
    console.error("Error placing order:", error);
    res.status(500).json({ error: "Failed to place order", details: error.message });
  }
});

// Fetch all orders where type = "purchase"
router.get("/getAllOrders", async (req, res) => {
  try {
    const orders = await Order.find({ type: "purchase" }).sort({ date: -1 }).lean(); // Convert to plain objects

    if (!orders.length) {
      return res.status(404).json({ error: "No purchase orders found." });
    }

    // Make sure each order includes `restaurantId`
    res.status(200).json(orders.map(order => ({
      ...order,
      restaurantId: order.restaurantId || null, // Ensure it's always present
    })));
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({ error: "Failed to fetch orders", details: error.message });
  }
});

router.get('/getNextOrderId', async (req, res) => {

  const newOrderNumber = await generateNextOrderId()

  res.status(200).json({ newOrderNumber})
})


// Fetch orders for a specific vendor
router.get("/getOrders", async (req, res) => {
  const { vendorId } = req.query;

  if (!vendorId) {
    return res.status(400).json({ error: "Vendor ID is required." });
  }

  try {
    console.log(`Fetching orders for vendor: ${vendorId}`);

    // Fetch orders with items for the given vendorId
    const orders = await Order.find({ "cart.vendorId": vendorId });

    if (!orders.length) {
      return res.status(404).json({ error: "No orders found for this vendor." });
    }

    // Enhance each order with current stock per cart item
    const updatedOrders = await Promise.all(
      orders.map(async (order) => {
        const updatedCart = await Promise.all(
          order.cart.map(async (item) => {
            if (item.vendorId.toString() !== vendorId) return item;

            const inventory = await VendorInventory.findOne({
              vendorId: item.vendorId,
              restaurantId: item.restaurantId,
              menuItemId: item._id, // This is menuItemId
            });

            return {
              ...item._doc,
              currentStock: inventory ? inventory.stock : 0, // Add current stock info
            };
          })
        );

        return {
          ...order._doc,
          cart: updatedCart,
        };
      })
    );

    res.status(200).json(updatedOrders);
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({ error: "Failed to fetch orders", details: error.message });
  }
});

// Fetch all orders for a specific vendor
router.get("/getOrder", async (req, res) => {
  try {
    const { vendorId } = req.query;

    if (!vendorId) {
      return res.status(400).json({ error: "Vendor ID is required." });
    }

    const orders = await Order.find({ "cart.vendorId": vendorId }).lean();

    if (!orders.length) {
      return res.status(404).json({ error: "No orders found for this vendor." });
    }

    res.status(200).json(orders);
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({ error: "Failed to fetch orders", details: error.message });
  }
});

// Search orders by order number
router.get("/searchOrders", async (req, res) => {
  const { orderNumber } = req.query;

  if (!orderNumber) {
    return res.status(400).json({ error: "Order number is required." });
  }

  try {
    const orders = await Order.find({ orderNumber: { $regex: orderNumber, $options: "i" } });

    if (!orders.length) {
      return res.status(404).json({ error: "No orders found with the given order number." });
    }

    res.status(200).json(orders);
  } catch (error) {
    console.error("Error searching orders:", error);
    res.status(500).json({ error: "Failed to search orders", details: error.message });
  }
});

// Edit an existing order by order number
// routes/order.js  (or wherever your order routes live)

router.put("/updateOrder/:orderNumber", async (req, res) => {
  const { orderNumber } = req.params;
  const updatedData     = req.body;        // cart + totals coming from client

  try {
    const order = await Order.findOne({ orderNumber });
    if (!order) return res.status(404).json({ error: "Order not found" });

    /* ──────────────────────────────────── build lookup of existing items */
    const existingById = {};
    order.cart.forEach((item) => {
      existingById[item._id.toString()] = item;   // keep full object
    });

    /* ──────────────────────────────────── merge incoming cart */
    if (updatedData.cart) {
      order.cart = updatedData.cart.map((incoming) => {
        const idStr   = incoming._id?.toString();
        const current = existingById[idStr];

        if (current) {
          const qtyChanged = current.quantity !== incoming.quantity;

          return {
            ...incoming,
            previousQty: qtyChanged
              ? current.quantity           // ALWAYS overwrite with the value that *was* in DB
              : current.previousQty ?? null,
          };
        }

        /* brand‑new line‑item */
        return { ...incoming, previousQty: null };
      });
    }

    /* ──────────────────────────────────── copy order‑level fields */
    if (updatedData.subtotal !== undefined) order.subtotal = updatedData.subtotal;
    if (updatedData.taxes    !== undefined) order.taxes    = updatedData.taxes;
    if (updatedData.total    !== undefined) order.total    = updatedData.total;
    if (updatedData.date     !== undefined) order.date     = updatedData.date;
    if (updatedData.status   !== undefined) order.status   = updatedData.status;

    /* make sure Mongoose notices array mutations */
    order.markModified("cart");

    const saved = await order.save();
    res.json(saved);
  } catch (err) {
    console.error("Error updating order:", err);
    res.status(500).json({ error: "Failed to update order", details: err.message });
  }
});





router.put("/updateOrderStatus/:orderId", async (req, res) => {
  const { orderId } = req.params;
  const updatedOrderData = req.body;

  console.log("Received request to update order:", orderId);
  console.log("Request body:", updatedOrderData);

  try {
    const order = await Order.findOne({ orderNumber: orderId });

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    const prevStatus = order.status;

    // Update fields
    order.cart     = updatedOrderData.cart || order.cart;
    order.subtotal = updatedOrderData.subtotal || order.subtotal;
    order.taxes    = updatedOrderData.taxes || order.taxes;
    order.total    = updatedOrderData.total || order.total;
    order.date     = updatedOrderData.date || order.date;
    order.status   = updatedOrderData.status || order.status;

    /** ---------------- INVENTORY LOGIC ---------------- **/

    // Purchase Orders -> Stock IN (on "received")
    if (
      order.priceType === "purchase" &&
      prevStatus !== "received" &&
      order.status === "received"
    ) {
      for (const item of order.cart) {
        const { vendorId, restaurantId, _id: menuItemId, quantity } = item;

        let inventory = await VendorInventory.findOne({ vendorId, restaurantId, menuItemId });

        if (inventory) {
          inventory.stock += quantity;
          await inventory.save();
        } else {
          await new VendorInventory({
            vendorId,
            restaurantId,
            menuItemId,
            stock: quantity,
          }).save();
        }
      }
    }

    // Sale Orders -> Stock OUT (on "confirmed")
    if (
      order.priceType === "sale" &&
      prevStatus !== "confirmed" &&
      order.status === "confirmed"
    ) {
      for (const item of order.cart) {
        const { vendorId, restaurantId, _id: menuItemId, quantity } = item;

        let inventory = await VendorInventory.findOne({ vendorId, restaurantId, menuItemId });

        if (inventory) {
          inventory.stock -= quantity;
          if (inventory.stock < 0) inventory.stock = 0; // prevent negative stock
          await inventory.save();
        } else {
          console.warn(`No inventory found for sale item: ${menuItemId}, vendor: ${vendorId}`);
        }
      }
    }

    /** ------------------------------------------------- **/

    const updatedOrder = await order.save();
    res.json(updatedOrder);

  } catch (error) {
    console.error("Error updating order:", error);
    res.status(500).json({ error: "Failed to update order", details: error.message });
  }
});

router.post("/updateInventoryOnConfirm", async (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({ error: "Order ID is required" });
    }

    // 1. Fetch order
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    if (order.status !== "confirmed") {
      return res.status(400).json({ error: "Order is not confirmed" });
    }

    // 2. Validate all inventories first
    for (const item of order.cart) {
      const menuItemId = item.menuItemId || item._id;

      const inventory = await Inventory.findOne({
        restaurantId: item.restaurantId,
        "stock.menuItemId": menuItemId,
      });

      if (!inventory) {
        return res.status(404).json({
          error: `Inventory not found for menuItem ${item.name}`,
        });
      }

      const stockItem = inventory.stock.find(
        (s) => s.menuItemId.toString() === menuItemId.toString()
      );

      if (!stockItem) {
        return res.status(404).json({
          error: `Menu item ${item.name} not found in inventory`,
        });
      }

      if (stockItem.inStock < item.quantity) {
        return res.status(400).json({
          error: `Insufficient stock for ${item.name}`,
        });
      }
    }

    // 3. Subtract stock
    for (const item of order.cart) {
      const menuItemId = item.menuItemId || item._id;

      await Inventory.updateOne(
        { restaurantId: item.restaurantId, "stock.menuItemId": menuItemId },
        { $inc: { "stock.$.inStock": -item.quantity } }
      );
    }

    res.json({ success: true, message: "Inventory updated successfully" });
  } catch (err) {
    console.error("Inventory update error:", err.message);
    res
      .status(500)
      .json({ error: "Internal server error", details: err.message });
  }
});



module.exports = router;
