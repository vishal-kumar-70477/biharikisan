const mongoose  = require("mongoose");

const applicationSchema = new mongoose.Schema({

    // personal details
    sellerId:{
        type:mongoose.Schema.Types.ObjectId,
        required:true
    },
    fullName:{
        type:String,
        required:true
    },
    gender:{
        type:String,
        enum:["Male","Female","Other"],
        required:true
    },
    aadharNo:{
        type:String,
        required:true
    },
    mobileNo:{
        type:Number,
        required:true
    },
    email:{
        type:String,
        match:/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        trim:true,
        lowercase:true,
        required:true

    },
    address:{
        type:Object,
        required:true
    },

    // farm  details
    farmOwnerShip:{
        type:String,
        enum:["Owned","Leased","Shared"],
        required:true
    },
        status: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending"
    },
    decidedAt: {
        type: Date,
        default: null
    },
    rejectionReason: {
        type: String,
        default: ""
    },
   // required documents
   aadharCard:{
    type:String,
    required:true

   },
   farmDocument:{
    type:String,
    required:true
   },
   farmerPhoto:{
    type:String,
    required:true
   },
   farmerHousePhoto:{
    type:String,
    required:true
   }

}, { timestamps: true });

const applicationModel = mongoose.model("applications",applicationSchema);

module.exports = applicationModel;