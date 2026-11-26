import HeroSection from './hero_section.tsx'

import './authentication.css'
import Authentication from "./authentication.tsx";
import { Moon, Sun } from 'lucide-react';

function Auth({ dark, onToggleTheme }: { dark: boolean; onToggleTheme: () => void }){

    return (
        <>

            <button className="auth-theme-toggle" aria-label="Toggle color theme" onClick={onToggleTheme}>{dark ? <Sun size={18}/> : <Moon size={18}/>}</button>

            <div className={"page"}>

                <div className={"container"}>

                    <HeroSection/>

                    <Authentication dark={dark} />


                </div>

            </div>





        </>
    )


}


export default Auth;
