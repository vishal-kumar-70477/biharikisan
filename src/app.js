const express = require("express");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser")
const path =require("path")
const productsRouter= require("./routes/products.routes")

const config = require("./config/config");
const buyerModel = require("./models/buyer.model");
const adminModel = require("./models/admin.model");
const productModel = require("./models/products.model");
const orderModel = require("./models/order.model");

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

const formatAddress = (address) => {
    if (!address || typeof address !== "object") return "Address not provided";
    const parts = [address.village, address.district, address.state].filter(
        (part) => typeof part === "string" && part.trim()
    );
    return parts.join(", ") || "Address not provided";
};

app.set("view engine","ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(__dirname, "public")));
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

app.get("/dash/register", (req, res) => {
    res.render("login/register");
});

app.get("/", (req, res) => {
    res.render("dashboard/dash");
});

app.get("/profile", async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;
        if (!refreshToken) return res.redirect("/");

        const decoded = jwt.verify(refreshToken, config.JWT_SECRET_KEY);
        let account;
        if (decoded.role === "admin") {
            account = await adminModel.findById(decoded.id).select("fullName email role").lean();
        } else {
            account = await buyerModel.findById(decoded.id).select("fullName email mobileNo address role").lean();
        }

        if (!account || account.role !== decoded.role) return res.redirect("/");

        const name = account.fullName || "User";
        const address = account.address;
        const addressText = address && typeof address === "object"
            ? Object.values(address).filter(Boolean).join(", ")
            : address;
        return res.render("profile", {
            profile: {
                fullName: name,
                initials: name.split(/\s+/).filter(Boolean).map(part => part[0]).join("").slice(0, 2).toUpperCase(),
                email: account.email,
                mobileNo: account.mobileNo,
                address: addressText,
                role: account.role
            }
        });
    } catch (error) {
        if (error.name !== "JsonWebTokenError" && error.name !== "TokenExpiredError") {
            console.error("Could not load account profile:", error);
        }
        return res.redirect("/");
    }
});



app.use("/biharikisan/seller",sellerRouter);
// farmer product upoload
app.get("/farmerProduct", async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.redirect("/");
        }

        const decoded = jwt.verify(
            refreshToken,
            config.JWT_SECRET_KEY
        );

        const user = await buyerModel.findById(decoded.id);

        if (!user) {
            return res.redirect("/");
        }

        const data = {
            userName: user.fullName,
            address: formatAddress(user.address)
        };

        res.render("farmer/farmerProduct", { data });

    } catch (error) {
        console.log(error);
        res.redirect("/");
    }
});

app.get("/buyerDash", async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.redirect("/");
        }

        const decoded = jwt.verify(
            refreshToken,
            config.JWT_SECRET_KEY
        );

        const user = await buyerModel.findById(decoded.id);

        if (!user) {
            return res.redirect("/");
        }

        const allOrders = await orderModel.find({
            buyerId: decoded.id
        }).sort({ createdAt: -1 });

        const recentOrders = allOrders.slice(0, 6).map(order => ({
            id: order._id,
            image: order.productImageUri || "",
            name: order.productDesc || "Fresh Produce",
            seller: order.sellerName || "Verified Seller",
            quantity: order.quantity || 0,
            amount: Number(order.totalAmount || 0),
            paymentStatus: order.paymentStatus || "pending",
            orderStatus: order.orderStatus || "pending"
        }));

        const dashboardStats = {
            activeOrders: allOrders.filter(order => {
                const status = (order.orderStatus || "pending").toLowerCase();
                return !["delivered", "cancelled"].includes(status);
            }).length,
            completedOrders: allOrders.filter(order => {
                const status = (order.orderStatus || "pending").toLowerCase();
                return status === "delivered";
            }).length,
            totalSpent: allOrders.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0),
            savedSellers: 0
        };

        const data = {
            userName: user.fullName,
             address: user.address.village + "," + user.address.state
        };

        res.render("buyer/buyerDash", {
            data,
            orders: recentOrders,
            dashboardStats
        });

    } catch (error) {
        console.log(error);
        res.redirect("/");
    }
});

