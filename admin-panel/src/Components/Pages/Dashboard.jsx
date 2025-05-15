import React, { useState, useEffect } from 'react';
import { Layout, Menu } from 'antd';
import AddUser  from '../AddUserForm';
import UsersTable from '../UserTable';
import AddRestaurantForm from '../AddRestaurant';
import RestaurantTable from '../RestaurantTable';
import MenuManagement from '../AddMenuItem';
import ViewMenu from '../ViewMenu';
import VendorManagement from '../VendorManagement';
import VendorTable from '../VendorTable';
import VendorProductPricing from '../VendorProductPricing';
import OrderManagement from '../OrderManagement';
import VendorSelection from '../VendorSelection';
import PurchaseOrder from '../PurchaseOrder';
import InventoryManagement from '../InventoryManagement';
import ReportPage from '../ReportPage';
import Production from '../Production';
import Customer from '../CustomerPricing';
import VendorInventory from '../VendorInventory';
import logo from './img/Logo.png'

const { Header, Content, Sider } = Layout;

const Dashboard = () => {
  const [selectedMenu, setSelectedMenu] = useState(() => {
    const storedMenu = localStorage.getItem('selectedMenu');
    return storedMenu ? storedMenu : '1';
  });

  const [userRole, setUserRole] = useState(''); // Corrected line

  useEffect(() => {
    const role = localStorage.getItem('role'); // Retrieve user role from local storage
    setUserRole(role);
    localStorage.setItem('selectedMenu', selectedMenu);
  }, [selectedMenu]);

  const renderContent = () => {

    if (selectedMenu === '1' && userRole === 'admin') {
      return (
        <>
          <h2>Distributor Management</h2>
          <VendorManagement />
          <VendorTable />
        </>
      );
    }
    if (selectedMenu === '2' && userRole === 'admin') {
      return (
        <>
          <h2>User Management</h2>
          <AddUser  />
          <UsersTable />
        </>
      );
    }
    if (selectedMenu === '3') {
      return (
        <>
          <h2>Brand Management</h2>
          <AddRestaurantForm />
          <RestaurantTable />
        </>
      );
    }
    if (selectedMenu === '4') {
      return (
        <>
          <h2>Menu Management</h2>
          <MenuManagement />
        </>
      );
    }
    if (selectedMenu === '5') {
      return <ViewMenu />;
    }
    
    if (selectedMenu === '6') {
      return <Customer />;
    }
    if (selectedMenu === '7') {
      return (
        <>
          <h2>Product Selling Pricing</h2>
          <VendorProductPricing />
        </>
      );
    }
    if (selectedMenu === '8' && userRole === 'admin') {
      return (
        <>
          <h2>Order Management</h2>
          <OrderManagement />
        </>
      );
    }
    if (selectedMenu === '9' && userRole === 'admin') {
      return (
        <>
          <h2>Vendor Selection</h2>
          <VendorSelection/>
        </>
      );
    }

    if (selectedMenu === '10' && userRole === 'admin') {
      return (
        <>
          <h2>Purchase Order</h2>
          <PurchaseOrder/>
        </>
      );
    }
    if (selectedMenu === '11') {
      return (
        <>
          <h2>Inventory Management</h2>
          <InventoryManagement/>
        </>
      );
    }
    if (selectedMenu === '12') {
      return (
        <>
          <h2>Report</h2>
          <ReportPage/>
        </>
      );
    }
    if (selectedMenu === '13') {
      return (
        <>
          <h2>Todays Production</h2>
          <Production/>
          
        </>
      );
    }

    if (selectedMenu === '9') {
      return <VendorInventory />;
    }
  };

  return (
    <Layout>
      <Header
  style={{
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    color: '#fff',
    backgroundColor: '#001529',
    padding: '0 20px',
  }}
>
  {/* Left: Logo */}
  <div style={{ flex: 1 }}>
    <img src={logo} alt="DzyRis Logo" style={{ height: '80px', marginTop:'7%' }} />
  </div>

  {/* Center: Admin Panel title */}
  <div style={{ flex: 1, textAlign: 'center', fontSize: '18px', fontWeight: 'bold', color: '#fff' }}>
    Admin Panel
  </div>

  {/* Right: Logout button */}
  <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}>
    <button
      onClick={() => {
        localStorage.clear();
        window.location.href = '/login';
      }}
      style={{
        backgroundColor: '#f5222d',
        color: '#fff',
        border: 'none',
        padding: '6px 12px',
        borderRadius: '4px',
        cursor: 'pointer',
      }}
    >
      Logout
    </button>
  </div>
</Header>


      <Layout>
        <Sider>
          <Menu
            mode="inline"
            selectedKeys={[selectedMenu]}
            onClick={({ key }) => setSelectedMenu(key)}
          >
            {userRole === 'admin' && <Menu.Item key="1">Distributor Management</Menu.Item>}
            {userRole === 'admin' && <Menu.Item key="2">User  Management</Menu.Item>}
            <Menu.Item key="3">Brand Management</Menu.Item>
            <Menu.Item key="4">Add Menu</Menu.Item>
            <Menu.Item key="5">Menu Management</Menu.Item>
           
           {userRole === 'vendor' && <Menu.Item key="6">Customer Pricing</Menu.Item>} 
            <Menu.Item key="7">Product Selling Pricing</Menu.Item>
           {userRole === 'admin' && <Menu.Item key="8">Order Management</Menu.Item>}
           {userRole === 'vendor' && <Menu.Item key="9">Vendor Inventory</Menu.Item>} 
            {/* {userRole ==='admin' && <Menu.Item key="9">Vendor Selection</Menu.Item>} */}
            {/* {userRole ==='admin' && <Menu.Item key="10">Purchase Order Management</Menu.Item>} */}
           {userRole === 'admin' &&  <Menu.Item key="11">Inventory Management</Menu.Item> }
            {/* <Menu.Item key="12">Report</Menu.Item> */}
           {userRole ==='admin'&& <Menu.Item key="13">Todays Production</Menu.Item>}
           
          </Menu>
        </Sider>
        <Content style={{ padding: '20px' }}>{renderContent()}</Content>
      </Layout>
    </Layout>
  );
};

export default Dashboard;