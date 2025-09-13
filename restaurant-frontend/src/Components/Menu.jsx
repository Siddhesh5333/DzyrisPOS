import React, { useState, useEffect, useContext } from "react";
import { useLocation } from "react-router-dom";
import "./Menu.css";
import { CartContext } from "./CartContext";
import vegLogo from "../img/veg.png";
import nonVegLogo from "../img/nonveg.png";
import { baseURL } from "./api";

const Menu = ({ restaurant, priceType: initialPriceType }) => {
  const { cart, addToCart, removeFromCart } = useContext(CartContext);
  const [menuItems, setMenuItems] = useState([]);
  const [updatedMenuItems, setUpdatedMenuItems] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [priceType, setPriceType] = useState(initialPriceType || "purchase");
  const [selectedType, setSelectedType] = useState("All");
  const [selectedSubType, setSelectedSubType] = useState("All");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // 🔹 State for packet size modal
  // const [showModal, setShowModal] = useState(false);
  // const [selectedItem, setSelectedItem] = useState(null);
  // const [packetSize, setPacketSize] = useState("1kg"); // default

  useEffect(() => {
    const fetchVendors = async () => {
      try {
        const response = await fetch(`${baseURL}/getVendor`);
        if (!response.ok) throw new Error("Failed to fetch vendors");
        const data = await response.json();

        setVendors(data);

        const storedVendorId = localStorage.getItem("vendorId");
        const defaultVendor = data.find(
          (v) => v._id === storedVendorId
        ) || data[0];

        if (defaultVendor) {
          setSelectedVendor(defaultVendor);
          localStorage.setItem("vendorId", defaultVendor._id);
        }
      } catch (error) {
        setError(error.message);
      }
    };

    fetchVendors();
  }, []);

  useEffect(() => {
    const fetchMenuItems = async () => {
      if (!restaurant) return;
      try {
        const response = await fetch(
          `${baseURL}/getMenuItems?restaurantId=${restaurant._id}`
        );
        if (!response.ok) throw new Error("Failed to fetch menu items");
        const data = await response.json();

        // Filter only active menu items
        const activeItems = data.filter((item) => item.active === true);

        setMenuItems(activeItems);
        setUpdatedMenuItems(activeItems);
        setError(null);
      } catch (error) {
        setError(error.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMenuItems();
  }, [restaurant]);

  useEffect(() => {
    const fetchProductPricing = async () => {
      if (!selectedVendor || menuItems.length === 0) return;

      try {
        const response = await fetch(
          `${baseURL}/getProductPricing?vendorId=${selectedVendor._id}&restaurantId=${restaurant._id}`
        );
        if (!response.ok) throw new Error("Failed to fetch product pricing");

        const data = await response.json();

        const updatedItems = menuItems.map((item) => {
          const pricingForItem = data.pricing.find(
            (pricing) =>
              pricing.menuItemId._id.toString() === item._id.toString()
          );

          return {
            ...item,
            price: pricingForItem
              ? priceType === "sale"
                ? pricingForItem.salePrice
                : pricingForItem.purchasePrice
              : item.price,
          };
        });

        setUpdatedMenuItems(updatedItems);
      } catch (error) {
        setError(error.message);
      }
    };

    fetchProductPricing();
  }, [selectedVendor, menuItems, restaurant._id, priceType]);

  // Type and SubType Lists (dynamic)
  const availableTypes = ["All", ...new Set(menuItems.map((item) => item.type))];

  // Modified SubType Logic
  const availableSubTypesRaw = [
    ...new Set(
      menuItems
        .filter((item) => selectedType === "All" || item.type === selectedType)
        .map((item) => (item.subType ? item.subType : "Others"))
    ),
  ];

  const availableSubTypes = [
    "All",
    ...availableSubTypesRaw.filter((st) => st !== "Others"),
    "Others",
  ];

  const filteredItems = updatedMenuItems.filter((item) => {
    const typeMatch = selectedType === "All" || item.type === selectedType;
    const itemSubType = item.subType ? item.subType : "Others";
    const subTypeMatch =
      selectedSubType === "All" || itemSubType === selectedSubType;
    const searchMatch = item.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    return typeMatch && subTypeMatch && searchMatch;
  });

  // 🔹 Open modal instead of adding directly
  // const handleAddToCart = (item) => {
  //   setSelectedItem(item);
  //   setShowModal(true);
  // };

  // 🔹 Confirm packet size & add to cart
  // const confirmAddToCart = () => {
  //   if (selectedItem) {
  //     addToCart({ ...selectedItem, quantity: 1, addOns: [], packetSize });
  //     setShowModal(false);
  //     setSelectedItem(null);
  //     setPacketSize("1kg"); // reset default
  //   }
  // };

  const handleQuantityChange = (item, operation) => {
    if (operation === "increment") {
      addToCart({ ...item, quantity: item.quantity + 1 });
    } else if (operation === "decrement") {
      if (item.quantity > 1) {
        addToCart({ ...item, quantity: item.quantity - 1 });
      } else {
        removeFromCart(item.id);
      }
    }
  };

  const handlePriceTypeChange = (event) => {
    setPriceType(event.target.value);
  };

  if (isLoading) return <div>Loading...</div>;

  return (
    <div>
      <input
        type="text"
        placeholder="Search menu item..."
        className="search-bar"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
      />

      <section className="menu my-8">
        <div className="menu-head">
          <h2 className="Restitle">{restaurant.name} - Menu</h2>
          <button
            className="back"
            onClick={() => (window.location.href = "/home")}
          >
            Back to Home
          </button>
        </div>

        {/* Type Filter */}
        <div className="filter-options">
          {availableTypes.map((type) => (
            <button
              key={type}
              onClick={() => {
                setSelectedType(type);
                setSelectedSubType("All"); // reset subType when type changes
              }}
              className={`filter-btn ${
                selectedType === type ? "active" : ""
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        {/* SubType Filter (only when a Type is selected) */}
        {selectedType !== "All" && (
          <div className="filter-options">
            {availableSubTypes.map((subType) => (
              <button
                key={subType}
                onClick={() => setSelectedSubType(subType)}
                className={`filter-btn ${
                  selectedSubType === subType ? "active" : ""
                }`}
              >
                {subType}
              </button>
            ))}
          </div>
        )}

        {filteredItems.length === 0 ? (
          <p>
            No menu items available for {selectedType}{" "}
            {selectedSubType !== "All" ? `- ${selectedSubType}` : ""}.
          </p>
        ) : (
          <div className="menu-grid">
            {filteredItems.map((item, index) => {
              const cartItem = cart.find(
                (cartItem) => cartItem.id === item.id
              );
              return (
                <div key={index} className="menu-card">
                  <img
                    src={item.type === "Veg" ? vegLogo : nonVegLogo}
                    alt={item.type}
                    className="food-logo"
                  />
                  <img
                    src={`${baseURL}/${item.imgPath}`}
                    alt={item.name}
                    className="menu-img"
                  />
                  <div className="menu-info">
                    <h3 className="menu-name">{item.name}</h3>
                    <p className="menu-desc">{item.description}</p>
                    <span className="menu-price">₹ {item.price}</span>
                    {cartItem ? (
                      <div className="item-quantity">
                        <button
                          className="filter-btn"
                          onClick={() =>
                            handleQuantityChange(cartItem, "decrement")
                          }
                        >
                          −
                        </button>
                        <span>{cartItem.quantity}</span>
                        <button
                          className="filter-btn"
                          onClick={() =>
                            handleQuantityChange(cartItem, "increment")
                          }
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <button
  className="add-to-cart-btn"
  onClick={() => addToCart({ ...item, quantity: 1, addOns: [] })}
>
                        Add to Cart
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 🔹 Modal for Packet Size */}
      {/* {showModal && (
  <div className="modal-overlay">
    <div className="modal-content">
      <h3>Select Packet Size</h3>

      <div className="packet-options">
        <label>
          <input
            type="radio"
            value="1kg"
            checked={packetSize === "1kg"}
            onChange={(e) => setPacketSize(e.target.value)}
          />
          1 kg
        </label>
        <label>
          <input
            type="radio"
            value="500gms"
            checked={packetSize === "500gms"}
            onChange={(e) => setPacketSize(e.target.value)}
          />
          500 gms
        </label>
        <label>
          <input
            type="radio"
            value="250gms"
            checked={packetSize === "250gms"}
            onChange={(e) => setPacketSize(e.target.value)}
          />
          250 gms
        </label>
      </div>

      <div className="modal-actions">
        <button className="filter-btn" onClick={confirmAddToCart}>
          Confirm
        </button>
        <button className="filter-btn" onClick={() => setShowModal(false)}>
          Cancel
        </button>
      </div>
    </div>
  </div>
)} */}

    </div>
  );
};

export default Menu;
