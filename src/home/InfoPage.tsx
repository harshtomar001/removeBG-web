import { useNavigate } from 'react-router-dom';
import Toolbar from './toolbar';
import Footer from './footer';
import FeaturesSection from './feature_section';

type PageKind = 'features' | 'pricing' | 'faq';

export default function InfoPage({ page, dark, onToggleTheme }: { page: PageKind; dark: boolean; onToggleTheme: () => void }) {
    const navigate = useNavigate();
    const pageTitle = { features: 'Everything you need to remove a background', pricing: 'Straightforward access, no surprises', faq: 'Answers before you upload' }[page];
    return <>
        <header><Toolbar onLogin={() => navigate('/authentication')} dark={dark} onToggleTheme={onToggleTheme}/></header>
        <main className="info-page">
            <section className="info-page-hero"><span className="section-kicker">BGREMOVE AI · {page}</span><h1>{pageTitle}</h1><p>Explore the background removal tools available in this application.</p>{page !== 'faq' && <a href="/#upload">Get started <span>→</span></a>}</section>
            {page === 'features' && <FeaturesSection/>}
            {page === 'pricing' && <section className="pricing-section"><span className="section-kicker">CURRENT AVAILABILITY</span><h2>Free access</h2><p>The project does not currently include paid plans, subscription prices, or checkout. Background removal is available through its connected processing API.</p><div className="pricing-note"><strong>Free access</strong><span>There is no subscription checkout or plan management in the current application.</span><a href="/#upload">Try it now →</a></div></section>}
            {page === 'faq' && <section className="faq-section"><span className="section-kicker">COMMON QUESTIONS</span><h2>Good to know.</h2>
                <details><summary>Which image formats can I upload?</summary><p>PNG, JPG/JPEG, and WEBP images are supported.</p></details>
                <details><summary>How does background removal work?</summary><p>Upload an image and choose Remove Background. The image is sent to the configured BGRemove API service for processing.</p></details>
                <details><summary>What can I download?</summary><p>The current result screen downloads the processed image as a PNG. Separate HD export options are not configured.</p></details>
                <details><summary>Can I choose a background color?</summary><p>The result screen lets you preview transparent, white, black, gradient, and custom-color backgrounds.</p></details>
                <details><summary>Does the app offer multiple AI models?</summary><p>No model selector is exposed in the current application.</p></details>
                <details><summary>How are uploads handled?</summary><p>Images are sent to the API endpoint configured for background removal. Storage and retention details depend on that service.</p></details>
            </section>}
        </main>
        <footer><Footer/></footer>
    </>;
}
