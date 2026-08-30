/**
 * Authoritative credit plans. Prices and credit amounts live here and nowhere
 * else — the client only ever sends a planId, so it cannot influence what an
 * order costs or how many credits it grants.
 *
 * amount is in rupees; Razorpay is charged amount * 100 paise.
 */
export const PLANS = {
    basic: {
        id: "basic",
        name: "Starter Pack",
        amount: 100,
        credits: 150,
    },
    pro: {
        id: "pro",
        name: "Pro Pack",
        amount: 500,
        credits: 650,
    },
}

export const getPlan = (planId) => {
    if (typeof planId !== "string") return null
    return Object.prototype.hasOwnProperty.call(PLANS, planId) ? PLANS[planId] : null
}

export const listPlans = () => Object.values(PLANS)
