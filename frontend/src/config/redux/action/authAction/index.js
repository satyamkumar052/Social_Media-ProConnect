import { clientServer } from "@/config";
import { createAsyncThunk } from "@reduxjs/toolkit";



export const loginUser = createAsyncThunk(
    "user/login",
    async (user, thunkAPI) => {
        try {
            
            const response = await clientServer.post("/login", {
                email : user.email,
                password : user.password
            });

            if(response.data.token) {
                localStorage.setItem("token", response.data.token);
            } else {
                return thunkAPI.rejectWithValue({message: "Sign-in failed. Please try again."});
            }

            return response.data;


        } catch (err) {
            return thunkAPI.rejectWithValue(err.response?.data ?? {message: "Could not reach ProConnect. Please try again."});
        }
    }
);


export const registerUser = createAsyncThunk(
    "user/register",
    async (user, thunkAPI) => {
        
        try {
            
            await clientServer.post("/register", {
                username: user.username,
                password: user.password,
                email: user.email,
                name: user.name,
            })

        } catch (err) {
            return thunkAPI.rejectWithValue(err.response?.data ?? {message: "Could not reach ProConnect. Please try again."});
        }

    }
)


export const uploadProfilePhoto = createAsyncThunk(
    "user/uploadProfilePhoto",
    async (file) => {
        const formData = new FormData();
        formData.append("profile_picture", file);
        formData.append("token", localStorage.getItem("token"));
        await clientServer.post("/update_profile_picture", formData);
    }
);

export const getAboutUser = createAsyncThunk(
    "user/getAboutUser",
    async (user, thunkAPI) => {

        try {
            
            const response = await clientServer.get("/get_user_and_profile", {
                params : {
                    token : user.token,
                },
            })

            return thunkAPI.fulfillWithValue(response.data);

        } catch (err) {
            return thunkAPI.rejectWithValue(err.response.data);
        }
    }
)


export const getAllUsers = createAsyncThunk(
    "user/getAllUsers",
    async(user, thunkAPI) => {

        try {

            const response = await clientServer.get("/user/get_all_users");

            return thunkAPI.fulfillWithValue(response.data);
            
        } catch (err) {
            return thunkAPI.rejectWithValue(err.response.data);
        }
    }
)


export const sendConnectionRequest = createAsyncThunk(
    "user/sendConnectionRequest",
    async(user, thunkAPI) => {

        try {

            const response = await clientServer.post("/user/send_connection_request", {
                token : localStorage.getItem("token"),
                connectionId : user.connectionId
            })

            thunkAPI.dispatch(getConnectionRequest({token:user.token}));

            return thunkAPI.fulfillWithValue(response.data);
            
        } catch (err) {
            return thunkAPI.rejectWithValue(err.response.data);
        }
        
    }
)

// maine kisko request bheja
export const getConnectionRequest = createAsyncThunk(
    "user/getConnectionRequest",
    async(user, thunkAPI) => {
        try {

            const response = await clientServer.get("/user/get_connection_requests", {
                params : {
                    token : user.token
                }
            })


            return thunkAPI.fulfillWithValue(response.data.connections);
            
        } catch (err) {
            return thunkAPI.rejectWithValue(err.response.data.message);
        }
    }
) 


// kisne muje request bheja
export const getMyConnectionsRequests = createAsyncThunk(
    "user/getMyConnectionsRequests",
    async(user, thunkAPI) => {

        try {

            const response = await clientServer.get("/user/user_connection_request", {
                params:{
                    token : user.token
                }
            })

            return thunkAPI.fulfillWithValue(response.data);
            
        } catch (err) {
            return thunkAPI.rejectWithValue(err.response.data.message);
        }

    }
)

export const getPendingConnectionRequests = createAsyncThunk(
    "user/getPendingConnectionRequests",
    async(user, thunkAPI) => {

        try {
            const response = await clientServer.get("/user/get_pending_connection_requests", {
                params: {
                    token: user.token
                }
            });

            return thunkAPI.fulfillWithValue(response.data.pendingRequests);
        } catch (err) {
            return thunkAPI.rejectWithValue(err.response?.data?.message || err.message);
        }

    }
)

// accept connection
export const AcceptConnection = createAsyncThunk(
    "user/AcceptConnection",
    async(user, thunkAPI) => {
        try {

            const response = await clientServer.post("/user/accept_connection_request", {
                token : user.token,
                requestId : user.connectionId,
                action_type : user.action_type
            })

            thunkAPI.dispatch(getConnectionRequest({token:localStorage.getItem("token")}));
            thunkAPI.dispatch(getMyConnectionsRequests({token:localStorage.getItem("token")}));
            thunkAPI.dispatch(getPendingConnectionRequests({token:localStorage.getItem("token")}));

            return thunkAPI.fulfillWithValue(response.data);
            
        } catch (err) {
            return thunkAPI.rejectWithValue(err.response.data.message);
        }
    }
)


