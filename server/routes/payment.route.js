import express from "express"
import isAuth from "../middlewares/isAuth.js"
import { createOrder, getPlans, verifyPayment } from "../controllers/payment.controller.js"



const paymentRouter = express.Router()

paymentRouter.get("/plans" , getPlans )
paymentRouter.post("/order" , isAuth , createOrder )
paymentRouter.post("/verify" , isAuth , verifyPayment )


export default paymentRouter
