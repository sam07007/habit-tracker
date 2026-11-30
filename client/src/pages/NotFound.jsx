import { Link } from 'react-router-dom';

export default function NotFound() {
  return <main className="not-found"><Link to="/" className="brand"><span className="brand-mark">H</span><span>habitflow</span></Link><div className="not-found-art">404</div><span className="eyebrow">OFF THE BEATEN PATH</span><h1>Well, this is a plot twist.</h1><p>We couldn’t find the page you were looking for.</p><Link className="button button-primary" to="/">Back to your dashboard</Link></main>;
}
