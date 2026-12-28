const app = require("./src/app")
const connectDb = require("./src/config/db")
const http = require("http");
const {initializeSocket} = require("./src/sockets/socket");
const server = http.createServer(app);

connectDb().catch(() => {
    console.log("Database connection will be retried on request");
});

const io = initializeSocket(server);

server.listen(3000,()=>{
    console.log("Server is listening at port 3000");
})