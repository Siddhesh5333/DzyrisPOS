import jsPDF from "jspdf";
import "jspdf-autotable";
import moment from "moment";
import { toWords } from "number-to-words";
import api from "../Components/Services/Api";

const round2 = (num) => Math.round((num + Number.EPSILON) * 100) / 100;

export const generateInvoicePDF = async (order) => {
  const {
    orderNumber,
    cart = [],
    date,
    additionalCharges: orderCharges = [],
    taxes = [],
  } = order;

  // Vendor Details
  const cartVendorId = cart?.[0]?.vendorId;
  let vendor = {};
  try {
    const { data } = await api.get(`/getVendor/${cartVendorId}`);
    vendor = data || {};
  } catch (err) {
    console.error("Vendor fetch error:", err);
  }

  const {
    vendorName = "N/A",
    vendorAddress = "N/A",
    gstIn = "N/A",
    contactDetails = "N/A",
    state = "N/A",
    stateCode = "N/A",
  } = vendor;

  const doc = new jsPDF();
  const invoiceDate = moment(date).format("DD-MM-YYYY");

  /* ---------------- HEADER ---------------- */
  doc.setFontSize(16).setFont("helvetica", "bold");
  doc.text("DZYRIS FROZEN FOODS PVT. LTD.", 14, 15);
  doc.setFontSize(10).setFont("helvetica", "normal");
  doc.text("SHOP NO.8, ARIHANT INDUSTRIAL ESTATE,", 14, 22);
  doc.text("KAMAN BHIWANDI ROAD, MORI GAON", 14, 27);
  doc.text("GSTIN: 27AAJCD8219Q1ZW | State Code: 27", 14, 32);
  doc.text("CIN: U15549MH2023PTC397586", 14, 37);
  doc.text("Contact: 9930973001 | Email: accounts@dzyris.in", 14, 42);
  doc.rect(13, 10, 185, 35); // HEADER BORDER

  /* ---------------- INVOICE INFO ---------------- */
  doc.setFont("helvetica", "bold").text("Purchase Order No.:", 14, 52);
  doc.setFont("helvetica", "normal").text(orderNumber || "N/A", 55, 52);
  doc.setFont("helvetica", "bold").text("Dated:", 120, 52);
  doc.setFont("helvetica", "normal").text(invoiceDate, 135, 52);

  /* ---------------- BILL TO ---------------- */
  doc.setFont("helvetica", "bold").text("Bill To:", 14, 60);
  doc.setFont("helvetica", "normal").text(vendorName, 14, 65);
  doc.text(vendorAddress, 14, 70);
  doc.text(`State: ${state} | State Code: ${stateCode}`, 14, 75);
  doc.text(`GSTIN: ${gstIn}`, 14, 80);
  doc.text(`Contact: ${contactDetails}`, 14, 85);
  doc.rect(13, 57, 185, 32); // BILL TO BORDER

  /* ---------------- TABLE ---------------- */
  const tableColumn = [
    "Sr No",
    "Item",
    "Qty",
    "Rate (Inc. Tax)",
    "Rate (Exc. Tax)",
    "Amount",
  ];

  const taxesArray = Array.isArray(taxes) ? taxes : [];
  const cgstTax = taxesArray.find((t) => t.gstType === "CGST") || { rate: 0 };
  const sgstTax = taxesArray.find((t) => t.gstType === "SGST") || { rate: 0 };
  const igstTax = taxesArray.find((t) => t.gstType === "IGST") || { rate: 0 };

  const cgstRate = Number(cgstTax.rate || 0);
  const sgstRate = Number(sgstTax.rate || 0);
  const igstRate = Number(igstTax.rate || 0);

  const tableRows = cart.map((item, index) => {
    const qty = Number(item.quantity) || 0;
    const incRate = Number(item.price) || 0;
    const excRate = round2(
      incRate / (1 + (cgstRate + sgstRate + igstRate) / 100)
    );
    const amount = round2(qty * excRate);
    return [
      index + 1,
      item.name || "",
      qty,
      `${incRate.toFixed(2)}`,
      `${excRate.toFixed(2)}`,
      `${amount.toFixed(2)}`,
    ];
  });

  doc.autoTable({
    startY: 95,
    head: [tableColumn],
    body: tableRows,
    styles: { fontSize: 10, cellPadding: 3, halign: "center", valign: "middle" },
    headStyles: { fillColor: [41, 128, 185], textColor: 255, halign: "center" },
    theme: "grid", // GRID theme adds full borders
  });

  let finalY = doc.lastAutoTable.finalY + 10;

  /* ---------------- CALCULATIONS ---------------- */
  const totalBeforeTax = round2(
    cart.reduce((sum, item) => {
      const excRate = round2(
        item.price / (1 + (cgstRate + sgstRate + igstRate) / 100)
      );
      return sum + excRate * item.quantity;
    }, 0)
  );

  const cgst = round2((totalBeforeTax * cgstRate) / 100);
  const sgst = round2((totalBeforeTax * sgstRate) / 100);
  const igst = round2((totalBeforeTax * igstRate) / 100);

  const additionalTotal = round2(
    orderCharges.reduce((sum, ch) => sum + (Number(ch.amount) || 0), 0)
  );

  const grandTotalRaw = totalBeforeTax + cgst + sgst + igst + additionalTotal;
  const grandTotal = Math.round(grandTotalRaw);

  /* ---------------- TOTALS ---------------- */
  doc.setFont("helvetica", "bold");
  doc.rect(13, finalY - 5, 185, 45 + orderCharges.length * 7); // TOTALS BORDER
  doc.text("Total exc. Tax:", 150, finalY);
  doc.text(`${totalBeforeTax.toFixed(2)}`, 190, finalY, { align: "right" });

  let y = finalY;
  if (cgst > 0) {
    y += 7;
    doc.text(`CGST (${cgstRate}%):`, 150, y);
    doc.text(`${cgst.toFixed(2)}`, 190, y, { align: "right" });
  }
  if (sgst > 0) {
    y += 7;
    doc.text(`SGST (${sgstRate}%):`, 150, y);
    doc.text(`${sgst.toFixed(2)}`, 190, y, { align: "right" });
  }
  if (igst > 0) {
    y += 7;
    doc.text(`IGST (${igstRate}%):`, 150, y);
    doc.text(`${igst.toFixed(2)}`, 190, y, { align: "right" });
  }

  // Additional Charges
  orderCharges.forEach((ch, idx) => {
    y += 7;
    doc.text(`${ch.label}:`, 150, y);
    doc.text(`${Number(ch.amount).toFixed(2)}`, 190, y, { align: "right" });
  });

  // Grand Total
  y += 10;
  doc.setFontSize(12).setFont("helvetica", "bold");
  doc.text("Grand Total:", 140, y);
  doc.text(`${grandTotal.toFixed(2)}`, 190, y, { align: "right" });

  /* ---------------- AMOUNT IN WORDS ---------------- */
  doc.setFont("helvetica", "normal").setFontSize(10);
  doc.text(
    `Amount in words: Rupees ${toWords(Math.round(grandTotal))
      .replace(/^\w/, (c) => c.toUpperCase())} only.`,
    14,
    y + 12
  );

  /* ---------------- FOOTER ---------------- */
  const footerY = y + 25;
  doc.rect(13, footerY - 5, 185, 60); // FOOTER BORDER
  doc.setFont("helvetica", "italic").setFontSize(9);
  doc.text("Declaration:", 14, footerY);
  doc.text(
    "We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.",
    14,
    footerY + 5,
    { maxWidth: 180 }
  );
  doc.text("Interest would be charged on overdue amounts.", 14, footerY + 10);

  doc.setFont("helvetica", "bold").setFontSize(10).text("Bank Details:", 14, footerY + 18);
  doc.setFont("helvetica", "normal").setFontSize(9);
  doc.text("A/C Name: DZYRIS FROZEN FOODS PVT.LTD.", 14, footerY + 23);
  doc.text("A/C No: 19510210005415", 14, footerY + 28);
  doc.text("IFSC: UCBA0001951", 14, footerY + 33);
  doc.text("Branch: NALASOPARA", 14, footerY + 38);

  doc.text("This is a computer generated copy.", 14, footerY + 53);

  doc.save(`${orderNumber}.pdf`);
};
