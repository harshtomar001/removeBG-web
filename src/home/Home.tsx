import './home.css'
import Toolbar from './toolbar.tsx'
import MainSection from "./main_section.tsx";
import FeaturesSection from "./feature_section.tsx";
import ProcessSection from "./process_section.tsx";
import {useNavigate} from 'react-router-dom';
import SeeTheDifference from "./difference_section.tsx";
import Footer from "./footer.tsx";
import { useLayoutEffect } from "react";

function Home({ dark, onToggleTheme }: { dark: boolean; onToggleTheme: () => void }) {
    const navigate = useNavigate();

    useLayoutEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        const targets = document.querySelectorAll<HTMLElement>([
            ".main-section-left > *", ".hero-preview-container",
            ".features-heading > *", ".feature-card",
            ".process-section-left > *", ".process-section-right",
            ".see-difference-header > *", ".comparison-card",
            ".use-cases-section > *", ".use-case-card",
            ".pricing-section > *", ".plan-card", ".pricing-note",
            ".faq-section > *", ".faq-section details",
            ".final-cta > *", ".footer-main > *", ".footer-bottom",
        ].join(","));

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("scroll-reveal-visible");
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });

        targets.forEach((target, index) => {
            target.classList.add("scroll-reveal");
            target.style.setProperty("--reveal-delay", `${(index % 4) * 75}ms`);
            observer.observe(target);
        });

        return () => observer.disconnect();
    }, []);

    const  handleLoginClick = () => {

        navigate('/authentication');

    }

    return (
        <>
            <header id={"toolbar_header"}>

            <Toolbar onLogin={handleLoginClick} dark={dark} onToggleTheme={onToggleTheme} />

            </header>

            <main className="landing-main">

                <MainSection />

                <FeaturesSection />

                <ProcessSection />
                <SeeTheDifference />

                <section className="use-cases-section" id="use-cases">
                    <span className="section-kicker">MADE FOR YOUR WORKFLOW</span>
                    <h2>One clean cutout. <span>Endless possibilities.</span></h2>
                    <div className="use-cases-grid">
                        {['E-commerce', 'Social media', 'Photography', 'Design'].map((name, i) => <article className="use-case-card" key={name}><span className="use-case-number">0{i + 1}</span><h3>{name}</h3><p>{['Create clear product images that keep the focus on what you sell.', 'Make profile pictures and posts stand out in any feed.', 'Prepare portraits and subjects for your next creative project.', 'Start with a transparent image and build your composition your way.'][i]}</p></article>)}
                    </div>
                </section>
                <section className="pricing-section" id="pricing">
                    <span className="section-kicker">SIMPLE, TRANSPARENT ACCESS</span><h2>Start creating for free.</h2><p>Pricing plans and paid features are not available in this version.</p>
                    <div className="plan-grid">
                        <article className="plan-card"><span>FREE</span><h3>Free access</h3><p>Background removal through the current application.</p><a href="#upload">Try it now →</a></article>
                        <article className="plan-card plan-unavailable"><span>PRO</span><h3>Not available</h3><p>No Pro plan, price, or checkout is configured in this build.</p></article>
                        <article className="plan-card plan-unavailable"><span>BUSINESS</span><h3>Not available</h3><p>No Business plan, price, or checkout is configured in this build.</p></article>
                    </div>
                </section>
                <section className="faq-section" id="faq"><span className="section-kicker">COMMON QUESTIONS</span><h2>Good to know.</h2>
                    <details><summary>Which image formats can I upload?</summary><p>PNG, JPG/JPEG, and WEBP images are supported.</p></details>
                    <details><summary>How do I get a transparent image?</summary><p>Upload an image and choose Remove Background. The processed result can be downloaded as a PNG.</p></details>
                    <details><summary>Can I add a background color?</summary><p>The result screen includes transparent, white, black, gradient, and custom color preview options.</p></details>
                    <details><summary>Where is my image processed?</summary><p>Image processing is sent to the configured BGRemove API service. This app does not provide a separate privacy or retention control.</p></details>
                </section>
                <section className="final-cta"><div><span className="section-kicker">READY WHEN YOU ARE</span><h2>Make your next image stand out.</h2><p>Upload an image and get started in seconds.</p></div><a href="#upload">Remove a background <span>→</span></a></section>

            </main>

            <footer>

                <Footer />

            </footer>

        </>
    )
}

export default Home;
