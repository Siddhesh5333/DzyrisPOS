import React, { useState, useEffect, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { CartContext } from "./CartContext";
import { baseURL } from "./api";
import CartModal from "./CartModal";
import logo from "../img/DFFOODS-removebg-preview.png";
import "./Header.css";

const Header = ({ priceType }) => {
  const { cart } = useContext(CartContext);
  const [isCartModalOpen, setCartModalOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [vendorName, setVendorName] = useState("");
  const [userRole, setUserRole] = useState("");
  const [username, setUsername] = useState("");
  const [userId, setUserId] = useState("");
  const dropdownRef = useRef(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);

  const navigate = useNavigate();

  useEffect(() => {
    const storedUserId = localStorage.getItem("userId");
    const storedVendorId = localStorage.getItem("vendorId");
    const role = localStorage.getItem("role");

    if (storedUserId) {
      setUserId(storedUserId);

      fetch(`${baseURL}/getUsers`)
        .then((res) => res.json())
        .then((users) => {
          const user = users.find((u) => u._id === storedUserId);
          if (user) {
            setUsername(user.username);
          }
        })
        .catch((err) => console.error("Error fetching users:", err));
    }

    if (storedVendorId) {
      fetch(`${baseURL}/vendors/${storedVendorId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.vendorName) {
            setVendorName(data.vendorName);
          }
        })
        .catch((err) => console.error("Error fetching vendor:", err));
    }

    if (role) setUserRole(role);
  }, []);

  const toggleCartModal = () => setCartModalOpen(!isCartModalOpen);
  const toggleDropdown = () => setIsDropdownOpen(!isDropdownOpen);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleOrdersClick = () => {
    navigate("/SaleOrder");
    setIsDropdownOpen(false);
  };

  const handleProfileClick = () => {
    const storedVendorId = localStorage.getItem("vendorId");
    if (storedVendorId) {
      navigate(`/vendor/${storedVendorId}`);
    }
    setIsDropdownOpen(false);
  };

  const handleRefundClick = () => {
    navigate("/refund-policy");
    setIsDropdownOpen(false);
  };

  const handleAboutClick = () => {
    navigate("/about");
    setIsDropdownOpen(false);
  };

  const handleTermsClick = () => {
    navigate("/terms-conditions");
    setIsDropdownOpen(false);
  };

  const handleSaleOrdersClick = () => {
    navigate("/SaleOrder");
    setIsDropdownOpen(false);
  };

  const handleLogin = () => {
    localStorage.clear();
    navigate("/");
    setIsDropdownOpen(false);
  };

  const handleHome = () => {
    navigate("/home");
  };

  return (
    <header className="header flex justify-between items-center py-4">
      {/* Left container: hamburger + logo side by side */}
      <div className="hamburger-logo-container">
        <button className="hamburger" onClick={toggleMobileMenu} aria-label="Toggle menu">
          <i className="fas fa-bars"></i>
        </button>
        <img
          src={logo}
          alt="Dzyris Frozen Foods"
          className="logo"
          onClick={handleHome}
          style={{ cursor: "pointer" }}
        />
      </div>

      {/* Center-right container: desktop nav buttons visible on wider screens */}
      

      {/* Right container: greeting + profile + cart */}
      <div className="flex items-center space-x-4">
        
<div className="desktop-nav-buttons">
  <span
          className="vendor-greeting"
          style={{
            display: "inline-block",
            padding: "5px 6px",
            borderRadius: "12px",
            background:
              "linear-gradient(90deg,rgb(204, 13, 210) 0%,rgb(140, 0, 23) 100%)",
            color: "#fff",
            fontWeight: "600",
            fontSize: "1rem",
            boxShadow: "0 4px 12px rgba(37, 117, 252, 0.6)",
            transition: "transform 0.3s ease",
            cursor: "default",
            userSelect: "none",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.05)")}
          onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
        >
          {userRole === "guest"
            ? "👋 Hi, Guest!"
            : username && userId && !vendorName
            ? `👤 Hello, ${username}`
            : !username && vendorName
            ? `🏢 Hello from ${vendorName}!`
            : "✨ Welcome!"}
        </span>
        <button className="btn" onClick={handleHome}>
          <i className="fas fa-home"></i> Home
        </button>
        <button className="btn" onClick={handleAboutClick}>
          <i className="fas fa-info-circle"></i> About
        </button>
        <button className="btn" onClick={handleRefundClick}>
          <i className="fas fa-undo-alt"></i> Return Policy
        </button>
        <button className="btn" onClick={handleTermsClick}>
          <i className="fas fa-file-contract"></i> Terms & Conditions
        </button>
        <button className="btn" onClick={handleOrdersClick}>
          <i className="fas fa-tags"></i> Orders
        </button>
        <button className="btn login-btn" onClick={toggleDropdown}>
          <i className="fas fa-user"></i> Profile
        </button>
        {isDropdownOpen && (
          <div ref={dropdownRef} className="dropdown-menu">
            <ul>
              {userRole !== "guest" && (
                <>
                  <li onClick={handleProfileClick}>
                    <i className="fas fa-user-circle"></i> {username}
                  </li>
                </>
              )}
              <li onClick={handleLogin}>
                <i className="fas fa-sign-out-alt"></i> Logout
              </li>
            </ul>
          </div>
        )}

        <button
          className="btn-rotate cart-btn"
          onClick={toggleCartModal}
          hidden={!cart?.length}
          aria-label="Open cart"
        >
          <i className="fas fa-shopping-cart"></i> {cart?.length || 0}
        </button>
        <button
          className="btn cart-btn"
          onClick={toggleCartModal}
          hidden={cart?.length}
          aria-label="Open cart"
        >
          <i className="fas fa-shopping-cart"></i> {cart?.length || 0}
        </button>
      </div>
        

        
      </div>

      {/* Mobile menu shown only on mobile */}
      {isMobileMenuOpen && (
        <div className="mobile-menu">
          <ul>
            <li onClick={handleHome}>
              <i className="fas fa-home"></i> Home
            </li>
            <li onClick={handleAboutClick}>
              <i className="fas fa-info-circle" ></i> About
            </li>
            <li onClick={handleRefundClick}>
              <i className="fas fa-undo-alt"></i> Return Policy
            </li>
            <li onClick={handleTermsClick}>
              <i className="fas fa-file-contract"></i> Terms & Conditions
            </li>
            <li onClick={handleOrdersClick}>
              <i className="fas fa-tags"></i> Orders
            </li>
            <li onClick={toggleDropdown}>
              <i className="fas fa-user"></i> Profile
            </li>
          </ul>
        </div>
      )}

      {isCartModalOpen && <CartModal closeModal={toggleCartModal} />}
    </header>
  );
};

export default Header;

