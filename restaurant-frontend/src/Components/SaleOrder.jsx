import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Stepper,
  Step,
  StepLabel,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { useLocation } from "react-router-dom";
import "./SaleOrder.css";
import Header from "./Header";
import moment from "moment";

const trackingSteps = [
  { label: "Booked", status: "booked", icon: "fas fa-cart-plus" },
  { label: "Accepted", status: "accepted", icon: "fas fa-thumbs-up" }, // <-- Added here
  { label: "Confirmed", status: "confirmed", icon: "fas fa-check-circle" },
  { label: "Processing", status: "processing", icon: "fas fa-concierge-bell" },
  { label: "Packed", status: "packed", icon: "fas fa-box" },
  { label: "Shipped", status: "shipped", icon: "fas fa-truck" },
  { label: "Delivered", status: "delivered", icon: "fas fa-clipboard-check" },
  { label: "Received", status: "received", icon: "fas fa-check-circle" }, // Add the received step
];

// Function to find step index from status
const getCurrentStep = (status) => {
  const index = trackingSteps.findIndex((step) => step.status === status);
  return index !== -1 ? index : 0;
};

const SaleOrder = () => {
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [receivedOrders, setReceivedOrders] = useState({});
  const [priceType, setPriceType] = useState(localStorage.getItem("priceType") || "purchase");
  const [restaurants, setRestaurants] = useState([]);
  const [restaurantMap, setRestaurantMap] = useState({});


  const handleReceived = (order) => {
    const updatedOrder = {
      ...order,
      status: 'received',
    };
  
    axios.put(`https://dev.digitalexamregistration.com/api/updateOrder/${order.orderNumber}`, updatedOrder)
      .then(res => {
        console.log('Order updated', res.data);
  
        // Only add inventory if priceType is not "sale"
        if (order.priceType !== "sale") {
          const cart = order.cart.map(item => ({
            vendorId: item.vendorId,
            restaurantId: item.restaurantId,
            menuItemId: item._id,
            quantity: item.quantity
          }));
  
          cart.forEach(item => {
            axios.post("https://dev.digitalexamregistration.com/api/addVendorInventory", item)
              .then(inventoryRes => {
                console.log('Vendor inventory updated:', inventoryRes.data);
              })
              .catch(inventoryErr => {
                console.error('Error updating vendor inventory:', inventoryErr);
                alert('Failed to update vendor inventory.');
              });
          });
        }
  
        // Update the order status locally
        const updatedOrders = orders.map(o =>
          o.orderNumber === order.orderNumber
            ? { ...o, status: 'received', currentStep: getCurrentStep('received') }
            : o
        );
        setOrders(updatedOrders);
  
        // Mark as received to prevent multiple clicks
        setReceivedOrders(prevState => ({ ...prevState, [order.orderNumber]: true }));
      })
      .catch(err => {
        console.error('Error updating order:', err);
        alert('Error updating order status. Please try again.');
      });
  };
  
  

  useEffect(() => {
    const vendorId = localStorage.getItem("vendorId");
  
    const fetchOrdersAndRestaurants = async () => {
      if (!vendorId) {
        setError("Vendor ID is missing.");
        setLoading(false);
        return;
      }
  
      try {
        // Fetch orders and restaurant data in parallel
        const [orderRes, restaurantRes] = await Promise.all([
          axios.get(`https://dev.digitalexamregistration.com/api/getOrder?vendorId=${vendorId}`),
          axios.get("https://dev.digitalexamregistration.com/api/getRestaurant"),
        ]);
  
        // Set the restaurants data
        const restaurantList = restaurantRes.data;
        const map = {};
  
        // Create a map of restaurantId to default flag
        restaurantList.forEach(r => {
          map[r._id] = r.default === true; // Ensuring we're specifically checking for 'true'
        });
  
        console.log("Restaurant Map (ID to Default):", map); // Debugging: Check restaurant map
  
        // Update restaurantMap state with the new map
        setRestaurantMap(map);
        setRestaurants(restaurantList);
  
        // Handle orders if available
        if (orderRes.data && orderRes.data.length === 0) {
          setOrders([]);
        } else {
          const updatedOrders = orderRes.data
            .filter(order => order.priceType === priceType)
            .sort((a, b) => new Date(b.date) - new Date(a.date)) // Sort by date
            .map((order) => {
              const restaurantId = order.cart[0]?.restaurantId;
              const isRestaurantDefault = map[restaurantId]; // Check if this restaurant is marked as default (true)
  
              console.log("Order Restaurant ID:", restaurantId); // Debugging: Check restaurantId for each order
              console.log("Is Default:", isRestaurantDefault); // Debugging: Check if restaurant is default
  
              return {
                ...order,
                formattedOrderDate: moment(order.date).format("MMMM DD, YYYY, h:mm A"),
                currentStep: getCurrentStep(order.status),
                showTracking: isRestaurantDefault === true, // Only show tracking for default restaurants
              };
            });
  
          console.log("Updated Orders with Tracking Info:", updatedOrders); // Debugging: Check updated orders before setting state
  
          // Update orders state with the new orders
          setOrders(updatedOrders);
        }
      } catch (err) {
        console.error("Error:", err);
        setError("Failed to fetch data.");
      } finally {
        setLoading(false);
      }
    };
  
    fetchOrdersAndRestaurants();
  }, [priceType]); // Trigger effect whenever priceType changes

  if (loading) return <div>Loading...</div>;

  const isSale = priceType === "sale";
  const primaryColor = isSale ? "#1976d2" : "#ff1547";
  const bgColor = isSale ? "#e3f2fd" : "#ffe6ec";
  const headingColor = isSale ? "#0d47a1" : "#b3002d";
  const darkText = isSale ? "#1976d2" : "#ff1547";

  return (
    <div className="sale-order" style={{ backgroundColor: isSale ? "#f5f9ff" : "#fff5f5" }}>
      <Header />
      <h2 style={{ color: primaryColor }}>
        {isSale ? "Sale Order Status" : "Purchase Order Status"}
      </h2>

      <div className="button-container">
        <button
          className="back"
          onClick={() => window.location.href = `/home?priceType=${priceType}`}
          style={{
            backgroundColor: primaryColor,
            color: "white"
          }}
        >
          Back to Home
        </button>
      </div>

      {error || orders.length === 0 ? (
        <div className="no-orders">
          <h3 style={{ color: headingColor }}>
            You have no {isSale ? "Sale" : "Purchase"} Orders
          </h3>
          <p>
            There are no {isSale ? "sale" : "purchase"} orders associated with your account at the moment.
          </p>
        </div>
      ) : (
        orders.map((order) => {
          const {
            cart = [],
            subtotal = 0,
            total = 0,
            orderNumber,
            formattedOrderDate,
            currentStep = 0,
          } = order;

          return (
            <div
              key={orderNumber}
              className="order-summary"
              style={{
                borderLeft: `5px solid ${primaryColor}`,
                backgroundColor: bgColor,
                padding: "10px",
                marginBottom: "15px"
              }}
            >
              <h3 style={{ color: headingColor }}>
                Order Number: {orderNumber}  
                {order.priceType === "purchase" && (
        <span style={{ fontSize: "14px", color: "#555" }}>
          - {restaurants.find(r => r._id === order.cart[0]?.restaurantId)?.name || "Unknown Restaurant"}
        </span>
      )}
              </h3>
              
              <p>Order Date: {formattedOrderDate}</p>

              <Accordion>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <h3 style={{ color: darkText }}>Order Summary</h3>
                </AccordionSummary>
                <AccordionDetails>
                  <div className="order-details" style={{ display: "flex", justifyContent: "space-between" }}>
                    <div className="order-items">
                      {cart.length > 0 ? (
                        cart.map((item, index) => {
                          const itemPrice = parseFloat(item.price || 0);
                          const itemTotal = itemPrice * (item.quantity || 1);

                          return (
                            <div className="order-item" key={index} style={{ marginBottom: "10px" }}>
                              <div className="order-item-info" style={{ display: "flex", gap: "10px" }}>
                                <img
                                  src={item.imgPath ? `https://dev.digitalexamregistration.com/api/${item.imgPath}` : "/path/to/default-image.jpg"}
                                  alt={item.name}
                                  className="item-image"
                                  style={{ width: "60px", height: "60px", borderRadius: "8px" }}
                                  onError={(e) => {
                                    e.target.src = "/path/to/default-image.jpg";
                                  }}
                                />
                                <div className="item-line">
                                  <h4>{item.name}</h4>
                                  <p className="calculation">
                                    {item.quantity} x ₹{itemPrice} = ₹{itemTotal.toFixed(2)}
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <p>No items found in your order.</p>
                      )}
                    </div>

                    <div className="order-summary-right" style={{ textAlign: "right" }}>
                      <p>Subtotal: ₹{subtotal.toFixed(2)}</p>
                      <h3 style={{ color: headingColor }}>
                        Total: ₹{total.toFixed(2)}
                      </h3>
                    </div>
                  </div>
                </AccordionDetails>

                {/* Order Tracking Stepper */}
                {/* Order Tracking Stepper - only visible for purchase orders */}
                {!isSale && order.showTracking && (
                  <AccordionDetails>
                    <div className="order-tracking">
                      <h3 className="trackhead">Track Your Order</h3>
                      <Stepper activeStep={currentStep} alternativeLabel>
                        {trackingSteps.map((step, index) => (
                          <Step key={index} completed={index <= currentStep}>
                            <StepLabel
                              StepIconComponent={() => (
                                <div
                                  style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    color: index <= currentStep ? "#388e3c" : "#cccccc",
                                  }}
                                >
                                  <i
                                    className={step.icon}
                                    style={{
                                      fontSize: "24px",
                                      color: index <= currentStep ? "#388e3c" : "#cccccc",
                                    }}
                                  />
                                  <span style={{ fontSize: "12px", marginTop: "4px" }}>
                                    {index <= currentStep ? "Done" : "Pending"}
                                  </span>
                                </div>
                              )}
                            >
                              {step.label}
                            </StepLabel>
                          </Step>
                        ))}
                      </Stepper>
                    </div>
                  </AccordionDetails>
                )}

<AccordionDetails>
  <div className="order-footer">
    {
      order.priceType === "sale" ? (
        !receivedOrders[orderNumber] && (
          <button
            className="received-button"
            onClick={async () => {
              if (!receivedOrders[orderNumber]) {
                // Call the reduce inventory API for each item
                for (const item of order.cart) {
                  try {
                    await axios.post('https://dev.digitalexamregistration.com/api/reduceVendorInventory', {
                      vendorId: item.vendorId,
                      restaurantId: item.restaurantId,
                      itemId: item._id,   // This should be the menu item ID
                      quantity: item.quantity
                    });
                    
                  } catch (error) {
                    console.error("Failed to reduce inventory:", error);
                  }
                }

                // Update local state
                handleReceived(order, "received");
              }
            }}
            disabled={receivedOrders[orderNumber] || order.status === "received"}
            style={{
              backgroundColor:
                receivedOrders[orderNumber] || order.status === "received" ? "#ccc" : primaryColor,
              color: "white",
              padding: "10px 20px",
              border: "none",
              cursor:
                receivedOrders[orderNumber] || order.status === "received"
                  ? "default"
                  : "pointer",
              borderRadius: "5px",
            }}
          >
            {(receivedOrders[orderNumber] || order.status === "booked")
              ? "Confirm Order ?"
              : "Confirmed ✅"}
          </button>
        )
      ) : (
        (
          (order.status === "delivered" || restaurantMap[order.cart[0]?.restaurantId]?.default === true)
          || !(order.showTracking && !isSale)
        ) && !receivedOrders[orderNumber] && (
          <button
            className="received-button"
            onClick={() => {
              if (!receivedOrders[orderNumber] && order.status !== "received") {
                handleReceived(order, "received");
              }
            }}
            disabled={receivedOrders[orderNumber] || order.status === "received"}
            style={{
              backgroundColor:
                receivedOrders[orderNumber] || order.status === "received" ? "#ccc" : primaryColor,
              color: "white",
              padding: "10px 20px",
              border: "none",
              cursor:
                receivedOrders[orderNumber] || order.status === "received"
                  ? "default"
                  : "pointer",
              borderRadius: "5px",
            }}
          >
            {(receivedOrders[orderNumber] || order.status === "received")
              ? "Received ✅"
              : "Mark as Received"}
          </button>
        )
      )
    }
  </div>
</AccordionDetails>






              </Accordion>
            </div>
          );
        })
      )}
    </div>
  );
};

export default SaleOrder;
