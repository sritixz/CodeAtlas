import express from express
import cors from cors

const app = express()
app.use(expresss.json())

app.use(cors({
    origin:'http://localhost:5173'

}))



const PORT = process.env.PORT || 5000;
app.use(PORT,()=>{
 console.log(`Server running on ${PORT}`)

})