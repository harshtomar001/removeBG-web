import './home.css'
import logo from '../assets/website_logo.jpg'
import {useState,useRef} from "react";
import { FaTools } from "react-icons/fa";
import { Home, Upload, LogIn, Plug,LucideBadgeDollarSign } from "lucide-react";
import {useClickOutside} from "../helper/hooks/useClickOutside.ts";


interface ToolbarProps{
    onLogin: () => void;
}

function Toolbar(  {onLogin}: ToolbarProps ) {

    const  [fieldSelected,setFieldSelected]=useState("Home");

    const  [menuOpen,setMenuOpen]=useState(false);

    const menuRef = useRef<HTMLDivElement>(null);

    useClickOutside(menuRef, () => {
        setMenuOpen(false);
    });


    const menuItems = [
        { name: "Home", Icon: Home, className: "home_menu" },
        { name: "Uploads", Icon: Upload, className: "uploads_menu" },
        { name: "Tools", Icon: FaTools, className: "tools_menu" },
        { name: "API", Icon: Plug, className: "api_menu" },
        { name: "Pricing", Icon: LucideBadgeDollarSign, className: "pricing_menu" },
    ];




    return(
        <>

            <header className={"header"}>

                <div id={"website_logo_name"}>

                    <img src={logo}/>

                    <h1 className={"logo_name"}>

                        Remove<span>BG</span>
                    </h1>


                </div>

                <div className="features">

                    {
                        menuItems.map((item) => (
                            <p
                                key={item.name}
                                className={`${item.name.toLowerCase()}  ${
                                    fieldSelected === item.name ? "active" : ""
                                }`}

                                onClick={() => setFieldSelected(item.name)}
                            >
                                {item.name}
                            </p>
                        ))
                    }

                </div>

                <button id={"login_div"}
                        onClick={onLogin}>

                 <LogIn style={{paddingRight:"10px"}}></LogIn> Log in


                </button>

                <div ref={menuRef} className={"menu_container"}>

                     <span onClick={() => {setMenuOpen(!menuOpen)}}
                           className="material-symbols-outlined hamburger">
                    dehaze
                </span>

                    {menuOpen && (

                        <div  className="mobile-menu">


                            {menuItems.map( (item) => (

                                <p  key={item.name}

                                    className={ `${item.className} ${fieldSelected === item.name ? "active" : ""} `}

                                    onClick={() => {

                                        setFieldSelected(item.name)
                                        setMenuOpen(prevState => !prevState);

                                    }

                                }
                                >
                                    <item.Icon
                                        className={`mobile_menu_icon ${
                                            fieldSelected === item.name ? "icon_active" : ""
                                        }`}
                                    />

                                    {item.name}


                                </p>



                            ))


                            }


                            <div className="divider"></div>

                            <button className="login-menu" >
                                <LogIn style={{paddingRight:"10"}} /> Log in
                            </button>

                        </div>

                    )}

                </div>


            </header>


        </>
    )

}

export default Toolbar;