import { createSlice } from "@reduxjs/toolkit";
import { getAboutUser, getAllUsers, getConnectionRequest, getMyConnectionsRequests, getPendingConnectionRequests, loginUser, registerUser, uploadProfilePhoto } from "../../action/authAction";



const initialState = {
    user : undefined,
    isError : false,
    isSuccess : false,
    isLoading : false,
    LoggedIn : false,
    message : "",
    isTokenThere : false,
    profileFetched : false,
    uploadingPhoto: false,
    connections : [],
    connectionRequest : [],
    pendingConnectionRequests : [],
    all_users : [],
    all_profiles_fetched : false,
}


const authSlice = createSlice({
    name : "auth",
    initialState,
    reducers : {
        reset : () => initialState,
        handleLoginUser : (state) => {
            state.message = "hello"
        },
        emptyMessage: (state) => {
            state.message = ""
        },
        setTokenIsThere : (state) => {
            state.isTokenThere = true
        },
        setTokenIsNotThere : (state) => {
            state.isTokenThere = false
        }
    },
    
    extraReducers : (builder) => {

        builder
            .addCase(uploadProfilePhoto.pending, (state) => {
                state.uploadingPhoto = true;
            })
            .addCase(loginUser.pending, (state) => {
                state.isLoading = true
                state.message = "Knocking the door..."
            })
            .addCase(loginUser.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isError = false;
                state.isSuccess = true;
                state.LoggedIn = true;
                state.message = "Login is Succesful";
            })
            .addCase(loginUser.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })
            .addCase(registerUser.pending, (state) => {
                state.isLoading = true
                state.message = "Registering you..."
            })
            .addCase(registerUser.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isError = false;
                state.isSuccess = true;
                state.LoggedIn = false;
                state.message = { message : "Registration is Succesful, Please Login"};
            })
            .addCase(registerUser.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })
            .addCase(getAboutUser.fulfilled, (state, action) => {
                state.user = action.payload.userProfile;
                state.isError = false;
                state.isLoading = false;
                state.profileFetched = true;
            })
            .addCase(getAllUsers.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isError = false;
                state.all_profiles_fetched = true;
                state.all_users = action.payload.profiles;
            })
            .addCase(getConnectionRequest.fulfilled, (state, action) => {  // maine kisko request bheja
                state.connections = action.payload;
            })
            .addCase(getConnectionRequest.rejected, (state, action) => {
                state.message = action.payload;
            })
            .addCase(getMyConnectionsRequests.fulfilled, (state, action) => {  // kisne muje request bheja
                state.connectionRequest = action.payload;
            })
            .addCase(getMyConnectionsRequests.rejected, (state, action) => {
                state.message = action.payload;
            })
            .addCase(getPendingConnectionRequests.fulfilled, (state, action) => {
                state.pendingConnectionRequests = action.payload;
            })
            .addCase(getPendingConnectionRequests.rejected, (state, action) => {
                state.message = action.payload;
            })
            .addMatcher(uploadProfilePhoto.settled, (state) => {
                state.uploadingPhoto = false;
            })
                        
            
    }

});

export const { reset, emptyMessage, setTokenIsThere, setTokenIsNotThere } = authSlice.actions;

export default authSlice.reducer;
