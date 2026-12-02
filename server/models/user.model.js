import mongoose from "mongoose";

const userSchema=new mongoose.Schema({
    name:{
        type:String,
        required:true
    },
    email:{
        type:String,
        unique:true,
        required:true
    },
    avatar:{
        type:String
    },
    credits:{
        type:Number,
        default:100,
        min:0
    },
    plan:{
        type:String,
        enum:["free","pro","enterprise"],
        default:"free"
    },
    subscriptionStatus:{
        type:String,
        enum:["FREE","PRO","ENTERPRISE","EXPIRED","CANCELLED"],
        default:"FREE"
    },
    subscriptionStart:{
        type:Date
    },
    subscriptionEnd:{
        type:Date
    }
},{timestamps:true})

const User=mongoose.model("User",userSchema)
export default User