app.get("/driverDash", async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.redirect("/");
        }

        const decoded = jwt.verify(
            refreshToken,
            config.JWT_SECRET_KEY
        );

        const user = await buyerModel.findById(decoded.id);

        if (!user) {
            return res.redirect("/");
        }

        const data = {
            userName: user.fullName,
             address: user.address.village + "," + user.address.state
        };

        res.render("driver/driverDash", { data });

    } catch (error) {
        console.log(error);
        res.redirect("/");
    }
});

app.get("/farmerDash", async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.redirect("/");
        }

        const decoded = jwt.verify(
            refreshToken,
            config.JWT_SECRET_KEY
        );

        const user = await buyerModel.findById(decoded.id);

        if (!user) {
            return res.redirect("/");
        }

        const data = {
            userName: user.fullName,
            address: formatAddress(user.address)
        };

        res.render("farmer/farmerDash", { data});

    } catch (error) {
        console.log(error);
        res.redirect("/");
    }
});

// Keep the old dashboard URL working for existing clients/bookmarks.
app.get("/dash/register/farmerDash", (req, res) => {
    res.redirect("/farmerDash");
});

app.get("/allproduct", async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.redirect("/");
        }

        const decoded = jwt.verify(
            refreshToken,
            config.JWT_SECRET_KEY
        );

        const user = await buyerModel.findById(decoded.id);

        if (!user) {
            return res.redirect("/");
        }

        const data = {
            userName: user.fullName,
            address: user.address.village + "," + user.address.state
        };

        res.render("buyer/allProduct", { data});

    } catch (error) {
        console.log(error);
        res.redirect("/");
    }
});

app.get("/viewproduct/:id", async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.redirect("/");
        }

        const decoded = jwt.verify(
            refreshToken,
            config.JWT_SECRET_KEY
        );

        // Logged-in buyer
        const user = await buyerModel.findById(decoded.id);

        if (!user) {
            return res.redirect("/");
        }

        // Product find
        const product = await productModel.findById(req.params.id);

        if (!product) {
            return res.status(404).send("Product not found");
        }

        // Farmer / Seller find using sellerId
        const farmer = await buyerModel.findById(product.sellerId);

        if (!farmer) {
            return res.status(404).send("Farmer not found");
        }

        const data = {
            // Buyer data
            userName: user.fullName,
            address:
                user.address.village + ", " + user.address.state,

            // Farmer data
            farmerName: farmer.fullName,
            farmerAddress:
                farmer.address.village + ", " + farmer.address.state
        };

        res.render("buyer/viewsProduct", {
            data,
            productId: req.params.id
        });

    } catch (error) {
        console.log(error);
        res.redirect("/");
    }
});

app.get("/allproduct", async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.redirect("/");
        }

        const decoded = jwt.verify(
            refreshToken,
            config.JWT_SECRET_KEY
        );

        const user = await buyerModel.findById(decoded.id);

        if (!user) {
            return res.redirect("/");
        }

        const data = {
            userName: user.fullName,
            address: user.address.village + "," + user.address.state
        };

        res.render("buyer/allProduct", { data});

    } catch (error) {
        console.log(error);
        res.redirect("/");
    }
});

//review Summary
app.get("/orderSummery", async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.redirect("/");
        }

        const decoded = jwt.verify(
            refreshToken,
            config.JWT_SECRET_KEY
        );

        const user = await buyerModel.findById(decoded.id);

        if (!user) {
            return res.redirect("/");
        }

        const data = {
            userName: user.fullName,
             address: user.address.village + "," + user.address.state
        };

        res.render("buyer/orderSummary", { data });

    } catch (error) {
        console.log(error);
        res.redirect("/");
    }
});


