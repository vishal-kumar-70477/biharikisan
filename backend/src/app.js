const express = require("express");
require("./config/config");
const cookieParser = require("cookie-parser")
const path =require("path")
const productsRouter= require("./routes/products.routes")

const buyerAuthRouter = require("./routes/buyerAuth.routes")
const buyerFeaturesRouter = require('./routes/buyerFeatures.routes')
// seller routes
const sellerRouter = require("./routes/farmerFeatures.routes");

// driver routes
const driverRouter = require("./routes/driverFeatures.routes");



const app = express();


// Health Check API
app.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "BihariKisan server is running",
        status: "OK",
        timestamp: new Date().toISOString()
    });
});

app.set("view engine","ejs");
app.set("views", path.join(__dirname, "../../frontend/views"));

app.use(express.static(path.join(__dirname, "../../frontend/public")));
app.use(express.urlencoded({extended:true}));
app.use(express.json());
app.use(cookieParser());
app.use("/biharikisan/auth",buyerAuthRouter)


// driver features routes
app.use("/biharikisan/driver",driverRouter);


// seller feature routes
app.use("/biharikisan/seller",productsRouter)
app.use("/biharikisan/buyer",buyerFeaturesRouter)

// admin routes
const adminRouter = require("./routes/admin.routes")
app.use("/biharikisan/admin",adminRouter);

app.use("/biharikisan/seller", sellerRouter);
app.use("/biharikisan/admin", require("../../frontend/routes/adminPages.routes"));
app.use("/", require("../../frontend/routes/pages.routes"));

module.exports = app;
