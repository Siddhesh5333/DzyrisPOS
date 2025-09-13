import React, { useState, useEffect, useMemo } from "react";
import { message, Button, Modal, Form, Input, Select } from "antd";
import axios from "./Services/Api";
import { Accordion, AccordionSummary, AccordionDetails } from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import moment from "moment";
import { generateInvoicePDF } from "../Components/generateInvoicePDF";
import { generateDeliveryNotePDF } from "../Components/DeliveryNote";
import "./OrderManagement.css";
import { baseURL } from "./api";

const OrderManagement = () => {
  const DEFAULT_RESTAURANT_ID = "682db56b038ddec1b8527d1c";

  const [orders, setOrders]               = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [editingOrder, setEditingOrder]   = useState(null);
  const [editableCart, setEditableCart]   = useState([]);
  const [form]                            = Form.useForm();
  const [searchQuery, setSearchQuery]     = useState("");
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState(null);
  const [vendorNames, setVendorNames]     = useState({});
  const [stock, setStock]                 = useState([]);
 

  const statusOptions = [
    { value: "booked",     label: "Booked" },
    { value: "accepted",   label: "Accepted" },
    { value: "confirmed",  label: "Confirmed" },
    { value: "processing", label: "Processing" },
    { value: "packed",     label: "Packed" },
    { value: "shipped",    label: "Shipped" },
    { value: "delivered",  label: "Delivered" },
    { value: "cancelled",  label: "Cancelled" },
  ];

  /* ---------------- initial fetches ---------------- */
  useEffect(() => {
    fetchOrders();
    fetchStock();
  }, []);

  /* ---------------- filter by search ---------------- */
  useEffect(() => {
    const filtered = orders.filter(
      (o) =>
        o.orderNumber?.toLowerCase().includes(searchQuery.toLowerCase()) &&
        (!o.priceType || o.priceType === "purchase")
    );
    setFilteredOrders(filtered);
  }, [searchQuery, orders]);

  /* ---------------- helpers ---------------- */
  const fetchOrders = async () => {
    try {
      const { data } = await axios.get("/getAllOrders");
      setOrders(data);
      setFilteredOrders(data);

      const vendorIds = data
        .map((o) => o.cart[0]?.vendorId)
        .filter((id, i, self) => id && self.indexOf(id) === i);
      fetchVendorNames(vendorIds);
      setLoading(false);
    } catch {
      setError("Failed to fetch orders.");
      setLoading(false);
    }
  };

  const fetchVendorNames = async () => {
    try {
      const { data } = await axios.get(`${baseURL}/getVendor`);
      const map = {};
      data.forEach((v) => (map[v._id] = v.vendorName));
      setVendorNames(map);
    } catch (err) {
      console.error("Vendor fetch error:", err);
    }
  };

  const fetchStock = async () => {
    try {
      const { data } = await axios.get(
        `/getStock?restaurantId=${DEFAULT_RESTAURANT_ID}`
      );
      setStock(data.stock);
    } catch (err) {
      console.error("Stock fetch error:", err);
    }
  };
  const norm = (id) => (id ? id.toString().trim() : "");

  /* ----------  save order edits ---------- */
  const handleSave = async (values) => {
  try {
    const updatedCart = editableCart.map((it) => ({
      ...it,
      totalPrice: it.price * it.quantity, // inclusive of tax
    }));

    const totalInclusive = updatedCart.reduce(
      (sum, item) => sum + item.totalPrice,
      0
    );
    const subtotal = totalInclusive / 1.12;
    const taxes = totalInclusive - subtotal;

    const payload = {
      cart: updatedCart,
      subtotal,
      taxes,
      total: totalInclusive,
      date: new Date().toISOString(),
      status: values.status,
    };

    // 1. Update order first
    const { data } = await axios.put(
      `/updateOrder/${values.orderNumber}`,
      payload
    );

    // 2. If order is confirmed & sale → call stock API
    if (values.status === "confirmed" && (editingOrder?.priceType === "purchase")) {
      await axios.post("/updateInventoryOnConfirm", {
        orderId: editingOrder._id,
      });
      message.success("Stock reduced from inventory ✅");
    }

    message.success("Order updated successfully");

    setOrders((prev) =>
      prev.map((o) =>
        o.orderNumber === values.orderNumber ? { ...o, ...data } : o
      )
    );
    setFilteredOrders((prev) =>
      prev.map((o) =>
        o.orderNumber === values.orderNumber ? { ...o, ...data } : o
      )
    );

    setEditingOrder(null);
    form.resetFields();
    setEditableCart([]);
  } catch (err) {
    message.error(err.response?.data?.message || "Failed to update order.");
  }
};

  const handleEdit = (order) => {
    setEditingOrder(order);
    form.setFieldsValue({
      orderNumber: order.orderNumber,
      status: order.status || "booked",
    });
    setEditableCart(order.cart.map((i) => ({ ...i })));
  };

  const formatDate = (d) => {
    const m = moment(d);
    return m.isValid() ? m.format("MMMM DD, YYYY") : "Invalid Date";
  };

  /* ----------  build stock lookup once per render ---------- */
  const stockMap = useMemo(() => {
  const map = {};
  stock.forEach((s) => {
    const raw =
      s.menuItemId && typeof s.menuItemId === "object"
        ? s.menuItemId._id            // ObjectId or string
        : s.menuItemId;               // direct string
    map[norm(raw)] = s.inStock;       // ALWAYS store normalised key
  });
  return map;
}, [stock]);


  if (loading) return <div>Loading...</div>;

  return (
    <div>
      {/* --- search --- */}
      <div className="search-bar">
        <Input
          placeholder="Search by Order Number"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ width: 300, marginBottom: 20 }}
        />
      </div>

      {/* --- orders list --- */}
      {error || filteredOrders.length === 0 ? (
        <div className="no-orders">
          <h3>No Orders Found</h3>
          <p>No orders match your search criteria.</p>
        </div>
      ) : (
        filteredOrders.map((order) => {
          const {
            orderNumber,
            cart = [],
            subtotal = 0,
            total = 0,
            date,
            taxes = 0,
            status,
          } = order;
          const vendorName =
            vendorNames[cart[0]?.vendorId] || "Unknown Vendor";

          return (
            <div key={orderNumber} className="order-summary">
              <h3>
                Order Number: {orderNumber}{" "}
                <span style={{ fontSize: 14, color: "#888" }}>
                  ({vendorName})
                </span>
              </h3>
              <p>Order Date: {formatDate(date)}</p>
              <p>
                Delivery Status: <strong>{status}</strong>
              </p>

              {/* --- accordion --- */}
              <Accordion>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <h3>Order Summary</h3>
                </AccordionSummary>

                <AccordionDetails>
                  <table className="order-items-table">
  <thead>
    <tr>
      <th>Sr No</th>
      <th>Item</th>
      <th>Qty</th>
      <th>Available Qty</th>
      <th>Rate (Inc. Tax)</th>
      <th>Rate (Exc. Tax)</th>
      <th>Per</th>
      <th>Amount</th>
    </tr>
  </thead>

  <tbody>
    {cart.map((item, idx) => {
      /* keep your available‑qty logic exactly as is */
      const available =
        stockMap[norm(item._id)] ??
        stock.find(
          (s) => s.menuItemId?.name?.trim() === item.name?.trim()
        )?.inStock ?? "N/A";

      /* billing calcs */
      const qty        = item.quantity;
      const incRate    = item.price;                     // assuming price includes 12 % GST
      const excRate    = (incRate / 1.12).toFixed(2);
      const amount     = (qty * incRate).toFixed(2);

      return (
        <tr key={item._id}>
          <td>{idx + 1}</td>
          <td>
            {item.image && (
              <img
                src={item.image}
                alt={item.name}
                style={{ width: 30, marginRight: 6 }}
              />
            )}
            {item.name}
          </td>
          <td>{qty}</td>
          <td>{available}</td>
          <td>₹{incRate.toFixed(2)}</td>
          <td>₹{excRate}</td>
          <td>KG</td>
          <td>₹{amount}</td>
        </tr>
      );
    })}

    {/* --- totals --- */}
    <tr>
      <td colSpan="7" style={{ textAlign: "right" }}>
        <strong>Total Before Tax:</strong>
      </td>
      <td>
        ₹{(total / 1.12).toFixed(2) /* 12 % GST removed */}
      </td>
    </tr>
    <tr>
      <td colSpan="7" style={{ textAlign: "right" }}>
        <strong>CGST&nbsp;(6%):</strong>
      </td>
      <td>₹{(subtotal * 0.06).toFixed(2)}</td>
    </tr>
    <tr>
      <td colSpan="7" style={{ textAlign: "right" }}>
        <strong>SGST&nbsp;(6%):</strong>
      </td>
      <td>₹{(subtotal * 0.06).toFixed(2)}</td>
    </tr>
    <tr>
      <td colSpan="7" style={{ textAlign: "right" }}>
        <strong>Grand&nbsp;Total&nbsp;(Incl.&nbsp;Tax):</strong>
      </td>
      <td>
        <strong>₹{total.toFixed(2)}</strong>
      </td>
    </tr>
  </tbody>
</table>

                </AccordionDetails>
              </Accordion>

              {/* --- actions --- */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginTop: 10,
                  gap: 10,
                }}
              >
                <Button onClick={() => handleEdit(order)}>Edit Order</Button>
                <Button onClick={() => generateDeliveryNotePDF(order)}>
    Download Delivery Note
  </Button>
                <Button type="primary" onClick={() => generateInvoicePDF(order)}>
                  Download Bill(PDF)
                </Button>
              </div>
            </div>
          );
        })
      )}

      {/* ----------  modal ---------- */}
      <Modal
        open={editingOrder !== null}
        onCancel={() => {
          setEditingOrder(null);
          form.resetFields();
          setEditableCart([]);
        }}
        footer={null}
      >
        <Form form={form} onFinish={handleSave} layout="vertical">
          <Form.Item label="Order Number" name="orderNumber">
            <Input disabled />
          </Form.Item>

          <Form.Item label="Delivery Status" name="status">
            <Select>
              {statusOptions.map((opt) => (
                <Select.Option key={opt.value} value={opt.value}>
                  {opt.label}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <h4>Update Item Quantities</h4>
          {editableCart.map((item, idx) => (
            <div
              key={item._id}
              style={{ display: "flex", alignItems: "center", marginBottom: 8 }}
            >
              <div style={{ flex: 1 }}>{item.name}</div>
              <Input
                type="number"
                min={1}
                value={item.quantity}
                style={{ width: 100, marginLeft: 8 }}
                onChange={(e) => {
                  const newCart = [...editableCart];
                  newCart[idx].quantity = Number(e.target.value);
                  setEditableCart(newCart);
                }}
              />
            </div>
          ))}

          <Form.Item>
            <Button type="primary" htmlType="submit" style={{ marginTop: 16 }}>
              Save Changes
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default OrderManagement;
