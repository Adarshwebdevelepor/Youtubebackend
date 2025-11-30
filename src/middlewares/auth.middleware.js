import {asyncHandler} from "../utils/asynchandler.js"
import { ApiError } from "../utils/apierror.js"
import { apiresponse } from "../utils/apiresponse.js"
import jwt from "jsonwebtoken"
import { user } from "../models/user.model.js"

const varifyJWT = asyncHandler(async (req, res, next) => {
    try {
        const token =
            req.cookies?.accesstoken ||
            req.header("Authorization")?.replace("Bearer ", "").trim();

        if (!token) {
            throw new ApiError(401, "Unauthorized request!!");
        }

        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRETE);

        const existingUser = await user
            .findById(decodedToken._id)
            .select("-password -refreshtoken");

        if (!existingUser) {
            throw new ApiError(401, "Invalid access token");
        }

        req.checkuser = existingUser; // must match your logout route
        next();
    } catch (error) {
        throw new ApiError(401, error?.message || "Invalid access token");
    }
});

export { varifyJWT };