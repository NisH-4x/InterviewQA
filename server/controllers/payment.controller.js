import Payment from "../models/payment.model.js";
import User from "../models/user.model.js";
import razorpay from "../services/razorpay.service.js";
import { getPlan, listPlans } from "../config/plans.js";
import crypto from "crypto"

// Public catalogue so the client can render prices without hardcoding them.
export const getPlans = async (req, res) => {
  return res.status(200).json(listPlans())
}

export const createOrder = async (req, res) => {
  try {
    // Only the plan id is accepted. Price and credits come from the server
    // table, so a tampered request body cannot change what an order costs.
    const { planId } = req.body;

    const plan = getPlan(planId)

    if (!plan) {
      return res.status(400).json({ message: "Unknown plan" });
    }

    const order = await razorpay.orders.create({
      amount: plan.amount * 100, // convert to paise
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    })

    await Payment.create({
      userId: req.userId,
      planId: plan.id,
      amount: plan.amount,
      credits: plan.credits,
      razorpayOrderId: order.id,
      status: "created",
    });

    return res.json(order);

  } catch (error) {
    console.error("Razorpay order error:", error)
    return res.status(500).json({ message: "Failed to create payment order" })
  }
}


const signatureMatches = (expected, received) => {
  if (typeof received !== "string" || expected.length !== received.length) {
    return false
  }

  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(received))
  } catch {
    return false
  }
}

export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "Incomplete payment details" })
    }

    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (!signatureMatches(expectedSignature, razorpay_signature)) {
      return res.status(400).json({ message: "Invalid payment signature" });
    }

    const payment = await Payment.findOne({
      razorpayOrderId: razorpay_order_id,
    });

    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    // The order must belong to the caller.
    if (String(payment.userId) !== String(req.userId)) {
      return res.status(403).json({ message: "This order belongs to another account" });
    }

    if (payment.status === "paid") {
      return res.json({ message: "Already processed" });
    }

    // Re-read the credit amount from the server plan table rather than trusting
    // the stored row, so a tampered document cannot inflate the grant.
    const plan = getPlan(payment.planId)

    if (!plan) {
      return res.status(400).json({ message: "Unknown plan on payment record" });
    }

    payment.status = "paid";
    payment.razorpayPaymentId = payment.razorpayPaymentId || razorpay_payment_id;
    await payment.save();

    const updatedUser = await User.findByIdAndUpdate(payment.userId, {
      $inc: { credits: plan.credits }
    }, { new: true });

    return res.json({
      success: true,
      message: "Payment verified and credits added",
      user: updatedUser,
    });

  } catch (error) {
    console.error("Razorpay verify error:", error)
    return res.status(500).json({ message: "Failed to verify payment" })
  }
}
