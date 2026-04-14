import React from "react";
import "./RefundPolicy.css"; // You can rename this to TermsAndConditions.css if needed
import Header from "./Header";
import Footer from "./Footer";

const TermsAndConditions = () => {
  return (
    <div>
      <Header />
      <div className="refund-container">
        <h1 className="refund-title">Terms and Conditions</h1>

        <section className="refund-section">
          <h2 className="refund-heading">1. Payment Methods</h2>
          <ul className="refund-list">
            <li>Credit Cards (Visa, MasterCard, American Express, etc.)</li>
            <li>Debit Cards</li>
            <li>Net Banking</li>
            <li>UPI (Unified Payments Interface)</li>
            <li>Wallets and other digital payment options, as supported by the gateway</li>
          </ul>
        </section>

        <section className="refund-section">
          <h2 className="refund-heading">2. Currency</h2>
          <p className="refund-text">
            All transactions will be processed in Indian Rupees (INR). If you are using a non-INR currency, your bank may charge additional currency conversion fees.
          </p>
        </section>

        <section className="refund-section">
          <h2 className="refund-heading">3. Payment Processing</h2>
          <p className="refund-text">
            Payments made via our payment gateway are processed in real-time or within 24 hours. You will receive a confirmation email once your payment is successfully completed.
          </p>
        </section>

        <section className="refund-section">
          <h2 className="refund-heading">4. Payment Gateway Fees</h2>
          <p className="refund-text">
            Some transactions may be subject to payment gateway processing fees, which will be clearly displayed at the time of payment.
          </p>
        </section>

        <section className="refund-section">
          <h2 className="refund-heading">5. Failed Transactions</h2>
          <ul className="refund-list">
            <li>No funds will be debited from your account.</li>
            <li>If funds are debited but not received by us, they will be refunded as per the payment gateway provider's refund policy (usually within 5-7 working days).</li>
          </ul>
        </section>

        <section className="refund-section">
          <h2 className="refund-heading">6. Refund Policy</h2>
          <p className="refund-text">
            Refunds, if applicable, will be processed through the original method of payment. Please refer to our Refund Policy for more details.
          </p>
        </section>

        <section className="refund-section">
          <h2 className="refund-heading">7. Chargebacks</h2>
          <p className="refund-text">
            Users initiating chargebacks without valid reasons will be blacklisted from future transactions and may be liable for any legal and administrative costs incurred.
          </p>
        </section>

        <section className="refund-section">
          <h2 className="refund-heading">8. Security</h2>
          <p className="refund-text">
            All payment transactions are secured using SSL encryption and are processed through PCI-DSS-compliant payment gateways. We do not store your card or banking details on our servers.
          </p>
        </section>

        <section className="refund-section">
          <h2 className="refund-heading">9. Disputes and Grievances</h2>
          <ul className="refund-contact-list">
            <li>If you face any issue regarding your payment, you may contact us at:</li>
            <li>Email: <strong>dzyrisfrozenfoods@gmail.comn</strong></li>
            <li>Phone: <strong>+91 9022707285</strong></li>
            <li>Working Hours: <strong>Mon–Sat, 10 AM – 6 PM</strong></li>
          </ul>
        </section>

        <section className="refund-section">
          <h2 className="refund-heading">10. Modification of Terms</h2>
          <p className="refund-text">
            We reserve the right to update or modify these terms and conditions at any time without prior notice. The latest version will be available on our website.
          </p>
        </section>
      </div>
      <Footer />
    </div>
  );
};

export default TermsAndConditions;
