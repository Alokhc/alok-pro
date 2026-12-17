export default function SiteFooter() {
  return (
    <footer className="sfoot">
      <div className="sfoot-big"><span>Let&apos;s build</span> <em>something.</em></div>
      <div className="sfoot-row">
        <span>© {new Date().getFullYear()} Alok</span>
        <a href="/#contact">Get in touch →</a>
      </div>
    </footer>
  );
}
