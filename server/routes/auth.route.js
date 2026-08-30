import express from "express"
import { googleAuth, logIn, logOut, signUp } from "../controllers/auth.controller.js"

const authRouter = express.Router()


authRouter.post("/google",googleAuth)
authRouter.post("/signup",signUp)
authRouter.post("/login",logIn)
authRouter.get("/logout",logOut)


export default authRouter