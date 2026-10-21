import {Globe, Moon,LucideMail,LockKeyhole,EyeIcon,EyeOff,UserRoundIcon, LogIn} from "lucide-react";
import {useState} from "react";
import arrow_down from '../assets/arrow_down.svg';
import { FcGoogle } from "react-icons/fc";
import { FaFacebookF } from "react-icons/fa";
import app_logo from "../assets/website_logo.jpg";


type AuthMode = "signIn" | "signUp";

function Authentication(){

    const language = "English";

    const [showPassword, setShowPassword] = useState(true);

    const authContent = {

        signIn: {
            title: "Welcome back",
            subtitle: "Sign in to continue to RemoveBG",
        },

        signUp: {
            title: "Welcome to RemoveBG",
            subtitle: "Create an account to get started.",
        },

    };

    const [authMode, setAuthMode] = useState<AuthMode>("signIn");



    return (
        <>

            <section className={"authentication"}>

                <div className={"top_title"}>

                    <div className={"title_1"} >

                        <img id={"web_logo"} src={app_logo} alt="logo" />
                        Remove <span>BG</span>

                    </div>

                    <div className={"general_req"}>

                        <Globe  className={"globe_icon"}  style={{marginRight:"8px",color:"grey"}} />

                        <div className={"language"}>
                            {language}

                            <img src={arrow_down} />

                        </div>

                        <Moon style={{marginLeft:"12px",color:"grey"}}  />



                    </div>


                </div>

                <section className={"main-section"}>

                    <div className={"main-section__container"}>

                        <div className={"title_auth"}>

                            {authContent[authMode].title}

                        </div>

                        <div className={"auth_desc"}>

                            {authContent[authMode].subtitle}

                        </div>

                        <div className={"auth_btns"}>

                            <button className={`auth_btn ${ authMode === "signIn" ? "active" : ""  }` } onClick={() => setAuthMode("signIn")}>

                                Sign In

                            </button>

                            <button className={`auth_btn ${ authMode ==="signUp" ? "active" :" "   } `} onClick={()=>setAuthMode("signUp")}>

                                Sign Up

                            </button>


                        </div>

                        <div className="social_login">

                            <button className="social_btn">
                                <FcGoogle size={24} />
                                Continue with Google
                            </button>

                            <button className="social_btn">
                                <FaFacebookF size={22} color="#1877F2" />
                                Continue with Facebook
                            </button>


                        </div>

                        <div className="divider">
                            <span>or sign { authMode === "signIn" ? 'in' : "up" }  with email</span>
                        </div>

                        <div className={"field_section"}>


                            <p
                                style={{display: authMode == "signIn" ? "none" : "flex" }}
                                className={"field_name"}>
                                UserName
                            </p>

                            <div
                                style={{display: authMode == "signIn" ? "none" : "flex" }}
                                className={"field_box"}>

                                <UserRoundIcon className={"field_icon"} />

                                <input
                                    type={"text"} placeholder={"i.e. john ternus"}
                                       className={"field_inputs"} ></input>

                            </div>


                            <p className={"field_name"}>Email Address</p>

                            <div className={"field_box"}>

                                <LucideMail  className={"field_icon"} />

                                <input type={"email"} placeholder={"i.e. xyz@example.com"} className={"field_inputs"} ></input>



                            </div>

                            <p className={"field_name"}>Password</p>

                            <div className={"field_box"}>

                                <LockKeyhole   className={"field_icon lock_icon"} />

                                <input
                                    type={  showPassword  ? "password" :"text" }
                                    className={"field_inputs"}
                                    placeholder={ authMode ==="signUp" ? "enter new password" :  "enter your password"}
                                />


                                {
                                    showPassword ? <EyeIcon
                                            className={"field_icon lock_icon"}
                                            onClick={() => {setShowPassword( prev =>  !prev) }} />

                                        :

                                        <EyeOff
                                            className={"field_icon lock_icon"}
                                            onClick={() => {setShowPassword( prev =>  !prev) }} />

                                }





                            </div>

                            <p style={{display : authMode =="signUp" ? "flex" : "none"}}
                               className={"field_name"}>Confirm Password</p>

                            <div style={{display : authMode =="signUp" ? "flex" : "none"}}
                                 className={"field_box"}>

                                <LockKeyhole   className={"field_icon lock_icon"} />

                                <input
                                    type={  showPassword  ? "password" :"text" }
                                    className={"field_inputs"}
                                    placeholder={"confirm new password"}
                                />


                                {
                                    showPassword ? <EyeIcon
                                            className={"field_icon lock_icon"}
                                            onClick={() => {setShowPassword( prev =>  !prev) }} />

                                        :

                                        <EyeOff
                                            className={"field_icon lock_icon"}
                                            onClick={() => {setShowPassword( prev =>  !prev) }} />

                                }





                            </div>

                            <p
                                style={{display: authMode == "signIn" ? "flex" : "none" }}
                                className={"password_field"}
                            >
                                Forgot password?

                            </p>


                        </div>

                        <div className={"login"}>

                            <LogIn style={{marginRight: "8px"}} />   Sign In

                        </div>





                        <div className="signup_line">

                            {authMode === "signIn"
                                ? "Don't have an account?"
                                : "Already have an account?"
                            }

                            <span
                                onClick={() => {
                                    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
                                    authMode === "signIn"
                                        ? setAuthMode("signUp")
                                        : setAuthMode("signIn");
                                }}
                            >
                                {authMode === "signIn" ? "Sign up" : "Sign in"}

                            </span>

                        </div>


                    </div>




                </section>


            </section>

    </>

    )


}


export default Authentication;