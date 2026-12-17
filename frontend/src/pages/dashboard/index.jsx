import { getAboutUser, getAllUsers } from '@/config/redux/action/authAction';
import { deletePost, getAllComments, getAllPosts, incrementLike, postComment } from '@/config/redux/action/postAction';
import DashboardLayout from '@/layout/DashboardLayout';
import UserLayout from '@/layout/UserLayout';
import Link from 'next/link';
import Image from 'next/image';
import PostComposer from '@/Components/PostComposer';
import Avatar from '@/Components/Avatar';
import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux'; 
import styles from "./index.module.css";
import { BASE_URL } from '@/config';
import { resetPostId } from '@/config/redux/reducer/postReducer';


function Dashboard() {
    const authState = useSelector((state) => state.auth);
    const postState = useSelector((state) => state.posts);

    const dispatch = useDispatch();

    const [commentText, setCommentText] = useState("");
    const [likingPostId, setLikingPostId] = useState(null);

    useEffect(() => {
        if(authState.isTokenThere) {
            dispatch(getAllPosts());
            dispatch(getAboutUser({token : localStorage.getItem("token")}));
        }
        
    }, [authState.isTokenThere, dispatch]);

    useEffect(() => {
        if(!authState.all_profiles_fetched) {
            dispatch(getAllUsers());
        }

    }, [authState.all_profiles_fetched, dispatch]);

    if(authState.user?.userId) {
        return (
    <UserLayout>
        
        <DashboardLayout>
        
            <div className={styles.wrapper}>
                <PostComposer user={authState.user.userId} />
                <section className={styles.postsContainer} aria-label="Feed">
                    <h1>Your <em>feed</em></h1>
                    {postState.isError ? (
                        <p className={styles.notice} role="alert">
                            Could not load posts.{" "}
                            <button type="button" onClick={() => dispatch(getAllPosts())}>Try again</button>
                        </p>
                    ) : !postState.postFetched ? (
                        <p role="status" className={styles.notice}>Loading posts...</p>
                    ) : postState.posts.length === 0 && (
                        <div className={styles.notice}>
                            <strong>No posts yet</strong>
                            <p>Share the first post or <Link href="/discover">discover people</Link> to connect with.</p>
                        </div>
                    )}
                    {postState.posts.map((post) => {
                        if (!post.userId) return null;
                        const deleteStatus = postState.deleteStatus[post._id];
                        return (
                            <div key={post._id} className={styles.singleCard}>
                                <div className={styles.singleCard_profileContainer}>
                                    <Avatar user={post.userId} />
                                    <div>
                                        <div style={{display:"flex", gap:"1.2em", justifyContent:"space-between"}}>

                                            <p style={{fontWeight:"bold"}}>{post.userId.name}</p>
                                            
                                            {
                                                post.userId._id === authState.user.userId._id &&
                                                <button
                                                    type="button"
                                                    className={styles.deleteButton}
                                                    aria-label="Delete post"
                                                    disabled={deleteStatus === "pending"}
                                                    onClick={() => dispatch(deletePost({ post_id: post._id }))}
                                                >
                                                <svg aria-hidden="true" width="21" height="21" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                                </svg>
                                                </button>
                                            }

                                        </div>
                                        <p style={{color:"grey"}}>@{post.userId.username}</p>
                                        {deleteStatus === "failed" && (
                                            <p role="alert" className={styles.deleteError}>
                                                Could not delete this post. Please try again.
                                            </p>
                                        )}
                                        <p className={styles.postBody}>{post.body}</p>


                                        <div className={styles.singleCard_image}>
                                            {post.media && (
                                                <Image src={`${BASE_URL}/${encodeURIComponent(post.media)}`}
                                                    width={640} height={480} unoptimized alt="" />
                                            )}
                                        </div>


                                        <div className={styles.optionContainer}> 
                                                        {/*  like, comment, share option  */}
                                                {(() => {
                                                    const currentUserId = authState.user?.userId?._id;
                                                    const isLiked = Array.isArray(post.likedBy) && post.likedBy.some((id) => String(typeof id === 'object' ? id._id || id : id) === String(currentUserId));
                                                    return (
                                                        <div onClick={async () => {
                                                            if (likingPostId === post._id) return;
                                                            setLikingPostId(post._id);
                                                            try {
                                                                await dispatch(incrementLike({post_id:post._id}));
                                                                await dispatch(getAllPosts());
                                                            } finally {
                                                                setLikingPostId(null);
                                                            }
                                                        }} className={styles.singleOption_optionContainer} style={isLiked ? { color: "#2563eb", fontWeight: "600" } : {}}>
                                                            <svg xmlns="http://www.w3.org/2000/svg" fill={isLiked ? "currentColor" : "none"} viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="size-6">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M6.633 10.25c.806 0 1.533-.446 2.031-1.08a9.041 9.041 0 0 1 2.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 0 0 .322-1.672V2.75a.75.75 0 0 1 .75-.75 2.25 2.25 0 0 1 2.25 2.25c0 1.152-.26 2.243-.723 3.218-.266.558.107 1.282.725 1.282m0 0h3.126c1.026 0 1.945.694 2.054 1.715.045.422.068.85.068 1.285a11.95 11.95 0 0 1-2.649 7.521c-.388.482-.987.729-1.605.729H13.48c-.483 0-.964-.078-1.423-.23l-3.114-1.04a4.501 4.501 0 0 0-1.423-.23H5.904m10.598-9.75H14.25M5.904 18.5c.083.205.173.405.27.602.197.4-.078.898-.523.898h-.908c-.889 0-1.713-.518-1.972-1.368a12 12 0 0 1-.521-3.507c0-1.553.295-3.036.831-4.398C3.387 9.953 4.167 9.5 5 9.5h1.053c.472 0 .745.556.5.96a8.958 8.958 0 0 0-1.302 4.665c0 1.194.232 2.333.654 3.375Z" />
                                                            </svg>&nbsp;&nbsp;
                                                            {post.likes}
                                                        </div>
                                                    );
                                                })()}
                                                <div onClick={() => {
                                                    dispatch(getAllComments({post_id : post._id}))
                                                }} className={styles.singleOption_optionContainer}>
                                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="size-6">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a5.969 5.969 0 0 1-.474-.065 4.48 4.48 0 0 0 .978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z" />
                                                    </svg>
                                                </div>
                                                <div onClick={() => {
                                                    const text = encodeURIComponent(post.body);
                                                    const uri = encodeURIComponent("linkedin.in");

                                                    const twitterUrl = `https://twitter.com/intent/tweet?text=${text}&url=${uri}`;

                                                    window.open(twitterUrl, "_blank");
                                                }} className={styles.singleOption_optionContainer}>
                                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="size-6">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
                                                    </svg>
                                                </div>

                                        </div>


                                    </div>
                                </div>

                            </div>
                        )
                    })}
                </section>
            </div>

        {
            // comment pop up
            postState.postId !== "" &&  
            
            <div onClick={() => {
                dispatch(resetPostId())
            }} className={styles.commentContainer}>
                <div onClick={(e) => {
                    e.stopPropagation()
                }} className={styles.allCommentContainer}>
                    
                    {postState.comments.length==0 && <h2>No Comments</h2> }


                    {postState.comments.length !==0 && 

                     //  how a single comment has to be displayed
                        <div className={styles.commentList}>   
                            
                            {postState.comments.map((comment, index) => {
                                return (

                                    <div style={{paddingBlock:"0.8rem"}} className={styles.singleComment} key={comment._id}>
                                        <div className={styles.singleComment_profileContainer}>
                                            {/* <img src={`${BASE_URL}/${comment.userId.profilePicture}`} /> */}
                                            <div>
                                                <p style={{fontWeight:"bold"}}>{comment.userId.name}</p>
                                                <p>@{comment.userId.username}</p>
                                            </div>
                                        </div>
                                        <p>{comment.body}</p>
                                    </div>
                                
                                )
                            })}
                        </div>
                    
                    }


                    {/* create a new comment on a post */}
                    <div className={styles.postCommentContainer}>
                        <input type="text" value={commentText} onChange={(e)=> setCommentText(e.target.value)} placeholder='Comment' />
                        <div onClick={async () => {
                            await dispatch(postComment({ post_id : postState.postId, body : commentText }))
                            await dispatch(getAllComments({ post_id : postState.postId }))
                            setCommentText("")
                        }} className={styles.postCommentConatiner_commentBtn}>
                            <p>Comment</p>
                        </div>
                    </div>

                    
                </div>
                
            </div>

        }

        </DashboardLayout>

    </UserLayout>
        );
    } else {

        return (
            <UserLayout>
               
               <DashboardLayout>
                
                <h2>Loading...</h2>
    
               </DashboardLayout>
    
            </UserLayout>
        );

    }

}

export default Dashboard;
