const express = require('express')
const crypto = require('crypto')
const { Cashfree, CFEnvironment } = require('cashfree-pg')

const router = express.Router();

const cashfree = new Cashfree(
    CFEnvironment.SANDBOX,
    process.env.CLIENT_ID,
    process.env.CLIENT_SECRET
)

async function generateOrderId() {
    const uniqueId = crypto.randomBytes(16).toString('hex');

    const hash = crypto.createHash('sha256');
    hash.update(uniqueId);

    const orderId = hash.digest('hex');

    return orderId.substr(0, 12);
}

const orderAmount = 1;

async function createOrderAndReturnSessionId({orderId, vendorId, vendorName, mobile, email, deliveryAddress, total}) {
    const request = {
        order_amount: total,
        order_currency: "INR",
        order_id: orderId,
        customer_details: {
            customer_id: vendorId,
            customer_name: vendorName,
            customer_phone: mobile,
            customer_email: email,
            // customer_address: deliveryAddress
        }
    };

    const response = await cashfree.PGCreateOrder(request);

    return response.data;
}

router.post('/payment', async (req, res) => {
    // return res.status(200).json({    clinet: process.env.CLIENT_ID,
    // clientsecret: process.env.CLIENT_SECRET})

    try {
        console.log(req.body)

        const {orderId, vendorId, vendorName, mobile, email, deliveryAddress, total} = req?.body;
        const newOrder = await createOrderAndReturnSessionId({orderId, vendorId, vendorName, mobile, email, deliveryAddress, total });
        return res.status(200).json(newOrder)

    } catch (error) {
        console.log(error)
        return res.status(500).json(error)
    }
})

router.post('/verify', async (req, res) => {
    try {

        let { orderId } = req.body;

        const paymentStatus = await cashfree.PGOrderFetchPayments(orderId);

        return res.status(200).json({...paymentStatus.data})

        // return paymentStatus.data;

    } catch (error) {
        console.log(error?.response?.data.message);
    }
})

module.exports = router;