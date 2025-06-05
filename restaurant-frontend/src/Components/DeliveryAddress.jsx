import React, { useEffect, useState } from "react";
import axios from "axios";
import "./DeliveryAddress.css";

const DeliveryAddress = ({ vendorId }) => {
  const [addresses, setAddresses] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [editingIndex, setEditingIndex] = useState(null);
  const [editedAddress, setEditedAddress] = useState("");

  const [showAddForm, setShowAddForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    name: "",
    address: "",
    phone: "",
  });

  useEffect(() => {
    const fetchVendor = async () => {
      try {
        const res = await axios.get(
          `https://dev.digitalexamregistration.com/api/getVendor/${vendorId}`
        );
        const vendor = res.data;

        const vendorAddresses = [
          {
            name: vendor.vendorName,
            address: vendor.vendorAddress || "No address available",
            phone: vendor.mobile || "9370322818",
          },
        ];

        setAddresses(vendorAddresses);
        setSelectedIndex(0);
      } catch (err) {
        console.error("Failed to fetch vendor:", err);
      }
    };

    if (vendorId) {
      fetchVendor();
    }
  }, [vendorId]);

  const handleEditClick = (index) => {
    setEditingIndex(index);
    setEditedAddress(addresses[index].address);
  };

  const handleSaveClick = () => {
    const updated = [...addresses];
    updated[editingIndex].address = editedAddress;
    setAddresses(updated);
    setEditingIndex(null);
  };

  const handleCancelClick = () => {
    setEditingIndex(null);
    setEditedAddress("");
  };

  const handleAddAddress = () => {
    if (!newAddress.name || !newAddress.address || !newAddress.phone) {
      alert("Please fill in all fields.");
      return;
    }

    setAddresses([...addresses, newAddress]);
    setNewAddress({ name: "", address: "", phone: "" });
    setShowAddForm(false);
  };

  return (
    <div className="delivery-container">
      <h3 className="delivery-title">Delivery addresses ({addresses.length})</h3>

      <div className="address-scroll-area">
        {addresses.map((item, index) => (
          <div
            className={`address-card ${selectedIndex === index ? "selected" : ""}`}
            key={index}
          >
            <input
              type="radio"
              name="address"
              checked={selectedIndex === index}
              onChange={() => setSelectedIndex(index)}
            />

            <div className="address-details">
              <p className="name">{item.name}</p>

              {editingIndex === index ? (
                <>
                  <textarea
                    value={editedAddress}
                    onChange={(e) => setEditedAddress(e.target.value)}
                    rows={3}
                    className="edit-textarea"
                  />
                  <div className="edit-actions">
                    <button onClick={handleSaveClick} className="edit-save">Save</button>
                    <button onClick={handleCancelClick} className="edit-cancel">Cancel</button>
                  </div>
                </>
              ) : (
                <>
                  <p>{item.address}</p>
                  <p>Phone number: {item.phone}</p>
                  <div className="address-actions">
                    <a href="#" onClick={(e) => { e.preventDefault(); handleEditClick(index); }}>Edit address</a>
                  </div>
                </>
              )}
            </div>
          </div>
        ))}

        {showAddForm && (
          <div className="add-form">
            <input
              type="text"
              placeholder="Name"
              value={newAddress.name}
              onChange={(e) => setNewAddress({ ...newAddress, name: e.target.value })}
            />
            <textarea
              placeholder="Address"
              value={newAddress.address}
              onChange={(e) => setNewAddress({ ...newAddress, address: e.target.value })}
              rows={3}
            />
            <input
              type="text"
              placeholder="Phone"
              value={newAddress.phone}
              onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
            />
            <div className="add-actions">
              <button onClick={handleAddAddress} className="edit-save">Add</button>
              <button onClick={() => setShowAddForm(false)} className="edit-cancel">Cancel</button>
            </div>
          </div>
        )}
      </div>

      {!showAddForm && (
        <div className="add-address">
          <a href="#" onClick={(e) => { e.preventDefault(); setShowAddForm(true); }}>
            Add a new delivery address
          </a>
        </div>
      )}

      <button className="deliver-button">Deliver to this address</button>
    </div>
  );
};

export default DeliveryAddress;
