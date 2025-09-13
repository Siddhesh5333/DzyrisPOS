import React, { useState, useEffect } from "react";
import {
  Select,
  Table,
  Input,
  Button,
  message,
  Modal,
  Form,
} from "antd";
import { useNavigate, useLocation } from "react-router-dom";
import {baseURL} from "./api";
import axios from "./Services/Api";
import "./InventoryManagement.css"; // 👈 Add this line for custom styles

const { Option } = Select;

const InventoryManagement = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [restaurants, setRestaurants] = useState([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [stockData, setStockData] = useState({});
  const [updatedStock, setUpdatedStock] = useState({});
  const [editableRows, setEditableRows] = useState({});
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [form] = Form.useForm();

  const currentVendorId = localStorage.getItem("vendorId");

  const fetchRestaurants = async () => {
    try {
      const { data } = await axios.get("/getRestaurants");
      const vendorRestaurants = data.filter(r => r.vendorId === currentVendorId);
      const defaultRestaurant = data.find(r => r.default === true);
      const combinedRestaurants = [...vendorRestaurants];
      if (defaultRestaurant && defaultRestaurant.vendorId !== currentVendorId) {
        combinedRestaurants.push(defaultRestaurant);
      }
      setRestaurants(combinedRestaurants);

      if (combinedRestaurants.length > 0) {
        const selected =
          defaultRestaurant && defaultRestaurant.vendorId === currentVendorId
            ? defaultRestaurant._id
            : combinedRestaurants[0]._id;

        setSelectedRestaurant(selected);
        fetchMenuItems(selected);
      } else {
        setSelectedRestaurant(null);
        setMenuItems([]);
      }
    } catch (error) {
      message.error("Failed to fetch restaurants.");
    }
  };

  useEffect(() => {
    fetchRestaurants();
    if (location.pathname === "/addmenu") {
      setIsModalVisible(true);
    }
  }, [location.pathname]);

  const fetchMenuItems = async (restaurantId) => {
    try {
      const { data: menuItemsData } = await axios.get(
        `/getMenuItems?restaurantId=${restaurantId}`
      );
      setMenuItems(menuItemsData);

      const { data: stockResponse } = await axios.get(
        `/getStock?restaurantId=${restaurantId}`
      );
      const stockMap = {};
      stockResponse.stock.forEach((stockItem) => {
        stockMap[stockItem.menuItemId._id] = stockItem.inStock;
      });

      setStockData(stockMap);
      setUpdatedStock({});
      setEditableRows({});
    } catch (error) {
      message.error("Failed to fetch menu items or stock data.");
    }
  };

  const handleRestaurantChange = (value) => {
    setSelectedRestaurant(value);
    if (value) {
      fetchMenuItems(value);
    } else {
      setMenuItems([]);
      setStockData({});
    }
  };
const getTotalStock = () => {
  const mergedStock = { ...stockData, ...updatedStock }; // Use updated stock if present
  return Object.values(mergedStock).reduce((acc, val) => acc + Number(val || 0), 0);
};
  const handleStockChange = (value, itemId) => {
    setUpdatedStock((prev) => ({
      ...prev,
      [itemId]: parseInt(value, 10) || 0,
    }));
  };

  const handleUpdateClick = (itemId) => {
    setEditableRows((prev) => ({
      ...prev,
      [itemId]: true,
    }));
  };

  const handleSaveStock = async () => {
    try {
      if (!selectedRestaurant) {
        message.error("Restaurant selection is missing.");
        return;
      }

      const stockUpdates = Object.entries(updatedStock)
        .filter(([itemId, inStock]) => {
          const original = stockData[itemId] ?? 0;
          return Number(inStock) !== Number(original);
        })
        .map(([itemId, inStock]) => ({
          itemId,
          inStock: Number(inStock),
        }));

      if (stockUpdates.length === 0) {
        message.warning("No changes to save.");
        return;
      }

      await axios.post(`/updateStock`, {
        restaurantId: selectedRestaurant,
        stockUpdates,
      });

      message.success("Stock updated successfully!");
      fetchMenuItems(selectedRestaurant);
    } catch (error) {
      message.error("Failed to update stock.");
    }
  };

  return (
    <div className="inventory-wrapper">
      <Select
        placeholder="Select a restaurant"
        className="restaurant-select"
        value={
          selectedRestaurant ||
          (restaurants.length > 0 ? restaurants[0]._id : undefined)
        }
        onChange={handleRestaurantChange}
      >
        {restaurants.map((restaurant) => (
          <Option key={restaurant._id} value={restaurant._id}>
            {restaurant.name}
          </Option>
        ))}
      </Select>
<h3 className="total-stock">Total Stock: {getTotalStock()} Kg</h3>
      {menuItems.length > 0 ? (
        <>
          <Table
            className="inventory-table"
            dataSource={menuItems.map((item) => ({
              ...item,
              key: item._id,
            }))}
            columns={[
              {
                title: "Image",
                dataIndex: "imgPath",
                key: "imgPath",
                render: (imgPath) => (
                  <img
                    src={`${baseURL}/${imgPath}`}
                    alt="Menu Item"
                    className="menu-img"
                  />
                ),
              },
              { title: "Item", dataIndex: "name", key: "name" },
              { title: "Price", dataIndex: "price", key: "price" },
              {
                title: "Current Stock (Kg)",
                key: "Current Stock",
                render: (_, record) => (
                  <Input
                    type="number"
                    min="0"
                    value={
                      updatedStock[record._id] ??
                      stockData[record._id] ??
                      0
                    }
                    onChange={(e) =>
                      handleStockChange(e.target.value, record._id)
                    }
                    className="stock-input"
                    disabled={!editableRows[record._id]}
                  />
                ),
              },
            ]}
            pagination={false}
            size="small"
          />

          <Button
            type="primary"
            onClick={handleSaveStock}
            className="save-btn"
            disabled={Object.keys(updatedStock).length === 0}
          >
            Save Stock
          </Button>
        </>
      ) : (
        <p className="no-items-text">No menu items added yet.</p>
      )}

      <Modal
        title="Add Menu"
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
      >
        {/* Your modal form goes here */}
      </Modal>
    </div>
  );
};

export default InventoryManagement;
