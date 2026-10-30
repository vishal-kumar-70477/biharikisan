const mongoose = require("mongoose")

const pendingResSchema = new mongoose.Schema({
    fullName:{
        type:String,
       
        required:true
    },
    email:{
        type:String,
        unique:true,
        required:[true,"Email is required"]
    },
    mobileNo:{
        type:Number,
        unique:true,
        required:true
    },
    address:{
        type:Object,
        required:true
    },
    role:{
        type:String,
        enum:["seller","buyer","driver"],
        default:"buyer"
    },
    password:{
          type:String,

    },
    isEmailVerified:{
        type:Boolean,
        default:false
    },
    verified:{
        type:String,
        default:undefined
    },
    address2:{
        type:Object
    }
})

const pendingResModel = new mongoose.model("pendingRestrations",pendingResSchema);




module.exports = pendingResModel;