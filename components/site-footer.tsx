import Link from 'next/link';

export default function SiteFooter({
  settings,
}: {
  settings: {
    storeName: string;
    footerText: string;
    contactEmail: string;
    whatsapp: string;
    instagram: string;
  };
}) {
  const whatsappHref = settings.whatsapp
    ? `https://wa.me/${settings.whatsapp.replace(/[^\d]/g, '')}`
    : '';
  const instagramHref = settings.instagram
    ? settings.instagram.startsWith('http')
      ? settings.instagram
      : `https://instagram.com/${settings.instagram.replace(/^@/, '')}`
    : '';

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <h4>{settings.storeName}</h4>
            <p style={{ maxWidth: 280 }}>{settings.footerText}</p>
          </div>
          <div>
            <h4>Tienda</h4>
            <Link href="/tienda">Catálogo completo</Link>
            <Link href="/tienda?oferta=1">Ofertas</Link>
            <Link href="/cuenta">Mi cuenta</Link>
            <Link href="/carrito">Carrito</Link>
          </div>
          <div>
            <h4>Atención</h4>
            {settings.contactEmail ? <a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a> : null}
            {whatsappHref ? (
              <a href={whatsappHref} target="_blank" rel="noreferrer">
                WhatsApp
              </a>
            ) : null}
            {instagramHref ? (
              <a href={instagramHref} target="_blank" rel="noreferrer">
                Instagram
              </a>
            ) : null}
          </div>
          <div>
            <h4>Compra segura</h4>
            <p>Pagos protegidos y envíos con seguimiento.</p>
            <p>Devoluciones dentro de 30 días.</p>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} {settings.storeName}. Todos los derechos reservados.</span>
          <span>Hecho con elegancia.</span>
        </div>
      </div>
    </footer>
  );
}
