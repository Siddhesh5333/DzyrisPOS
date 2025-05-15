import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Header from "./Header";
import Categories from "./Categories";
import Restaurants from "./Restaurants";

const Home = () => {
  const location = useLocation();
  const [priceType, setPriceType] = useState("sale");

  // ✅ One-time reload using URL param
  useEffect(() => {
    if (!window.location.href.includes("reloaded=true")) {
      const url = new URL(window.location.href);
      url.searchParams.set("reloaded", "true");
      window.location.replace(url.toString());
    }
  }, []);

  useEffect(() => {
    const role = localStorage.getItem("role");
    const queryParams = new URLSearchParams(location.search);
    const urlPriceType = queryParams.get("priceType");

    let resolvedPriceType = "sale";

    if (role === "vendorSale") {
      resolvedPriceType = "sale";
    } else if (role === "vendor") {
      resolvedPriceType = "purchase";
    } else if (urlPriceType) {
      resolvedPriceType = urlPriceType;
    } else {
      resolvedPriceType = localStorage.getItem("priceType") || "sale";
    }

    setPriceType(resolvedPriceType);
    localStorage.setItem("priceType", resolvedPriceType);
  }, [location.search]);

  useEffect(() => {
    console.log("Current priceType:", priceType);
  }, [priceType]);

  return (
    <div className="app">
      <Header />
      <main className="container mx-auto p-4">
        <Restaurants priceType={priceType} />
      </main>
    </div>
  );
};

export default Home;
