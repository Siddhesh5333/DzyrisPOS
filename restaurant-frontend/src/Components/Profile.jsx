import React, { useEffect, useState } from "react";
import axios from "axios";
import { useParams } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import "./Profile.css";
import api from './api';
import { Modal, Button, Form, Input } from "antd";

const Profile = () => {
  const { id } = useParams();
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    const fetchVendor = async () => {
      try {
        const response = await api.get(`/getVendor/${id}`);
        const vendorData = response.data.vendor || response.data;
        setVendor(vendorData);
      } catch (error) {
        console.error("Error fetching vendor:", error);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchVendor();
    else setLoading(false);
  }, [id]);

  const showModal = () => {
    form.setFieldsValue(vendor); // Pre-fill form with current vendor data
    setIsModalOpen(true);
  };

  const handleCancel = () => {
    setIsModalOpen(false);
  };

  const handleUpdate = async (values) => {
    try {
      const response = await api.put(`/editVendor/${vendor.vendorId}`, {
        ...vendor,
        ...values,
      });
      setVendor({ ...vendor, ...values });
      setIsModalOpen(false);
    } catch (error) {
      console.error("Error updating vendor:", error);
    }
  };

  if (loading) return <div className="loading">Loading Vendor Profile...</div>;
  if (!vendor) return <div className="not-found">❌ Vendor not found.</div>;

  return (
    <div>
      <Header />
      <div className="profile-container">
        <div className="profile-card">
          {/* Left Section */}
          <div className="profile-left">
            <div className="profile-image">
              {vendor.vendorName?.charAt(0).toUpperCase()}
            </div>
            <h2>{vendor.vendorName}</h2>
            <p className="vendor-id">Vendor ID: {vendor.vendorId}</p>
            <Button
  type="default"
  ghost
  onClick={showModal}
  style={{
    borderColor: "#fff",
    color: "#fff",
    backgroundColor: "transparent",
    fontWeight: "bold",
  }}
>
  Edit Profile
</Button>


          </div>

          {/* Right Section */}
          <div className="profile-right">
            <div className="section">
              <h3>Contact Details</h3>
              <div className="info-grid">
                <div>
                  <p className="label">Mobile no.</p>
                  <p>{vendor.mobile}</p>
                </div>
                <div>
                  <p className="label">Email</p>
                  <p>{vendor.email}</p>
                </div>
              </div>
            </div>

            <div className="section">
              <h3>Location Details</h3>
              <div className="info-grid">
                <div>
                  <p className="label">Address</p>
                  <p>{vendor.vendorAddress}</p>
                </div>
                <div>
                  <p className="label">State</p>
                  <p>{vendor.state}</p>
                </div>
              </div>
            </div>

            <div className="section">
              <h3>Business Details</h3>
              <div className="social-links">
                <div>
                  <p className="label">GSTIN</p>
                  <p>{vendor.gstIn}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Modal
        title="Edit Vendor Profile"
        open={isModalOpen}
        onCancel={handleCancel}
        onOk={() => form.submit()}
        okText="Update"
      >
        <Form form={form} layout="vertical" onFinish={handleUpdate}>
          <Form.Item name="vendorName" label="Vendor Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="mobile" label="Mobile Number" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="vendorAddress" label="Address">
            <Input />
          </Form.Item>
          <Form.Item name="state" label="State">
            <Input />
          </Form.Item>
          <Form.Item name="gstIn" label="GSTIN">
            <Input />
          </Form.Item>
        </Form>
      </Modal>

      <Footer />
    </div>
  );
};

export default Profile;
