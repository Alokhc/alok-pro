import './(site)/site.css';
export default function NotFound() {
  return (
    <div className="site" style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', textAlign: 'center', padding: 24 }}>
      <div>
        <p className="k">404</p>
        <h1 style={{ fontSize: 'clamp(56px,10vw,140px)', letterSpacing: '-.06em', lineHeight: .9, margin: '14px 0 24px' }}>Lost the signal.</h1>
        <a className="btn main" href="/">Back home</a>
      </div>
    </div>
  );
}
