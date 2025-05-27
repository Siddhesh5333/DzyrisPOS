import React, { useEffect, useState } from "react";
import axios from "axios";
import { useParams } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import "./Profile.css"; // Import the CSS file

const Profile = () => {
  const { id } = useParams();
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVendor = async () => {
      try {
        const response = await axios.get(
          `https://dev.digitalexamregistration.com/api/getVendor/${id}`
        );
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

  if (loading) {
    return <div className="loading">Loading Vendor Profile...</div>;
  }

  if (!vendor) {
    return <div className="not-found">❌ Vendor not found.</div>;
  }

  return (
    <div>
    <Header/>
    <div className="profile-container">
      <div className="profile-card">
        {/* Left Section */}
        <div className="profile-left">
          <div className="profile-image"></div>
          <h2>{vendor.vendorName}</h2>
          <p className="vendor-id">Vendor ID: {vendor.vendorId}</p>
          <a href="#" className="edit-link">Edit Profile</a>
        </div>

        {/* Right Section */}
        <div className="profile-right">
          <div className="section">
            <h3>Contact Details</h3>
            <div className="info-grid">
              <div>
                <p className="label">Mobile no.</p>
                <p>{vendor.contactDetails}</p>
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
              <div>
                <p className="label">State Code</p>
                <p>{vendor.stateCode}</p>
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
    <Footer/>
    </div>
  );
};

export default Profile;
