const adminModel = require("../models/admin.model");
const buyerModel = require("../models/buyer.model");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const config = require("../config/config");
const applicationModel = require("../models/applications.model");
const mongoose = require("mongoose");
const farmerModel = require("../models/farmer.model");
const driverApplicationModel = require("../models/driverApplication.model");
const driverModel = require("../models/driver.model");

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



async function listDriverApplications(req, res) {
    try {
        const applications = await driverApplicationModel
            .find({})
            .sort({ createdAt: -1 })
            .select("_id fullName email mobileNo address landMark vehicleType status createdAt updatedAt decidedAt rejectionReason reason drivingLicense documents")
            .lean();

        return res.status(200).json({ success: true, applications });
    } catch (error) {
        console.error("Could not load driver applications:", error);
        return res.status(500).json({
            success: false,
            message: "Could not load driver applications"
        });
    }
}

async function getDriverApplication(req, res) {
    const { id } = req.params;
    if (!mongoose.isObjectIdOrHexString(id)) {
        return res.status(400).json({ success: false, message: "Invalid application ID" });
    }

    try {
        const application = await driverApplicationModel.findById(id).lean();
        if (!application) {
            return res.status(404).json({ success: false, message: "Driver application not found" });
        }

        return res.status(200).json({ success: true, application });
    } catch (error) {
        console.error("Could not load driver application:", error);
        return res.status(500).json({
            success: false,
            message: "Could not load driver application"
        });
    }
}

async function decideDriverApplication(req, res, status) {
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
        const applicant = await driverApplicationModel.findById(id).select("userId");
        if (!applicant) {
            return res.status(404).json({ success: false, message: "Driver application not found" });
        }

        const driverAccount = await buyerModel.findOne({
            _id: applicant.userId,
            role: "driver"
        }).select("_id");
        if (!driverAccount) {
            return res.status(409).json({
                success: false,
                message: "The driver account for this application could not be found"
            });
        }

        const application = await driverApplicationModel.findOneAndUpdate(
            { _id: id, $or: [{ status: "pending" }, { status: { $exists: false } }] },
            {
                $set: {
                    status,
                    decidedAt: new Date(),
                    rejectionReason: status === "rejected" ? submittedReason : null
                }
            },
            { new: true, runValidators: true }
        );

        if (!application) {
            const existing = await driverApplicationModel.findById(id).select("status");
            if (!existing) {
                return res.status(404).json({ success: false, message: "Driver application not found" });
            }
            return res.status(409).json({
                success: false,
                message: "This application has already been reviewed"
            });
        }

        const accountUpdate = await buyerModel.updateOne(
            { _id: application.userId, role: "driver" },
            { $set: { verified: status } }
        );
        if (accountUpdate.matchedCount !== 1) {
            throw new Error("Driver account disappeared while the application was being reviewed");
        }

        if (status === "approved") {
            await driverModel.findOneAndUpdate(
                { driverId: application.userId },
                {
                    $set: {
                        driverId: application.userId,
                        fullName: application.fullName,
                        mobileNo: application.mobileNo,
                        email: application.email,
                        address: application.address,
                        landMark: application.landMark,
                        drivingLicense: application.drivingLicense,
                        vehicleType: application.vehicleType,
                        documents: application.documents,
                        status: "approved"
                    }
                },
                { upsert: true, new: true, runValidators: true }
            );
        }

        return res.status(200).json({ success: true, application });
    } catch (error) {
        console.error("Could not update driver application:", error);
        return res.status(500).json({
            success: false,
            message: "Could not update driver application"
        });
    }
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
                    rejectionReason: status === "rejected" ? submittedReason : null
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
            { $set: { verified: status === "approved" } }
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

// approve farmer application
async function applicationApproval(req,res){

    
    const {response,reason} = req.body;

    if(!response){
        return res.status(400).json({
            success:false,
            message:"Response for application is required"
        });
    }

    const sellerId = req.params.sellerId;

    const application = await applicationModel.findOne({
        sellerId
    });

    if(!application){
        return res.status(404).json({
            success:false,
            message:"Application not found"

        })
    }

    if(response === "accepted" || response === "approved"){
        

        application.status = "approved";
        await application.save();

        if(application.status === "approved"){
            const user = await buyerModel.findOne({
                _id:application.sellerId
            },{verified:1,_id:1});

            user.verified = true;
            await user.save();

            if(!user){
                return res.status(404).json({
                    success:false,
                    message:"Something went wrong, User not found during approval"
                });
            }

             const user_data = {
                sellerId:application.sellerId,
                fullName:application.fullName,
                aadharNo:application.aadharNo,
                farmOwnerShip:application.farmOwnerShip,
                farmDocument:application.farmDocument,
                farmerPhoto:application.farmerPhoto,
                aadharCard:application.aadharCard,
                verified:true

            }

            const farmer = await farmerModel.insertOne(user_data);

            return res.status(201).json({
                success:true,
                message:"Application accepted Successfully"
            })



        }



    }else{
            
            application.status = "rejected",
            application.reason = reason;
            await application.save();

            return res.status(200).json({
                success:true,
                message:"Application rejected Successfully"
            });

        }

    


}

// approve driver application
async function driverApplicationApproval(req,res){

    
    const {response,reason} = req.body;

    if(!response){
        return res.status(400).json({
            success:false,
            message:"Response for application is required"
        });
    }

    const driverId = req.params.driverId;

    const application = await driverApplicationModel.find({
        driverId
    });

    if(!application){
        return res.status(404).json({
            success:false,
            message:"Application not found"

        })
    }

    if(response === "accepted" || response === "approved"){
        

        application.status = "approved";
        await application.save();

        if(application.status === "approved"){
            const user = await buyerModel.findOne({
                _id:application.driverId
            },{verified:1,_id:1});

            user.verified = true;
            await user.save();

            if(!user){
                return res.status(404).json({
                    success:false,
                    message:"Something went wrong, User not found during approval"
                });
            }

             const user_data = {
                driverId:application.driverId,
                fullName:application.fullName,
                mobileNo:application.mobileNo,
                email:application.email,
                address:application.address,
                landMark:application.landMark,
                drivingLicense:{
                    licenseNumber:application.drivingLicense.licenseNumber,
                    licenseImage:application.drivingLicense.licenseImage
                },
                vehicleType:application.vehicleType,
                documents:{
                    aadhaarImage:application.documents.aadhaarImage,
                    driverImage:application.documents.driverImage
                },
                status:application.status


            }

            const driver = await driverModel.insertOne(user_data);

            return res.status(201).json({
                success:true,
                message:"Application accepted Successfully"
            })



        }



    }else{
            
            application.status = "rejected",
            application.reason = reason;
            await application.save();

            return res.status(200).json({
                success:true,
                message:"Application rejected Successfully"
            });

        }

    


}


module.exports = {
    adminLogin,
    listFarmerApplications,
    getFarmerApplication,
    applicationApproval,
    decideFarmerApplication,
    listDriverApplications,
    getDriverApplication,
    decideDriverApplication,
    driverApplicationApproval
};