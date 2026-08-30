import React, { useEffect, useState } from 'react'
import { FiCheck, FiArrowRight } from 'react-icons/fi'
import { useLocation, useNavigate } from 'react-router-dom'
import { motion } from "motion/react";
import api from '../utils/api';
import { getErrorMessage } from '../utils/errorMessage';
import Alert from '../components/Alert';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useDispatch, useSelector } from 'react-redux';
import { setUserData } from '../redux/userSlice';

// Every plan unlocks the same features — the only difference is how many
// interviews you get. Keep this copy honest about that.
const PLANS = [
  {
    id: "free",
    name: "Free",
    price: "₹0",
    credits: 100,
    tagline: "Included with every new account.",
    interviews: "2 interviews",
    default: true,
  },
  {
    id: "basic",
    name: "Starter",
    price: "₹100",
    credits: 150,
    tagline: "A top-up for focused practice.",
    interviews: "3 interviews",
  },
  {
    id: "pro",
    name: "Pro",
    price: "₹500",
    credits: 650,
    tagline: "Best value per interview.",
    interviews: "13 interviews",
    badge: "Best value",
  },
]

// Identical across tiers by design — say so plainly rather than padding the
// cheaper plans with fake limitations.
const FEATURES = [
  "Voice interview with an AI interviewer",
  "Resume-aware question generation",
  "Per-answer scoring and feedback",
  "Downloadable PDF report",
  "Full interview history and analytics",
]

const FAQS = [
  {
    q: "What is a credit?",
    a: "Credits are how interviews are metered. One full interview costs 50 credits, so 100 credits is two interviews.",
  },
  {
    q: "Do credits expire?",
    a: "No. Credits stay on your account until you use them, and top-ups stack on top of whatever you already have.",
  },
  {
    q: "Is this a subscription?",
    a: "No. Both paid packs are one-time purchases — you're never charged automatically.",
  },
  {
    q: "What happens if an interview fails partway?",
    a: "Credits are deducted when the interview is generated. If something breaks before you get your report, contact support with the interview id and we'll restore them.",
  },
]

