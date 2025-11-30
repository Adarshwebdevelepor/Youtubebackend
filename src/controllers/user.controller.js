import pkg from 'statuses';
const { message } = pkg;
import { asyncHandler } from "../utils/asynchandler.js"
import {ApiError} from "../utils/apierror.js"
import {user}  from "../models/user.model.js"
import { uploadoncloudary } from '../utils/cloudanary.js';
import { apiresponse } from '../utils/apiresponse.js';
import jwt from "jsonwebtoken"

const generateaccessandrefreshtoken= (async(userid)=>{
    try{
        const existinguser=await user.findById(userid);
         console.log(existinguser);
        const accesstoken= await existinguser.generateAccessToken()
        const refreshtoken=await existinguser.generateRefreshToken()
        existinguser.refreshToken=refreshtoken;
        console.log(existinguser.refreshToken);
        await existinguser.save({validateBeforeSave:false})
        return {accesstoken,refreshtoken};
    }
    catch(error){
        throw new ApiError(500,"Something went wrong while generating access and refresh token")
    }
})


const userregister= asyncHandler(async (req,res)=>{
    //check for previously exist
    //valid all the required points
    //upload images to cloudanary 
    // check if multer is uploading on local site
    //create user object
    // remove password and refresh token from response
    // return response
    const {email,fullname,password,username}=req.body
    // console.log(req);
    if(fullname===""){
        throw new ApiError(400,"Full name is required");
    }
    if(email===""){
        throw new ApiError(400,"email is required");
    }
    if(password===""){
        throw new ApiError(400,"password is required");
    }
    const existeduser=await user.findOne({
        $or:[{username},{email}]
    })
    if(existeduser){
        throw new ApiError(409,"useremail and username Already exist");
    }
    // console.log(req.files);
    // console.log(req.body);
    const avatarlocalpath=req.files?.avatar?.[0]?.path;
    let coverimagelocalpath;
    if(req.body && Array.isArray(req.files.coverimage) && req.files.coverimage.length>0){
        coverimage=req.files?.coverimage[0].path;
    }
    if(!avatarlocalpath){
        throw new ApiError(409,"avatar is needed");
    }
    const avatar=await uploadoncloudary(avatarlocalpath);
    const coverimage=await uploadoncloudary(coverimagelocalpath);
    if(!avatar){
        throw new ApiError(409,"avatar is required");
    }
    const usercreated=await user.create({
        full_name:fullname,
        avatar:avatar.url,
        coverimage:coverimage?.url||"",
        email,
        password,
        username:username.toLowerCase()
    })
   const createduser = await user.findById(usercreated._id)
   .select("-password -refreshtoken");

    if(!createduser){
        throw new ApiError(500,"something went wrong");
    }
    return res.status(201).json(
        new apiresponse(200,createduser,"user registered successfully")
    )
})

const userlogin= asyncHandler(async (req,res)=>{
    //req.body -data
    //Take username or email
    //Take password
    //if forgot password
    //check the user
    //password check
    //access and refresh token
    //send cookies 
    //send message successfully login
    const {username,email,password}=req.body
    if(!username && !email){
        throw new ApiError(400,"username or email is required");
    }
    const checkuser=await user.findOne({
        $or:[{email},{username}]
    })
    if(!checkuser){
        throw new ApiError(400,"user  account is not created")
    }

    const ispasswordvalid=await checkuser.isPasswordCorrect(password)

    if(!ispasswordvalid){
        throw new ApiError(400,"Incorrect Password")
    }
    const {accesstoken,refreshtoken}=await generateaccessandrefreshtoken(checkuser._id)
    const loggedinuser=user.findById(checkuser._id).select(
        "-password -refreshtoken"
    )
    const options={
        httpOnly:true,
        secure:true
    }
    // console.log("@@@@@@@@@@@@@@@@@@");
    return res.status(200)
    .cookie("accesstoken",accesstoken,options)
    .cookie("refreshtoken",refreshtoken,options)
    .json(
        new apiresponse(
            200,
            {
                user:loggedinuser.refreshtoken,
                user:loggedinuser.accesstoken
            },
            "user loggedin successfully "
        )
    )
})

const userlogout=asyncHandler(async(req,res)=>{
    console.log(req.checkuser);
    const options={
        httpOnly:true,
        secure:true
    }
    await user.findByIdAndUpdate(
        req.checkuser._id,
        {
            $set:{
                refreshtoken:undefined
            }
        },
        {
            new:true
        }
    )
    return res
    .status(200)
    .clearCookie("accesstoken",options)
    .clearCookie("refreshtoken",options)
    .json(new apiresponse(200,{},"user logged out successfully"))
})

