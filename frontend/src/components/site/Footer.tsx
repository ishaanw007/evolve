import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Linkedin, Twitter, Facebook, Mail, Phone, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import logoImg from "@/assets/logo-transparent.png";
import { contact, productCategories } from "./data";

export function Footer() {
  const [email, setEmail] = useState("");

  return (
    <footer className="mt-24 border-t border-white/10 bg-[oklch(0.16_0.035_264.7)] text-slate-300">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" aria-label="Evolve Life Sciences" className="block">
              <img
                src={logoImg}
                alt="Evolve"
                className="-my-3 -ml-14 h-14 w-auto max-w-none object-cover sm:-ml-16 sm:h-16"
              />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
              A trusted supplier of laboratory chemicals, reagents, cell culture products and
              scientific instruments to research organisations across India.
            </p>
            <div className="mt-5 flex gap-2">
              {[Linkedin, Twitter, Facebook].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  aria-label="Social profile"
                  className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/5 text-slate-300 transition-colors hover:border-secondary/60 hover:text-secondary"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold tracking-tight text-white">Quick Links</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              {[
                { to: "/", label: "Home" },
                { to: "/products", label: "Products" },
                { to: "/industries", label: "Industries" },
                { to: "/brands", label: "Brands" },
                { to: "/about", label: "About Us" },
                { to: "/contact", label: "Contact" },
              ].map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="transition-colors hover:text-secondary">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold tracking-tight text-white">Product Categories</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              {productCategories.slice(0, 8).map((c) => (
                <li key={c.name}>
                  <Link
                    to="/products"
                    search={{ q: c.name }}
                    className="transition-colors hover:text-secondary"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold tracking-tight text-white">Contact</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                <a href={`tel:${contact.phone.replace(/\s/g, "")}`}>{contact.phone}</a>
              </li>
              <li className="flex gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
              </li>
              <li className="flex gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                <span>{contact.address}</span>
              </li>
              <li className="text-xs">
                <span className="font-medium text-white">GSTIN:</span> {contact.gstin}
              </li>
            </ul>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                toast.success("Subscribed — thank you for joining our updates.");
                setEmail("");
              }}
              className="mt-6"
            >
              <label htmlFor="newsletter" className="text-sm font-semibold tracking-tight text-white">
                Newsletter
              </label>
              <div className="mt-2 flex gap-2">
                <Input
                  id="newsletter"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@institute.edu"
                  className="h-10 rounded-full border-white/15 bg-white/5 text-white placeholder:text-slate-500 focus-visible:border-secondary"
                />
                <Button type="submit" variant="hero" className="h-10 shrink-0 px-5">
                  Join
                </Button>
              </div>
            </form>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Evolve Life Sciences. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link to="/terms" className="transition-colors hover:text-secondary">
              Terms of Service
            </Link>
            <Link to="/privacy" className="transition-colors hover:text-secondary">
              Privacy Policy
            </Link>
            <span>GSTIN {contact.gstin}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}