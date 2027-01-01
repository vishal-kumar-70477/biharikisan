const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

const rootEnvPath = path.resolve(__dirname, "../../../.env");
const backendEnvPath = path.resolve(__dirname, "../../.env");
dotenv.config({ path: fs.existsSync(rootEnvPath) ? rootEnvPath : backendEnvPath });

if(!process.env.MONGO_URI){
    throw new Error("mongodb connection url is not defined");
    
}
else if(!process.env.JWT_SECRET_KEY){
    throw new Error("jwt secret key is not defined")

}
else if(!process.env.GOOGLE_CLIENT_ID){
    throw new Error("google client id is not defined")
}
else if(!process.env.GOOGLE_CLIENT_SECRET){
    throw new Error("google client secret is not defined")

}
else if(!process.env.GOOGLE_REFRESH_TOKEN){
    throw new Error("google refresh token is not defined")
}
else if(!process.env.SENDER){
    throw new Error("google user is not defined")
}
else if(!process.env.IMAGEKIT_PRIVATE_KEY){
    throw new Error("image kit private key is required")
}
else if(!process.env.EMAIL_API_KEY){
    throw new Error("Email api key is not defined")
}
// A missing assistant key should not prevent the marketplace from starting.
const config = {
    MONGO_URI:process.env.MONGO_URI,
    JWT_SECRET_KEY:process.env.JWT_SECRET_KEY,
    GOOGLE_CLIENT_ID:process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET:process.env.GOOGLE_CLIENT_SECRET,
    GOOGLE_REFRESH_TOKEN:process.env.GOOGLE_REFRESH_TOKEN,
    SENDER:process.env.SENDER,
    IMAGEKIT_PRIVATE_KEY:process.env.IMAGEKIT_PRIVATE_KEY,
    EMAIL_API_KEY:process.env.EMAIL_API_KEY,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_MODEL: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    PINECONE_API_KEY : process.env.PINECONE_API_KEY
}


module.exports = config;
