const jwt = require("jsonwebtoken");
const config = require("../config/config");

async function validateUser(req,res,next){
    const token = req.cookies.refreshToken;

    if(!token){
        return res.status(401).json({
            success:false,
            message:"token not found"
        });
    }

    try{
        const decoded = jwt.verify(token,config.JWT_SECRET_KEY);
        req.user = decoded;
        next();
    }catch(err){
        return res.status(500).json({
            success:false,
            message:"Invalid token"
        });
    }

}


module.exports = {
    validateUser
}