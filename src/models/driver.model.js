
const mongoose = require("mongoose");

const driverSchema = new mongoose.Schema(
  {
    // Personal Details
    driverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "buyers",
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
    }

    
  },
  {
    timestamps: true
  }
);

const driverModel = mongoose.model("drivers", driverSchema);

module.exports = driverModel;



