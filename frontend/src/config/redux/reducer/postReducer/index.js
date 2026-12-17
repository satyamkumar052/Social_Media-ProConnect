import { createSlice } from "@reduxjs/toolkit";
import { createPost, deletePost, getAllComments, getAllPosts } from "../../action/postAction";




const initialState = {
    posts : [],
    isError : false,
    postFetched : false,
    pendingPost: null,
    deleteStatus: {},
    isLoading : false,
    LoggedIn : false,
    message : "",
    comments : [],
    postId : ""
}


const postSlice = createSlice({
    name : "posts",
    initialState,
    reducers : {
        reset : () => initialState,
        resetPostId : (state) => {
            state.postId = ""
        },
        
    },

    extraReducers : (builder) => {

        builder
            .addCase(createPost.pending, (state, action) => {
                state.pendingPost = action.meta.arg.file ? "photo" : "text";
            })
            .addCase(deletePost.pending, (state, action) => {
                state.deleteStatus[action.meta.arg.post_id] = "pending";
            })
            .addCase(deletePost.fulfilled, (state, action) => {
                const id = action.meta.arg.post_id;
                delete state.deleteStatus[id];
                state.posts = state.posts.filter(post => post._id !== id);
            })
            .addCase(deletePost.rejected, (state, action) => {
                state.deleteStatus[action.meta.arg.post_id] = "failed";
            })
            .addCase(getAllPosts.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "Fetching all the posts...";
            })
            .addCase(getAllPosts.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isError = false;
                state.postFetched = true;
                state.posts = action.payload.posts.reverse();
            })
            .addCase(getAllPosts.rejected, (state,action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })
            .addCase(getAllComments.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isError = false;
                state.postId = action.payload.post_id;
                state.comments = action.payload.comments;
            })
            .addMatcher(createPost.settled, (state) => {
                state.pendingPost = null;
            })

    }
})


export const { resetPostId } = postSlice.actions;

export default postSlice.reducer;
