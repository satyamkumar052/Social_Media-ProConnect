import { clientServer } from "@/config";
import { createAsyncThunk } from "@reduxjs/toolkit";



export const getAllPosts = createAsyncThunk(
    "post/getAllPosts",
    async( _ ,thunkAPI) => {
        try {
            
            const response = await clientServer.get("/posts");

            if(!response.data) {
                return thunkAPI.rejectWithValue({message : "can't get posts"});
            }

            return thunkAPI.fulfillWithValue(response.data);

        } catch (err) {
            return thunkAPI.rejectWithValue(err.response.data);
        }
    }
)


export const createPost = createAsyncThunk(
    "post/createPost",
    async ({ file, body }) => {
        const formData = new FormData();
        formData.append("token", localStorage.getItem("token"));
        formData.append("body", body);
        if (file) formData.append("media", file);

        await clientServer.post("/post", formData);
    }
);

export const deletePost = createAsyncThunk(
    "post/deletePost",
    async ({ post_id }) => {
        await clientServer.delete("/delete_post", {
            data: { token: localStorage.getItem("token"), post_id }
        });
    },
    {
        condition: ({ post_id }, { getState }) =>
            getState().posts.deleteStatus[post_id] !== "pending"
    }
);


export const incrementLike = createAsyncThunk(
    "post/increaseLike",
    async (post, thunkAPI) => {
        try {
            
            const response = await clientServer.post("/increment_post_like", {
                post_id : post.post_id,
                token : localStorage.getItem("token")
            });

            return thunkAPI.fulfillWithValue(response.data);

        } catch (err) {
            return thunkAPI.rejectWithValue(err.response.data);
        }
    }
)



export const getAllComments = createAsyncThunk(
    "post/getAllComments",
    async (post, thunkAPI) => {
        try {

            const response = await clientServer.get("/get_comments", {
                params : {
                    post_id : post.post_id
                }
            })
            
            return thunkAPI.fulfillWithValue({ comments : response.data, post_id : post.post_id })

        } catch (err) {
            return thunkAPI.rejectWithValue(err.response.data);
        }
    }
)


export const postComment = createAsyncThunk(
    "post/postComment",
    async (commentData, thunkAPI) => {
        try {

            const response = await clientServer.post("/comment", {
                token : localStorage.getItem("token"),
                post_id : commentData.post_id,
                commentBody : commentData.body
            })

            return thunkAPI.fulfillWithValue(response.data);
            
        } catch (err) {
            return thunkAPI.rejectWithValue(err.response.data);
        }
    }
)
