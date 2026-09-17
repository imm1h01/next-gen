"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Atom,
  Binoculars,
  Brain,
  Calculator,
  Compass,
  Planet,
  Sparkle,
} from "@phosphor-icons/react";
import { AnimatedGradient } from "@/components/animated-gradient";
import InfiniteImageField from "@/components/infinite-image-field";
import MentorAvatar from "@/components/mentor-avatar";
import { mentors } from "@/data/mentors";

const reasons = [
  {
    number: "01",
    eyebrow: "Performanță cu sens",
    title: "Garanția Excelenței",
    text: "Suntem olimpici internaționali pasionați, medaliați pe marile scene ale lumii. Cunoaștem exact cerințele olimpiadelor și examenelor naționale.",
    color: "#dab2ff",
    icon: Sparkle,
  },
  {
    number: "02",
    eyebrow: "Învățare inteligentă",
    title: "Algoritmi de Gândire",
    text: "Înlocuim memorarea mecanică cu scheme logice intuitive și scurtături de calcul folosite de noi în marile competiții.",
    color: "#dcfce7",
    icon: Brain,
  },
  {
    number: "03",
    eyebrow: "Alături de tine",
    title: "Mentorat Dedicat",
    text: "Fiecare elev beneficiază de o atmosferă relaxantă și fascinantă, construind pas cu pas încrederea necesară abordării oricărui test sau concurs.",
    color: "#f788d2",
    icon: Compass,
  },
];

const courses = [
  {
    title: "Matematică",
    caption: "Gândește în pași",
    text: "Scheme clare, intuiție și exerciții care te învață să vezi soluția.",
    color: "#b26bf5",
    icon: Calculator,
  },
  {
    title: "Fizică",
    caption: "Înțelege lumea",
    text: "Transformăm formulele în fenomene pe care le poți înțelege și explica.",
    color: "#f788d2",
    icon: Atom,
  },
  {
    title: "Astronomie",
    caption: "Privește mai departe",
    text: "De la constelații la astrofizică, privim cerul cu instrumentele potrivite.",
    color: "#4ad5e8",
    icon: Binoculars,
  },
];

function Hero() {
  return (
    <section id="acasa" className="hero">
      <AnimatedGradient
        className="hero__gradient"
        config={{
          preset: "custom",
          color1: "#190922",
          color2: "#8200db",
          color3: "#ee5968",
          rotation: -32,
          proportion: 61,
          scale: 0.72,
          speed: 14,
          distortion: 28,
          swirl: 74,
          swirlIterations: 9,
          softness: 96,
          shape: "Edge",
          shapeSize: 48,
        }}
        noise={{ opacity: 0.14, scale: 0.9 }}
      />
      <span className="hero__cloud hero__cloud--left" aria-hidden="true" />
      <span className="hero__cloud hero__cloud--right" aria-hidden="true" />
      <span className="hero__stars" aria-hidden="true"><i /><i /><i /><i /><i /></span>
      <div className="hero__content">
        <p className="hero__eyebrow"> Matematică · Fizică · Astronomie</p>
        <h1>NEXT GEN <em>Science Club</em></h1>
        <p className="hero__description">
            La NEXT GEN Science Club, a fi de nota 10 nu înseamnă ore întregi de memorat, ci o strategie clară de învățare. Oferim ședințe de pregătire la Matematică, Fizică și Astronomie, unde folosim metodele testate de noi în competițiile internaționale pentru a-ți explica materia pe înțelesul tău.
        </p>
        <div className="hero__actions">
          <Link href="/oferte" className="button button--primary">
            Descoperă oferta <ArrowRight size={17} weight="bold" aria-hidden="true" />
          </Link>
          <Link href="/echipa" className="button button--ghost">Cunoaște echipa</Link>
        </div>
      </div>
    </section>
  );
}

