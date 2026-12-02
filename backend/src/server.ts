import http from "http";
import app from "./app";

const PORT = process.env.PORT || 5000;

const httpServer = http.createServer(app);

httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});