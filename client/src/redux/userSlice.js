import { createSlice } from "@reduxjs/toolkit";

const userSlice=createSlice({
    name:"user",
    initialState:{
        userData:null
    },
    reducers:{
        setUserData:(state,action)=>{
          state.userData=action.payload
        },
        updateUserCredits:(state,action)=>{
          if (state.userData && typeof action.payload === "number") {
            state.userData.credits = action.payload
          }
        }
    }

})

export const {setUserData, updateUserCredits}=userSlice.actions
export default userSlice.reducer