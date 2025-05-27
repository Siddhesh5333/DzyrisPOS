import React, { useState, useEffect } from "react";
import { message, Button, Modal, Form, Input, Select } from "antd";
import axios from "./Services/Api";
import { Accordion, AccordionSummary, AccordionDetails } from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import moment from "moment";
import { generateInvoicePDF } from "../Components/generateInvoicePDF";
import './OrderManagement.css';

const OrderManagement = () => {
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [editingOrder, setEditingOrder] = useState(null);
  const [form] = Form.useForm();
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [restaurantId, setRestaurantId] = useState(null);
  const [vendorNames, setVendorNames] = useState({});
  const [vendorStock, setVendorStock] = useState({});

  const statusOptions = [
    { value: "booked", label: "Booked" },
    { value: "accepted", label: "Accepted" },
    { value: "confirmed", label: "Confirmed" },
    { value: "processing", label: "Processing" },
    { value: "packed", label: "Packed" },
    { value: "shipped", label: "Shipped" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
  ];

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    const filtered = orders.filter(
      (order) =>
        order.orderNumber?.toLowerCase().includes(searchQuery.toLowerCase()) &&
        (!order.priceType || order.priceType === "purchase")
    );
    setFilteredOrders(filtered);
  }, [searchQuery, orders]);

  useEffect(() => {
    if (!restaurantId || orders.length === 0) {
      console.log("⛔ Skipping vendor stock fetch: missing restaurantId or orders");
      return;
    }

    const vendorIds = orders
      .map((order) => order.cart[0]?.vendorId)
      .filter((id, index, self) => id && self.indexOf(id) === index);

    console.log("📦 Unique vendorIds to fetch stock for:", vendorIds);
    vendorIds.forEach((id) => fetchVendorStock(id));
  }, [restaurantId, orders]);

  const fetchOrders = async () => {
    try {
      const { data } = await axios.get(`/getAllOrders`);
      console.log("📄 Fetched orders:", data);

      if (data.length > 0) {
        const rid = data[0]?.restaurantId;
        setRestaurantId(rid);
        console.log("🍴 Set restaurantId:", rid);
      }

      setOrders(data);
      setFilteredOrders(data);

      const vendorIds = data
        .map((order) => order.cart[0]?.vendorId)
        .filter((id, index, self) => id && self.indexOf(id) === index);

      console.log("🏪 Unique vendorIds:", vendorIds);
      fetchVendorNames(vendorIds);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching orders:", error);
      setError("Failed to fetch orders.");
      setLoading(false);
    }
  };

  const fetchVendorNames = async (vendorIds) => {
    try {
      const { data } = await axios.get("https://dev.digitalexamregistration.com/api/getVendor");
      const vendorMap = {};
      data.forEach(vendor => {
        vendorMap[vendor._id] = vendor.vendorName;
      });
      setVendorNames(vendorMap);
    } catch (error) {
      console.error("Error fetching vendor names:", error);
    }
  };

  const fetchVendorStock = async (vendorId) => {
    try {
      if (!restaurantId) {
        console.warn("❌ Restaurant ID not set. Skipping vendor stock fetch for", vendorId);
        return;
      }

      console.log(`🔍 Calling getVendorStock for vendorId=${vendorId}, restaurantId=${restaurantId}`);
      const { data } = await axios.get(`/getVendorStock?vendorId=${vendorId}&restaurantId=${restaurantId}`);
      console.log("✅ Stock API response:", data);

      const stockMap = {};
      if (Array.isArray(data?.stock)) {
        data.stock.forEach(item => {
          stockMap[item.menuItemId] = item.inStock;
        });
      }
      setVendorStock(prev => ({ ...prev, [vendorId]: stockMap }));
    } catch (error) {
      console.error("❌ Error fetching vendor stock:", error);
    }
  };

  const handleEdit = (order) => {
    setEditingOrder(order);
    form.setFieldsValue({
      orderNumber: order.orderNumber,
      status: order.status || "booked",
    });
  };

  const handleDeleteOrder = async (id) => {
    try {
      await axios.delete(`/deleteOrder/${id}`);
      message.success("Order deleted successfully");
      setOrders((prev) => prev.filter((order) => order._id !== id));
      setFilteredOrders((prev) => prev.filter((order) => order._id !== id));
    } catch (error) {
      console.error("Error deleting order:", error);
      message.error("Failed to delete order.");
    }
  };

  const handleSave = async (values) => {
    try {
      const existingOrder = orders.find(order => order.orderNumber === values.orderNumber);
      if (!existingOrder) {
        message.error("Order not found.");
        return;
      }

      const updatedCart = existingOrder.cart.map((item) => ({
        ...item,
        quantity: item.quantity,
        totalPrice: item.price * item.quantity,
      }));

      const payload = {
        cart: updatedCart,
        subtotal: updatedCart.reduce((acc, item) => acc + item.totalPrice, 0),
        taxes: updatedCart.reduce((acc, item) => acc + item.totalPrice, 0) * 0.12,
        total: updatedCart.reduce((acc, item) => acc + item.totalPrice, 0) * 1.12,
        date: new Date().toISOString(),
        status: values.status,
      };

      const { data } = await axios.put(`/updateOrder/${values.orderNumber}`, payload);
      message.success("Order updated successfully");

      setOrders((prev) => prev.map(order =>
        order.orderNumber === values.orderNumber ? { ...order, ...data } : order
      ));
      setFilteredOrders((prev) => prev.map(order =>
        order.orderNumber === values.orderNumber ? { ...order, ...data } : order
      ));

      const restaurantId = existingOrder.cart.length > 0 ? existingOrder.cart[0].restaurantId : null;

      if (values.status === "confirmed") {
        if (!restaurantId) {
          message.error("❌ Restaurant ID is missing. Unable to update stock.");
          return;
        }

        const stockUpdates = updatedCart.map((item) => ({
          itemId: item._id,
          inStock: -Math.abs(item.quantity),
        }));

        await axios.put(`/updateStock`, { restaurantId, stockUpdates });
        message.success("Stock deducted from inventory");
      }

      setEditingOrder(null);
      form.resetFields();
    } catch (error) {
      console.error("❌ Error updating order:", error);
      message.error(error.response?.data?.message || "Failed to update order.");
    }
  };

  const formatDate = (date) => {
    const parsedDate = moment(date);
    return parsedDate.isValid() ? parsedDate.format("MMMM DD, YYYY") : "Invalid Date";
  };

  const handleGeneratePDF = (order) => {
    generateInvoicePDF(order);
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="search-bar">
        <Input
          placeholder="Search by Order Number"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ width: "300px", marginBottom: "20px" }}
        />
      </div>

      {error || filteredOrders.length === 0 ? (
        <div className="no-orders">
          <h3>No Orders Found</h3>
          <p>No orders match your search criteria.</p>
        </div>
      ) : (
        filteredOrders.map((order) => {
          const { orderNumber, cart = [], subtotal = 0, total = 0, date, taxes = 0, status } = order;
          const vendorId = cart[0]?.vendorId;
          const vendorName = vendorNames[vendorId] || "Unknown Vendor";
          return (
            <div key={orderNumber} className="order-summary">
              <h3>Order Number: {orderNumber} <span style={{ fontSize: "14px", color: "#888" }}>({vendorName})</span></h3>
              <p>Order Date: {formatDate(date)}</p>
              <p>Delivery Status: <strong>{status}</strong></p>

              <Accordion>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}><h3>Order Summary</h3></AccordionSummary>
                <AccordionDetails>
                  <table className="order-items-table">
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th>Quantity</th>
                        <th>Available Quantity</th>
                        <th>Per</th>
                        <th>Price (₹)</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cart.map((item, index) => {
                        const availableQty = vendorStock[vendorId]?.[item.menuItemId] ?? "N/A";
                        return (
                          <tr key={index}>
                            <td>{item.image && <img src={item.image} alt={item.name} />} {item.name}</td>
                            <td>{item.quantity}</td>
                            <td>{availableQty}</td>
                            <td>Kg</td>
                            <td>{item.price}</td>
                            <td>{(item.price * item.quantity).toFixed(2)}</td>
                          </tr>
                        );
                      })}
                      <tr>
                        <td colSpan="4"><strong>Subtotal</strong></td>
                        <td colSpan="2">₹{subtotal.toFixed(2)}</td>
                      </tr>
                      <tr>
                        <td colSpan="4"><strong>Taxes</strong></td>
                        <td colSpan="2">₹{taxes.toFixed(2)}</td>
                      </tr>
                      <tr>
                        <td colSpan="4"><strong>Total Amount</strong></td>
                        <td colSpan="2"><strong>₹{total.toFixed(2)}</strong></td>
                      </tr>
                    </tbody>
                  </table>
                </AccordionDetails>
              </Accordion>

              <div style={{ display: "flex", justifyContent: "space-between", marginTop: "10px", gap: "10px" }}>
                <Button onClick={() => handleEdit(order)}>Edit Order Status</Button>
                <Button type="primary" onClick={() => handleGeneratePDF(order)}>
                  Download Bill (Pdf)
                </Button>
              </div>
            </div>
          );
        })
      )}

      <Modal open={editingOrder !== null} onCancel={() => { setEditingOrder(null); form.resetFields(); }} footer={null}>
        <Form form={form} onFinish={handleSave}>
          <Form.Item label="Order Number" name="orderNumber"><Input disabled /></Form.Item>
          <Form.Item label="Delivery Status" name="status">
            <Select onChange={() => form.submit()}>
              {statusOptions.map(option => <Select.Option key={option.value} value={option.value}>{option.label}</Select.Option>)}
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default OrderManagement;