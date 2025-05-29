import React, { useState, useEffect, useContext, useRef } from "react";
import { useNavigate , Link} from "react-router-dom";
import { CartContext } from "./CartContext";
import {baseURL} from "./api";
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
      fetch(`${baseURL}/getUsers`)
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

const handleProfileClick = () => {
  const storedVendorId = localStorage.getItem("vendorId");
  if (storedVendorId) {
    navigate(`/vendor/${storedVendorId}`);
  } else {
    console.warn("No vendorId found in localStorage");
  }
  setIsDropdownOpen(false);
};


const handleRefundClick = () => {
    navigate("/refund-policy");
    setIsDropdownOpen(false);
  };
  const handleSaleOrdersClick = () => {
    navigate("/SaleOrder");
    setIsDropdownOpen(false);
  };

  const handleLogin = () => {
  localStorage.clear();  // ✅ Clears all stored data
  navigate("/");         // Redirects to login/home
  setIsDropdownOpen(false);
};


  const handleHome = () => {
    navigate("/home");
  };

  return (
    <header className="header flex justify-between items-center py-4">
      <div className="flex items-center space-x-4">
        <img src={logo} alt="Dzyris Frozen Foods" className="logo" onClick={handleHome} />
        


      </div>

      <div className="flex items-center space-x-4">
        <span
  className="vendor-greeting"
  style={{
    display: "inline-block",
    padding: "5px 6px",
    borderRadius: "12px",
    background: "linear-gradient(90deg,rgb(204, 13, 210) 0%,rgb(140, 0, 23) 100%)",
    color: "#fff",
    fontWeight: "600",
    fontSize: "1rem",
    boxShadow: "0 4px 12px rgba(37, 117, 252, 0.6)",
    transition: "transform 0.3s ease",
    cursor: "default",
    userSelect: "none",
  }}
  onMouseEnter={e => (e.currentTarget.style.transform = "scale(1.05)")}
  onMouseLeave={e => (e.currentTarget.style.transform = "scale(1)")}
>
  {userRole === "guest"
    ? "👋 Hi, Guest!"
    : username && userId && !vendorName
    ? `👤 Hello, ${username}`
    : !username && vendorName
    ? `🏢 Hello from ${vendorName}!`
    : "✨ Welcome!"}
</span>

        <button className="btn home-btn" onClick={() => window.location.href = '/home'}>
  <i className="fas fa-home"></i> Home
</button>
<button className="btn about-btn">
  <i className="fas fa-info-circle"></i> About
</button>
<button className="btn return-policy-btn" onClick={handleRefundClick}>
  <i className="fas fa-undo-alt"></i> Return Policy
</button>
 <button className="btn orders-btn">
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
    <i className="fas fa-user-circle" ></i> {username}
</li>
          <li onClick={handleSaleOrdersClick}>
            <i className="fas fa-tags"></i> Your Orders
          </li>
        </>
      )}
      <li onClick={handleLogin}>
        <i className="fas fa-sign-out-alt"></i> Logout
      </li>
    </ul>
  </div>
)}


        <button className="btn-rotate" onClick={toggleCartModal} hidden={!cart?.length}>
          <i className="fas fa-shopping-cart"></i> {cart?.length || 0}
        </button>
        <button className="btn" onClick={toggleCartModal} hidden={cart?.length}>
          <i className="fas fa-shopping-cart"></i> {cart?.length || 0}
        </button>
      </div>

      {isCartModalOpen && <CartModal closeModal={toggleCartModal} />}
    </header>
  );
};

export default Header;
