
import React, { useContext, useState, useEffect } from "react";
import { Modal } from 'antd';
import { CartContext } from "./CartContext";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import "./CartModal.css";
import { Payment } from "./Payment";
import api, { baseURL } from "./api"
import DeliveryAddress from "./DeliveryAddress";
import BillBreakdown from "./BillBreakdown";


const CartModal = ({ closeModal }) => {
  const { cart, addToCart, removeFromCart, clearCart } = useContext(CartContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [userRole, setUserRole] = useState(localStorage.getItem("role") || "guest");
  const [priceType, setPriceType] = useState(location.state?.priceType || localStorage.getItem("priceType") || "sale");


  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showDiscountModal, setShowDiscountModal] = useState(false);
  const [showLoginPopup, setShowLoginPopup] = useState(false);

  

  const [customerName, setCustomerName] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [paymentMode, setPaymentMode] = useState("");

  const [discountType, setDiscountType] = useState("percent"); // 'percent' or 'fixed'
  const [discountValue, setDiscountValue] = useState(0);

  const [isExistingUser , setIsExistingUser ] = useState(false); // For the radio button
  const [customers, setCustomers] = useState([]); // For storing fetched customers
  const [selectedCustomer, setSelectedCustomer] = useState(null); // For selected customer

  const [vendorDetails, setVendorDetails] = useState(null);
  const [selectedDeliveryAddress, setSelectedDeliveryAddress] = useState(null);
  const [isBreakdownModalVisible, setIsBreakdownModalVisible] = useState(false);


  const openBreakdownModal = () => setIsBreakdownModalVisible(true);
  const closeBreakdownModal = () => setIsBreakdownModalVisible(false);

  const calculateSubtotal = () => {
    return cart.reduce((total, item) => {
      const addOnTotal = Array.isArray(item.addOns)
        ? item.addOns.reduce((sum, addOn) => sum + parseFloat(addOn.price || 0), 0)
        : 0;
      const itemPrice = parseFloat(item.price || 0);
      const itemTotal = (itemPrice + addOnTotal) * (item.quantity || 1);
      return total + itemTotal;
    }, 0);
  };

  const subtotal = calculateSubtotal();

  
 useEffect(() => {
    if (userRole === "guest") {
      setPriceType("purchase");
    }
  }, [userRole]);

  function handleRoleChange(newRole) {
    setUserRole(newRole);

    if (newRole === "guest") {
      setPriceType("purchase");
    } else {
      setPriceType("sale");
    }
  }


  const calculateDiscountAmount = () => {
    if (discountType === "percent") {
      return (subtotal * discountValue) / 100;
    } else if (discountType === "fixed") {
      return discountValue;
    }
    return 0;
  };
  const handleCustomerSelect = (customer) => {
    setSelectedCustomer(customer);
    setCustomerName(customer.name);
    setCustomerContact(customer.contactNo);
    // Optionally open the modal here if needed
    setIsConfirmModalVisible(true);
  };
  

  const discountAmount = calculateDiscountAmount();

  const taxPercentage = 0;
  const taxes = (subtotal - discountAmount) * taxPercentage;
  const total = subtotal - discountAmount + taxes;

  // Fetch customers when 'Existing User' is selected
  useEffect(() => {
    if (isExistingUser ) {
      const fetchCustomers = async () => {
        try {
          const response = await fetch(`${baseURL}/getCustomerProductPricing`);
          const data = await response.json();

          if (data && Array.isArray(data)) {
            setCustomers(data);
            console.log("Fetched customers:", data);
          } else {
            console.error("No valid customer data found:", data);
            setCustomers([]);
          }
        } catch (error) {
          console.error("Error fetching customers:", error);
          setCustomers([]);
        }
      };

      fetchCustomers();
    } else {
      setCustomers([]); // Clear customers if not existing user
      setSelectedCustomer(null);
    }
  }, [isExistingUser ]);

  const handleQuantityChange = (item, operation) => {
    const updatedItem = { ...item };
    if (operation === "increment") {
      updatedItem.quantity += 1;
    } else if (operation === "decrement" && updatedItem.quantity > 1) {
      updatedItem.quantity -= 1;
    }
    addToCart(updatedItem);
  };

  const handleRemoveItem = (itemId) => {
    removeFromCart(itemId);
  };

  const handlePlaceOrder = async () => {

  if (userRole === "guest") {
    setShowLoginPopup(true);
    return;
  }


  // Always show confirmation modal, regardless of priceType
  setShowConfirmModal(true);
};


  // const generateOrderNumber = async () => {
  //   const data = await api.get('/getNextOrderId');
  //   return data?.data?.newOrderNumber;
  // };

  const handleCOD = async () => {

    const data = await api.get('getNextOrderId');

    localStorage.setItem("orderId", data.data.newOrderNumber);
    navigate("/SaleOrder");
    await handleConfirmOrder();
  }

  const handleConfirmOrder = async () => {
    if (priceType === "sale") {
      if (!customerName || !customerContact || !paymentMode) {
        alert("Please fill all customer details and payment mode.");
        return;
      }
    }

    localStorage.setItem('cart_null_sale', '[]')

    const vendorId = localStorage.getItem("vendorId");
    if (!vendorId) {
      console.error("Vendor ID is missing.");
      return;
    }

    const updatedCart = cart.map((item) => {
      const itemPrice = parseFloat(item.price || 0);
      const addOnTotal = Array.isArray(item.addOns)
        ? item.addOns.reduce((sum, addOn) => sum + parseFloat(addOn.price || 0), 0)
        : 0;
      const totalPrice = (itemPrice + addOnTotal) * (item.quantity || 1);

      return {
        ...item,
        vendorId: item.vendorId || vendorId,
        imgPath: item.imgPath || "",
        totalPrice,
      };
    });


    const orderId = localStorage.getItem('orderId');
    

    const orderDetails = {
      orderNumber: orderId,
      cart: updatedCart,
      vendorId,
      subtotal,
      discountType,
      discountValue,
      discountAmount,
      taxes,
      total,
      priceType,
      date: new Date().toISOString(),
      customerName: priceType === "sale" ? customerName : "",
      customerContact: priceType === "sale" ? customerContact : "",
      paymentMode: priceType === "sale" ? paymentMode : "",
    };

    console.log("Order Details:", orderDetails);

    try {
      const response = await fetch(`${baseURL}/placeOrder`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orderDetails),
      });

      const responseData = await response.json();

      if (response.ok) {
        console.log("Order placed successfully!", responseData);
      } else {
        console.error("Failed to place order:", responseData.error || responseData);
      }

      clearCart();
      navigate("/SaleOrder", {
        state: { orderNumber, cart, total, taxes, subtotal },
      });

      closeModal();
      setShowConfirmModal(false);
    } catch (error) {
      console.error("Error placing order:", error);
    }
  };

  const handleCancelOrder = () => {
    setShowConfirmModal(false);
  };

  const openDiscountModal = () => {
    setShowDiscountModal(true);
  };

  const closeDiscountModal = () => {
    setShowDiscountModal(false);
  };

  const handleApplyDiscount = () => {
    closeDiscountModal();
  };
