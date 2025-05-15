import React, { useState, useEffect } from "react";
import { message, Button, Modal, Form, Input, Popconfirm, Select } from "antd";
import axios from "./Services/Api";
import { Accordion, AccordionSummary, AccordionDetails } from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import moment from "moment";
import jsPDF from "jspdf";
import "jspdf-autotable";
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

  const fetchOrders = async () => {
    try {
      const { data } = await axios.get(`/getAllOrders`);
      if (data.length > 0) {
        setRestaurantId(data[0]?.restaurantId);
      }
      setOrders(data);
      setFilteredOrders(data);

      const vendorIds = data.map((order) => order.cart[0]?.vendorId).filter(Boolean);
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

        console.log("📦 Sending stock update request:", { restaurantId, stockUpdates });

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

  const generatePDF = (order) => {
    const { orderNumber, cart = [], subtotal = 0, taxes = 0, total = 0, date, status } = order;
  
    const doc = new jsPDF();
  
    const invoiceDate = moment(date).format("DD-MM-YYYY");
  
    // Company Header
    doc.setFontSize(14).setFont("helvetica", "bold");
    doc.text("DZYRIS FROZEN FOODS PVT.LTD.", 14, 15);
    doc.setFontSize(10).setFont("helvetica", "normal");
    doc.text("SHOP NO.8,ARIHANT INDUSTRIAL ESTATE,", 14, 21);
    doc.text("KAMAN BHIWANDI ROAD, MORI GAON.", 14, 27);
    doc.text("GSTIN/UIN: 27AAJCD8219Q1ZW | State Name : Maharashtra, Code : 27", 14, 33);
    doc.text("CIN: U15549MH2023PTC397586", 14, 39);
    doc.text("Contact : 9930973001 | E-Mail : accounts@dzyris.in", 14, 45);
  
    // Bill Info
    doc.setFont("helvetica", "bold").text("Invoice No.:", 14, 50);
    doc.setFont("helvetica", "normal").text(`${orderNumber}`, 45, 50);
    doc.setFont("helvetica", "bold").text("Dated:", 120, 53);
    doc.setFont("helvetica", "normal").text(`${invoiceDate}`, 140, 53);
  
    // Bill To
    doc.setFont("helvetica", "bold").text("Bill To:", 14, 55);
    doc.setFont("helvetica", "normal").text("Customer Name", 14, 58);
    doc.text("Address line 1", 14, 63);
    doc.text("Address line 2", 14, 68);
    doc.text("GSTIN: 09XXXXXXXXX1Z5", 14, 73);
  
    // Table columns
    const tableColumn = ["S.No", "Description", "Qty", "Unit", "Rate", "Amount"];
    const tableRows = [];
  
    cart.forEach((item, index) => {
      const amount = item.price * item.quantity;
      tableRows.push([
        index + 1,
        item.name,
        item.quantity,
        "Kg",
        `₹${item.price}`,
        `₹${amount.toFixed(2)}`
      ]);
    });
  
    // Add table
    doc.autoTable({
      startY: 80,
      head: [tableColumn],
      body: tableRows,
      styles: { fontSize: 10 },
      headStyles: { fillColor: [22, 160, 133] },
    });
  
    const afterTableY = doc.lastAutoTable.finalY + 10;
  
    // Totals
    doc.setFont("helvetica", "bold");
    doc.text("Subtotal:", 150, afterTableY);
    doc.text(`₹${subtotal.toFixed(2)}`, 180, afterTableY, { align: "right" });
  
    doc.text("Taxes (12%):", 150, afterTableY + 7);
    doc.text(`₹${taxes.toFixed(2)}`, 180, afterTableY + 7, { align: "right" });
  
    doc.setFontSize(12).text("Total:", 150, afterTableY + 15);
    doc.setFontSize(12).text(`₹${total.toFixed(2)}`, 180, afterTableY + 15, { align: "right" });
  
    // Amount in Words
    doc.setFont("helvetica", "normal").setFontSize(10);
    doc.text(`Amount in words: Rupees ${Math.round(total)} only.`, 14, afterTableY + 30);
  
    // Declaration
    doc.setFont("helvetica", "italic").text(
      "Declaration: We declare that this invoice shows the actual price of the goods.",
      14,
      afterTableY + 45
    );
    doc.text("We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.Interest would charged on overdue amounts", 14, afterTableY + 50);
  
    // Bank Details
    doc.setFont("helvetica", "bold").text("Bank Details:", 14, afterTableY + 65);
    doc.setFont("helvetica", "normal").text("Account Name: DZYRIS FROZEN FOODS PVT.LTD.", 14, afterTableY + 70);
    doc.text("A/C No.: 19510210005415 | IFSC: UCBA0001951 | Bank: UCO BANK", 14, afterTableY + 75);
  
    // Signature
    doc.setFont("helvetica", "bold").text("For DZYRIS FROZEN FOODS PVT.LTD.", 140, afterTableY + 85);
    doc.setFont("helvetica", "normal").text("Authorised Signatory", 160, afterTableY + 95);
  
    // Save
    doc.save(`Invoice_${orderNumber}.pdf`);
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
                        <th>Per</th>
                        <th>Price (₹)</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cart.map((item, index) => (
                        <tr key={index}>
                          <td>
                            {item.image && <img src={item.image} alt={item.name} />} {item.name}
                          </td>
                          <td>{item.quantity}</td>
                          <td>Kg</td>
                          <td>{item.price}</td>
                          <td>{(item.price * item.quantity).toFixed(2)}</td>
                        </tr>
                      ))}
                      <tr>
                        <td colSpan="4"><strong>Subtotal</strong></td>
                        <td>₹{subtotal.toFixed(2)}</td>
                      </tr>
                      <tr>
                        <td colSpan="4"><strong>Taxes</strong></td>
                        <td>₹{taxes.toFixed(2)}</td>
                      </tr>
                      <tr>
                        <td colSpan="4"><strong>Total Amount</strong></td>
                        <td><strong>₹{total.toFixed(2)}</strong></td>
                      </tr>
                    </tbody>
                  </table>
                </AccordionDetails>
              </Accordion>

              <div style={{ display: "flex", justifyContent: "space-between", marginTop: "10px", gap: "10px" }}>
                <Button onClick={() => handleEdit(order)}>Edit Order Status</Button>
                <Button type="primary" onClick={() => generatePDF(order)}>Download Bill (PDF)</Button>
                {/* <Popconfirm title="Delete this order?" onConfirm={() => handleDeleteOrder(order._id)} okText="Yes" cancelText="No">
                  <Button danger>Delete</Button>
                </Popconfirm> */}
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
