const express = require('express')
const crypt = require('crypto')
const { Cashfree } = require('cashfree-pg')

const router = express.Router();

Cashfree.XC1ientId = process.env.CLIENT_ID
Cashfree.XC1ientSecret = process.env.CLIENT_SECRET
Cashfree.XEnvironment = Cashfree?.Environment?.SANDBOX;

function generateOrderId() {

}

router.get('/payment', async (req, res) => {

    try {

        let request = {
            "order_amount": 1.00,
            "order_currency": "INR",
            "order_id": await generateOrderId(),
            "customer_details": {
                "customer_id": "webcodder01",
                "customer_phone": "9999999999",
                "customer_name": "Alex",
                "customer_email": "manishkamat214@gmail.com"
            }
        }

        res.status(200).json({ message: "successful" })

    } catch (error) {
        console.log(error)
    }
})

router.post('/verify', async (req, res) => {
    return res.status(200).json({})
})

module.exports = router;