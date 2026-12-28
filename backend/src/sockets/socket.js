const {Server} = require("socket.io");
const {getApplication} = require("../controllers/admin.controller");

let io;
async function initializeSocket(server){
    io = new Server(server);

    io.on("connection",async (socket)=>{
        console.log("RTC Initiate")
        try{
            const result = await getApplication();
            io.emit("message",result);
        }catch(error){
            console.error("Error fetching applications:", error);
            socket.emit("applicationsError", {
                message: "Could not load applications"
            });
        }
        
    })

    return io;


}

async function getIO(){
    if(!io){
        throw new Error("Socket.io has not been initialized");
    }
    return io;

}

module.exports = {initializeSocket,getIO};