'use client';
export default function AdminTop() {
  async function logout() { await fetch('/api/admin/logout', { method: 'POST' }); location.href = '/admin/login'; }
  return (
    <header className="atop">
      <a className="brand" href="/admin"><i />ALOK <span>ADMIN</span></a>
      <nav>
        <a className="btn sm" href="/projects" target="_blank" rel="noopener">View site ↗</a>
        <button className="btn sm" onClick={logout}>Sign out</button>
      </nav>
    </header>
  );
}
