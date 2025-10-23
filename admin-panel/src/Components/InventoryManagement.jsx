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
import { baseURL } from "./api";
import axios from "./Services/Api";
import "./InventoryManagement.css";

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
  const [selectedBatch, setSelectedBatch] = useState("All");
  const [availableBatches, setAvailableBatches] = useState([]);

  const [form] = Form.useForm();

  const currentVendorId = localStorage.getItem("vendorId");

  const fetchRestaurants = async () => {
    try {
      const { data } = await axios.get("/getRestaurants");
      const vendorRestaurants = data.filter(
        (r) => r.vendorId === currentVendorId
      );
      const defaultRestaurant = data.find((r) => r.default === true);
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
const allBatches = new Set();

stockResponse.stock.forEach((stockItem) => {
  const menuId =
    typeof stockItem.menuItemId === "object"
      ? stockItem.menuItemId._id
      : stockItem.menuItemId;

  // Save all unique batch names
  if (stockItem.batches && stockItem.batches.length > 0) {
    stockItem.batches.forEach((b) => allBatches.add(b.batch));
  }

  // Save total stock (for All mode)
  stockMap[menuId] = {
    "1kg": stockItem.stock1kg || 0,
    "500gm": stockItem.stock500gm || 0,
    batches: stockItem.batches || [],
  };
});

setStockData(stockMap);
setUpdatedStock({});
setAvailableBatches(["All", ...Array.from(allBatches)]);
setSelectedBatch("All");
setEditableRows({});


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

  const handleStockChange = (value, itemId, unit) => {
    setUpdatedStock((prev) => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        [unit]: parseInt(value, 10) || 0,
      },
    }));
  };

  const getTotalStock = () => {
    let totalKg = 0;
    let total500gm = 0;
    const mergedStock = { ...stockData, ...updatedStock };

    Object.values(mergedStock).forEach((val) => {
      totalKg += Number(val?.["1kg"] || 0);
      total500gm += Number(val?.["500gm"] || 0);
    });

    return { totalKg, total500gm };
  };

  const handleSaveStock = async () => {
    try {
      if (!selectedRestaurant) {
        message.error("Restaurant selection is missing.");
        return;
      }

      const stockUpdates = Object.entries(updatedStock).map(
        ([itemId, values]) => ({
          itemId,
          inStock1kg: Number(values["1kg"] ?? stockData[itemId]?.["1kg"] ?? 0),
          inStock500gm: Number(
            values["500gm"] ?? stockData[itemId]?.["500gm"] ?? 0
          ),
        })
      );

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

  const { totalKg, total500gm } = getTotalStock();

  return (
    <div className="inventory-wrapper">
      {/* Header Controls */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-start",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "15px",
        }}
      >
        <Select
          placeholder="Select a restaurant"
          value={
            selectedRestaurant ||
            (restaurants.length > 0 ? restaurants[0]._id : undefined)
          }
          onChange={handleRestaurantChange}
          style={{ width: 220, height: 38 }}
        >
          {restaurants.map((restaurant) => (
            <Option key={restaurant._id} value={restaurant._id}>
              {restaurant.name}
            </Option>
          ))}
        </Select>

        <Select
  placeholder="Select Batch"
  value={selectedBatch}
  onChange={(value) => setSelectedBatch(value)}
  style={{ width: 180, height: 38 }}
>
  {availableBatches.map((batch) => (
    <Option key={batch} value={batch}>
      {batch === "All" ? "All Batches" : `Batch ${batch}`}
    </Option>
  ))}
</Select>


        {/* Total stock display */}
        <h3
          style={{
            margin: 0,
            fontSize: 16,
            fontWeight: 600,
            color: "#333",
            lineHeight: "38px",
          }}
        >
          Total Stock:{" "}
          <span style={{ color: "#000" }}>
            {totalKg}(pkt) × 1 kg &nbsp; | &nbsp; {total500gm}(pkt) × 500 gm
          </span>
        </h3>
      </div>

      {menuItems.length > 0 ? (
        <>
          <Table
  className="inventory-table"
  dataSource={menuItems.map((item) => ({
    key: item._id,
    name: item.name,
    imgPath: item.imgPath,
    stock1kg:
      updatedStock[item._id]?.["1kg"] ??
      stockData[item._id]?.["1kg"] ??
      0,
    stock500gm:
      updatedStock[item._id]?.["500gm"] ??
      stockData[item._id]?.["500gm"] ??
      0,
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
          style={{
            width: 60,
            height: 60,
            objectFit: "cover",
          }}
        />
      ),
    },
    {
      title: "Item",
      dataIndex: "name",
      key: "name",
      render: (text) => (
        <span style={{ fontWeight: 500, color: "#333" }}>{text}</span>
      ),
    },
    {
      title: "Stock (1 kg)",
      key: "1kg",
      render: (_, record) => (
        <Input
          type="number"
          min="0"
          value={record.stock1kg}
          disabled
          onChange={(e) =>
            handleStockChange(e.target.value, record.key, "1kg")
          }
          style={{ width: "100px", textAlign: "center" }}
        />
      ),
    },
    {
      title: "Stock (500 gm)",
      key: "500gm",
      render: (_, record) => (
        <Input
          type="number"
          min="0"
          value={record.stock500gm}
          disabled
          onChange={(e) =>
            handleStockChange(e.target.value, record.key, "500gm")
          }
          style={{ width: "100px", textAlign: "center" }}
        />
      ),
    },
  ]}
  pagination={false}
  size="middle"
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
        {/* Modal form here */}
      </Modal>
    </div>
  );
};

export default InventoryManagement;
