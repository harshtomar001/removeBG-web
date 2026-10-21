import HeroSection from './hero_section.tsx'

import './authentication.css'
import Authentication from "./authentication.tsx";

function Auth(){

    return (
        <>

            <div className={"page"}>

                <div className={"container"}>

                    <HeroSection/>

                    <Authentication  />


                </div>

            </div>





        </>
    )


}


export default Auth;