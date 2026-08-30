import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name:{
        type:String,
        required:true
    },
    email:{
        type:String,
        unique:true,
        required:true
    },
    // Only set for accounts created with email + password. Google accounts have
    // none, so it is optional — and never selected unless a query asks for it.
    password:{
        type:String,
        select:false
    },
    credits:{
        type:Number,
        default:100
    },
    // A small square JPEG stored as a data URL. The browser downscales to
    // 512x512 before upload, so this stays well under the 16MB BSON document
    // limit — see MAX_AVATAR_BYTES in user.controller.js for the hard cap.
    avatar:{
        type:String,
        default:""
    }

}, {timestamps:true})

const User = mongoose.model("User" , userSchema)

export default User