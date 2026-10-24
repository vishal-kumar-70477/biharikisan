const adminModel = require("../models/admin.model");
const buyerModel = require("../models/buyer.model");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const config = require("../config/config");
const applicationModel = require("../models/applications.model");
const mongoose = require("mongoose");

// admin login

async function adminLogin(req, res) {
    const email = (req.body.email || "").trim().toLowerCase();
    const password = req.body.password || "";

    if (!email) {
        return res.status(400).json({
            success: false,
            message: "Email is required"
        });
    }

    if (!password) {
        return res.status(400).json({
            success: false,
            message: "Password is required"
        });
    }

    const admin = await adminModel.findOne({ email });

    if (!admin) {
        return res.status(404).json({
            success: false,
            message: "Admin not found"
        });
    }

    const isPasswordValid = await bcrypt.compare(password, admin.password);

    if (!isPasswordValid) {
        return res.status(401).json({
            success: false,
            message: "Incorrect password"
        });
    }

    const refreshToken = jwt.sign({
        id: admin._id,
        role: admin.role
    }, config.JWT_SECRET_KEY, {
        expiresIn: "7d"
    });

    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "Lax",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });

    if (req.accepts("html")) {
        return res.redirect("/biharikisan/admin/dashboard");
    }

    return res.status(200).json({
        success: true,
        message: "Admin Logged In"
    });
}

async function getApplication(req,res){
    const applications = await applicationModel.find({});

    return applications
}

async function listFarmerApplications(req, res) {
    try {
        const applications = await applicationModel
            .find({})
            .sort({ createdAt: -1 })
            .select("_id fullName email mobileNo farmOwnerShip status createdAt decidedAt rejectionReason")
            .lean();

        return res.status(200).json({ success: true, applications });
    } catch (error) {
        console.error("Could not load farmer applications:", error);
        return res.status(500).json({
            success: false,
            message: "Could not load farmer applications"
        });
    }
}

async function getFarmerApplication(req, res) {
    const { id } = req.params;
    if (!mongoose.isObjectIdOrHexString(id)) {
        return res.status(400).json({ success: false, message: "Invalid application ID" });
    }

    try {
        const application = await applicationModel.findById(id).lean();
        if (!application) {
            return res.status(404).json({ success: false, message: "Farmer application not found" });
        }

        return res.status(200).json({ success: true, application });
    } catch (error) {
        console.error("Could not load farmer application:", error);
        return res.status(500).json({
            success: false,
            message: "Could not load farmer application"
        });
    }
}

async function decideFarmerApplication(req, res, status) {
    const { id } = req.params;
    if (!mongoose.isObjectIdOrHexString(id)) {
        return res.status(400).json({ success: false, message: "Invalid application ID" });
    }

    const submittedReason = status === "rejected" && req.body && typeof req.body.reason === "string"
        ? req.body.reason.trim()
        : "";
    if (status === "rejected" && submittedReason.length < 5) {
        return res.status(400).json({
            success: false,
            message: "Rejection reason must be at least 5 characters"
        });
    }
    if (submittedReason.length > 500) {
        return res.status(400).json({ success: false, message: "Rejection reason must be 500 characters or fewer" });
    }

    try {
        const application = await applicationModel.findOneAndUpdate(
            { _id: id, $or: [{ status: "pending" }, { status: { $exists: false } }] },
            {
                $set: {
                    status,
                    decidedAt: new Date(),
                    rejectionReason: submittedReason
                }
            },
            { new: true, runValidators: true }
        );

        if (!application) {
            const existing = await applicationModel.findById(id).select("status");
            if (!existing) {
                return res.status(404).json({ success: false, message: "Farmer application not found" });
            }
            return res.status(409).json({
                success: false,
                message: "This application has already been reviewed"
            });
        }

        await buyerModel.updateOne(
            { _id: application.sellerId },
            { $set: { verified: status } }
        );

        return res.status(200).json({ success: true, application });
    } catch (error) {
        console.error("Could not update farmer application:", error);
        return res.status(500).json({
            success: false,
            message: "Could not update farmer application"
        });
    }
}

function approveFarmerApplication(req, res) {
    return decideFarmerApplication(req, res, "approved");
}

function rejectFarmerApplication(req, res) {
    return decideFarmerApplication(req, res, "rejected");
}


module.exports = {
    adminLogin,
    getApplication,
    listFarmerApplications,
    getFarmerApplication,
    approveFarmerApplication,
    rejectFarmerApplication
};