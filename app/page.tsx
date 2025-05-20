import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Features from './components/Features';
import TeamCollaboration from './components/TeamCollaboration';
import Portfolio from './components/Portfolio';
import CTA from './components/CTA';

export default function Home() {
  return (
    <main className="min-h-screen bg-white dark:bg-slate-900">
      <Navbar />
      <Hero />
      <div id="features">
        <Features />
      </div>
      <div id="team">
        <TeamCollaboration />
      </div>
      <div id="portfolio">
        <Portfolio />
      </div>
      <CTA />
    </main>
  );
}
