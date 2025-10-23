import React, { useState, useEffect } from "react";
import { Form, Input, Select, Button, message, Row, Col } from "antd";
import axios from "axios";
import { baseURL } from "./api";

const { Option } = Select;

const VendorProductPricing = () => {
  /* ────────────────────────────────────────── state */
  const [vendors, setVendors] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [productPricing, setProductPricing] = useState({}); // { itemId: { purchasePrice, purchasePrice500, purchasePrice250, salePrice, salePrice500, salePrice250 } }

  const [selectedVendor, setSelectedVendor] = useState(null);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);

  const [profilePrices, setProfilePrices] = useState({});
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
        const { data: menuData } = await axios.get(`${baseURL}/getMenuItems`, {
          params: { vendorId: selectedVendor, restaurantId: selectedRestaurant },
        });
        setMenuItems(menuData);

        const { data: vendorPricing } = await axios.get(
          `${baseURL}/getProductPricing`,
          { params: { vendorId: selectedVendor, restaurantId: selectedRestaurant } }
        );

        const pricingMap = {};
        if (Array.isArray(vendorPricing.pricing)) {
          vendorPricing.pricing.forEach((p) => {
            pricingMap[p.menuItemId._id] = {
              purchasePrice: p.purchasePrice,
              purchasePrice500: p.purchasePrice500,
              purchasePrice250: p.purchasePrice250,
              salePrice: p.salePrice,
              salePrice500: p.salePrice500,
              salePrice250: p.salePrice250,
            };
          });
        }

        menuData.forEach((m) => {
          if (!pricingMap[m._id]) {
            pricingMap[m._id] = {
              purchasePrice: m.price ?? "",
              purchasePrice500: "",
              purchasePrice250: "",
              salePrice: "",
              salePrice500: "",
              salePrice250: "",
            };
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
        const { data } = await axios.get(`${baseURL}/getProfilePrices`, {
          params: { restaurantId: selectedRestaurant },
        });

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
        purchasePrice: profileObj[profileKey] ?? "",
        purchasePrice500: "",
        purchasePrice250: "",
        salePrice: productPricing[m._id]?.salePrice ?? "",
        salePrice500: productPricing[m._id]?.salePrice500 ?? "",
        salePrice250: productPricing[m._id]?.salePrice250 ?? "",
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

    if (role !== "admin") {
      const invalid = menuItems
        .filter((item) => {
          const value = productPricing[item._id]?.salePrice;
          return value === undefined || value === "" || isNaN(value) || Number(value) <= 0;
        })
        .map((item) => item._id);

      if (invalid.length > 0) {
        setInvalidItems(invalid);
        message.error("Please enter valid price for highlighted records");
        return;
      }
    }

    setInvalidItems([]);

    const pricingData = Object.keys(productPricing).map((id) => {
      const menuItem = menuItems.find((m) => m._id === id) || {};
      return {
        menuItemId: id,
        vendorId: selectedVendor,
        restaurantId: selectedRestaurant,
        purchasePrice: toNumber(productPricing[id]?.purchasePrice ?? menuItem.price),
        purchasePrice500: toNumber(productPricing[id]?.purchasePrice500),
        purchasePrice250: toNumber(productPricing[id]?.purchasePrice250),
        salePrice: toNumber(productPricing[id]?.salePrice),
        salePrice500: toNumber(productPricing[id]?.salePrice500),
        salePrice250: toNumber(productPricing[id]?.salePrice250),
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

        {role === "admin" && selectedVendor && selectedRestaurant && (
          <Form.Item label="Select Price Profile" required>
            <Select
              placeholder="Choose Profile"
              value={selectedProfile}
              onChange={handleProfileChange}
            >
              <Option value="p1">Profile 1</Option>
              <Option value="p2">Profile 2</Option>
              <Option value="p3">Profile 3</Option>
            </Select>
          </Form.Item>
        )}

        {menuItems.length > 0 ? (
          <>
            <h3>Enter {role === "vendor" ? "Sale Price" : "Purchase & Sale Price"}</h3>

            {/* Header row */}
            <Row gutter={16} style={{ fontWeight: "bold", marginBottom: 8 }}>
              <Col span={4}>Product</Col>
              {role !== "vendor" && (
                <>
                  <Col span={3}>Purchase Price</Col>
                  <Col span={3}>500g Purchase</Col>
                  {/* <Col span={3}>250g Purchase</Col> */}
                </>
              )}
              <Col span={3}>Sale Price</Col>
              <Col span={3}>500g Sale</Col>
              {/* <Col span={3}>250g Sale</Col> */}
            </Row>

            {menuItems.map((food) => (
              <Row key={food._id} gutter={16} style={{ marginBottom: 8 }}>
                {/* Product */}
                <Col span={4}>
                  <Input disabled value={food.name} style={{ color: "black" }} />
                </Col>

                {/* Purchase (admin only) */}
                {role !== "vendor" && (
                  <>
                    <Col span={3}>
                      <Input
                        placeholder="Purchase Price"
                        value={productPricing[food._id]?.purchasePrice || ""}
                        onChange={(e) => handlePriceChange(food._id, "purchasePrice", e.target.value)}
                        onKeyPress={(e) => !/[0-9.]/.test(e.key) && e.preventDefault()}
                      />
                    </Col>
                    <Col span={3}>
                      <Input
                        placeholder="500g Purchase"
                        value={productPricing[food._id]?.purchasePrice500 || ""}
                        onChange={(e) => handlePriceChange(food._id, "purchasePrice500", e.target.value)}
                        onKeyPress={(e) => !/[0-9.]/.test(e.key) && e.preventDefault()}
                      />
                    </Col>
                    {/* <Col span={3}>
                      <Input
                        placeholder="250g Purchase"
                        value={productPricing[food._id]?.purchasePrice250 || ""}
                        onChange={(e) => handlePriceChange(food._id, "purchasePrice250", e.target.value)}
                        onKeyPress={(e) => !/[0-9.]/.test(e.key) && e.preventDefault()}
                      />
                    </Col> */}
                  </>
                )}

                {/* Sale */}
                <Col span={3}>
                  <Input
                    placeholder="Sale Price"
                    value={productPricing[food._id]?.salePrice || ""}
                    onChange={(e) => handlePriceChange(food._id, "salePrice", e.target.value)}
                    onKeyPress={(e) => !/[0-9.]/.test(e.key) && e.preventDefault()}
                    style={
                      invalidItems.includes(food._id)
                        ? { borderColor: "red", backgroundColor: "#fff1f0" }
                        : {}
                    }
                  />
                </Col>
                <Col span={3}>
                  <Input
                    placeholder="500g Sale"
                    value={productPricing[food._id]?.salePrice500 || ""}
                    onChange={(e) => handlePriceChange(food._id, "salePrice500", e.target.value)}
                    onKeyPress={(e) => !/[0-9.]/.test(e.key) && e.preventDefault()}
                  />
                </Col>
                {/* <Col span={3}>
                  <Input
                    placeholder="250g Sale"
                    value={productPricing[food._id]?.salePrice250 || ""}
                    onChange={(e) => handlePriceChange(food._id, "salePrice250", e.target.value)}
                    onKeyPress={(e) => !/[0-9.]/.test(e.key) && e.preventDefault()}
                  />
                </Col> */}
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
