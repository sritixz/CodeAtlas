import express from express
import cors from cors

const app = express()
app.use(expresss.json())

app.use(cors({
    origin:'http://localhost:5173',
           'http://localhost:5174'
}))



const PORT = process.env.PORT || 5000;
app.use(PORT,()=>{
 console.log(`Server running on ${PORT}`)

})

// mongoose.connect((process.env.MONGO_URI)
// .then(()=>{
//     console.log(`MongoDB connected to PORT ${PORT}`)

//     })
// .catch((err)=>{
//     console.log(`MongoDB unableto connect to PORT ${PORT}`)

//     })    
// )