function Gallery() {
  return (
    <section className="gallery">
      <div className="gallery__field" aria-hidden="true"><InfiniteImageField /></div>
      <div className="gallery__wash" />
      <div className="gallery__content">
        <h2>De la Olimpici, pentru Viitori Campioni</h2>
        <div className="gallery__copy">
          <p>Există un moment în viața fiecărui elev pasionat de știință când manualele de la școală devin prea mici pentru visurile lui. Este momentul în care curiozitatea are nevoie de un ghid care a parcurs deja drumul spre vârf.</p>
          <p>NEXT GEN Science Club nu este doar un centru de pregătire, ci locul unde excelența se transmite prin mentorat autentic. Fondat de trei olimpici internaționali, clubul nostru oferă programe de pregătire specializată în Matematică, Fizică și Astronomie, fiind conceput din dorința de a oferi noii generații tot ce am învățat noi prin mii de ore de studiu și victorii pe marile scene ale lumii. Aici, transformăm pasiunea pentru cifre, fenomene și univers în performanță concretă.</p>
        </div>
        <Link href="/oferte" className="button button--gallery">
          Descoperă oferta noastră <ArrowRight size={17} weight="bold" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

function ReasonVisual({ Icon }) {
  return (
    <div className="reason-visual" aria-hidden="true">
      <i className="reason-visual__mist reason-visual__mist--a" />
      <i className="reason-visual__mist reason-visual__mist--b" />
      <i className="reason-visual__orbit reason-visual__orbit--a" />
      <i className="reason-visual__orbit reason-visual__orbit--b" />
      <i className="reason-visual__line" />
      <i className="reason-visual__spark reason-visual__spark--a" />
      <i className="reason-visual__spark reason-visual__spark--b" />
      <span><Icon size={38} weight="light" /></span>
    </div>
  );
}

function ReasonCard({ item, index, progress }) {
  const total = reasons.length;
  const start = index / total;
  const end = Math.min((index + 1) / total, 1);
  const previous = Math.max(0, start - (1 / total));
  const y = useTransform(progress, [start, end], ["0%", "-116%"]);
  const rotateX = useTransform(progress, [start, end], [0, 14]);
  const enterY = useTransform(progress, [previous, Math.max(start, 0.001)], [32, 0]);
  const scale = useTransform(progress, [previous, Math.max(start, 0.001)], [0.95, 1]);
  const Icon = item.icon;

  return (
    <motion.article className="reason-stack__card" style={{ y, rotateX, zIndex: total - index }}>
      <motion.div className="reason-card" style={{ backgroundColor: item.color, y: enterY, scale }}>
        <div className="reason-card__copy">
          <span className="reason-card__number">{item.number}</span>
          <div>
            <p className="eyebrow">{item.eyebrow}</p>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </div>
        </div>
        <ReasonVisual Icon={Icon} />
      </motion.div>
    </motion.article>
  );
}

function ReasonStack() {
  const ref = useRef(null);
  const scroll = useScroll({ target: ref, offset: ["start start", "end end"] });
  const progress = useSpring(scroll.scrollYProgress, { stiffness: 120, damping: 25, mass: 0.7 });

  return (
    <section id="de-ce-noi" className="reasons">
      <div className="section-heading">
        <p className="eyebrow eyebrow--violet">De ce noi?</p>
        <h2>Am înlocuit toceala cu logica.</h2>
        <p>Înlocuim „toceala” cu algoritmi de gândire și scurtături de calcul folosite în competiții, explicând materia pe limba ta pentru a obține nota 10 fără să îți sacrifici tot timpul liber. Oferim certitudinea unei educații de calitate, construind o fundație riguroasă și disciplina mentală necesară pentru ca elevul să abordeze orice examen cu maximă încredere și precizie. </p>
      </div>
      <div ref={ref} className="reason-stack" style={{ height: "400vh" }}>
        <div className="reason-stack__sticky">
          <div className="reason-stack__viewport">
            {[...reasons].reverse().map((item, reverseIndex) => {
              const index = reasons.length - reverseIndex - 1;
              return <ReasonCard key={item.title} item={item} index={index} progress={progress} />;
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function Courses() {
  return (
    <section id="cursuri" className="courses">
      <div className="section-heading section-heading--split">
        <div>
          <p className="eyebrow eyebrow--violet">Cursuri</p>
          <h2>Trei direcții. O singură superputere: să înțelegi.</h2>
        </div>
        <p className="section-heading__aside">Grupe mici, explicații vii și feedback de la mentori care iubesc performanța.</p>
      </div>
      <div className="course-grid">
        {courses.map((course) => {
          const Icon = course.icon;
          return (
            <article key={course.title} className="course-card" style={{ "--course": course.color }}>
              <div className="course-card__top"><span><Icon size={22} weight="duotone" /></span><Planet size={21} weight="duotone" /></div>
              <div>
                <p className="eyebrow">{course.caption}</p>
                <h3>{course.title}</h3>
                <p>{course.text}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function TeamPreview() {
  return (
    <section id="echipa" className="team-preview">
      <div className="section-heading section-heading--split">
        <div>
          <p className="eyebrow eyebrow--violet">Mentorii noștri</p>
          <h2>Oameni care au fost exact unde ești tu acum.</h2>
        </div>
        <Link href="/echipa" className="button button--outlined">Vezi echipa <ArrowUpRight size={16} weight="bold" aria-hidden="true" /></Link>
      </div>
      <div className="team-preview__grid">
        {mentors.map((mentor) => (
          <article key={mentor.name} className="mentor-card">
            <MentorAvatar mentor={mentor} className="mentor-card__avatar" />
            <div className="mentor-card__content">
              <p className="eyebrow">{mentor.role}</p>
              <h3>{mentor.name}</h3>
              <Link href="/echipa">Cunoaște mentorul <ArrowUpRight size={15} weight="bold" aria-hidden="true" /></Link>
            </div>
          </article>
        ))}
      </div>
      <div className="team-preview__note"><Sparkle size={17} weight="fill" aria-hidden="true" /> Mentorat apropiat, explicații pe înțelesul tău și obiective care cresc odată cu tine.</div>
    </section>
  );
}

function AccountInvite() {
  return (
    <section id="autentificare" className="account">
      <div>
        <p className="eyebrow">Contul elevului</p>
        <h2>Spațiul tău NEXT GEN.</h2>
        <p>Autentifică-te pentru a păstra aproape materialele, progresul și noutățile din comunitatea noastră.</p>
        <Link href="/autentificare" className="button button--primary">Autentifică-te <ArrowRight size={17} weight="bold" aria-hidden="true" /></Link>
      </div>
    </section>
  );
}

export default function HomeClient() {
  return (
    <>
      <Hero />
      <Gallery />
      <ReasonStack />
      <Courses />
      <TeamPreview />
      <AccountInvite />
    </>
  );
}
