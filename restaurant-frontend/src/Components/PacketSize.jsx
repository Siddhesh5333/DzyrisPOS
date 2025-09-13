// src/components/PacketSizeModal.js
import React from "react";
import "./PacketSize.css";

const PacketSize = ({
  visible,
  onClose,
  onConfirm,
  packetSize,
  setPacketSize,
}) => {
  if (!visible) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h3>Select Packet Size</h3>

        <select
          value={packetSize}
          onChange={(e) => setPacketSize(e.target.value)}
          className="packet-dropdown"
        >
          <option value="1kg">1 kg</option>
          <option value="500gms">500 gms</option>
          <option value="250gms">250 gms</option>
        </select>

        <div className="modal-actions">
          <button className="filter-btn" onClick={onConfirm}>
            Confirm
          </button>
          <button className="filter-btn" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default PacketSize;
