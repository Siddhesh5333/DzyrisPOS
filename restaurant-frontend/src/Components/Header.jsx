import React, { useState, useEffect, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { CartContext } from "./CartContext";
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
  const navigate = useNavigate();

  useEffect(() => {
    const storedUserId = localStorage.getItem("userId");
    const storedVendorId = localStorage.getItem("vendorId");
    const role = localStorage.getItem("role");

    if (storedUserId) {
      setUserId(storedUserId);

      // Fetch user info from /getUsers API
      fetch("https://dev.digitalexamregistration.com/api/getUsers")
        .then((res) => res.json())
        .then((users) => {
          // ✅ Fix: Match storedUserId with _id from API response
          const user = users.find((u) => u._id === storedUserId);
          if (user) {
            setUsername(user.username); // ✅ Use `username` instead of `userName`
          } else {
            console.warn("User not found in /getUsers response");
          }
        })
        .catch((err) => console.error("Error fetching users:", err));
    }

    if (storedVendorId) {
      fetch(`https://your-backend-api.com/vendors/${storedVendorId}`)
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

  const toggleCartModal = () => {
    setCartModalOpen(!isCartModalOpen);
  };

  const toggleDropdown = () => {
    setIsDropdownOpen(!isDropdownOpen);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleOrdersClick = () => {
    navigate("/order-confirmation");
    setIsDropdownOpen(false);
  };

  const handleSaleOrdersClick = () => {
    navigate("/SaleOrder");
    setIsDropdownOpen(false);
  };

  const handleLogin = () => {
    navigate("/");
    setIsDropdownOpen(false);
  };

  const handleHome = () => {
    navigate("/home");
  };

  return (
    <header className="header flex justify-between items-center py-4">
      <div className="flex items-center space-x-4">
        <img src={logo} alt="Dzyris Frozen Foods" className="logo" onClick={handleHome} />
        <span className="vendor-greeting">
          {username && userId && !vendorName && `Hello, ${username}`}
          {!username && vendorName && `Hello from ${vendorName}!`}
          {!username && !vendorName && "Welcome!"}
        </span>
      </div>

      <div className="flex items-center space-x-4">
        <button className="btn login-btn" onClick={toggleDropdown}>
          <i className="fas fa-user"></i>
        </button>

        {isDropdownOpen && (
          <div ref={dropdownRef} className="dropdown-menu">
            <ul>
              <li>
                <i className="fas fa-user-circle"></i> Profile
              </li>
              <li onClick={handleSaleOrdersClick}>
                <i className="fas fa-tags"></i> Your Orders
              </li>
              <li onClick={handleLogin}>
                <i className="fas fa-sign-out-alt"></i> Logout
              </li>
            </ul>
          </div>
        )}

        <button className="btn" onClick={toggleCartModal}>
          <i className="fas fa-shopping-cart"></i> {cart?.length || 0}
        </button>
      </div>

      {isCartModalOpen && <CartModal closeModal={toggleCartModal} />}
    </header>
  );
};

export default Header;
