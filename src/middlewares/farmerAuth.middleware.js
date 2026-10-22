const jwt = require("jsonwebtoken")
const config = require("../config/config")

async function validateToken(req,res,next){
    const refreshToken = req.cookies.refreshToken;

    if(!refreshToken){
        return res.status(401).json({
            success:false,
            message:"Token not found"
        })
    }

    try{
        const decoded = jwt.verify(refreshToken,config.JWT_SECRET_KEY);

        if(decoded.role !== "seller"){
            return res.status(403).json({
                success:false,
                nessage:"You are not a seller"
            })
        }
        
        req.user = decoded;
        next();
        



    }catch(error){
        console.log(error);
        return res.status(401).json({
            success:false,
            message:"Token Validation Error"
        });
    }
}

module.exports = validateToken;