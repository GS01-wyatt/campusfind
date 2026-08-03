import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border/60 bg-secondary/30">
      <div className="container grid gap-8 py-12 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 font-display text-lg font-bold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-lamplight text-ink">
              <Compass className="h-4 w-4" />
            </span>
            CampusFind
          </div>
          <p className="mt-3 text-sm text-muted-foreground">The campus lost &amp; found, reimagined — fast, secure, and community-driven.</p>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Explore</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/browse/lost" className="hover:text-lamplight">Lost items</Link></li>
            <li><Link to="/browse/found" className="hover:text-lamplight">Found items</Link></li>
            <li><Link to="/report/lost" className="hover:text-lamplight">Report lost</Link></li>
            <li><Link to="/report/found" className="hover:text-lamplight">Report found</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Company</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/about" className="hover:text-lamplight">About</Link></li>
            <li><Link to="/contact" className="hover:text-lamplight">Contact</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Legal</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>Privacy Policy</li>
            <li>Terms of Service</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60 py-4 text-center text-xs text-mist">
        © {new Date().getFullYear()} CampusFind. Built for campus communities.
      </div>
    </footer>
  );
}