const handleAddressSelect = (address) => {
    console.log("Selected address:", address); // You should see this log
    // You can also set state here if needed
  };
  const handleCustomerChange = (customerId) => {
    const selectedCustomerData = customers.find(customer => customer._id === customerId);
    console.log("Selected Customer Data:", selectedCustomerData);
  
    if (selectedCustomerData && selectedCustomerData.pricingData?.[0]?.items) {
      const customerPrices = selectedCustomerData.pricingData[0].items;
  
      const updatedCart = cart.map(item => {
        const pricing = customerPrices.find(price => price.menuItemId === item._id);
  
        if (pricing) {
          const updatedPrice = parseFloat(pricing.salePrice);
          const updatedTotalPrice = updatedPrice * item.quantity;
          return {
            ...item,
            price: updatedPrice,
            totalPrice: updatedTotalPrice,
          };
        } else {
          const fallbackPrice = item.originalPrice || item.price;
          return {
            ...item,
            price: fallbackPrice,
            totalPrice: fallbackPrice * item.quantity,
          };
        }
      });
  
      // Clear and re-add with updated prices
      clearCart();
      updatedCart.forEach(item => addToCart(item));
    } else {
      console.log("No pricing data found for the selected customer.");
    }
  
    setSelectedCustomer(customerId);
  };

