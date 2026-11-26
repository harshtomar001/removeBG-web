import { ArrowRight, Eye } from "lucide-react";
import "./difference_section.css";

import dogBefore from "../assets/before_dog.jpg";
import dogAfter from "../assets/dog_checkerboard.png";

import shoesBefore from "../assets/shoes_before.webp";
import shoesAfter from "../assets/shoes_after.png";

import wolfBefore from "../assets/wolf_before.jpg";
import wolfAfter from "../assets/wolf_after.png";

import dog_bf_1  from "../assets/dog_bf_1.jpg";
import dog_checkerboard_1 from "../assets/dog_checkerboard_1.png";


const comparisonItems = [
    {
        id: 1,
        before: dogBefore,
        after: dogAfter,
        alt: "Dog",
    },
    {
        id: 2,
        before: shoesBefore,
        after: shoesAfter,
        alt: "Shoes",
    },
    {
        id: 3,
        before: wolfBefore,
        after: wolfAfter,
        alt: "Wolf",
    },
    {
        id: 4,
        before: dog_bf_1,
        after: dog_checkerboard_1,
    }

];


const SeeTheDifference = () => {
    return (
        <section className="see-difference-section" id="showcase">

            {/* Section heading */}
            <div className="see-difference-header">

                <div className="see-difference-badge">
                    <Eye size={18} />
                    <span>See the Difference</span>
                </div>

                <h2 className="see-difference-title">
                    See the Difference
                </h2>

                <p className="see-difference-subtitle">
                    From cluttered backgrounds to clean, professional results.
                    <br />
                    The difference is clear.
                </p>

            </div>

            {/* Before and after comparisons */}
            <div className="comparison-grid">

                {comparisonItems.map((item) => (

                    <article
                        className="comparison-card"
                        key={item.id}
                    >

                        {/* Original image */}
                        <div className="comparison-image-wrapper">

                            <img
                                className="comparison-image"
                                src={item.before}
                                alt={`${item.alt} with original background`}
                                loading="lazy"
                            />

                            <span className="comparison-label original-label">
                                Original
                            </span>

                        </div>

                        {/* Arrow */}
                        <div className="comparison-arrow">
                            <ArrowRight size={22} strokeWidth={2.5} />
                        </div>

                        {/* Background removed image */}
                        <div className="comparison-image-wrapper removed-image-wrapper">

                            <img
                                className="comparison-image"
                                src={item.after}
                                alt={`${item.alt} with background removed`}
                                loading="lazy"
                            />

                            <span className="comparison-label removed-label">
                                Background Removed
                            </span>

                        </div>

                    </article>

                ))}

            </div>

        </section>
    );
};

export default SeeTheDifference;
