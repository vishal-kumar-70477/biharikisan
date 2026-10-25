const mongoose = require("mongoose");

const farmerSchema = new mongoose.Schema({
    sellerId:{
        type:mongoose.Schema.Types.ObjectId,
        unique:true,
        required:true
    },
    fullName:{
        type:String,
        required:true
    },
    aadharNo:{
        type:String,
        unique:true
    },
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
   verified:{
    type:Boolean
   }

},{
    timestamps:true
});

const farmerModel = mongoose.model("farmers",farmerSchema);

module.exports = farmerModel;