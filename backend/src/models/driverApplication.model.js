
const mongoose = require("mongoose");

const driverApplicationSchema = new mongoose.Schema(
  {
    // Personal Details
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "buyer",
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
      enum: ["pending", "approved", "rejected"],
      default: "pending"
    },

    reason: {
      type: String,
      default: null
    },

    rejectionReason: {
      type: String,
      default: null
    },

    decidedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

const driverApplicationModel = mongoose.model("driverApplications", driverApplicationSchema);

module.exports = driverApplicationModel;

