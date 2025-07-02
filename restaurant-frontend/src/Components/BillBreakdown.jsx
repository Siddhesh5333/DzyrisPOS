// BillBreakdown.jsx
import React from "react";
import { Modal } from "antd";

/**
 * Props
 * -----
 * open            Boolean   – controls the visibility of the modal
 * onClose         Function  – called when user clicks outside / the X button
 * cart            Array     – your current cart state
 * discountAmount  Number    – already‑calculated discount (default 0)
 * width           Number    – optional modal width (defaults to 900)
 */
const BillBreakdown = ({
  open,
  onClose,
  cart = [],
  discountAmount = 0,
  width = 900,
}) => {
  // ───────────────────────────────────────────────────────── totals
  const totals = cart.reduce(
    (acc, item) => {
      const price = +item.price || 0;
      const qty = item.quantity || 0;
      const rateExc = price / 1.12;   // assuming 12 % GST (6 % + 6 %)
      const cgst = rateExc * 0.06;
      const sgst = cgst;
      const lineTotal = price * qty;

      acc.beforeTax += rateExc * qty;
      acc.cgst      += cgst     * qty;
      acc.sgst      += sgst     * qty;
      acc.inclTax   += lineTotal;
      return acc;
    },
    { beforeTax: 0, cgst: 0, sgst: 0, inclTax: 0 }
  );

  // ───────────────────────────────────────────────────────── styles
  const tableStyle = {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "14px",
    marginTop: "10px",
  };
  const thTdStyle = {
    border: "1px solid #ccc",
    padding: "8px",
    textAlign: "center",
  };
  const boldRight = {
    ...thTdStyle,
    fontWeight: "bold",
    textAlign: "right",
  };

  // ───────────────────────────────────────────────────────── render
  return (
    <Modal
      title="Bill Breakdown"
      open={open}
      onCancel={onClose}
      footer={null}
      width={width}
    >
      <table style={tableStyle}>
        <thead>
          <tr>
            <th style={thTdStyle}>Sr No</th>
            <th style={thTdStyle}>Item</th>
            <th style={thTdStyle}>Qty</th>
            <th style={thTdStyle}>Rate (Inc. Tax)</th>
            <th style={thTdStyle}>Rate (Exc. Tax)</th>
            <th style={thTdStyle}>Per</th>
            <th style={thTdStyle}>Amount</th>
          </tr>
        </thead>

        <tbody>
          {cart.map((item, i) => {
            const price   = +item.price   || 0;
            const qty     =  item.quantity || 0;
            const rateExc = +(price / 1.12).toFixed(2);
            const amount  = +(price * qty).toFixed(2);

            return (
              <tr key={item._id || i}>
                <td style={thTdStyle}>{i + 1}</td>
                <td style={thTdStyle}>{item.name}</td>
                <td style={thTdStyle}>{qty}</td>
                <td style={thTdStyle}>₹{price.toFixed(2)}</td>
                <td style={thTdStyle}>₹{rateExc.toFixed(2)}</td>
                <td style={thTdStyle}>{item.per || "KG"}</td>
                <td style={thTdStyle}>₹{amount.toFixed(2)}</td>
              </tr>
            );
          })}
        </tbody>

        <tfoot>
          <tr>
            <td colSpan="6" style={boldRight}>Total Before Tax:</td>
            <td style={thTdStyle}>₹{totals.beforeTax.toFixed(2)}</td>
          </tr>
          <tr>
            <td colSpan="6" style={boldRight}>CGST (6 %):</td>
            <td style={thTdStyle}>₹{totals.cgst.toFixed(2)}</td>
          </tr>
          <tr>
            <td colSpan="6" style={boldRight}>SGST (6 %):</td>
            <td style={thTdStyle}>₹{totals.sgst.toFixed(2)}</td>
          </tr>
          {discountAmount > 0 && (
            <tr>
              <td colSpan="6" style={boldRight}>Discount:</td>
              <td style={{ ...thTdStyle, color: "red" }}>
                -₹{discountAmount.toFixed(2)}
              </td>
            </tr>
          )}
          <tr>
            <td colSpan="6" style={{ ...boldRight, fontSize: "16px" }}>
              Grand Total (Incl. Tax):
            </td>
            <td style={{ ...thTdStyle, fontWeight: "bold", fontSize: "16px" }}>
              ₹{(totals.inclTax - discountAmount).toFixed(2)}
            </td>
          </tr>
        </tfoot>
      </table>
    </Modal>
  );
};

export default BillBreakdown;
