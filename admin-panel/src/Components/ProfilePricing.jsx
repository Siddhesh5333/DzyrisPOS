import React, { useEffect, useState } from "react";
import { Modal, Table, InputNumber, message, Select } from "antd";
import axios from "./Services/Api";

const { Option } = Select;

const allowOnlyNumbers = (e) => {
  if (!/[0-9.]/.test(e.key)) e.preventDefault();
};

const UNITS = ["1kg", "500gm", "250gm"];

const ProfilePricing = ({ open, onClose, restaurantId, menuItems = [] }) => {
  const [prices, setPrices] = useState({}); // { itemId: { unit: {p1,p2,p3} } }
  const [loading, setLoading] = useState(false);
  const [selectedUnit, setSelectedUnit] = useState("1kg");

  /* ────────────────────────────────────────── load data on open */
    useEffect(() => {
  const loadPrices = async () => {
    if (!open || !restaurantId) return;
    setLoading(true);

    try {
      const { data } = await axios.get("/getProfilePrices", {
        params: { restaurantId },
      });
      // API response: [{ itemId, profile1, profile2, profile3 }]
      const fromDb = {};
      data.forEach((p) => {
        if (!fromDb[p.itemId]) fromDb[p.itemId] = {};
        // treat existing API prices as 1kg
        fromDb[p.itemId]["1kg"] = {
          p1: p.profile1 ?? "",
          p2: p.profile2 ?? "",
          p3: p.profile3 ?? "",
        };
      });

      // ensure every menu item has entries for all units
      const merged = {};
      menuItems.forEach((m) => {
        merged[m._id] = {};
        UNITS.forEach((u) => {
          merged[m._id][u] = fromDb[m._id]?.[u] || { p1: "", p2: "", p3: "" };
        });
      });

      setPrices(merged);
      setSelectedUnit("1kg");
    } catch (err) {
      console.error(err);
      message.error("Failed to load profile prices.");
      setPrices({});
    } finally {
      setLoading(false);
    }
  };

  loadPrices();
}, [open, restaurantId, menuItems]);


  /* ────────────────────────────────────────── helpers */
  const update = (id, key, value) =>
    setPrices((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        [selectedUnit]: { ...prev[id][selectedUnit], [key]: value },
      },
    }));

  const save = async () => {
    try {
      // flatten structure into array for backend
      const payload = [];
      Object.entries(prices).forEach(([itemId, units]) => {
        Object.entries(units).forEach(([unit, p]) => {
          payload.push({
            itemId,
            unit,
            profile1: p.p1,
            profile2: p.p2,
            profile3: p.p3,
          });
        });
      });

      await axios.post("/saveProfilePrices", { restaurantId, prices: payload });
      message.success("Profile prices saved!");
      onClose();
    } catch (err) {
      console.error(err);
      message.error("Failed to save profile prices.");
    }
  };

  /* ────────────────────────────────────────── render */
  return (
    <Modal
      title="Profile Pricing"
      open={open}
      onCancel={onClose}
      onOk={save}
      okText="Save"
      width={950}
      destroyOnClose
      confirmLoading={loading}
    >
      {/* Dropdown at the top level */}
      <div style={{ marginBottom: 16 }}>
        <span style={{ marginRight: 8 }}>Select Unit:</span>
        <Select
          value={selectedUnit}
          onChange={setSelectedUnit}
          style={{ width: 150 }}
        >
          {UNITS.map((u) => (
            <Option key={u} value={u}>
              {u}
            </Option>
          ))}
        </Select>
      </div>

      <Table
        dataSource={menuItems.map((m, i) => ({ ...m, key: i }))}
        pagination={false}
        size="small"
        columns={[
          { title: "Item", dataIndex: "name", width: 200 },
          ...["p1", "p2", "p3"].map((key, idx) => ({
            title: `Profile ${idx + 1}`,
            render: (_, rec) => (
              <InputNumber
                min={0}
                precision={2}
                step={0.01}
                style={{ width: "100%" }}
                onKeyPress={allowOnlyNumbers}
                value={prices[rec._id]?.[selectedUnit]?.[key]}
                onChange={(v) => update(rec._id, key, v)}
              />
            ),
          })),
        ]}
      />
    </Modal>
  );
};

export default ProfilePricing;
