import './home.css'
import Toolbar from './toolbar.tsx'
import MainSection from "./main_section.tsx";
import FeaturesSection from "./feature_section.tsx";
import ProcessSection from "./process_section.tsx";
import {useNavigate} from 'react-router-dom';
import SeeTheDifference from "./difference_section.tsx";
import Footer from "./footer.tsx";

function Home() {
    const navigate = useNavigate();

    const  handleLoginClick = () => {

        navigate('/authentication');

    }

    return (
        <>
            <header id={"toolbar_header"}>

            <Toolbar  onLogin= {handleLoginClick} />

            </header>

            <main>

                <MainSection />

                <FeaturesSection />

                <ProcessSection />
                <SeeTheDifference />

            </main>

            <footer>

                <Footer />

            </footer>

        </>
    )
}

export default Home;