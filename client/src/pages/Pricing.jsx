import React, { useEffect, useState } from 'react'
import { FaArrowLeft, FaCheckCircle } from 'react-icons/fa'
import { useNavigate } from 'react-router-dom'
import { motion } from "motion/react";
import api from '../utils/api';
import { getErrorMessage } from '../utils/errorMessage';
import Alert from '../components/Alert';
import { useDispatch } from 'react-redux';
import { setUserData } from '../redux/userSlice';
function Pricing() {
  const navigate = useNavigate()
  const [selectedPlan, setSelectedPlan] = useState("free");
  const [loadingPlan, setLoadingPlan] = useState(null);
  const [serverPlans, setServerPlans] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const dispatch = useDispatch()

  // Every plan unlocks the same features — the only difference is how many
  // interviews you get. Keep this copy honest about that.
  const plans = [
    {
      id: "free",
      name: "Free",
      price: "₹0",
      credits: 100,
      description: "Included with every new account.",
      features: [
        "100 credits — 2 interviews",
        "Voice interview with AI interviewer",
        "Per-answer scoring and feedback",
        "PDF report and full history",
      ],
      default: true,
    },
    {
      id: "basic",
      name: "Starter Pack",
      price: "₹100",
      credits: 150,
      description: "A top-up for focused practice.",
      features: [
        "150 credits — 3 interviews",
        "Voice interview with AI interviewer",
        "Per-answer scoring and feedback",
        "PDF report and full history",
      ],
    },
    {
      id: "pro",
      name: "Pro Pack",
      price: "₹500",
      credits: 650,
      description: "Best value per interview.",
      features: [
        "650 credits — 13 interviews",
        "Voice interview with AI interviewer",
        "Per-answer scoring and feedback",
        "PDF report and full history",
      ],
      badge: "Best Value",
    },
  ];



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
    try {
      setLoadingPlan(plan.id)
      setError("")
      setSuccess("")

      // Only the plan id is sent — the server decides amount and credits.
      const result = await api.post("/api/payment/order" , {
        planId: plan.id,
      })

      const credits = serverPlans[plan.id]?.credits ?? plan.credits

      const options = {
      key: import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: result.data.amount,
      currency: "INR",
      name: "InterviewIQ.AI",
      description: `${plan.name} - ${credits} Credits`,
      order_id: result.data.id,

      handler:async function (response) {
        try {
          const verifypay = await api.post("/api/payment/verify" ,response)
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
      theme:{
        color: "#10b981",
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
    <div className='min-h-screen bg-gradient-to-br from-gray-50 to-emerald-50 py-16 px-6'>

      <div className='max-w-6xl mx-auto mb-14 flex items-start gap-4'>

        <button onClick={() => navigate("/")} className='mt-2 p-3 rounded-full bg-white shadow hover:shadow-md transition'>
          <FaArrowLeft className='text-gray-600' />
        </button>

        <div className="text-center w-full">
          <h1 className="text-4xl font-bold text-gray-800">
            Choose Your Plan
          </h1>
          <p className="text-gray-500 mt-3 text-lg">
            Flexible pricing to match your interview preparation goals.
          </p>
        </div>
      </div>

      <div className='max-w-6xl mx-auto mb-8 space-y-3'>
        <Alert message={error} onClose={() => setError("")} />
        <Alert message={success} variant='success' />
      </div>


      <div className='grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto'>

        {plans.map((plan) => {
          const isSelected = selectedPlan === plan.id

          // Prefer the server's authoritative price and credits when loaded.
          const authoritative = serverPlans[plan.id]
          const price = authoritative ? `₹${authoritative.amount}` : plan.price
          const credits = authoritative ? authoritative.credits : plan.credits

          return (
            <motion.div key={plan.id}
              whileHover={!plan.default && { scale: 1.03 }}
              onClick={() => !plan.default && setSelectedPlan(plan.id)}

              className={`relative rounded-3xl p-8 transition-all duration-300 border 
                ${isSelected
                  ? "border-emerald-600 shadow-2xl bg-white"
                  : "border-gray-200 bg-white shadow-md"
                }
                ${plan.default ? "cursor-default" : "cursor-pointer"}
              `}
            >

              {/* Badge */}
              {plan.badge && (
                <div className="absolute top-6 right-6 bg-emerald-600 text-white text-xs px-4 py-1 rounded-full shadow">
                  {plan.badge}
                </div>
              )}

              {/* Default Tag */}
              {plan.default && (
                <div className="absolute top-6 right-6 bg-gray-200 text-gray-700 text-xs px-3 py-1 rounded-full">
                  Default
                </div>
              )}

              {/* Plan Name */}
              <h3 className="text-xl font-semibold text-gray-800">
                {plan.name}
              </h3>

              {/* Price */}
              <div className="mt-4">
                <span className="text-3xl font-bold text-emerald-600">
                  {price}
                </span>
                <p className="text-gray-500 mt-1">
                  {credits} Credits
                </p>
              </div>

              {/* Description */}
              <p className="text-gray-500 mt-4 text-sm leading-relaxed">
                {plan.description}
              </p>

              {/* Features */}
              <div className="mt-6 space-y-3 text-left">
                {plan.features.map((feature, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <FaCheckCircle className="text-emerald-500 text-sm" />
                    <span className="text-gray-700 text-sm">
                      {feature}
                    </span>
                  </div>
                ))}
              </div>

              {!plan.default &&
                <button
                disabled={loadingPlan === plan.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isSelected) {
                      setSelectedPlan(plan.id)
                    } else {
                      handlePayment(plan)
                    }
                  }} className={`w-full mt-8 py-3 rounded-xl font-semibold transition ${isSelected
                    ? "bg-emerald-600 text-white hover:opacity-90"
                    : "bg-gray-100 text-gray-700 hover:bg-emerald-50"
                    }`}>
                  {loadingPlan === plan.id
                    ? "Processing..."
                    : isSelected
                      ? "Proceed to Pay"
                      : "Select Plan"}

                </button>
              }
            </motion.div>
          )
        })}
      </div>

    </div>
  )
}

export default Pricing
