const express = require("express");
const jwt = require("jsonwebtoken");
const router = express.Router();
const config = require("../../backend/src/config/config");
const buyerModel = require("../../backend/src/models/buyer.model");
const adminModel = require("../../backend/src/models/admin.model");
const productModel = require("../../backend/src/models/products.model");
const orderModel = require("../../backend/src/models/order.model");

const formatAddress = (address) => {
    if (!address || typeof address !== "object") return "Address not provided";
    const parts = [address.village, address.district, address.state].filter(
        (part) => typeof part === "string" && part.trim()
    );
    return parts.join(", ") || "Address not provided";
};

router.get("/dash/register", (req, res) => {
    res.render("login/register");
});

router.get("/login-with-otp", (req, res) => {
    res.render("login/email-login");
});

router.get("/login-with-otp/verify", (req, res) => {
    const email = String(req.query.email || "").trim();
    if (!email) return res.redirect("/login-with-otp");
    res.render("login/otp-verification", { email });
});

router.get("/", (req, res) => {
    res.render("dashboard/dash");
});

router.get("/profile", async (req, res) => {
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




// farmer product upoload
router.get("/farmerProduct", async (req, res) => {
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

router.get("/buyerDash", async (req, res) => {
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

router.get("/driverDash", async (req, res) => {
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
            address: user.address.village + "," + user.address.state,
            verificationStatus: ["pending", "approved", "rejected"].includes(user.verified)
                ? user.verified
                : user.verified === true ? "approved" : "pending"
        };

        res.render("driver/driverDash", { data });

    } catch (error) {
        console.log(error);
        res.redirect("/");
    }
});

router.get("/farmerDash", async (req, res) => {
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
router.get("/dash/register/farmerDash", (req, res) => {
    res.redirect("/farmerDash");
});

router.get("/allproduct", async (req, res) => {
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

router.get("/viewproduct/:id", async (req, res) => {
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

router.get("/orderSummery", async (req, res) => {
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
router.get("/cart", async (req, res) => {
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
router.get("/orderconform", async (req, res) => {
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

router.get("/payment", (req, res) => {
    res.render("buyer/payment");
});

router.get("/buyer/myorder", async (req, res) => {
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

router.get("/farmer/allproduct", async (req, res) => {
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

router.get("/farmerVerification", async (req, res) => {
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
router.get("/adminDashboard", async (req, res) => {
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



router.get("/farmerOrders", async (req, res) => {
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

module.exports = router;
