import mongoose from "mongoose";
import db_name from "../constants.js"

const dbconnect=async()=>{
    try{
        const mongooseconnect=await mongoose.connect(`${process.env.db_url}/${db_name}`);
        console.log("connected with mongoose db");
    }
    catch(error){
        console.log("error occured",error);
    }
};

export default dbconnect;