import './process_section.css';
import process_icon from '../assets/process_icon.svg';
import {Sparkles ,ArrowRightIcon} from 'lucide-react';
import dog_bf_1 from '../assets/dog_bf_1.jpg';
import dog_checkerboard_1 from '../assets/dog_checkerboard_1.png';


const  Steps = [
    {
        title: "Upload Your Image",
        description: "Drag and drop or choose a file from your device.",
    },
    {
        title: "AI Removes Background",
        description: "Our advanced AI detects and removes the background with precision.",
    },
    {
        title: "Download & Use",
        description: "Get your transparent PNG and use it anywhere.",
    }
]

export default  function ProcessSection() {


    return(
        <>

            <section className={"process-section-container"} id="how-it-works">

                <section className={"process-section-left"}>


                    <div className={"simple-badge"}>

                        <img  className={"process-section-process-icon"}
                              src={process_icon}
                        />

                        <p>Simple 3-Step Process</p>

                    </div>

                    <div className={"how-it-works-container"}>

                        <div className={"how-it-works-title"}>How It Works</div>

                        <div className={"how-it-works-subtitle"}>Remove backgrounds in just few clicks.</div>

                        <div className={"how-it-works-subtitle"}>It's fast, easy and hassle-free.</div>




                    </div>

                    <div className={"process-section-steps-container"}>

                        {Steps.map((step, i) => (

                            <div  key={i} className={"process-section-step"}>

                                <div className={"process-section-step-number"}>{i+1}</div>

                                <div className={"process-section-step-container"}>

                                    <div className={"step-container-title"}>{step.title}</div>

                                    <div className={"step-container-description"}>{step.description}</div>


                                </div>

                            </div>

                        ))

                        }

                    </div>


                </section>

                <section className={"process-section-right"}>

                        <div className={"process-section-preview-container"}>

                            <div className={"preview-container-overlay-text"}>

                                <Sparkles size={20} color= "#0f58f4" ></Sparkles>
                                <p>No manual editing needed</p>

                            </div>

                            <div className={"preview-container-before"}>

                                <img src={dog_bf_1}></img>

                                <div className={"process-section-original-div"}>Original</div>

                            </div>

                            <ArrowRightIcon  className={"process-section-arrow"} />

                            <div className={"preview-container-after"}>

                                <img src={dog_checkerboard_1}></img>

                                <div className={"process-section-after-div"}>Background Removed</div>

                            </div>

                        </div>


                </section>




            </section>


        </>

    )


}
