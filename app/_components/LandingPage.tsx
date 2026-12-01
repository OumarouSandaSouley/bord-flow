"use client";

import Header from "./Header";
import Hero from "./Hero";
import { Features } from "./landing/Features";
import { Cta } from "./landing/Cta";
import { Footer } from "./landing/Footer";

export default function LandingPage() {
  return (
    <section className="min-h-screen bg-slate-950 text-slate-100">
      <Header />
      <main>
        <Hero />
        <Features />
        <Cta />
      </main>
      <Footer />
    </section>
  );
}