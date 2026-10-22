const mongoose = require("mongoose");

const adminSchema = new mongoose.Schema({
    fullName:{
        type:String,
        required:true
    },
    email:{
        type:String,
        match:/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        trim:true,
        required:true,
        lowercase:true,
        unique:true

    },
    password:{
        type:String,
        required:true
    },
    role:{
        type:String,
        default:"admin",
        immutable:true
    }
});

const adminModel = mongoose.model("admins",adminSchema);

module.exports = adminModel;