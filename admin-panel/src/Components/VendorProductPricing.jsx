import React, { useState, useEffect } from "react";
import { Form, Input, Select, Button, message, Row, Col } from "antd";
import axios from "axios";
import { baseURL } from "./api";

const { Option } = Select;

const VendorProductPricing = () => {
  /* ────────────────────────────────────────── state */
  const [vendors, setVendors]               = useState([]);
  const [restaurants, setRestaurants]       = useState([]);
  const [menuItems, setMenuItems]           = useState([]);
  const [productPricing, setProductPricing] = useState({}); // { itemId: { purchasePrice, salePrice } }

  const [selectedVendor, setSelectedVendor]         = useState(null);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);

  const [profilePrices, setProfilePrices] = useState({}); // { itemId: { p1,p2,p3 } }
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [invalidItems, setInvalidItems] = useState([]);

  const [role, setRole] = useState(null);

  /* ────────────────────────────────────────── 1. load vendors (+ role) */
  useEffect(() => {
    const fetchVendors = async () => {
      try {
        const { data } = await axios.get(`${baseURL}/getVendor`);
        setVendors(data);

        const roleFromStorage = localStorage.getItem("role");
        setRole(roleFromStorage);

        if (roleFromStorage === "vendor") {
          const vendorId = localStorage.getItem("vendorId");
          if (vendorId) setSelectedVendor(vendorId);
          else message.error("Vendor ID not found in localStorage.");
        }
      } catch (err) {
        console.error(err);
        message.error("Error fetching vendors.");
      }
    };
    fetchVendors();
  }, []);

  /* ────────────────────────────────────────── 2. load restaurants */
  useEffect(() => {
    if (!selectedVendor) return;

    const fetchRestaurants = async () => {
      try {
        const { data } = await axios.get(`${baseURL}/getRestaurant`);
        const filtered = data.filter((r) =>
          role === "admin"
            ? r.default === true
            : r.vendorId === selectedVendor || r.default === true
        );
        setRestaurants(filtered);
      } catch (err) {
        console.error(err);
        message.error("Error fetching restaurants.");
      }
    };
    fetchRestaurants();
  }, [selectedVendor, role]);

  /* ────────────────────────────────────────── 3. load menu + vendor prices */
  useEffect(() => {
    if (!selectedVendor || !selectedRestaurant) return;

    const fetchMenuAndVendorPrices = async () => {
      try {
        /* menu */
        const { data: menuData } = await axios.get(`${baseURL}/getMenuItems`, {
          params: { vendorId: selectedVendor, restaurantId: selectedRestaurant },
        });
        setMenuItems(menuData);

        /* vendor‑specific pricing (purchase/sale) */
        const { data: vendorPricing } = await axios.get(
          `${baseURL}/getProductPricing`,
          { params: { vendorId: selectedVendor, restaurantId: selectedRestaurant } }
        );

        /* map -> { itemId : { purchasePrice, salePrice } } */
        const pricingMap = {};
        if (Array.isArray(vendorPricing.pricing)) {
          vendorPricing.pricing.forEach((p) => {
            pricingMap[p.menuItemId._id] = {
              purchasePrice: p.purchasePrice,
              salePrice: p.salePrice,
            };
          });
        }

        /* fallbacks to menu price */
        menuData.forEach((m) => {
          if (!pricingMap[m._id]) {
            pricingMap[m._id] = { purchasePrice: m.price ?? "", salePrice: "" };
          } else if (pricingMap[m._id].purchasePrice === undefined) {
            pricingMap[m._id].purchasePrice = m.price ?? "";
          }
        });

        setProductPricing(pricingMap);
      } catch (err) {
        console.error(err);
        message.error("Error fetching menu items or vendor pricing.");
      }
    };
    fetchMenuAndVendorPrices();
  }, [selectedVendor, selectedRestaurant]);

  /* ────────────────────────────────────────── 4. load profile prices */
  useEffect(() => {
    if (!selectedRestaurant) return;

    const fetchProfilePrices = async () => {
      try {
        // API assumed: /getProfilePrices?restaurantId=...
        const { data } = await axios.get(`${baseURL}/getProfilePrices`, {
          params: { restaurantId: selectedRestaurant },
        });

        /* expect [{ itemId, profile1, profile2, profile3 }] */
        const map = {};
        data.forEach((p) => {
          map[p.itemId] = { p1: p.profile1, p2: p.profile2, p3: p.profile3 };
        });
        setProfilePrices(map);
      } catch (err) {
        console.error(err);
        setProfilePrices({});
      }
    };
    fetchProfilePrices();
  }, [selectedRestaurant]);

  /* ────────────────────────────────────────── handlers */
  const handleVendorChange = (v) => {
    setSelectedVendor(v);
    setSelectedRestaurant(null);
    setMenuItems([]);
    setProductPricing({});
    setSelectedProfile(null);
  };

  const handleRestaurantChange = (v) => {
    setSelectedRestaurant(v);
    setProductPricing({});
    setSelectedProfile(null);
  };

  const handleProfileChange = (profileKey) => {
  setSelectedProfile(profileKey);

  const newPricing = {};
  menuItems.forEach((m) => {
    const profileObj = profilePrices[m._id] || {};

    newPricing[m._id] = {
      // ⬇️ Put the profile value into PURCHASE price
      purchasePrice:
        profileObj[profileKey] !== undefined ? profileObj[profileKey] : "",

      // ⬇️ Keep the existing sale price
      salePrice: productPricing[m._id]?.salePrice ?? "",
    };
  });

  setProductPricing(newPricing);
};


  const handlePriceChange = (menuItemId, type, value) => {
    setProductPricing((prev) => ({
      ...prev,
      [menuItemId]: { ...prev[menuItemId], [type]: value },
    }));
  };

  /* ────────────────────────────────────────── submit */
 const onFinish = async () => {
  if (!Object.keys(productPricing).length) {
    message.error("Please enter pricing for the products.");
    return;
  }

  const toNumber = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };

  // Validate sale price if not admin
  if (role !== "admin") {
    const invalid = menuItems
      .filter((item) => {
        const value = productPricing[item._id]?.salePrice;
        return value === undefined || value === "" || isNaN(value) || Number(value) <= 0;
      })
      .map((item) => item._id);

    if (invalid.length > 0) {
      setInvalidItems(invalid); // store for highlighting
      message.error("Please enter valid price for highlighted records");
      return;
    }
  }

  setInvalidItems([]); // reset if all valid

  const pricingData = Object.keys(productPricing).map((id) => {
    const menuItem = menuItems.find((m) => m._id === id) || {};

    return {
      menuItemId: id,
      vendorId: selectedVendor,
      restaurantId: selectedRestaurant,
      purchasePrice: toNumber(
        productPricing[id]?.purchasePrice ?? menuItem.price
      ),
      salePrice: toNumber(productPricing[id]?.salePrice),
    };
  });

  try {
    await axios.post(`${baseURL}/addProductPricing`, {
      vendorId: selectedVendor,
      restaurantId: selectedRestaurant,
      pricingData,
    });
    message.success("Product pricing updated successfully!");
  } catch (err) {
    console.error(err);
    message.error("Error saving product pricing.");
  }
};


  /* ────────────────────────────────────────── render */
  return (
    <div>
      <Form onFinish={onFinish} layout="vertical">
        {/* Distributor (vendor) */}
        {role !== "vendor" && (
          <Form.Item label="Select Distributor" required>
            <Select
              placeholder="Select Distributor"
              value={selectedVendor}
              onChange={handleVendorChange}
            >
              {vendors.map((v) => (
                <Option key={v._id} value={v._id}>
                  {v.vendorName}
                </Option>
              ))}
            </Select>
          </Form.Item>
        )}

        {/* Brand (restaurant) */}
        {selectedVendor && (
          <Form.Item label="Select Brand" required>
            <Select
              placeholder="Select Brand"
              value={selectedRestaurant}
              onChange={handleRestaurantChange}
            >
              {restaurants.map((r) => (
                <Option key={r._id} value={r._id}>
                  {r.name}
                </Option>
              ))}
            </Select>
          </Form.Item>
        )}

        {/* Profile dropdown – only after both selections */}
        {role === "admin" && selectedVendor && selectedRestaurant && (
  <Form.Item label="Select Price Profile" required>
    <Select
      placeholder="Choose Profile"
      value={selectedProfile}
      onChange={handleProfileChange}
    >
      <Option value="p1">Profile 1</Option>
      <Option value="p2">Profile 2</Option>
      <Option value="p3">Profile 3</Option>
    </Select>
  </Form.Item>
)}

        {/* Menu items grid */}
        {menuItems.length > 0 ? (
          <>
            <h3>
              Enter {role === "vendor" ? "Sale Price" : "Purchase & Sale Price"}
            </h3>
            {menuItems.map((food) => (
              <Row key={food._id} gutter={16} style={{ marginBottom: 8 }}>
                <Col span={8}>
                  <Input
                    disabled
                    value={food.name}
                    style={{ width: "100%", color: "black" }}
                  />
                </Col>

                {/* purchase (non‑vendor) */}
                {role !== "vendor" && (
                  <Col span={8}>
                    <Input
                      placeholder="Purchase Price"
                      value={productPricing[food._id]?.purchasePrice || ""}
                      onChange={(e) =>
                        handlePriceChange(
                          food._id,
                          "purchasePrice",
                          e.target.value
                        )
                      }
                      onKeyPress={(e) => {
                        if (!/[0-9.]/.test(e.key)) e.preventDefault();
                      }}
                    />
                  </Col>
                )}

                {/* sale */}
                <Col span={role === "vendor" ? 16 : 8}>
                  <Input
  placeholder="Sale Price"
  value={productPricing[food._id]?.salePrice || ""}
  onChange={(e) =>
    handlePriceChange(food._id, "salePrice", e.target.value)
  }
  onKeyPress={(e) => {
    if (!/[0-9.]/.test(e.key)) e.preventDefault();
  }}
  style={
    invalidItems.includes(food._id)
      ? { borderColor: "red", backgroundColor: "#fff1f0" }
      : {}
  }
/>

                </Col>
              </Row>
            ))}
          </>
        ) : (
          <p>No products available.</p>
        )}

        <Form.Item>
          <Button type="primary" htmlType="submit">
            Save Pricing
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
};

export default VendorProductPricing;
