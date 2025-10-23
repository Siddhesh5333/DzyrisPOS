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
  const [searchQuery, setSearchQuery] = useState("");
  const [packetSizes, setPacketSizes] = useState({});

  // ─────────────────────── Fetch Vendors ───────────────────────
  useEffect(() => {
    const fetchVendors = async () => {
      try {
        const response = await fetch(`${baseURL}/getVendor`);
        if (!response.ok) throw new Error("Failed to fetch vendors");
        const data = await response.json();
        setVendors(data);

        const storedVendorId = localStorage.getItem("vendorId");
        const defaultVendor =
          data.find((v) => v._id === storedVendorId) || data[0];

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

  // ─────────────────────── Fetch Menu Items ───────────────────────
  useEffect(() => {
    const fetchMenuItems = async () => {
      if (!restaurant) return;
      try {
        const response = await fetch(
          `${baseURL}/getMenuItems?restaurantId=${restaurant._id}`
        );
        if (!response.ok) throw new Error("Failed to fetch menu items");
        const data = await response.json();

        const activeItems = data.filter((item) => item.active === true);
        setMenuItems(activeItems);
        setUpdatedMenuItems(activeItems);

        // Initialize packet sizes
        const defaultPacketSizes = {};
        activeItems.forEach((item) => {
          defaultPacketSizes[item._id] = "1kg";
        });
        setPacketSizes(defaultPacketSizes);

        setError(null);
      } catch (error) {
        setError(error.message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchMenuItems();
  }, [restaurant]);

  // ─────────────────────── Fetch Product Pricing ───────────────────────
  useEffect(() => {
    const fetchProductPricing = async () => {
      if (!selectedVendor || menuItems.length === 0) return;

      try {
        const response = await fetch(
          `${baseURL}/getProductPricing?vendorId=${selectedVendor._id}&restaurantId=${restaurant._id}`
        );
        if (!response.ok) throw new Error("Failed to fetch product pricing");

        const data = await response.json();

        const updatedItems = menuItems
          .map((item) => {
            const pricingForItem = data.pricing?.find(
              (p) => p.menuItemId?._id?.toString() === item._id.toString()
            );

            const salePrice = pricingForItem?.salePrice ?? item.price ?? 0;
            const purchasePrice = pricingForItem?.purchasePrice ?? item.price ?? 0;

            if (item.restricted && (!pricingForItem || (!salePrice && !purchasePrice)) && item.price === 0) {
              return null;
            }

           const prices = {
  "1kg":
    priceType === "sale"
      ? (pricingForItem?.salePrice > 0
          ? pricingForItem.salePrice
          : item.price1kg ?? item.price ?? 0)
      : (pricingForItem?.purchasePrice > 0
          ? pricingForItem.purchasePrice
          : item.price1kg ?? item.price ?? 0),

  "500gms":
    priceType === "sale"
      ? (pricingForItem?.salePrice500 > 0
          ? pricingForItem.salePrice500
          : item.price500gm ?? 0)
      : (pricingForItem?.purchasePrice500 > 0
          ? pricingForItem.purchasePrice500
          : item.price500gm ?? 0),

  "250gms":
    priceType === "sale"
      ? (pricingForItem?.salePrice250 > 0
          ? pricingForItem.salePrice250
          : item.price250gm ?? 0)
      : (pricingForItem?.purchasePrice250 > 0
          ? pricingForItem.purchasePrice250
          : item.price250gm ?? 0),
};



            return {
              ...item,
              prices,
              price: prices["1kg"], // default
            };
          })
          .filter(Boolean);

        setUpdatedMenuItems(updatedItems);
      } catch (error) {
        setError(error.message);
      }
    };
    fetchProductPricing();
  }, [selectedVendor, menuItems, restaurant._id, priceType]);

  // ─────────────────────── Filters ───────────────────────
  const availableTypes = ["All", ...new Set(menuItems.map((item) => item.type))];
  const availableSubTypesRaw = [
    ...new Set(
      menuItems
        .filter((item) => selectedType === "All" || item.type === selectedType)
        .map((item) => item.subType ?? "Others")
    ),
  ];
  const availableSubTypes = ["All", ...availableSubTypesRaw.filter((st) => st !== "Others"), "Others"];

  const filteredItems = updatedMenuItems.filter((item) => {
    const typeMatch = selectedType === "All" || item.type === selectedType;
    const subTypeMatch = selectedSubType === "All" || (item.subType ?? "Others") === selectedSubType;
    const searchMatch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return typeMatch && subTypeMatch && searchMatch;
  });

  // ─────────────────────── Quantity & Packet Handlers ───────────────────────
const handleQuantityChange = (item, operation) => {
  const selectedPacket = packetSizes[item._id] || "1kg";
  const cartKey = `${item.id}-${selectedPacket}`;

  const cartItem = cart.find((c) => c.cartKey === cartKey);
  if (!cartItem) return;

  if (operation === "increment") {
    addToCart({ ...cartItem, quantity: cartItem.quantity + 1 });
  } else if (operation === "decrement") {
    if (cartItem.quantity > 1) {
      addToCart({ ...cartItem, quantity: cartItem.quantity - 1 });
    } else {
      removeFromCart(cartKey);
    }
  }
};



  const handlePacketSizeChange = (itemId, value) => {
    setPacketSizes((prev) => ({ ...prev, [itemId]: value }));

    setUpdatedMenuItems((prev) =>
      prev.map((item) =>
        item._id === itemId
          ? { ...item, price: item.prices?.[value] ?? item.price ?? 0 }
          : item
      )
    );
  };

  // ─────────────────────── Render ───────────────────────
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
          <button className="back" onClick={() => (window.location.href = "/home")}>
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
                setSelectedSubType("All");
              }}
              className={`filter-btn ${selectedType === type ? "active" : ""}`}
            >
              {type}
            </button>
          ))}
        </div>

        {/* SubType Filter */}
        {selectedType !== "All" && (
          <div className="filter-options">
            {availableSubTypes.map((subType) => (
              <button
                key={subType}
                onClick={() => setSelectedSubType(subType)}
                className={`filter-btn ${selectedSubType === subType ? "active" : ""}`}
              >
                {subType}
              </button>
            ))}
          </div>
        )}

        {filteredItems.length === 0 ? (
          <p>No menu items available for {selectedType} {selectedSubType !== "All" ? `- ${selectedSubType}` : ""}.</p>
        ) : (
          <div className="menu-grid">
            {filteredItems.map((item, index) => {
              const cartItem = cart.find(
                (c) =>
                  c._id === item._id &&
                  c.packetSize === (packetSizes[item._id] || "1kg")
              );

              return (
                <div key={index} className="menu-card">
                  <img src={item.type === "Veg" ? vegLogo : nonVegLogo} alt={item.type} className="food-logo" />
                  <img src={`${baseURL}/${item.imgPath}`} alt={item.name} className="menu-img" />
                  <div className="menu-info">
                    <h3 className="menu-name">{item.name}</h3>
                    <p className="menu-desc">{item.description}</p>

                   <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
  {(
    (item.prices?.["500gms"] ?? 0) > 0 || 
    (item.prices?.["250gms"] ?? 0) > 0
  ) ? (
    // Show packet size dropdown if 500gms or 250gms price exists
    <select
      value={packetSizes[item._id] || "1kg"}
      onChange={(e) => handlePacketSizeChange(item._id, e.target.value)}
      className="packet-select"
    >
      <option value="1kg">1 kg</option>
      {(item.prices?.["500gms"] ?? 0) > 0 && (
        <option value="500gms">500 gms</option>
      )}
      {(item.prices?.["250gms"] ?? 0) > 0 && (
        <option value="250gms">250 gms</option>
      )}
    </select>
  ) : (
    // No dropdown → just show "1kg"
    <span style={{ fontWeight: "bold" }}>1 kg</span>

  )}

  <span className="menu-price">₹ {item.price}</span>
</div>


                    {cartItem ? (
  <div className="qty-row">
    {/* Packet size dropdown */}

    {/* Quantity controls */}
    <div className="item-quantity">
      <button
        className="filter-btn"
        onClick={() => handleQuantityChange(cartItem, "decrement")}
      >
        −
      </button>
      <span>{cartItem.quantity}</span>
      <button
        className="filter-btn"
        onClick={() => handleQuantityChange(cartItem, "increment")}
      >
        +
      </button>
    </div>
  </div>
) : (
  <button
    className="add-to-cart-btn"
    onClick={() =>
      addToCart({
        ...item,
        quantity: 1,
        addOns: [],
        packetSize: packetSizes[item._id] || "1kg",
        price:
          item.prices?.[packetSizes[item._id] || "1kg"] ??
          item.price ??
          0,
      })
    }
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
    </div>
  );
};

export default Menu;
