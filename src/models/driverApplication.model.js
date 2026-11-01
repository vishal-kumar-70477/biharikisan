
const mongoose = require("mongoose");

const driverApplicationSchema = new mongoose.Schema(
  {
    // Personal Details
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    fullName: {
      type: String,
      required: true,
      trim: true
    },

    mobileNo: {
      type: String,
      required: true
    },

    email: {
      type: String,
      lowercase: true,
      trim: true
    },

    address: {
      type:Object,
      required:true
    },

    landMark:{
        type:String,
        required:true
    },

    // Driving Licence
    drivingLicense: {
      licenseNumber: {
        type: String,
        required: true,
        unique: true
      },

      licenseImage: {
        type:String,
        required:true
      }
    },

    // Vehicle Details
    
      vehicleType: {
        type: String,
        enum: ["tractor", "truck", "pickup", "other"]
      },

      
    

    // Additional Documents
    documents: {
      aadhaarImage: String,
      driverImage: String
    },

    // Verification
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending"
    },

    rejectionReason: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true
  }
);

const driverApplicationModel = mongoose.model("driverApplications", driverApplicationSchema);

module.exports = driverApplicationModel;


