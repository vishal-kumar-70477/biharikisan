const config = require("../config/config");
const jwt = require("jsonwebtoken");


async function validateAdmin(req,res,next){
    const refreshToken = req.cookies.refreshToken;

    if(!refreshToken){
        return res.status(401).json({
            success:false,
            message:"Token not found"
        });
    }

    try{
        const decoded = jwt.verify(refreshToken,config.JWT_SECRET_KEY);

        if(decoded.role !== "admin"){
            res.clearCookie("refreshToken");
            return res.status(401).json({
                success:false,
                message:"Unauthorized Access"
            });
        }

        req.admin = decoded;

        next();


    }catch(error){
        console.log("Admin Validation Error: ",error);

        return res.status(401).json({
            success:false,
            message:"Invalid Token"
        });
    }

}


module.exports = validateAdmin;