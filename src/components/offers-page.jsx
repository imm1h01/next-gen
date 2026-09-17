"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle,
  RocketLaunch,
  Sparkle,
  Target,
} from "@phosphor-icons/react";

export default function OffersPage() {
  return (
    <main className="offers-page">
      <section className="offers-hero" aria-labelledby="offers-title">
        <span className="offers-hero__orb offers-hero__orb--one" aria-hidden="true" />
        <span className="offers-hero__orb offers-hero__orb--two" aria-hidden="true" />

        <div className="offers-hero__content">
          <p className="offers-hero__eyebrow">
            <Sparkle size={18} weight="fill" aria-hidden="true" />
            Programe NEXT GEN
          </p>
          <h1 id="offers-title">Alege traseul care îți duce curiozitatea mai departe.</h1>
          <p>
            De la siguranța unei note de 10 la ambiția unei medalii internaționale, pregătirea ta poate avea strategia potrivită.
          </p>
          <a className="offers-hero__jump" href="#programe">
            Vezi programele
            <ArrowRight size={18} weight="bold" aria-hidden="true" />
          </a>
        </div>

        <div className="offers-hero__mark" aria-hidden="true">
          <Target size={116} weight="duotone" />
          <span>FOCUS</span>
          <span>ELITE</span>
        </div>
      </section>

      <section className="offers-programs" id="programe" aria-labelledby="programs-title">
        <header className="offers-programs__heading">
          <p className="eyebrow eyebrow--violet">Pentru ritmul tău</p>
          <h2 id="programs-title">Două moduri de a construi performanță.</h2>
          <p>
            Indiferent de obiectiv, pornești de la aceeași idee: înțelegi logica, îți găsești metoda și capeți încredere în propriul mod de a gândi.
          </p>
        </header>

        <div className="offers-programs__grid">
          <article className="offer-card offer-card--focus">
            <header className="offer-card__header">
              <span className="offer-card__icon" aria-hidden="true">
                <Target size={30} weight="duotone" />
              </span>
              <p className="offer-card__label">PENTRU EXCELENȚA DE ZI CU ZI</p>
              <h2>FOCUS</h2>
            </header>

            <p className="offer-card__intro">
              <strong>Programul FOCUS</strong> este conceput pentru elevii care își doresc un parcurs școlar impecabil, fără nopți pierdute sau stresul temelor interminabile. Știm că <strong>Matematica și Fizica</strong> pot părea aride sau complicate în manualele școlare, însă noi le privim prin lentila performanței: orice concept, de la algebră la mecanică, devine simplu atunci când este explicat prin logică, nu prin memorare.
            </p>

            <div className="offer-card__details">
              <section className="offer-card__detail">
                <h3>
                  <CheckCircle size={22} weight="fill" aria-hidden="true" />
                  Ce oferim
                </h3>
                <p>
                  Aplicăm metodele de învățare rapidă folosite de noi în pregătirea pentru marea performanță și le adaptăm programei școlare. Vei primi scheme intuitive, tehnici de rezolvare eficientă și, cel mai important, vei înțelege <em>de ce</em> funcționează lucrurile, nu doar <em>cum</em>.
                </p>
              </section>

              <section className="offer-card__detail">
                <h3>
                  <CheckCircle size={22} weight="fill" aria-hidden="true" />
                  De ce să alegi FOCUS
                </h3>
                <p>
                  Investești în mai mult decât meditații clasice. Investești în eliminarea fricii de tablă și în siguranța că, la orice test, vei fi cel mai bun din clasă. Cu ajutorul mentorilor noștri, nota 10 încetează să mai fie un obiectiv greu de atins și devine un rezultat natural al pregătirii tale.
                </p>
              </section>
            </div>

            <footer className="offer-card__footer">
              <Link href="/autentificare" className="offer-card__cta">
                Începe cu FOCUS
                <ArrowRight size={18} weight="bold" aria-hidden="true" />
              </Link>
            </footer>
          </article>

          <article className="offer-card offer-card--elite">
            <header className="offer-card__header">
              <span className="offer-card__icon" aria-hidden="true">
                <RocketLaunch size={30} weight="duotone" />
              </span>
              <p className="offer-card__label">PENTRU MAREA PERFORMANȚĂ</p>
              <h2>ELITE</h2>
            </header>

            <p className="offer-card__intro">
              <strong>Programul ELITE</strong> este destinația celor care nu se mulțumesc cu puțin și vor să simtă adrenalina succesului la nivel național și internațional. Conceput special pentru <strong>pregătirea de performanță la Olimpiadele de Matematică, Fizică și Astrofizică</strong>, acest program nu este doar despre „materie”, ci despre strategie de concurs, viziune de ansamblu și mentalitate de învingător.
            </p>

            <div className="offer-card__details">
              <section className="offer-card__detail">
                <h3>
                  <CheckCircle size={22} weight="fill" aria-hidden="true" />
                  Ce oferim
                </h3>
                <p>
                  Acces direct la experiența noastră de foști olimpici internaționali și organizatori de concursuri. Te învățăm acele „dedesubturi” pe care manualele nu le menționează: cum să abordezi o problemă dificilă, cum să gândești sub presiune. Oferim o perspectivă de tip „insider” care îți va schimba radical modul în care vezi competiția.
                </p>
              </section>

              <section className="offer-card__detail">
                <h3>
                  <CheckCircle size={22} weight="fill" aria-hidden="true" />
                  De ce să alegi ELITE
                </h3>
                <p>
                  Este o investiție în viitorul tău academic și în portofoliul tău de elită. Nu pregătim doar elevi pentru concursuri, ci formăm minți strălucite, capabile să concureze pe orice scenă a lumii. Aici, pasiunea ta pentru știință întâlnește rigoarea de nivel mondial.
                </p>
              </section>
            </div>

            <footer className="offer-card__footer">
              <Link href="/autentificare" className="offer-card__cta">
                Începe cu ELITE
                <ArrowRight size={18} weight="bold" aria-hidden="true" />
              </Link>
            </footer>
          </article>
        </div>
      </section>
    </main>
  );
}
