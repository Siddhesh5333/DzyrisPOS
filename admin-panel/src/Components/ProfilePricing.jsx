import React, { useEffect, useState } from "react";
import { Modal, Table, InputNumber, message } from "antd";
import axios from "./Services/Api";

/* ────────────────────────────────────────── helper */
const allowOnlyNumbers = (e) => {
  if (!/[0-9.]/.test(e.key)) e.preventDefault();
};

const ProfilePricing = ({ open, onClose, restaurantId, menuItems = [] }) => {
  const [prices, setPrices] = useState({});   // { itemId: { p1,p2,p3 } }
  const [loading, setLoading] = useState(false);

  /* ────────────────────────────────────────── load data on open */
  useEffect(() => {
    const loadPrices = async () => {
      if (!open || !restaurantId) return;      // modal closed → nothing to do
      setLoading(true);

      try {
        /* 1️⃣ fetch saved profile prices */
        const { data } = await axios.get("/getProfilePrices", {
          params: { restaurantId },
        }); // ← expected: [{ itemId, profile1, profile2, profile3 }, ... ]

        const fromDb = {};
        data.forEach((p) => {
          fromDb[p.itemId] = {
            p1: p.profile1 ?? "",
            p2: p.profile2 ?? "",
            p3: p.profile3 ?? "",
          };
        });

        /* 2️⃣ merge with current menu: ensure every menu item has an entry */
        const merged = {};
        menuItems.forEach((m) => {
          merged[m._id] = fromDb[m._id] || { p1: "", p2: "", p3: "" };
        });

        setPrices(merged);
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
    setPrices((prev) => ({ ...prev, [id]: { ...prev[id], [key]: value } }));

  const save = async () => {
    try {
      const payload = Object.entries(prices).map(([itemId, p]) => ({
        itemId,
        profile1: p.p1,
        profile2: p.p2,
        profile3: p.p3,
      }));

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
      width={900}
      destroyOnClose
      confirmLoading={loading}
    >
      <Table
        dataSource={menuItems.map((m, i) => ({ ...m, key: i }))}
        pagination={false}
        size="small"
        columns={[
          { title: "Item", dataIndex: "name", width: 200 },
          ...["p1", "p2", "p3"].map((key, idx) => ({
            title: `Profile ${idx + 1}`,
            render: (_, rec) => (
              <InputNumber
                min={0}
                precision={2}
                step={0.01}
                style={{ width: "100%" }}
                onKeyPress={allowOnlyNumbers}
                value={prices[rec._id]?.[key]}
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
