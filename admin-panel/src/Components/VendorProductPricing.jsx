import React, { useState, useEffect } from "react";
import { Form, Input, Select, Button, message, Row, Col } from "antd";
import axios from "axios";
import {baseURL} from "./api"
const { Option } = Select;

const VendorProductPricing = () => {
  const [vendors, setVendors] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [productPricing, setProductPricing] = useState({});
  const [role, setRole] = useState(null); // Role state

  // Fetch vendors
 useEffect(() => {
  const fetchVendors = async () => {
    try {
      const response = await axios.get(`${baseURL}/getVendor`);
      setVendors(response.data);

      const roleFromStorage = localStorage.getItem("role");
      setRole(roleFromStorage);

      if (roleFromStorage === "vendor") {
        const vendorId = localStorage.getItem("vendorId");
        if (vendorId) {
          setSelectedVendor(vendorId);
        } else {
          message.error("Vendor ID not found in localStorage.");
        }
      }
    } catch (error) {
      message.error("Error fetching vendors.");
      console.error(error);
    }
  };

  fetchVendors();
}, []);

  

  // Fetch restaurants based on selected vendor
  useEffect(() => {
    const fetchRestaurants = async () => {
      if (!selectedVendor) return;
      try {
        const response = await axios.get(`${baseURL}/getRestaurant`);
        const allRestaurants = response.data;

        const filteredRestaurants = allRestaurants.filter((restaurant) => {
          if (role === "admin") {
            return restaurant.default === true;
          }
          return restaurant.vendorId === selectedVendor || restaurant.default === true;
        });

        setRestaurants(filteredRestaurants);
      } catch (error) {
        message.error("Error fetching restaurants.");
        console.error(error);
      }
    };

    fetchRestaurants();
  }, [selectedVendor, role]);

  // Fetch menu items and pricing
  useEffect(() => {
    const fetchMenuItemsAndPricing = async () => {
      if (!selectedVendor || !selectedRestaurant) return;
      try {
        const menuResponse = await axios.get(`${baseURL}/getMenuItems`, {
          params: { vendorId: selectedVendor, restaurantId: selectedRestaurant },
        });
        const menuItemsData = menuResponse.data;
        setMenuItems(menuItemsData);
  
        const pricingResponse = await axios.get(`${baseURL}/getProductPricing`, {
          params: { vendorId: selectedVendor, restaurantId: selectedRestaurant },
        });
  
        const pricingMap = {};
        if (Array.isArray(pricingResponse.data.pricing)) {
          pricingResponse.data.pricing.forEach((item) => {
            pricingMap[item.menuItemId._id] = {
              purchasePrice: item.purchasePrice,
              salePrice: item.salePrice,
            };
          });
        }
  
        // Set pricing from menu if not already in pricing map
        // Set pricing from menu if not already in pricing map
        menuItemsData.forEach((item) => {
          if (!pricingMap[item._id]) {
            pricingMap[item._id] = {
              purchasePrice: item.price ?? "",  // Use correct purchase price from menuItems
              salePrice: "", // Leave sale price empty
            };
          } else if (
            pricingMap[item._id].purchasePrice === undefined ||
            pricingMap[item._id].purchasePrice === ""
          ) {
            pricingMap[item._id].purchasePrice = item.price ?? "";
          }
        });
        

  
        setProductPricing(pricingMap);
      } catch (error) {
        message.error("Error fetching menu items or pricing.");
        console.error(error);
      }
    };
  
    fetchMenuItemsAndPricing();
  }, [selectedVendor, selectedRestaurant]);
  
  const handleVendorChange = (value) => {
    setSelectedVendor(value);
    setSelectedRestaurant(null);
    setMenuItems([]);
    setProductPricing({});
  };

  const handleRestaurantChange = (value) => {
    setSelectedRestaurant(value);
    setProductPricing({});
  };

  const handlePriceChange = (menuItemId, type, value) => {
    setProductPricing((prev) => ({
      ...prev,
      [menuItemId]: {
        ...prev[menuItemId],
        [type]: value,
      },
    }));
  };

  const onFinish = async () => {
    if (Object.keys(productPricing).length === 0) {
      message.error("Please enter pricing for the products.");
      return;
    }
  
    // Ensure that the purchasePrice is not zero and update it from menuItems
    const pricingData = Object.keys(productPricing).map((menuItemId) => {
      const menuItem = menuItems.find(item => item._id === menuItemId);
      return {
        menuItemId,
        vendorId: selectedVendor,
        restaurantId: selectedRestaurant,
        purchasePrice: productPricing[menuItemId]?.purchasePrice || menuItem.price, // Use menuItem.price if purchasePrice is missing or 0
        salePrice: productPricing[menuItemId]?.salePrice || "", // Ensure salePrice is also captured properly
      };
    });
  
    try {
      const response = await axios.post(`${baseURL}/addProductPricing`, {
        vendorId: selectedVendor,
        restaurantId: selectedRestaurant,
        pricingData,
      });
  
      if (response.status === 200 || response.status === 201) {
        message.success("Product pricing updated successfully!");
      }
    } catch (error) {
      message.error("Error saving product pricing.");
      console.error(error);
    }
  };
  

  return (
    <div>
      <Form onFinish={onFinish} layout="vertical">
        {/* Vendor Selection */}
        {role !== "vendor" && (
          <Form.Item label="Select Distributor" required>
            <Select placeholder="Select Distributor" onChange={handleVendorChange} value={selectedVendor}>
              {vendors.map((vendor) => (
                <Option key={vendor._id} value={vendor._id}>
                  {vendor.vendorName}
                </Option>
              ))}
            </Select>
          </Form.Item>
        )}

        {/* Restaurant Selection */}
        {selectedVendor && (
          <Form.Item label="Select Brand" required>
            <Select placeholder="Select Brand" onChange={handleRestaurantChange} value={selectedRestaurant}>
              {restaurants.map((restaurant) => (
                <Option key={restaurant._id} value={restaurant._id}>
                  {restaurant.name}
                </Option>
              ))}
            </Select>
          </Form.Item>
        )}

        {/* Menu Items & Pricing */}
        {menuItems.length > 0 ? (
          <div>
            <h3>Enter {role === "vendor" ? "Sale Price" : "Purchase & Sale Price"}</h3>
            {menuItems.map((food) => (
              <Row key={food._id} gutter={16} style={{ marginBottom: 8 }}>
                <Col span={8}>
                  <Form.Item style={{ marginBottom: 0 }}>
                    <Input disabled value={food.name} style={{ width: "100%", color: "black" }} />
                  </Form.Item>
                </Col>

                {/* Purchase Price - shown only for non-vendors */}
                {role !== "vendor" && (
                  <Col span={8}>
                    <Form.Item style={{ marginBottom: 0 }}>
                      <Input
                        placeholder="Enter Purchase Price"
                        value={productPricing[food._id]?.purchasePrice || ""}
                        onChange={(e) => handlePriceChange(food._id, "purchasePrice", e.target.value)}
                        onKeyPress={(e) => {
                          if (!/[0-9.]/.test(e.key)) e.preventDefault();
                        }}
                      />
                    </Form.Item>
                  </Col>
                )}

                {/* Sale Price */}
                <Col span={role === "vendor" ? 16 : 8}>
                  <Form.Item style={{ marginBottom: 0 }}>
                    <Input
                      placeholder="Enter Sale Price"
                      value={productPricing[food._id]?.salePrice || ""}
                      onChange={(e) => handlePriceChange(food._id, "salePrice", e.target.value)}
                      onKeyPress={(e) => {
                        if (!/[0-9.]/.test(e.key)) e.preventDefault();
                      }}
                    />
                  </Form.Item>
                </Col>
              </Row>
            ))}
          </div>
        ) : (
          <p>No products available.</p>
        )}

        {/* Submit Button */}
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
