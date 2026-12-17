import Link from 'next/link';

// Links to the home page use plain <a> so its animations start fresh on every visit.
export default function SiteNav() {
  return (
    <nav className="snav">
      <a className="slogo" href="/"><i />ALOK</a>
      <div className="slinks">
        <a href="/">Home</a>
        <Link href="/projects">Projects</Link>
        <a href="/#about">About</a>
        <a href="/#contact">Contact</a>
      </div>
    </nav>
  );
}
