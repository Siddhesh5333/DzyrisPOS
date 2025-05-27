import React, { useEffect } from "react";
import axios from "axios";
import jsPDF from "jspdf";
import "jspdf-autotable";
import moment from "moment";
import { toWords } from "number-to-words";
import api from "../Components/Services/Api"

export const generateInvoicePDF = async (order, vendorList = []) => {
  const { orderNumber, cart = [], subtotal = 0, taxes = 0, total = 0, date } = order;
  const cartVendorId = cart?.[0]?.vendorId;
  let vendor = {};
  // const vendor = vendorList.find(v => v._id === cartVendorId) || {};
  const { data } = await api.get(`/getVendor/${cartVendorId}`)
  vendor = data;

  const {
    vendorName = "N/A",
    vendorAddress = "N/A",
    gstIn = "N/A",
    contactDetails = "N/A",
    state = "N/A",
    stateCode = "N/A"
  } = vendor;

  const doc = new jsPDF();
  const invoiceDate = moment(date).format("DD-MM-YYYY");

  // Company Header
  doc.setFontSize(16).setFont("helvetica", "bold");
  doc.text("DZYRIS FROZEN FOODS PVT. LTD.", 14, 15);
  doc.setFontSize(10).setFont("helvetica", "normal");
  doc.text("SHOP NO.8, ARIHANT INDUSTRIAL ESTATE,", 14, 22);
  doc.text("KAMAN BHIWANDI ROAD, MORI GAON", 14, 27);
  doc.text("GSTIN: 27AAJCD8219Q1ZW | State Code: 27", 14, 32);
  doc.text("CIN: U15549MH2023PTC397586", 14, 37);
  doc.text("Contact: 9930973001 | Email: accounts@dzyris.in", 14, 42);
  doc.line(14, 45, 200, 45);

  // Invoice Info
  doc.setFont("helvetica", "bold").text("Purchase Order No.:", 14, 52);
  doc.setFont("helvetica", "normal").text(orderNumber || "N/A", 50, 52);
  doc.setFont("helvetica", "bold").text("Dated:", 120, 52);
  doc.setFont("helvetica", "normal").text(invoiceDate, 132, 52);

  // Bill To (Vendor)
  doc.setFont("helvetica", "bold").text("Bill To:", 14, 60);
  doc.setFont("helvetica", "normal").text(vendorName, 14, 65);
  doc.text(vendorAddress, 14, 70);
  doc.text(`State: ${state} | State Code: ${stateCode}`, 14, 75);
  doc.text(`GSTIN: ${gstIn}`, 14, 80);
  doc.text(`Contact: ${contactDetails}`, 14, 85);

  const tableColumn = ["S.No", "Description", "Qty", "Unit", "Rate", "Amount"];
  const tableRows = cart.map((item, index) => {
    const name = item.name || "";
    const qty = Number(item.quantity) || 0;
    const price = Number(item.price) || 0;
    const amount = qty * price;
    return [
      index + 1,
      name,
      qty.toFixed(2),
      "Kg",
      `Rs ${price.toFixed(2)}`,
      `Rs ${amount.toFixed(2)}`
    ];
  });

  doc.autoTable({
    startY: 95,
    head: [tableColumn],
    body: tableRows,
    styles: { fontSize: 10, cellPadding: 3 },
    headStyles: { fillColor: [41, 128, 185], textColor: 255, halign: 'center' },
    columnStyles: {
      0: { halign: 'center' },
      1: {},
      2: { halign: 'center' },
      3: { halign: 'center' },
      4: { halign: 'center' },
      5: { halign: 'center' }
    }
  });

  const finalY = doc.lastAutoTable.finalY + 10;

  doc.setFont("helvetica", "bold");
  doc.text("Subtotal:", 150, finalY);
  doc.text(`Rs ${subtotal.toFixed(2)}`, 190, finalY, { align: "right" });

  doc.text("Taxes (12%):", 150, finalY + 7);
  doc.text(`Rs ${taxes.toFixed(2)}`, 190, finalY + 7, { align: "right" });

  doc.setFontSize(12).text("Total:", 150, finalY + 15);
  doc.text(`Rs ${total.toFixed(2)}`, 190, finalY + 15, { align: "right" });

  doc.setFont("helvetica", "normal").setFontSize(10);
  doc.text(
    `Amount in words: Rupees ${toWords(Math.round(total)).replace(/^\w/, c => c.toUpperCase())} only.`,
    14,
    finalY + 25
  );

  doc.setFont("helvetica", "italic").setFontSize(9);
  doc.text("Declaration:", 14, finalY + 35);
  doc.text(
    "We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.",
    14,
    finalY + 40,
    { maxWidth: 180 }
  );
  doc.text("Interest would be charged on overdue amounts.", 14, finalY + 45);

  doc.setFont("helvetica", "bold").setFontSize(10).text("Bank Details:", 14, finalY + 55);
  doc.setFont("helvetica", "normal").setFontSize(9);
  doc.text("A/C Name: DZYRIS FROZEN FOODS PVT.LTD.", 14, finalY + 60);
  doc.text("A/C No: 19510210005415", 14, finalY + 65);
  doc.text("IFSC: UCBA0001951", 14, finalY + 70);
  doc.text("Branch: NALASOPARA", 14, finalY + 75);

  doc.text("This is a computer generated copy.", 14, finalY + 90);

  doc.save(`${orderNumber}.pdf`);
};

// Fetch vendor list
const fetchVendorList = async () => {
  try {
    const { data } = await axios.get("https://dev.digitalexamregistration.com/api/getVendor");
    return data || [];
  } catch (error) {
    console.error("Failed to fetch vendor list:", error);
    return [];
  }
};

// Fetch orders and generate PDFs
export const fetchAndGenerateInvoices = async () => {
  try {
    const { data: orders } = await axios.get("/getAllOrders");

    if (!orders || orders.length === 0) {
      alert("No orders found.");
      return;
    }

    const vendorList = await fetchVendorList();

    orders.forEach(order => {
      generateInvoicePDF(order, vendorList);
    });
  } catch (error) {
    console.error("Error fetching orders or generating PDFs:", error);
    alert("Failed to generate invoices.");
  }
};

// React Component with Button
const InvoiceGenerator = () => {
  return (
    <div>
      <button onClick={fetchAndGenerateInvoices}>Download All Invoices</button>
    </div>
  );
};

export default InvoiceGenerator;
