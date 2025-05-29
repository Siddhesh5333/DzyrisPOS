import { useState } from "react";
import api from './api';

export const Payment = () => {

    const getSessionId = async () => {
        try {
            let res = await api.get('/payment')
            
            if(res.data && res.data.payment_session_id) {
                // return res.data.payment_session_id;
                console.log(res.data)
            }
        } catch (error) {
            console.log(error)
        }
    }

    const handleClick = async (e) => {
        e.preventDefault();

        try {

            let sessionId = await getSessionId();

            

        } catch (error) {
            console.log(error)
        }
    }

    return (<>
        <div>
            Payment component:  
            <button style={{marginLeft: "20px"}} onClick={handleClick}>Pay now</button>
        </div>
    </>)
}