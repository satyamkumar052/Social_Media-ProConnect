import DashboardLayout from '@/layout/DashboardLayout';
import UserLayout from '@/layout/UserLayout';
import Image from 'next/image';
import React, { useEffect, useState } from 'react';
import styles from "./index.module.css";
import { BASE_URL, clientServer } from '@/config';
import { useDispatch, useSelector } from 'react-redux';
import { getAboutUser, uploadProfilePhoto } from '@/config/redux/action/authAction';
import { getAllPosts } from '@/config/redux/action/postAction';


function UserProfile() {

    const dispatch = useDispatch();

    const authState = useSelector((state) => state.auth);
    const postReducer = useSelector((state) => state.posts);
    
    const [draft, setUserProfile] = useState(null);
    const userProfile = draft ?? authState.user;
    const userPosts = postReducer.posts.filter((post) =>
        post.userId && post.userId._id === authState.user?.userId?._id
    );
    const [photoError, setPhotoError] = useState("");

    const [isModalOpen, setIsModalOpen] = useState(false);

    const [workInputData, setWorkInputData] = useState({
        company : "",
        position : "",
        years : "",
    });
    const handleWorkInput = (e) => {

        const { name, value } = e.target;

        setWorkInputData({ ...workInputData, [name] : value })
    }

    // -------------------------------------education---------------------------------------

    const [workEducationData, setEducationInputData] = useState({
        school : "",
        degree : "",
        fieldOfStudy : "",
    });

    const handleEducationInput = (e) => {
        const {name,value} = e.target;

        setEducationInputData({ ...workEducationData, [name] : value})
    }

    // -------------------------------------education---------------------------------------

    useEffect(() => {
        dispatch(getAboutUser({token : localStorage.getItem("token")}));
        dispatch(getAllPosts());
    }, [dispatch])


    const updateProfilePicture = async (event) => {
        const file = event.target.files[0];
        event.target.value = "";
        if (!file || authState.uploadingPhoto) return;
        setPhotoError("");
        const token = localStorage.getItem("token");
        const result = await dispatch(uploadProfilePhoto(file));
        if (uploadProfilePhoto.rejected.match(result)) {
            setPhotoError("Could not upload your profile photo. Please try again.");
        } else if (token && localStorage.getItem("token") === token) {
            dispatch(getAboutUser({ token }));
        }
    }


    const updateProfileData = async () => {
        const request = await clientServer.post("/user_update", {
            token : localStorage.getItem("token"),
            name : userProfile.userId.name,
        })
        
        const response = await clientServer.post("/update_profile_data", {
            token : localStorage.getItem("token"),
            bio : userProfile.bio,
            currentPost : userProfile.currentPost,
            pastWork : userProfile.pastWork,
            education : userProfile.education,

        })

        const refreshed = await dispatch(getAboutUser({token : localStorage.getItem("token")}));
        if (getAboutUser.fulfilled.match(refreshed)) {
            setUserProfile(current => current === draft ? null : current);
        }
    }


    return (
        <UserLayout>
            <DashboardLayout>

                {authState.user?.userId && userProfile?.userId &&

                <div className={styles.container}>
                    <div className={styles.backDropContainer}>
                        <div className={styles.backDrop}>
                            <label htmlFor='profilePictureUpload' className={styles.backDrop_overlay}>
                                <p>Edit</p>
                            </label>
                            <input onChange={updateProfilePicture} disabled={authState.uploadingPhoto}
                                type="file" accept="image/*" id="profilePictureUpload" hidden />
                            <Image src={`${BASE_URL}/${encodeURIComponent(authState.user.userId.profilePicture)}`}
                                width={152} height={152} unoptimized alt="Profile photo" />
                        </div>
                    </div>

                    <div className={styles.profileContainer_details}>
                        {photoError && <p role="alert">{photoError}</p>}

                        <div style={{ display:"flex", gap:"0.7rem" }}>

                            <div style={{flex:"0.8"}}>
                                
                                <div style={{display:"flex", width:"fit-content", alignItems:"center", gap:"1.2rem"}}>
                                    <input className={styles.nameEdit} type="text" value={userProfile.userId.name} onChange={(e) =>
                                        setUserProfile({...userProfile, userId: {...userProfile.userId, name:e.target.value}})
                                    } />
                                    <p style={{color:"grey" }}>@{userProfile.userId.username}</p>
                                </div>



                                

                                <div>
                                    <textarea value={userProfile.bio} onChange={(e) =>
                                        setUserProfile({...userProfile, bio:e.target.value})
                                    } rows={Math.max(3,Math.ceil(userProfile.bio.length / 80))} style={{width:"90%"}} />
                                </div>



                            </div>

                            <div style={{flex:"0.2"}}>
                                <h3>Recent Activity</h3>
                                {
                                    userPosts.map((post) => {
                                        return (
                                            <div key={post._id} className={styles.postCard}>
                                                <div className={styles.card}>
                                                    <div className={styles.card_profileContainer}>

                                                        {post.media ? <Image src={`${BASE_URL}/${encodeURIComponent(post.media)}`}
                                                            width={52} height={52} unoptimized alt="" />
                                                         :
                                                         <div style={{width:"3.4rem", height:"3.4rem"}}></div>
                                                        }

                                                    </div>

                                                    <p>{post.body}</p>

                                                </div>
                                            </div>
                                        )
                                    })
                                }
                            </div>
                            
                        </div>
                        
                    </div>


                    <div className={styles.workHistory}>
                        <h4>Work History</h4>

                        <div className={styles.workHistoryContainer}>
                            {
                                userProfile.pastWork.map((work, index) => {
                                    return (
                                        <div key={index} className={styles.workHistoryCard}>
                                            <p style={{fontWeight:"bold", display:"flex", alignItems:"center", gap:"0.8rem"}}>{work.company} - {work.position}</p>
                                            <p>{work.years}</p>
                                        </div>
                                    )
                                })
                            }
                            <button onClick={()=>setIsModalOpen(!isModalOpen)} className={styles.addWorkButton}>Add Work</button>
                        </div>
                        
                    </div>


                    {draft &&
                        <div onClick={() => updateProfileData()} className={styles.updateProfileBtn}>
                            Update Profile
                        </div>
                    }


                </div>}


                {// pick from dashboard
                isModalOpen &&  
                
                <div onClick={() => {
                    setIsModalOpen(!isModalOpen)
                }} className={styles.commentContainer}>
                    <div onClick={(e) => {
                        e.stopPropagation()
                    }} className={styles.allCommentContainer}>
                        <input onChange={handleWorkInput} name='company' className={styles.inputField} type="text" placeholder='Enter Company' />
                        <input onChange={handleWorkInput} name='position' className={styles.inputField} type="text" placeholder='Enter Position' />
                        <input onChange={handleWorkInput} name='years' className={styles.inputField} type="number" placeholder='Years' />

                        <div onClick={() => {
                            setUserProfile({ ...userProfile, pastWork : [...userProfile.pastWork, workInputData]})
                            setIsModalOpen(false)
                        }} className={styles.updateProfileBtn}>
                            Save
                        </div>




                        {/* ---------------education----------------- */}

                        {/* <input onChange={handleEducationInput} name='school' className={styles.inputField} type="text" placeholder='Enter School' />
                        <input onChange={handleEducationInput} name='degree' className={styles.inputField} type="text" placeholder='Degree Name' />
                        <input onChange={handleEducationInput} name='fieldOfStudy' className={styles.inputField} type="text" placeholder='What field' />


                        <div onClick={() => {
                            setUserProfile({ ...userProfile, education : [...userProfile.education, workEducationData]})
                            setIsModalOpen(false)
                        }} className={styles.updateProfileBtn}>
                            Save
                        </div> */}

                        {/* ---------------education----------------- */}

                    </div>

                </div>

        }

            </DashboardLayout>
        </UserLayout>
    );
}

export default UserProfile;
