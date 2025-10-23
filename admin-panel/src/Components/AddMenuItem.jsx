import React, { useEffect, useState } from "react";
import {
  Form,
  Input,
  InputNumber,
  Select,
  Upload,
  Button,
  Space,
  message,
  Radio,
  Switch,
  Row,
  Col,
} from "antd";
import {
  UploadOutlined,
  PlusOutlined,
  MinusCircleOutlined,
} from "@ant-design/icons";
import axios from "./Services/Api";
import {baseURL} from "./api"

const { Option } = Select;

const AddMenuItem = ({ menuItemData, onUpdateSuccess }) => {
  const [form] = Form.useForm();
  const [restaurants, setRestaurants] = useState([]);
  const [mainTypes] = useState(["Veg", "Non-Veg"]);
  const [subTypes] = useState([
    "Patties",
    "Nuggets",
    "Zinger",
    "Fries",
    "Seekh-Kebab",
    "Others",
  ]);
  const isEditing = !!menuItemData;

  const role = localStorage.getItem("role");
  const vendorId = localStorage.getItem("vendorId")?.trim();

  useEffect(() => {
    const fetchRestaurants = async () => {
      try {
        const response = await axios.get("/getRestaurants");
        let filteredRestaurants = response.data || [];

        if (role === "admin") {
          filteredRestaurants = filteredRestaurants.filter((r) => r.default);
        } else if (vendorId) {
          filteredRestaurants = filteredRestaurants.filter(
            (r) => r.vendorId?.trim() === vendorId
          );
        }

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
                url: `${baseURL}${menuItemData.imgPath}`,
              },
            ]
          : [],
        addOns: menuItemData.addOns || [],
        active: menuItemData.active ?? true,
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
      formData.append("active", values.active);
      formData.append("restricted", values.restricted); // ✅ send restricted flag
      formData.append("new", values.new); 
      // formData.append("new", values.new);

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

      <Form.Item
        name="name"
        label="Menu Item Name"
        rules={[{ required: true, message: "Please enter the menu item name" }]}
      >
        <Input placeholder="Enter menu item name" />
      </Form.Item>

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

      <Form.Item
        name="description"
        label="Description"
        rules={[{ required: true, message: "Please enter the description" }]}
      >
        <Input.TextArea placeholder="Enter description" />
      </Form.Item>

      <Form.Item shouldUpdate={(prev, curr) => prev.restricted !== curr.restricted}>
  {({ getFieldValue, setFieldsValue }) => {
    const restricted = getFieldValue("restricted");

    // Force all prices to 0 if restricted is selected
    if (restricted) {
      setFieldsValue({ price: 0, price500gm: 0, price250gm: 0 });
    }

    return (
      <Row gutter={16}>
        <Col span={8}>
          <Form.Item
            name="price"
            label="Price (1 Kg)"
            rules={[
              { required: true, message: "Please enter 1 Kg price" },
              { type: "number", min: 0, message: "Price must be a non-negative number" },
            ]}
          >
            <InputNumber
              style={{ width: "100%" }}
              placeholder="Enter 1 Kg price"
              disabled={restricted}
            />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item
            name="price500gm"
            label="Price (500 gm)"
            rules={[
              { required: true, message: "Please enter 500 gm price" },
              { type: "number", min: 0, message: "Price must be a non-negative number" },
            ]}
          >
            <InputNumber
              style={{ width: "100%" }}
              placeholder="Enter 500 gm price"
              disabled={restricted}
            />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item
            name="price250gm"
            label="Price (250 gm)"
            rules={[
              { required: true, message: "Please enter 250 gm price" },
              { type: "number", min: 0, message: "Price must be a non-negative number" },
            ]}
          >
            <InputNumber
              style={{ width: "100%" }}
              placeholder="Enter 250 gm price"
              disabled={restricted}
            />
          </Form.Item>
        </Col>
      </Row>
    );
  }}
</Form.Item>


<Row gutter={16}>
  <Col>
    <Form.Item name="active" label="Active Status" valuePropName="checked">
      <Switch checkedChildren="Active" unCheckedChildren="Inactive" />
    </Form.Item>
  </Col>
  <Col>
    <Form.Item name="restricted" label="Restricted Item" valuePropName="checked">
      <Switch checkedChildren="Yes" unCheckedChildren="No" />
    </Form.Item>
  </Col>
  <Col>
    <Form.Item name="new" label="New Arrival" valuePropName="checked">
      <Switch checkedChildren="Yes" unCheckedChildren="No" />
    </Form.Item>
  </Col>
</Row>
      
      

      <Form.List name="addOns">
        {(fields, { add, remove }) => (
          <>
            <label>Add-ons</label>
            {fields.map(({ key, name, fieldKey, ...restField }) => (
              <Space key={key} style={{ display: "flex", marginBottom: 8 }} align="baseline">
                <Form.Item
                  {...restField}
                  name={[name, "name"]}
                  rules={[{ required: true, message: "Missing add-on name" }]}
                >
                  <Input placeholder="Add-on name" />
                </Form.Item>
                <Form.Item
                  {...restField}
                  name={[name, "price"]}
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

      <Form.Item
        name="img"
        label="Upload Image"
        valuePropName="fileList"
        rules={[{ required: true, message: "Please upload an image" }]}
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