//cart
app.get("/cart", async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.redirect("/");
        }

        const decoded = jwt.verify(
            refreshToken,
            config.JWT_SECRET_KEY
        );

        const user = await buyerModel.findById(decoded.id);

        if (!user) {
            return res.redirect("/");
        }

        const data = {
            userName: user.fullName,
             address: user.address.village + "," + user.address.state
        };

        res.render("buyer/cart", { data });

    } catch (error) {
        console.log(error);
        res.redirect("/");
    }
});


//payment
app.get("/orderconform", async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.redirect("/");
        }

        const decoded = jwt.verify(
            refreshToken,
            config.JWT_SECRET_KEY
        );

        const user = await buyerModel.findById(decoded.id);

        if (!user) {
            return res.redirect("/");
        }

        const data = {
            userName: user.fullName,
             address: user.address.village + "," + user.address.state
        };

        res.render("buyer/orderConform", { data });

    } catch (error) {
        console.log(error);
        res.redirect("/");
    }
});

app.get("/payment", (req, res) => {
    res.render("buyer/payment");
});

app.get("/buyer/myorder", async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.redirect("/");
        }

        const decoded = jwt.verify(
            refreshToken,
            config.JWT_SECRET_KEY
        );

        const user = await buyerModel.findById(decoded.id);

        if (!user) {
            return res.redirect("/");
        }

        const data = {
            userName: user.fullName,
             address: user.address.village + "," + user.address.state
        };

        res.render("buyer/myOrder", { data });

    } catch (error) {
        console.log(error);
        res.redirect("/");
    }
});

app.get("/farmer/allproduct", async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.redirect("/");
        }

        const decoded = jwt.verify(
            refreshToken,
            config.JWT_SECRET_KEY
        );

        const user = await buyerModel.findById(decoded.id);

        if (!user) {
            return res.redirect("/");
        }

        const data = {
            userName: user.fullName,
            address: formatAddress(user.address)
        };

        res.render("farmer/allProduct", { data });

    } catch (error) {
        console.log(error);
        res.redirect("/");
    }
});

app.get("/farmerVerification", async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.redirect("/");
        }

        const decoded = jwt.verify(
            refreshToken,
            config.JWT_SECRET_KEY
        );

        const user = await buyerModel.findById(decoded.id);

        if (!user) {
            return res.redirect("/");
        }

        const data = {
        userName: user.fullName,
        email: user.email,
        mobileNo: user.mobileNo,
        address: formatAddress(user.address)
        };

        res.render("farmer/farmerVerification", { data });

    } catch (error) {
        console.log(error);
        res.redirect("/");
    }
});
app.get("/adminDashboard", async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.redirect("/");
        }

        const decoded = jwt.verify(
            refreshToken,
            config.JWT_SECRET_KEY
        );

        const admin = await adminModel.findById(decoded.id);

        if (!admin || decoded.role !== "admin") {
            return res.redirect("/");
        }

        const data = {
            userName: admin.fullName,
            email: admin.email,
            role: admin.role
        };

        res.render("admin/adminDashboard", { data });

    } catch (error) {
        console.log(error);
        res.redirect("/");
    }
});



app.get("/farmerVerification", async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.redirect("/");
        }

        const decoded = jwt.verify(
            refreshToken,
            config.JWT_SECRET_KEY
        );

        const user = await buyerModel.findById(decoded.id);

        if (!user) {
            return res.redirect("/");
        }

        const data = {
            userName: user.fullName,
             address: user.address.village + "," + user.address.state
        };

        res.render("admin/farmerVerification", { data });

    } catch (error) {
        console.log(error);
        res.redirect("/");
    }
});

app.get("/farmerOrders", async (req, res) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            return res.redirect("/");
        }

        const decoded = jwt.verify(
            refreshToken,
            config.JWT_SECRET_KEY
        );

        const user = await buyerModel.findById(decoded.id);

        if (!user) {
            return res.redirect("/");
        }

        const data = {
            userName: user.fullName,
             address: user.address.village + "," + user.address.state
        };

        res.render("farmer/farmerOrders", { data });

    } catch (error) {
        console.log(error);
        res.redirect("/");
    }
});


module.exports = app;
