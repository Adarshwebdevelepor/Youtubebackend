import mongoose from "mongoose";
import { Schema } from "mongoose";
import jwt from "jsonwebtoken"
import bcrypt from "bcrypt"


const userschema=new Schema({
    username:{
        type:String,
        required:true,
        unique:true,
        lowercase:true,
        trim:true,
        index:true
    },
    email:{
        type:String,
        required:true,
        unique:true,
        lowercase:true,
        trim:true,
    },
    full_name:{
        type:String,
        required:true,
        lowercase:true,
        trim:true,
        index:true
    },
    avatar:{
        type:String,//cloudary url
        required:true,
    },
    coverimage:{
        type:String,//cloudary url
    },
    watched_history:[{
        type:Schema.Types.ObjectId,
        ref:"video"
    }],
    password:{
        type:String,
        required:[true,"password is required"]
    },
    refreshToken:{
        type:String
    }
},{timestamps:true})

userschema.pre("save",async function(next){
    if(!this.isModified("password")) return next();
    this.password=await bcrypt.hash(this.password,10)
    next();
})

userschema.methods.isPasswordCorrect=async function(password){
    return await bcrypt.compare(password,this.password);
}

userschema.methods.generateAccessToken=function(){
    return jwt.sign({
        _id:this._id,
        username:this.username,
        email:this.email
    },
    process.env.ACCESS_TOKEN_SECRETE,
    {
        expiresIn:process.env.ACCESS_TOKEN_EXPIRY
    })
}

userschema.methods.generateRefreshToken=function(){
        return jwt.sign({
        _id:this._id,
        username:this.username,
        fullName: this.fullName
    },
    process.env.REFRESS_TOKEN_SECRETE,
    {
        expiresIn:process.env.REFRESS_TOKEN_EXPIRY
    }
    )
}


export const user=mongoose.model("user",userschema);