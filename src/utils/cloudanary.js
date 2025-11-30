import { v2 as cloudinary } from 'cloudinary'
import fs from "fs"

cloudinary.config({ 
     cloud_name: process.env.CLOUDINARY_NAME, 
     api_key:process.env.CLOUDINARY_API_KEY, 
     api_secret:process.env.CLOUDINARY_API_SECRET // Click 'View API Keys' above to copy your API secret
 });

 const uploadoncloudary=async (localfilepath)=>{
    try{
        if(!localfilepath) return null;
        console.log(localfilepath)
        const response=await cloudinary.uploader
       .upload(localfilepath);
       console.log("file uploaded",response.url);
       fs.unlinkSync(localfilepath);
       return response;
    }
    catch(error){
        fs.unlinkSync(localfilepath);
        console.log("Error occured on cloudanary ",error);
    }
 }

 export {uploadoncloudary};