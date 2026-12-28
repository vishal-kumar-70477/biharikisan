const config = require("../config/config");
const adminModel = require("../models/admin.model");
const bcrypt = require("bcrypt")
const mongoose = require("mongoose");

async function connectToDb(){
    await mongoose.connect(config.MONGO_URI);
    console.log("Connected to admin db");

}


async function createAdmin(fullName,email,password){

    try{
        if(!fullName){
            console.log("Please enter fullName");
        }
        else if(!email){
            console.log("Please enter email");
        }
        else if(!password){
            console.log("Please enter password");
        }
    
        const isAdminExist = await adminModel.findOne({
            email
        });
    
        if(isAdminExist){
            console.log("Admin already exist");
        }
    
        const hashPassword = await bcrypt.hash(password,10);

        await adminModel.insertOne({
            fullName,
            email,
            password:hashPassword
        });
        console.log("Admin Created Successfully");



    }catch(error){
        console.log("Something Went Wrong");
    }

}
const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error("Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD before creating an admin");
}
connectToDb().then(() => createAdmin(ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD))
    .finally(() => mongoose.disconnect());
