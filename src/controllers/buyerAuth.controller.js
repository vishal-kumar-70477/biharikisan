const buyerModle = require("../models/buyer.model")
const sessionModel = require("../models/session.model")
const jwt = require("jsonwebtoken")
const config = require("../config/config")
const argon2 = require("argon2")
const crypto = require("crypto")
const bcrypt = require("bcrypt")
const buyerModel = require("../models/buyer.model")
const otpModel = require("../models/otp.model")
const { generateOtp, generateOtpHtml } = require("../utils/utils")
const sendEmail = require("../services/email.service")
const { log } = require("console")
const { ref } = require("process")
const { decode } = require("punycode")


// register
async function register(req, res) {
    const { fullName, email, mobileNo, address, role, password } = req.body;


    const isBuyerExist = await buyerModle.findOne({
        $or: [{ fullName }, { mobileNo }, { email }]
    })

    if (isBuyerExist) {
        return res.status(409).json({
            success: false,
            message: "User already exist"
        })
    }

    const hashPassword = await bcrypt.hash(password, 10);

    const buyer = await buyerModel.create({
        fullName,
        email,
        mobileNo,
        address,
        role,
        password: hashPassword,
        verified: (role == "seller" || role == "driver") ? "pending" : undefined,

    });

    const otp = String(generateOtp());
    const otpHtml = generateOtpHtml(otp)
    const otpHash = await crypto.createHash("sha256").update(otp).digest("hex")
    const otpDoc = await otpModel.create({
        email,
        userID: buyer._id,
        otpHash
    })

    try {
         await sendEmail({
            to:email,
            subject:"OTP VERIFICATION",
            html:otpHtml
        })    
    } catch (error) {
        await otpModel.deleteOne({ _id: otpDoc._id })
        await buyerModel.deleteOne({ _id: buyer._id })
        console.error("Registration email failed:", error)
        return res.status(502).json({
            success: false,
            message: "Account could not be created because the OTP email could not be sent"
        })
    }



    res.status(200).json({
        success: true,
        message: "User Registered Successfully",

    })





}


// otp verification
async function otpVerification(req, res) {
    const { email, otp } = req.body;

    const otpHash = await crypto.createHash("sha256").update(otp).digest("hex");

    const otpDoc = await otpModel.findOne({
        email,
        otpHash
    });

    if (!otpDoc) {
        return res.status(400).json({
            success: false,
            message: "Invalid Otp"
        });

    }

    const user = await buyerModel.findByIdAndUpdate(otpDoc.userID, {
        isEmailVerified: true
    });


    await otpModel.deleteMany({
        email
    })

    // refreshToken
    const refreshToken = jwt.sign({
        id: user._id,
        role: user.role
    }, config.JWT_SECRET_KEY, {
        expiresIn: "7d"
    })

    // access token
    const acessToken = jwt.sign({
        id: user._id,
        role: user.role
    }, config.JWT_SECRET_KEY, {
        expiresIn: "15m"
    })
    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });

    const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

    const session = sessionModel.create({
        userId: user._id,
        refreshTokenHash,
        ip: req.ip,
        userAgent: req.headers["user-agent"]
    })

    return res.status(201).json({
        success: true,
        message: "Email verified successfully",


    })

}


// login
async function login(req, res) {
    const { email, password } = req.body;

    const isUserExist = await buyerModel.findOne({
        email
    })

    if (!isUserExist) {
        return res.status(404).json({
            success: false,
            message: "user not found"
        })
    }

    const isPasswordCorrect = await bcrypt.compare(password, isUserExist.password);

    if (!isPasswordCorrect) {
        return res.status(401).json({
            success: "false",
            message: "Incorrect password"
        })
    }

    // refreshToken
    const refreshToken = jwt.sign({
        id: isUserExist._id,
        role: isUserExist.role
    }, config.JWT_SECRET_KEY, {
        expiresIn: "7d"
    });

    const accessToken = jwt.sign({
        id: isUserExist._id,
        role: isUserExist.role
    }, config.JWT_SECRET_KEY, {
        expiresIn: "15m"
    });

    const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });
    const session = await sessionModel.create({
        userId: isUserExist._id,
        refreshTokenHash,
        ip: req.ip,
        userAgent: req.headers["user-agent"]
    })

    let dashboard;

    if (isUserExist.role === "buyer") {
        dashboard = "/buyerDash";
    }
    else if (isUserExist.role === "seller") {
        dashboard = "/farmerDash";
    }
    else if (isUserExist.role === "driver") {
        dashboard = "/driverDash";
    }
    else {
        return res.status(400).json({
            success: false,
            message: "Invalid user role"
        });
    }

    return res.status(200).json({
        success: true,
        message: "Logged in successfully",
        role: isUserExist.role,
        dashboard: dashboard
    });



}

// logout
async function logout(req, res) {
    const refreshToken = req.cookies.refreshToken;
    res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict"
    });

    if (refreshToken) {
        try {
            jwt.verify(refreshToken, config.JWT_SECRET_KEY);
            const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");
            await sessionModel.updateOne(
                { refreshTokenHash, revoked: false },
                { $set: { revoked: true } }
            );
        } catch (error) {
            if (error.name !== "JsonWebTokenError" && error.name !== "TokenExpiredError") {
                console.error("Could not revoke logout session:", error);
                return res.status(500).json({
                    success: false,
                    message: "Could not complete logout"
                });
            }
        }
    }

    return res.status(200).json({
        success: true,
        message: "Logout successfully"
    });
}










module.exports = { register, otpVerification, login, logout };