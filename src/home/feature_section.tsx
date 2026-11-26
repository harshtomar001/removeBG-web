import './feature_section.css';


const features = [
    {
        title: "Fast & Easy",
        description:
            "Remove image backgrounds in seconds with just one click. No editing skills required.",
        icon: (
            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M13 2 4 14h7l-1 8 10-12h-7l1-8Z" />
            </svg>
        ),
    },
    {
        title: "Secure & Private",
        description:
            "Your images deserve privacy. Keep your uploads protected and your work confidential.",
        icon: (
            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
                <path d="m9 12 2 2 4-4" />
            </svg>
        ),
    },
    {
        title: "Multiple Uses",
        description:
            "Perfect for product photos, profile pictures, social media posts, and creative projects.",
        icon: (
            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <rect x="3" y="3" width="8" height="8" rx="2" />
                <rect x="13" y="3" width="8" height="8" rx="2" />
                <rect x="3" y="13" width="8" height="8" rx="2" />
                <rect x="13" y="13" width="8" height="8" rx="2" />
            </svg>
        ),
    },
    {
        title: "Works Everywhere",
        description:
            "Use BGRemove AI on your desktop, laptop, tablet, or smartphone directly from your browser.",
        icon: (
            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <rect x="3" y="4" width="18" height="12" rx="2" />
                <path d="M8 20h8M12 16v4" />
                <path d="M8 8h8M8 11h5" />
            </svg>
        ),
    },
    {
        title: "High-Quality Results",
        description:
            "Get clean, precise background removal while preserving important details around your subject.",
        icon: (
            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="m12 3 2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4L12 3Z" />
                <path d="m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z" />
            </svg>
        ),
    },
];

export default function FeaturesSection() {
    return (
        <section className="features-section" id="features">
            <div className="features-heading">
                <span className="features-badge">WHY CHOOSE REMOVEBG?</span>

                <h2>
                    Everything You Need for
                    <br />
                    <span>Perfect Background Removal</span>
                </h2>

                <p>
                    Simple, powerful, and designed to make every image stand out.
                </p>
            </div>

            <div className="features-grid">
                {features.map((feature) => (
                    <div className="feature-card" key={feature.title}>
                        <div className="feature-card-icon">
                            {feature.icon}
                        </div>

                        <h3>{feature.title}</h3>

                        <p>{feature.description}</p>
                    </div>
                ))}
            </div>
        </section>
    );
}


