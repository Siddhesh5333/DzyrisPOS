import { useState } from "react";
import { load } from '@cashfreepayments/cashfree-js'
import api from './api';

export const Payment = ({ handleConfirmOrder, vendorDetails, selectedDeliveryAddress }) => {

    let cashfree;

    let insitialzeSDK = async function () {

        cashfree = await load({
            mode: "sandbox",
        })
    }

    insitialzeSDK()

    const [orderId, setOrderId] = useState("")


    const getSessionId = async () => {
        try {

            const data = await api.get('/getNextOrderId');

            let res = await api.post('/payment', { ...vendorDetails, orderId: data.data.newOrderNumber, deliveryAddress: "selectedDeliveryAddress" })

            if (res.data && res.data.payment_session_id) {

                localStorage.setItem('orderId', res.data.order_id);
                // setOrderId(res.data.order_id)
                return res.data.payment_session_id
            }
        } catch (error) {
            console.log(error)
        }
    }


    const verifyPayment = async () => {
        try {
            const orderId = localStorage.getItem("orderId");

            let res = await api.post("/verify", {
                orderId
            })

            if (res && res.data) {
                // alert("payment verified")
                handleConfirmOrder()
            }

        } catch (error) {
            console.log(error)
        }
    }




    const handleClick = async (e) => {
        e.preventDefault();

        // const addressSaved = await handleAddressDelivery();
        // if (!addressSaved) {
        //     alert("Please select a delivery address.");
        //     return;
        // }

        try {


            let sessionId = await getSessionId()
            let checkoutOptions = {
                paymentSessionId: sessionId,
                redirectTarget: "_modal",
            }

            cashfree.checkout(checkoutOptions).then((res) => {
                console.log("payment initialized")

                verifyPayment()
            })

        } catch (error) {
            console.log(error)
        }
    }

    return (<>
        <div>
            <button className="confirm-btn" style={{ marginLeft: "20px" }} onClick={handleClick}>Pay Now</button>
        </div>
    </>)
}