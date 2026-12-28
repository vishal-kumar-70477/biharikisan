const jwt = require("jsonwebtoken");
const config = require("../config/config");

async function validateDriver(req,res,next){
    const refreshToken = req.cookies.refreshToken;

    if(!refreshToken){
        return res.status(401).json({
            success:false,
            message:"Token not found"
        })
    }

    try{

        const decoded = jwt.verify(refreshToken,config.JWT_SECRET_KEY);

        if(decoded.role !== "driver"){
            res.clearCookie();
            return res.status(403).json({
                success:false,
                message:"You are not a driver"
            })
        }

        req.driver = decoded;
        next();
    }catch(error){

        console.log("Driver authentication error: ",error);

        return res.status(500).json({
            success:false,
            message:"Internal server error"
        });
    }
}

module.exports = validateDriver