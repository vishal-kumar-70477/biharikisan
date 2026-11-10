const driverApplicationModel = require("../models/driverApplication.model");
const buyerModel = require("../models/driverApplication.model");
const uploadFile = require("../services/stroge.service");

// driver application api
async function driverApplication(req,res){

    const decoded = req.driver;

    try{
        
        const isApplicationExist = await driverApplicationModel.findOne({
            userId: decoded.id,
            status: { $in: ["pending", "approved", "accepted"] }
        });

        if(isApplicationExist){
            return res.status(409).json({
                success:false,
                message:"Application already sumbitted"
            })
        }

        const userId = decoded.id;
        const {fullName,email,mobileNo,address,landMark,licenseNumber,vehicleType} = req.body;

        if(!fullName || !email || !mobileNo || !address || !landMark || !licenseNumber || !vehicleType){

            return res.status(400).json({
                success:false,
                message:"Please fill required field"
            });

        }

        const {licenseImage, aadhaarImage, driverImage} = req.files;

        if(!licenseImage || !aadhaarImage || !driverImage){

            return res.status(400).json({
                success:false,
                message:"All documents are required"
            })
        }

        const images = [
            req.files?.licenseImage?.[0],
            req.files?.aadhaarImage?.[0],
            req.files?.driverImage?.[0],
          
        ];

     const results = await Promise.all(
        images.map(file => uploadFile.uploadFile(file))
     );

     const urls = results.map((result)=>{
        return result.url
 
     });

     const drivingLicense = {
        licenseImage:urls[0],
        licenseNumber
     }

     const documents = {
        aadhaarImage:urls[1],
        driverImage:urls[0]
     }

        

        const driver = await driverApplicationModel.insertOne({
            userId:decoded.id,
            fullName,
            mobileNo,
            email,
            address,
            landMark,
            drivingLicense,
            vehicleType,
            documents

        });

        return res.status(201).json({
            success:true,
            message:"Application Sumbitted Successully"
        })




    }catch(error){

        console.log("Driver Application Error: ",error);

        return res.status(500).json({
            success:false,
            message:"Internal Server Error"
        });
    }


}




module.exports = {driverApplication}