function Pricing() {
  const navigate = useNavigate()
  const location = useLocation()
  const dispatch = useDispatch()
  const { userData } = useSelector((state) => state.user)

  const [loadingPlan, setLoadingPlan] = useState(null);
  const [serverPlans, setServerPlans] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // The server owns the price list; fetch it so the cards can't drift out of
  // sync with what an order actually costs.
  useEffect(() => {
    const loadPlans = async () => {
      try {
        const result = await api.get("/api/payment/plans")

        const byId = {}
        result.data.forEach((serverPlan) => {
          byId[serverPlan.id] = serverPlan
        })
        setServerPlans(byId)
      } catch (error) {
        // Non-fatal: the cards fall back to their built-in copy.
        console.error(error)
      }
    }

    loadPlans()
  }, [])

  const handlePayment = async (plan) => {
    // Buying requires an account — send them to sign in and back here.
    if (!userData) {
      navigate("/auth", { state: { from: location } })
      return
    }

    try {
      setLoadingPlan(plan.id)
      setError("")
      setSuccess("")

      // Only the plan id is sent — the server decides amount and credits.
      const result = await api.post("/api/payment/order", {
        planId: plan.id,
      })

      const credits = serverPlans[plan.id]?.credits ?? plan.credits

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: result.data.amount,
        currency: "INR",
        name: "Intervexa",
        description: `${plan.name} - ${credits} Credits`,
        order_id: result.data.id,

        handler: async function (response) {
          try {
            const verifypay = await api.post("/api/payment/verify", response)
            dispatch(setUserData(verifypay.data.user))

            setSuccess(`Payment successful — ${credits} credits added to your account.`)
            setTimeout(() => navigate("/"), 1800)
          } catch (error) {
            setError(getErrorMessage(error, "Your payment went through but we couldn't add the credits. Contact support with your payment id."))
          }
        },
        modal: {
          ondismiss: function () {
            setLoadingPlan(null)
          },
        },
        theme: {
          color: "#059669",
        },
      }

      const rzp = new window.Razorpay(options)

      rzp.on("payment.failed", function (response) {
        setError(response?.error?.description || "The payment failed. No credits were charged.")
        setLoadingPlan(null)
      })

      rzp.open()

      setLoadingPlan(null);
    } catch (error) {
      setError(getErrorMessage(error, "We couldn't start checkout. Please try again."))
      setLoadingPlan(null);
    }
  }

  return (
    <div className='min-h-screen flex flex-col'>
      <Navbar />

      <main className='flex-1'>
        <section className='max-w-6xl mx-auto px-4 sm:px-6 pt-14 sm:pt-20 pb-12 sm:pb-16 text-center'>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <p className='eyebrow mb-4'>Pricing</p>
            <h1 className='text-[28px] sm:text-[36px] md:text-[52px] font-semibold tracking-display leading-[1.1]'>
              Pay for interviews, not a subscription
            </h1>
            <p className='text-muted mt-4 sm:mt-5 max-w-lg mx-auto text-[15px] sm:text-[17px] leading-relaxed'>
              Every plan includes every feature. The only thing that changes is
              how many interviews you get.
            </p>

            {userData && (
              <p className='text-sm text-muted mt-6'>
                You currently have{" "}
                <span className='font-medium text-ink tabular-nums'>{userData.credits ?? 0}</span>{" "}
                credits.
              </p>
            )}
          </motion.div>
        </section>

        <div className='max-w-6xl mx-auto px-4 sm:px-6 space-y-3 mb-8'>
          <Alert message={error} onClose={() => setError("")} />
          <Alert message={success} variant='success' />
        </div>

        {/* Plans */}
        <section className='max-w-5xl mx-auto px-4 sm:px-6 pb-20'>
          <div className='grid md:grid-cols-3 gap-5 items-start'>
            {PLANS.map((plan, index) => {
              // Prefer the server's authoritative price and credits when loaded.
              const authoritative = serverPlans[plan.id]
              const price = authoritative ? `₹${authoritative.amount}` : plan.price
              const credits = authoritative ? authoritative.credits : plan.credits

              const featured = Boolean(plan.badge)

              return (
                <motion.div
                  key={plan.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.08 }}
                  className={`relative rounded-2xl p-6 sm:p-7 flex flex-col ${
                    featured
                      ? "bg-ink text-white md:-mt-4 md:pb-11 shadow-xl shadow-black/10"
                      : "bg-surface border border-line"
                  }`}
                >
                  {plan.badge && (
                    <span className='absolute top-7 right-7 text-[11px] font-medium bg-accent text-white px-2.5 py-1 rounded-full'>
                      {plan.badge}
                    </span>
                  )}

                  <h2 className={`font-semibold ${featured ? "text-white" : ""}`}>
                    {plan.name}
                  </h2>
                  <p className={`text-sm mt-1.5 ${featured ? "text-white/50" : "text-muted"}`}>
                    {plan.tagline}
                  </p>

                  <div className='mt-7 flex items-baseline gap-1.5'>
                    <span className='text-[40px] font-semibold tracking-display leading-none'>
                      {price}
                    </span>
                    {!plan.default && (
                      <span className={`text-sm ${featured ? "text-white/40" : "text-faint"}`}>
                        one-time
                      </span>
                    )}
                  </div>

                  <p className={`text-sm mt-3 ${featured ? "text-white/70" : "text-muted"}`}>
                    <span className='font-medium tabular-nums'>{credits}</span> credits
                    <span className={featured ? "text-white/40" : "text-faint"}>
                      {" · "}{plan.interviews}
                    </span>
                  </p>

                  {plan.default ? (
                    <div
                      className={`w-full h-11 mt-7 rounded-lg border border-line text-sm font-medium flex items-center justify-center text-muted`}
                    >
                      {userData ? "Already active" : "Included on sign-up"}
                    </div>
                  ) : (
                    <button
                      onClick={() => handlePayment(plan)}
                      disabled={loadingPlan === plan.id}
                      className={`group w-full h-11 mt-7 rounded-lg text-sm font-medium transition inline-flex items-center justify-center gap-2 disabled:opacity-60 ${
                        featured
                          ? "bg-white text-ink hover:bg-white/90"
                          : "bg-ink text-white hover:bg-ink/90"
                      }`}
                    >
                      {loadingPlan === plan.id
                        ? "Opening checkout…"
                        : userData ? `Buy ${plan.name}` : "Sign in to buy"}
                      {loadingPlan !== plan.id && (
                        <FiArrowRight size={15} className='group-hover:translate-x-0.5 transition-transform' />
                      )}
                    </button>
                  )}

                  <ul className={`mt-8 pt-7 border-t space-y-3 ${featured ? "border-white/10" : "border-line"}`}>
                    {FEATURES.map((feature) => (
                      <li key={feature} className='flex items-start gap-2.5 text-sm'>
                        <FiCheck
                          size={15}
                          className={`mt-0.5 shrink-0 ${featured ? "text-accent" : "text-accent"}`}
                        />
                        <span className={featured ? "text-white/70" : "text-muted"}>
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )
            })}
          </div>

          <p className='text-center text-xs text-faint mt-8'>
            Payments are processed by Razorpay. Card details never touch our servers.
          </p>
        </section>

        {/* FAQ */}
        <section className='border-t border-line bg-surface'>
          <div className='max-w-3xl mx-auto px-4 sm:px-6 py-20'>
            <p className='eyebrow mb-3'>Questions</p>
            <h2 className='text-[28px] md:text-[36px] font-semibold tracking-display mb-12'>
              Before you buy
            </h2>

            <dl className='divide-y divide-line border-t border-b border-line'>
              {FAQS.map((faq) => (
                <div key={faq.q} className='py-6 grid md:grid-cols-3 gap-3'>
                  <dt className='font-medium text-[15px] md:col-span-1'>{faq.q}</dt>
                  <dd className='text-sm text-muted leading-relaxed md:col-span-2'>{faq.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default Pricing
