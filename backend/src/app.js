const express = require("express");
require("./config/config");
const connectDb = require("./config/db");
const cookieParser = require("cookie-parser")
const path =require("path")
const productsRouter= require("./routes/products.routes")
const chatRouter = require("./routes/chat.routes")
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


async function ensureDatabase(req, res, next) {
    try {
        await connectDb();
        next();
    } catch (error) {
        console.error("Database middleware error:", error.name);

        if (error instanceof ReferenceError) {
            console.error("Reference error:", error.message);
        }

        return res.status(503).json({
            success: false,
            message: "Database connection failed"
        });
    }
}

app.use("/biharikisan", ensureDatabase);

app.use("/biharikisan/auth",buyerAuthRouter)
app.use("/biharikisan/auth",chatRouter)

// driver features routes
app.use("/biharikisan/driver",driverRouter);


// seller feature routes
app.use("/biharikisan/seller",productsRouter)

/*kisan MItra bot */
app.use("/biharikisan/buyer",buyerFeaturesRouter)

// admin routes
const adminRouter = require("./routes/admin.routes")
app.use("/biharikisan/admin",adminRouter);

app.use("/biharikisan/seller", sellerRouter);
app.use("/biharikisan/admin", require("../../frontend/routes/adminPages.routes"));

app.use("/", (req, res, next) => {
    if (!req.cookies.refreshToken ||
        ["/", "/dash/register", "/payment",
         "/dash/register/farmerDash"].includes(req.path)) {
        return next();
    }

    return ensureDatabase(req, res, next);
}, require("../../frontend/routes/pages.routes"));

module.exports = app;
