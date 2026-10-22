const adminModel = require("../models/admin.model");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const config = require("../config/config");
const applicationModel = require("../models/applications.model");


// admin login

async function adminLogin(req,res){
    const {email,password} = req.body;

    if(!email){
        return res.status(400).json({
            success:false,
            message:"Email is required"
        })
    }
    else if(!password){
        return res.status(400).json({
            success:false,
            message:"Password is required"
        })
    }

    const admin = await adminModel.findOne({
        email

    });
  
    if(!admin){
        return res.status(404).json({
            success:false,
            message:"Admin not found"
        });
    }

    const isPasswordValid = await bcrypt.compare(password,admin.password);

    if(!isPasswordValid){
        return res.status.json({
            success:false,
            message:"Incoorect Password"
        })
    }

    const refreshToken = jwt.sign({
        id:admin._id,
        role:admin.role
    },config.JWT_SECRET_KEY,{
        expiresIn:"7d"
    });

    res.cookie("refreshToken",refreshToken,{
        httpOnly:true,
        secure:true,
        sameSite:"Strict",
        maxAge:7*24*60*60*1000
    });

    return res.status(200).json({
        success:true,
        message:"Admin Logged In"
    });




}

async function getApplication(req,res){
    const applications = await applicationModel.find({});

    return applications
}



module.exports = {adminLogin,getApplication};