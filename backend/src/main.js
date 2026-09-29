import express from "express";
import cors from "cors";

import { settings } from "./config.js";
import healthRouter from "./routes/health.js";
import generateRouter from "./routes/generate.js";

const app = express();

app.use(express.json());

// Allow the frontend (opened as a static file, or served on any local port)
// to call this API. Wide-open for local dev - tighten this for production.
app.use(cors());

app.use(healthRouter);
app.use(generateRouter);

app.listen(settings.port, () => {
  console.log(`Smart README Generator backend running on http://localhost:${settings.port}`);
});

// mongoose.connect((process.env.MONGO_URI)
// .then(()=>{
//     console.log(`MongoDB connected to PORT ${PORT}`)

//     })
// .catch((err)=>{
//     console.log(`MongoDB unableto connect to PORT ${PORT}`)

//     })    
// )