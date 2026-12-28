 const multer = require("multer");

const upload = multer({
    storage:multer.memoryStorage(),
    limits:{
        files:4
    }
});


module.exports = upload;