const handleAddressDelivery = async (address) => {
  if (!address) return false;

  try {
    await axios.post(`${baseURL}/saveVendorDeliveryAddresses`, {
      vendorId,
      addresses: [address], // save only selected or build full list here
    });
    setSelectedDeliveryAddress(address); // update parent state
    return true;
  } catch (error) {
    console.error("Error saving address:", error);
    return false;
  }
};

useEffect(() => {
  const fetchVendorDetails = async () => {
    try {
      const vendorId = localStorage.getItem("vendorId");
      const res = await api.get(`/getVendor/${vendorId}`);
      setVendorDetails(res.data);
      console.log("Vendor Details Fetched:", res.data);
    } catch (err) {
      console.error("Failed to fetch vendor details:", err);
    }
  };

  fetchVendorDetails();
}, []);


  
  
  
  
  
  
  
  

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <button className="close-btn" onClick={closeModal}>
          &#x2715;
        </button>

        <h2>Your Cart</h2>
        {cart.length === 0 ? (
          <p>Your cart is empty.</p>
        ) : (
          <>
            <div className="cart-items">
  {cart.map((item, index) => (
    <div className="cart-item" key={index}>
      <img
        src={`${baseURL}/${item.imgPath}`}
        alt={item.name}
        className="item-image"
        onError={(e) => {
          e.target.src = "/path/to/default-image.jpg";
        }}
      />
      <div className="item-details">
        <h3>{item.name}</h3>
        <p>₹{item.price}</p> {/* This should update dynamically */}
        {Array.isArray(item.addOns) && item.addOns.length > 0 && (
          <div className="add-ons-list">
            <div className="add-ons-text">
              <p>
                Extras:{" "}
                {item.addOns.map((addOn) => `${addOn.name} (+₹${addOn.price})`).join(", ")}
              </p>
            </div>
          </div>
        )}
      </div>
      <div className="item-quantity">
        <button className="quantity-btn" onClick={() => handleQuantityChange(item, "decrement")}>
          -
        </button>
        <span>{item.quantity}</span>
        <button className="quantity-btn" onClick={() => handleQuantityChange(item, "increment")}>
          +
        </button>
      </div>
      <button className="remove-item-btn" onClick={() => handleRemoveItem(item.id)}>
        Remove
      </button>
    </div>
  ))}
</div>


            <div className="Bill">
              <h3>Total Bill</h3>
            </div>

            <div className="cart-summary">
              <h3>Total : ₹{subtotal.toFixed (2)}</h3>
              {discountAmount > 0 && <p>Discount : -₹{discountAmount.toFixed(2)}</p>}
              {/* <p>GST : ₹{taxes.toFixed(2)}</p> */}
              <h3>
  <button className="small-btn" onClick={openBreakdownModal} style={{ marginLeft: '10px' }}>
    View Breakdown
  </button>
</h3>
<BillBreakdown
  open={isBreakdownModalVisible}
  onClose={closeBreakdownModal}
  cart={cart}
  discountAmount={discountAmount}
/>




              {priceType === "sale" && (
                <>
                  <div className="radio-group" >
                    <label>
                      <input
                        type="radio"
                        value="newUser "
                        checked={!isExistingUser }
                        onChange={() => setIsExistingUser (false)}
                      />
                      New User
                    </label>
                    <label>
                      <input
                        type="radio"
                        value="existingUser "
                        checked={isExistingUser }
                        onChange={() => setIsExistingUser (true)}
                      />
                      Existing User
                    </label>
                  </div>

                  {isExistingUser  && (
                    <div className="form-group">
                      <label>Select Customer</label>
                      <select
                        value={selectedCustomer}
                        onChange={(e) => handleCustomerChange(e.target.value)}
                      >
                        <option value="">Select a customer</option>
                        {customers.length === 0 ? (
                          <option value="">No customers available</option>
                        ) : (
                          customers.map((customer) => (
                            <option key={customer._id} value={customer._id}>
                              {customer.customerName}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  )}
                </>
              )}

{priceType === 'sale' && (
  <button className="small-btn" onClick={openDiscountModal}>
    Apply Discount
  </button>
)}

            </div>

            <div className="place-order-btn-container">
              <button className="place-order-btn" onClick={handlePlaceOrder}>
                Place Order
              </button>
            </div>

            {/* {<div>
              <Payment handleConfirmOrder={handleConfirmOrder} />
            </div>} */}
          </>
        )}
      </div>

      {/* Confirm Order Modal */}
      {showConfirmModal && (
  <div className="confirm-modal-overlay">
    <div className="confirm-modal">
      <h3>Confirm Order</h3>

      {priceType === "sale" ? (
        <>
          <div className="form-group">
            <label>Customer Name</label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Enter customer name"
            />
          </div>

          <div className="form-group">
            <label>Customer Contact No</label>
            <input
              type="tel"
              value={customerContact}
              onChange={(e) => setCustomerContact(e.target.value)}
              placeholder="Enter contact number"
            />
          </div>

          <div className="form-group">
            <label>Mode of Payment</label>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
            >
              <option value="">Select payment mode</option>
              {/* { vendorDetails?.paymentModes?.cod && <option value="cod">Cash on Delivery</option>} */}
              <option value="online">Online</option>
              {/* <option value="Card">Online</option> */}
              <option value="UPI">UPI</option>
            </select>
          </div>

          <p>Are you sure you want to place this order?</p>
          <div className="confirm-buttons">
    <button className="confirm-btn" onClick={handleCOD}>
              Cash On Delivery
            </button>
            {/* <button className="confirm-btn" onClick={handleConfirmOrder}>
              Yes, Place Order
            </button> */}
            <button className="cancel-btn" onClick={handleCancelOrder}>
              Cancel
            </button>
          </div>
        </>
      ) : (
        <>
  <p>Are you sure you want to place this order?</p>
<DeliveryAddress
  vendorId={localStorage.getItem("vendorId")}
  onAddressSelect={(address) => setSelectedDeliveryAddress(address)}
  handleAddressDelivery={() => handleAddressDelivery(selectedDeliveryAddress)}
/>

  <div className="confirm-buttons">
    {/* <Payment handleConfirmOrder={handleConfirmOrder} /> */}
                { vendorDetails?.paymentModes?.online &&  <Payment
    handleConfirmOrder={handleConfirmOrder}
    vendorDetails={vendorDetails}
    selectedDeliveryAddress={selectedDeliveryAddress} // ✅ THIS IS MISSING
  />}
                { vendorDetails?.paymentModes?.cod && <button className="confirm-btn" onClick={handleCOD}>
              Cash On Delivery
            </button>}
                
    <button className="cancel-btn" onClick={handleCancelOrder}>
      Cancel
    </button>
  </div>
</>

      )}
    </div>
  </div>
)}



      {/* Discount Modal */}
      {showDiscountModal && (
        <div className="confirm-modal-overlay">
          <div className="confirm-modal">
            <h3 >Apply Discount</h3>
            <div className="radio-group">
              <label>
                <input
                  type="radio"
                  value="percent"
                  checked={discountType === "percent"}
                  onChange={(e) => setDiscountType(e.target.value)}
                />
                Percentage (%)
              </label>
              <label>
                <input
                  type="radio"
                  value="fixed"
                  checked={discountType === "fixed"}
                  onChange={(e) => setDiscountType(e.target.value)}
                />
                Fixed Amount (₹)
              </label>
            </div>
            <div className="radio-group">
              <label>Discount Value</label>
              <input
                type="number"
                value={discountValue}
                onChange={(e) => setDiscountValue(Number(e.target.value))}
                placeholder="Enter discount"
              />
            </div>
            <div className="confirm-buttons">
              <button className="confirm-btn" onClick={handleApplyDiscount}>
                Apply
              </button>
              <button className="cancel-btn" onClick={closeDiscountModal}>
 Cancel
              </button>
            </div>
          </div>
        </div>
      )}
     {showLoginPopup && (
  <div className="popup-overlay">
    <div className="popup-content">
      <button className="close-button" onClick={() => setShowLoginPopup(false)}>
        ×
      </button>
      <h3>Please Login or Sign Up to place an order</h3>
      <button className="action-button" onClick={() => {
        setShowLoginPopup(false);
        navigate("/"); // Adjust to actual login/signup page
      }}>Login</button>
      <button className="action-button" onClick={() => {
        setShowLoginPopup(false);
        navigate("/signup"); // Adjust to actual login/signup page
      }}>Sign Up</button>
    </div>
  </div>
)}



    </div>
  );
};

export default CartModal;