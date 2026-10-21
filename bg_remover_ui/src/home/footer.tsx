import {

    Sparkles,
    Heart
} from "lucide-react";

import {
    SiGithub,
    SiInstagram,
     SiLinkerd
} from "@icons-pack/react-simple-icons";

import websiteLogo from "../assets/website_logo.jpg";

import "./footer.css";

const Footer = () => {

    return (

        <footer className="website-footer">

            {/* Main Footer */}
            <div className="footer-main">

                {/* Brand */}
                <div className="footer-brand">

                    <a href="/" className="footer-logo">

                        <img
                            src={websiteLogo}
                            alt="RemoveBG logo"
                        />

                        <span>RemoveBG</span>

                    </a>

                    <p className="footer-description">
                        Remove backgrounds in seconds with AI.
                        Create clean, professional images without
                        complicated editing.
                    </p>

                    <div className="footer-powered-badge">
                        <Sparkles size={15} />
                        <span>Powered by AI</span>
                    </div>

                </div>


                {/* Quick Links */}
                <div className="footer-column">

                    <h3>Explore</h3>

                    <a href="/">Home</a>

                    <a href="/#how-it-works">How It Works</a>

                    <a href="/#features">Features</a>

                    <a href="/#see-the-difference">
                        See the Difference
                    </a>

                </div>


                {/* Tools */}
                <div className="footer-column">

                    <h3>Our Tools</h3>

                    <a href="/remove-background">
                        Background Remover
                    </a>

                    <a href="/editor">
                        Image Editor
                    </a>

                    <a href="/batch-processing">
                        Batch Processing
                    </a>

                </div>


                {/* Support */}
                <div className="footer-column">

                    <h3>Support</h3>

                    <a href="/contact">
                        Contact Us
                    </a>

                    <a href="/privacy-policy">
                        Privacy Policy
                    </a>

                    <a href="/terms">
                        Terms of Service
                    </a>

                    <a href="/faq">
                        FAQs
                    </a>

                </div>

            </div>


            {/* Divider */}
            <div className="footer-divider"></div>


            {/* Bottom Footer */}
            <div className="footer-bottom">

                <p className="footer-copyright">
                    © {new Date().getFullYear()} RemoveBG.
                    All rights reserved.
                </p>


                <div className="footer-made-with">

                    <span>Made with</span>

                    <Heart
                        size={15}
                        fill="currentColor"
                        className="footer-heart"
                    />

                    <span>for creators</span>

                </div>


                <div className="footer-social-links">

                    <a
                        href="https://github.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="GitHub"
                    >
                        <SiGithub size={20} />
                    </a>

                    <a
                        href="https://www.linkedin.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="LinkedIn"
                    >
                        <SiLinkerd size={20} />
                    </a>

                    <a
                        href="https://www.instagram.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Instagram"
                    >
                        <SiInstagram size={20} />
                    </a>

                </div>

            </div>

        </footer>

    );

};

export default Footer;