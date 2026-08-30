import { createSlice } from "@reduxjs/toolkit";


const userSlice = createSlice({
    name: "user",
    initialState: {
        userData: null,
        // False until the initial /current-user check settles. Guards against
        // RequireAuth bouncing a signed-in user to /auth on a hard refresh,
        // when userData is momentarily null but the session is still unknown.
        sessionChecked: false,
    },
    reducers: {
        setUserData: (state, action) => {
            state.userData = action.payload
            // App dispatches this in a finally block, so it fires on both the
            // signed-in and signed-out outcomes of the session check.
            state.sessionChecked = true
        }
    }
})

export const { setUserData } = userSlice.actions

export default userSlice.reducer
