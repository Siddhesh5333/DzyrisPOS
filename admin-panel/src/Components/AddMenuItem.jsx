import React, { useEffect, useState } from "react";
import { Form, Input, InputNumber, Select, Upload, Button, Space, message, Radio } from "antd";
import { UploadOutlined, PlusOutlined, MinusCircleOutlined } from "@ant-design/icons";
import axios from "./Services/Api"; 

const { Option } = Select;

const AddMenuItem = ({ menuItemData, onUpdateSuccess }) => {
  const [form] = Form.useForm();
  const [restaurants, setRestaurants] = useState([]);
  const [mainTypes] = useState(["Veg", "Non-Veg"]);
  const [subTypes, setSubTypes] = useState(["Patties", "Nuggets", "Zinger", "Fries", "Seekh-Kebab" , "Others"]);
  const isEditing = !!menuItemData;

  // Retrieve role and vendorId from local storage
  const role = localStorage.getItem("role");
  const vendorId = localStorage.getItem("vendorId")?.trim(); 

  useEffect(() => {
    console.log("Role:", role, "Vendor ID:", vendorId);
  
    const fetchRestaurants = async () => {
      try {
        const response = await axios.get("/getRestaurants");
        console.log("Full API Response:", response);
  
        if (!response?.data) {
          console.error("No data received from API");
          return;
        }
  
        console.log("Fetched restaurants:", response.data);
  
        let filteredRestaurants = response.data;
  
        if (role === "admin") {
          filteredRestaurants = filteredRestaurants.filter((restaurant) => restaurant.default === true);
        } else if (vendorId) {
          filteredRestaurants = filteredRestaurants.filter((restaurant) => restaurant.vendorId.trim() === vendorId);
        }
  
        console.log("Filtered restaurants after role-based filtering:", filteredRestaurants);
  
        if (filteredRestaurants.length === 0) {
          message.error("No restaurants available based on the current filters.");
        }
  
        setRestaurants(filteredRestaurants);
      } catch (error) {
        console.error("Error fetching restaurants:", error);
        message.error("Failed to fetch restaurants.");
      }
    };
  
    fetchRestaurants();
  
    if (isEditing) {
      form.setFieldsValue({
        ...menuItemData,
        img: menuItemData.imgPath
          ? [
              {
                uid: "-1",
                name: "existing-image",
                status: "done",
                url: `https://dev.digitalexamregistration.com${menuItemData.imgPath}`,
              },
            ]
          : [],
        addOns: menuItemData.addOns || [],
        restaurantId: menuItemData.restaurantId,
        price: menuItemData.price || 0,
        type: menuItemData.type,
        subType: menuItemData.subType,
      });
    } else {
      form.setFieldsValue({ price: 0 });
    }
  }, [form, isEditing, menuItemData, role, vendorId]);
  
  const onFinish = async (values) => {
    try {
      const formData = new FormData();
      formData.append("restaurantId", values.restaurantId);
      formData.append("name", values.name);
      formData.append("type", values.type);
      formData.append("subType", values.subType);
      formData.append("description", values.description);
      formData.append("price", values.price);
      formData.append("addOns", JSON.stringify(values.addOns || []));

      if (values.img && values.img[0]?.originFileObj) {
        formData.append("img", values.img[0].originFileObj);
      }

      const response = await axios.post("/addMenuItem", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      message.success("Menu item added successfully");
      if (onUpdateSuccess) onUpdateSuccess();
    } catch (error) {
      console.error("Error adding menu item:", error);
      message.error("Failed to add menu item.");
    }
  };

  return (
    <Form form={form} layout="vertical" onFinish={onFinish}>
      {/* Restaurant Dropdown */}
      <Form.Item
        name="restaurantId"
        label="Brand"
        rules={[{ required: true, message: "Please select the restaurant" }]}
      >
        <Select placeholder="Select Brand">
          {restaurants.map((restaurant) => (
            <Option key={restaurant._id} value={restaurant._id}>
              {restaurant.name}
            </Option>
          ))}
        </Select>
      </Form.Item>

      {/* Menu Item Name */}
      <Form.Item
        name="name"
        label="Menu Item Name"
        rules={[{ required: true, message: "Please enter the menu item name" }]}
      >
        <Input placeholder="Enter menu item name" />
      </Form.Item>

      {/* Main Type (Veg/Non-Veg) */}
      <Form.Item
        name="type"
        label="Type"
        rules={[{ required: true, message: "Please select Veg or Non-Veg" }]}
      >
        <Radio.Group>
          {mainTypes.map((type) => (
            <Radio key={type} value={type}>
              {type}
            </Radio>
          ))}
        </Radio.Group>
      </Form.Item>

      {/* Sub Type Dropdown */}
      <Form.Item
        name="subType"
        label="Sub Type"
        rules={[{ required: true, message: "Please select a sub-type" }]}
      >
        <Select placeholder="Select sub-type">
          {subTypes.map((subType) => (
            <Option key={subType} value={subType}>
              {subType}
            </Option>
          ))}
        </Select>
      </Form.Item>

      {/* Description */}
      <Form.Item
        name="description"
        label="Description"
        rules={[{ required: true, message: "Please enter the description" }]}
      >
        <Input.TextArea placeholder="Enter description" />
      </Form.Item>

      {/* Price */}
      <Form.Item
  name="price"
  label="Purchase Price"
  style={{width:"12%"}}
  rules={[
    { required: true, message: "Please enter the price" },
    {
      pattern: /^\d+$/,
      message: "Only numeric values are allowed",
    },
  ]}
>
  <Input
    placeholder="Enter price"
    maxLength={10} // Optional length limit
    onKeyPress={(e) => {
      if (!/[0-9]/.test(e.key)) {
        e.preventDefault(); // Block non-numeric key
      }
    }}
    onPaste={(e) => {
      const pasted = e.clipboardData.getData("text");
      if (!/^\d+$/.test(pasted)) {
        e.preventDefault(); // Block paste if not numeric
      }
    }}
  />
</Form.Item>





      {/* Add-ons */}
      <Form.List name="addOns">
        {(fields, { add, remove }) => (
          <>
            <label>Add-ons</label>
            {fields.map(({ key, name, fieldKey, ...restField }) => (
              <Space key={key} style={{ display: "flex", marginBottom: 8 }} align="baseline">
                <Form.Item
                  {...restField}
                  name={[name, "name"]}
                  fieldKey={[fieldKey, "name"]}
                  rules={[{ required: true, message: "Missing add-on name" }]}
                >
                  <Input placeholder="Add-on name" />
                </Form.Item>
                <Form.Item
                  {...restField}
                  name={[name, "price"]}
                  fieldKey={[fieldKey, "price"]}
                  rules={[{ required: true, message: "Missing add-on price" }]}
                >
                  <InputNumber min={0} placeholder="Price" />
                </Form.Item>
                <MinusCircleOutlined onClick={() => remove(name)} />
              </Space>
            ))}
            <Button type="dashed" onClick={() => add()} icon={<PlusOutlined />} style={{ width: "60%" }}>
              Add Add-on
            </Button>
          </>
        )}
      </Form.List>

      {/* Image Upload */}
      <Form.Item
        name="img"
        label="Upload Image"
        valuePropName="fileList"
        rules={[{ required: true, message: "Please enter the price" }]}
        getValueFromEvent={(e) => (Array.isArray(e) ? e : e?.fileList)}
      >
        <Upload name="img" listType="picture" beforeUpload={() => false}>
          <Button icon={<UploadOutlined />}>Click to Upload</Button>
        </Upload>
      </Form.Item>

      <Form.Item>
        <Button type="primary" htmlType="submit">
          {isEditing ? "Update Menu Item" : "Add Menu Item"}
        </Button>
      </Form.Item>
    </Form>
  );
};

export default AddMenuItem;
