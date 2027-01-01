const applicationModel = require("../models/applications.model");
const orderModel = require("../models/order.model");
const buyerModel = require("../models/buyer.model");
const uploadFile = require("../services/stroge.service");
const {getIO} = require("../sockets/socket");
const driverApplicationModel = require("../models/driverApplication.model");

// seller application
async function sellerApplication(req,res){

    const decoded = req.user;

    if(decoded.role !== "seller"){
        return res.status(401).json({
            success:false,
            message:"You are not a seller"
        });
    }
    const isApplicationExist = await applicationModel.findOne({
        sellerId:decoded.id
    },{sellerId:1,status:1});

    if(isApplicationExist && (isApplicationExist.status === "pending" || isApplicationExist.status === "approved")){
        return res.status(409).json({
            success:false,
            message:"Application already Sumbitted"
        })
    }else{
        await applicationModel.deleteOne({
            sellerId:decoded.id
        })
    }
    const user = await buyerModel.findById(decoded.id);

    if(!user){
        return res.status(404).json({
            success:false,
            message:"User Not Found"
        });
    }
    const sellerId = user._id;
    const fullName = user.fullName;
    const email = user.email;
    const mobileNo = user.mobileNo;
    const address = user.address;

    const {gender,aadharNo,farmOwnerShip} = req.body;

    if(!gender || !aadharNo || !farmOwnerShip){
        return res.status(400).json({
            success:false,
            message:"Please fill required details"
        })
    }

    const {aadharCard,farmDocument,farmerPhoto,farmerHousePhoto} = req.files;
    
    if(!aadharCard || !farmDocument || !farmerPhoto || !farmerHousePhoto){
        return res.status(400).json({
            success:false,
            message:"Please sumbit all required documents"
        });
    }
    const images = [
    req.files?.aadharCard?.[0],
    req.files?.farmDocument?.[0],
    req.files?.farmerPhoto?.[0],
    req.files?.farmerHousePhoto?.[0]
];

const results = await Promise.all(
    images.map(file => uploadFile.uploadFile(file))
);


const urls = results.map((result)=>{
    return result.url

})



const application = await applicationModel.insertOne({
    sellerId,
    fullName,
    email,
    mobileNo,
    address,
    gender,
    aadharNo,
    farmOwnerShip,
    aadharCard:urls[0],
    farmDocument:urls[1],
    farmerPhoto:urls[2],
    farmerHousePhoto:urls[3]
});

getIO().emit("newApplication", {
    type: "farmer",
    id: String(application._id),
    name: application.fullName,
    submittedAt: new Date().toISOString()
});
 
return res.status(201).json({
    success:true,
    message:"Application Sumbitted Successfully"
});

}

//get seller application
async function getSellerApplicationStatus(req, res) {
    const application = await applicationModel
        .findOne({ sellerId: req.user.id })
        .sort({ createdAt: -1 })
        .select("_id status createdAt decidedAt rejectionReason");

    if (!application) {
        return res.status(200).json({
            success: true,
            status: "none",
            application: null
        });
    }

    return res.status(200).json({
        success: true,
        status: application.status || "pending",
        application: {
            _id: application._id,
            createdAt: application.createdAt,
            decidedAt: application.decidedAt,
            rejectionReason: application.rejectionReason
        }
    });
}
 
// get my orders
async function getMyOrders(req,res){
    const decoded = req.user;

    try{
        const orders = await orderModel.find({
            sellerId:decoded.id
        })

        if(!orders){
            return res.status(404).json({

                success:"false",
                message:"No order available"

            })
        }

        return res.status(200).json({
            success:true,
            message:"Order Fetched Successfully",
            orders
        })
    }catch(error){

        console.log("My order error: ",error);

        return res.status(500).json({
            success:false,
            message:"Internal server error"
        })
    }
}

// update order status
async function updateOrderStatus(req,res){
    const decoded = req.user;

    try{

        const {orderId,status} = req.body
        if (!orderId || typeof status !== "string") {
         return res.status(400).json({
        success: false,
        message: "Order ID and status are required"
         });
        }



    const order = await orderModel.findOne({
    _id: orderId,
    sellerId: decoded.id
     });
    

    if(!order){
        return res.status(404).json({
            success:false,
            message:"Order not found"
        });
    }
    const nextStatus = {
    pending: "processing",
    confirmed: "processing",
    processing: "shipped",
    shipped: "delivered"
    };
    
if (nextStatus[order.orderStatus] !== status) {
    return res.status(409).json({
        success: false,
        message: "Invalid order status transition"
    });
}
    order.orderStatus = status
    await order.save();

    return res.status(200).json({
        success:true,
        message:"Order Status Updated Successfully",
        status:order.orderStatus
    })
    
    }catch(error){
        console.log("Update Order Status Error: ",error);

        return res.status(500).json({
            success:false,
            message:"Internal Server error"
        })
    }
}

// show available drivers
// async function showDrivers(req,res){
//     const decoded = req.user;
//     const orderId = req.params.orderId;

   
// }
module.exports = { sellerApplication, getSellerApplicationStatus, getMyOrders,updateOrderStatus};
