import { generateResponse } from "../config/openRouter.js"
import extractJson from "../utils/extractJson.js"

export const getCurrentUser=async (req,res)=>{
    try {
        if(!req.user){
            return res.status(401).json({message:"not authenticated"})
        }
        return res.json(req.user)
    } catch (error) {
        return res.status(500).json({message:`get current user error ${error}`})
    }
}
