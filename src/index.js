import dotenv from "dotenv"
import dbconnect from "./db/index.js";
import app from "./app.js"
dotenv.config();
dbconnect()
.then(()=>{
     app.listen(process.env.PORT || 8000, () => {
        console.log(`⚙️ Server is running at port : ${process.env.PORT}`);
    })
})
.catch((error)=>{
    console.log("connection failed with mongodb",error);
})