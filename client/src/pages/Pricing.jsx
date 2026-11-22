import React, { useEffect, useState } from 'react'
import { FiArrowRight, FiCheck, FiChevronDown } from 'react-icons/fi'
import { BsStars } from 'react-icons/bs'
import { useLocation, useNavigate } from 'react-router-dom'
import { motion } from "motion/react";
import api from '../utils/api';
import { getErrorMessage } from '../utils/errorMessage';
import Alert from '../components/Alert';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useDispatch, useSelector } from 'react-redux';
import { setUserData } from '../redux/userSlice';
import { EVENTS, track } from '../utils/analytics';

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

// Identical across tiers by design. Printed once, under the plans, rather than
// repeated in all three columns — three identical tick lists is the shape of a
// page padding out differences that don't exist, and this product has none.
const FEATURES = [
  "Voice interview with an AI interviewer",
  "Resume-aware question generation",
  "Per-answer scoring and feedback",
  "Downloadable PDF report",
  "Full interview history and analytics",
  "Credits that never expire",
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

  // Only one answer open at a time — an accordion where everything can be open
  // at once is just a list with extra clicks.
  const [openFaq, setOpenFaq] = useState(0);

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
      navigate("/login", { state: { from: location } })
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

      // Plan, credits and the server's own price. No Razorpay order, payment
      // or signature ids ever go to PostHog.
      const purchase = {
        plan_id: plan.id,
        credits,
        amount_inr: result.data.amount / 100,
        currency: "INR",
      }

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

            track(EVENTS.PURCHASE_COMPLETED, purchase)

            setSuccess(`Payment successful — ${credits} credits added to your account.`)
            setTimeout(() => navigate("/"), 1800)
          } catch (error) {
            track(EVENTS.CHECKOUT_FAILED, {
              plan_id: plan.id,
              stage: "verify",
              status: error.response?.status ?? null,
            })
            setError(getErrorMessage(error, "Your payment went through but we couldn't add the credits. Contact support with your payment id."))
          }
        },
        modal: {
          ondismiss: function () {
            setLoadingPlan(null)
          },
        },
        theme: {
          // Razorpay's own chrome, matched to --color-accent.
          color: "#9810fa",
        },
      }

      const rzp = new window.Razorpay(options)

      rzp.on("payment.failed", function (response) {
        // Razorpay's code and reason are fixed enums (BAD_REQUEST_ERROR,
        // payment_failed, ...). The free-text description stays on screen only.
        track(EVENTS.CHECKOUT_FAILED, {
          plan_id: plan.id,
          stage: "payment",
          code: response?.error?.code ?? null,
          reason: response?.error?.reason ?? null,
        })
        setError(response?.error?.description || "The payment failed. No credits were charged.")
        setLoadingPlan(null)
      })

      rzp.open()
      track(EVENTS.CHECKOUT_STARTED, purchase)

      setLoadingPlan(null);
    } catch (error) {
      track(EVENTS.CHECKOUT_FAILED, {
        plan_id: plan.id,
        stage: "order",
        status: error.response?.status ?? null,
      })
      setError(getErrorMessage(error, "We couldn't start checkout. Please try again."))
      setLoadingPlan(null);
    }
  }

  return (
    <div className='min-h-screen flex flex-col'>
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 top-0 h-[620px] -z-10 bg-grid bg-grid-fade'
      />

      <Navbar />

      <main className='flex-1'>

        {/* ============================== MASTHEAD ============================== */}
        <section className='max-w-4xl mx-auto px-5 sm:px-6 pt-16 pb-14 md:pt-20 text-center'>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className='badge'>
              <BsStars size={14} className='text-accent' />
              Pricing
            </span>

            <h1 className='display display-1 mt-7'>
              Pay for interviews,
              <br />
              <span className='gradient-text'>not a subscription</span>
            </h1>

            <p className='text-[17px] leading-relaxed max-w-lg mx-auto mt-6'>
              Every plan includes every feature. The only thing that changes is how
              many interviews you get.
            </p>

            {userData && (
              <p className='inline-flex items-center gap-2 h-9 px-4 rounded-full bg-accent-soft text-accent text-sm font-bold mt-7'>
                {userData.credits ?? 0} credits on your account
              </p>
            )}
          </motion.div>
        </section>

        <div className='max-w-6xl mx-auto px-5 sm:px-6 space-y-3'>
          <Alert message={error} onClose={() => setError("")} />
          <Alert message={success} variant='success' />
        </div>

        {/* ================================ PLANS ================================ */}
        <section className='max-w-6xl mx-auto px-5 sm:px-6 py-12 md:py-16'>
          <div className='grid md:grid-cols-3 gap-6 items-start'>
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
                  transition={{ duration: 0.45, delay: index * 0.07, ease: [0.22, 1, 0.36, 1] }}
                  className={`relative rounded-3xl p-7 sm:p-8 flex flex-col ${
                    featured
                      ? "bg-white border-2 border-accent shadow-[0_24px_60px_-28px_rgb(152_16_250/0.45)] md:-mt-4 md:pb-12"
                      : "card"
                  }`}
                >
                  {plan.badge && (
                    <span className='absolute -top-3.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 h-7 px-3.5 rounded-full text-white text-xs font-bold bg-gradient-to-r from-grad-from to-grad-to whitespace-nowrap'>
                      <BsStars size={11} />
                      {plan.badge}
                    </span>
                  )}

                  <h2 className='text-sm font-bold uppercase tracking-wider text-accent'>
                    {plan.name}
                  </h2>

                  <div className='mt-4 flex items-baseline gap-2'>
                    <span className='display text-[46px] leading-none tabular-nums'>{price}</span>
                    {!plan.default && <span className='text-sm font-semibold text-faint'>one-time</span>}
                  </div>

                  <p className='text-sm mt-4'>
                    <span className='font-bold text-ink tabular-nums'>{credits}</span> credits
                    <span className='text-faint'>{" · "}{plan.interviews}</span>
                  </p>

                  <p className='text-sm leading-relaxed mt-2 mb-8 flex-1'>{plan.tagline}</p>

                  {plan.default ? (
                    <div className='w-full h-12 rounded-full bg-raised text-faint text-[15px] font-bold grid place-items-center'>
                      {userData ? "Already active" : "Included on sign-up"}
                    </div>
                  ) : (
                    <button
                      onClick={() => handlePayment(plan)}
                      disabled={loadingPlan === plan.id}
                      className={`group w-full h-12 rounded-full text-[15px] font-bold transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60 ${
                        featured
                          ? "text-white bg-gradient-to-r from-grad-from to-grad-via hover:opacity-90"
                          : "bg-accent hover:bg-accent-hover text-white"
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
                </motion.div>
              )
            })}
          </div>

          {/* Stated once, under the plans it applies to. */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.45 }}
            className='card rounded-3xl p-7 sm:p-9 mt-8'
          >
            <h3 className='display text-[20px] mb-6'>Included in every plan</h3>

            <ul className='grid sm:grid-cols-2 gap-x-10 gap-y-3.5'>
              {FEATURES.map((feature) => (
                <li key={feature} className='flex items-start gap-3 text-[15px]'>
                  <span className='w-5 h-5 mt-0.5 shrink-0 rounded-full bg-good-soft text-good grid place-items-center'>
                    <FiCheck size={12} strokeWidth={3} />
                  </span>
                  {feature}
                </li>
              ))}
            </ul>
          </motion.div>

          <p className='text-center text-sm text-faint mt-8'>
            Payments processed by Razorpay. Card details never touch our servers.
          </p>
        </section>

        {/* ================================= FAQ ================================= */}
        <section className='border-t border-line bg-raised'>
          <div className='max-w-5xl mx-auto px-5 sm:px-6 py-20 md:py-24'>
            <div className='grid md:grid-cols-12 gap-10'>
              <div className='md:col-span-5'>
                <span className='badge'>FAQ</span>

                <h2 className='display display-2 mt-6'>
                  Common questions
                  <br />
                  <span className='gradient-text'>before you buy</span>
                </h2>

                <p className='text-[15px] leading-relaxed mt-5 max-w-xs'>
                  Everything about how credits work and what happens if something
                  goes wrong.
                </p>
              </div>

              <div className='md:col-span-7 space-y-3'>
                {FAQS.map((faq, index) => {
                  const isOpen = openFaq === index

                  return (
                    <div key={faq.q} className='card overflow-hidden'>
                      <h3>
                        <button
                          type='button'
                          onClick={() => setOpenFaq(isOpen ? -1 : index)}
                          aria-expanded={isOpen}
                          className='w-full flex items-center justify-between gap-4 text-left px-5 py-4.5 hover:bg-raised transition-colors'
                        >
                          <span className='text-[15px] font-bold text-ink'>{faq.q}</span>
                          <FiChevronDown
                            size={18}
                            className={`shrink-0 text-faint transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                          />
                        </button>
                      </h3>

                      {/* Rendered only when open. A CSS height transition on an
                          auto-height panel needs a measured height, and getting
                          that wrong leaves the answer clipped — this is the
                          version that is always correct. */}
                      {isOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        >
                          <p className='px-5 pb-5 text-[15px] leading-relaxed'>{faq.a}</p>
                        </motion.div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default Pricing
