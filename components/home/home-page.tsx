import { Archivo } from "next/font/google";
import { About } from "./about";
import { Archive } from "./archive";
import { Contact } from "./contact";
import { Experience } from "./experience";
import { Hero } from "./hero";
import { Lab } from "./lab";
import { Nav } from "./nav";
import { Stack } from "./stack";
import { Work } from "./work";
import "./home.css";

// One variable family with a width axis: the page's kinetic type depends on it.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });

/**
 * The home page: a digital workshop. Its signature is the joint, the point where two parts of
 * a system meet. Joints form the lattice the visitor shapes on the first screen, wire the
 * three crafts together in About, mark the career line, map the stack, make the bridge in the
 * lab, and lock into a finished structure at the end.
 */
export default function HomePage() {
  return (
    <div className={`ws ${archivo.variable}`}>
      <a className="ws__skip" href="#contact">Skip to contact</a>
      <Nav />
      <main>
        <Hero />
        <About />
        <Experience />
        <Work />
        <Stack />
        <Archive />
        <Lab />
        <Contact />
      </main>
    </div>
  );
}
