import app_logo from '../assets/website_logo.jpg'
import './hero_section.css'
import preview_before from '../assets/preview-before.svg'
import preview_after from '../assets/preview-after.svg'
import arrow from '../assets/arrow.svg'



function HeroSection(){


    const bullets = [
        {
            title: 'Automatic.',
            subTitle: 'No mannual selection needed.',
        },
        {
            title: 'High Quality.',
            subTitle:'Crisp edges, full resolution.'
        },
        {
            title: 'Fast.',
            subTitle:'Upload, remove, download.'
        }

    ]

    return (
        <>

            <section className="section_hero">


                <div className={"title"} >

                    <img id={"web_logo"} src={app_logo} alt="logo" />
                    Remove <span>BG</span>


                </div>

                <div className={"text_intro"}>
                    Remove Image <br/> Background in seconds.
                </div>

                <div className={"text_overview"}>
                    Upload a photo, let the AI cut out the subject, and download a <br /> clean transparent png
                </div>

                <div className={"preview_div"}>
                    <img src={preview_before} className= {"preview_img"} alt="Before Preview" />

                    <img src={arrow}
                         style={{
                             width:"54px",
                             height:"54px",
                             marginLeft:"5px" ,
                             marginRight:"5px"
                    }} alt="arrow" />

                    <img src={preview_after} className= {"preview_img"} alt="after Preview" />



                </div>

                <div className={"bullet_div"}>

                {bullets.map( (bullet, index) =>(

                <div key={index} className= {"bullet"} >

                    <span className={"bullet_title"}>{bullet.title}</span>

                    <span className={"bullet_subtitle"}>{bullet.subTitle}</span>

                </div>


                ))}

                </div>


            </section>

        </>
    )
}

export default HeroSection;