const refreshaccesstoken=asyncHandler(async(req,res)=>{
    const incomingrefreshtoken=req.cookie.refreshtoken||req.body.refreshtoken;
    if(!incomingrefreshtoken){
        throw new ApiError(401,"unautherized request for refresh access token")
    }
try {
        const decodedtoken=jwt.verify(incomingrefreshtoken,process.env.REFRESS_TOKEN_SECRETE)
        const User=user.findById(decodedtoken?._id)
        if(!User){
            throw new ApiError(401,"unauthorized error");
        }
        if(incomingrefreshtoken!==User.refreshToken){
            throw new ApiError("Refresh token get expired")
        }
        const {newaccesstoken,newrefreshtoken}=await generateaccessandrefreshtoken(User._id)
        const options={
            httpOnly:true,
            secure:true
        }
        res
        .status(200)
        .cookie("accesstoken",newaccesstoken,options)
        .cookie("refreshtoken",newrefreshtoken,options)
        .json(
            new apiresponse(200,
                {
                    newaccesstoken,
                    newrefreshtoken
                },
                "New access token is generated successfully"
            )
        )
} catch (error) {
    throw new ApiError(401,"invalid refresh token")
}
})

const changecurrentpassword=asyncHandler(async(req,res)=>{
    const {oldpassword,newpassword}=req.body
    try {
        const existinguser=user.findById(req.checkuser?._id)
        if(!existinguser){
            throw new ApiError(400,"not existing user");
        }
        const ispasswordcorrect=user.isPasswordCorrect(oldpassword);
        if(!ispasswordcorrect){
            throw new ApiError(400,"password is incorrect")
        }
        user.password=newpassword;
        await user.save({validateBeforeSave:false})
        return res
        .status(200)
        .json(new apiresponse(200,{},"Password changed successfully"));
    } catch (error) {
        throw new ApiError(200,"Error occured while updating the new Password")
    }
})

const updateaccountdetails=asyncHandler(async(req,res)=>{
    const {full_name,email}=req.body;
    if(!full_name || !email){
        throw new ApiError(400,"Fullname and email both are required")
    }
    try {
        const existinguser=user.findById(req.checkuser?._id);
        if(!existinguser){
            throw new ApiError(400,"No existing user found")
        }
        const update=user.findByIdAndUpdate(existinguser,{
            $set:{
                full_name,
                email
            }
        },{new:true}).select("-password")
        return res
        .status(200)
        .json(new apiresponse(200,await req.checkuser?._id,"Account details are updated successfully"))
    } catch (error) {
        throw new ApiError(200,"error occured while updating account detalis")
    }
})

const updateavatar=asyncHandler(async(req,res)=>{
    try {
        const avatarlocalpath=req.file?.path
        if(!avatarlocalpath){
            throw new ApiError(400,"error in avatarlocal path while updating new avatar")
        }
        const avatar=uploadoncloudary(avatarlocalpath)
        if(!avatar.url){
            throw new ApiError("Error in avatar url")
        }
        await user.findByIdAndUpdate(req.checkuser,{
            $set:{
                avatar:avatar.url
            }
        },{new:true}).select("-password")
        return res
        .status(200)
        .json(new apiresponse(200,res.checkuser),"avatar changed successfully")
    } catch (error) {
        throw new ApiError(400,"Error while updating the avatar file")
    }
})

const updatecoverimage=asyncHandler(async(req,res)=>{
   try {
     const coverimagelocalpath=req.file?.path;
     if(!coverimagelocalpath){
         throw new ApiError(400,"Coverimagelocal paht missing while updating")
     }
     const coverimage=uploadoncloudary(coverimagelocalpath);
     if(!coverimage.url){
         throw new ApiError(400,"coverimage url is missing while updating")
     }
     await user.findByIdAndUpdate(req.checkuser?._id,{
         set:{
             coverimage:coverimage.url
         }
     },{new:true}).select("-password")
     return res
     .status(200)
     .json(new apiresponse(200,res.checkuser,"coverimage updated successfully"))
   } catch (error) {
    throw new ApiError(400,"error occured while updating coverimage")
   }
})

export {
userregister,
userlogin,
userlogout,
refreshaccesstoken,
changecurrentpassword,
updateaccountdetails,
updateavatar,
updatecoverimage
};