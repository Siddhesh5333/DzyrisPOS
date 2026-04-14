import React from "react";
import "./RefundPolicy.css";
import Header from "./Header";
import Footer from "./Footer";

const RefundPolicy = () => {
  return (
    <div>
    <Header/>
    <div className="refund-container">
      <h1 className="refund-title">Payment Refund Policy</h1>

      <section className="refund-section">
        <h2 className="refund-heading">1. Eligibility for Refund</h2>
        <ul className="refund-list">
          <li>Duplicate payment made by the user.</li>
          <li>Payment made but service/product was not delivered.</li>
          <li>Transaction error or technical fault causing incorrect payment.</li>
          <li>Cancellation of order as per our cancellation policy.</li>
        </ul>
      </section>

      <section className="refund-section">
        <h2 className="refund-heading">2. Refund Process</h2>
        <ul className="refund-list">
          <p>To initiate a refund request, the user must:</p>
          <li>
            Submit a written request to{" "}
            <strong>dzyrisfrozenfoods@gmail.com</strong> or call on{" "}
            <strong>+91 9022707285</strong> with relevant details.
          </li>
          <li>Provide transaction ID, date of payment, and reason for refund.</li>
          <li>Requests should be made within 7 days of the transaction date.</li>
        </ul>
      </section>

      <section className="refund-section">
        <h2 className="refund-heading">3. Refund Mode</h2>
        <p className="refund-text">
          Refunds will be processed through the original method of payment only.
          No cash or cheque refunds will be provided.
        </p>
      </section>

      <section className="refund-section">
        <h2 className="refund-heading">4. Refund Timeline</h2>
        <p className="refund-text">
          Upon approval, refunds will be processed within 7-10 business days.
          Actual credit to the user's account depends on their bank/payment
          provider.
        </p>
      </section>

      <section className="refund-section">
        <h2 className="refund-heading">5. Non-Refundable Transactions</h2>
        <ul className="refund-list">
          <p>The following transactions are not eligible for refund:</p>
          <li>Payment for services already rendered.</li>
          <li>Payments for which refund requests are made after 7 days.</li>
        </ul>
      </section>

      <section className="refund-section">
        <h2 className="refund-heading">6. Disputes</h2>
        <p className="refund-text">
          In case of any dispute regarding refunds, our decision will be final.
        </p>
      </section>

      <section className="refund-section">
        <h2 className="refund-heading">7. Contact Information</h2>
        <ul className="refund-contact-list">
          <li>For all refund-related queries, please contact:</li>
          <li>
            Email: <strong>dzyrisfrozenfoods@gmail.com</strong>
          </li>
          <li>
            Phone: <strong>+91 9022707285</strong>
          </li>
          <li>
            Grievance Officer: <strong>Soyab Sheikh</strong>
          </li>
          <li>
            Working Hours: <strong>Mon–Sat, 10 AM – 6 PM</strong>
          </li>
        </ul>
      </section>
    </div>
    <Footer/>
    </div>
  );
};

export default RefundPolicy;
