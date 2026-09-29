import {Router} from "express"

const router = Router();

router.get('/health',(req,res)=>{
    res.json({status :"Ok"})
})


export default router;