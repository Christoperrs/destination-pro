import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Clock, Facebook, Instagram, Mail, MapPin, Phone, Twitter } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useSettings } from "../context/SettingsContext";

export const Footer: React.FC = () => {
  const year = new Date().getFullYear();
  const { settings } = useSettings();
  const [email, setEmail] = useState("");
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await apiRequest<{ message: string }>("/api/newsletter", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setStatusMsg({ type: "ok", text: res.message });
      setEmail("");
    } catch (err) {
      setStatusMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to subscribe.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-gray-900 text-white pt-16 pb-8">
      <div className="container-custom">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          <div>
            <div className="flex items-center mb-4">
              <svg
                className="w-8 h-8 text-primary-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
                />
              </svg>
              <div className="ml-2">
                <span className="font-serif font-bold text-xl text-white">Emerald Valley</span>
                <span className="block text-xs text-gray-400">{settings.tagline}</span>
              </div>
            </div>
            <p className="text-gray-400 text-sm mb-4 leading-relaxed">
              Experience the charm of traditional village life surrounded by breathtaking natural
              beauty. Our community welcomes you with open arms.
            </p>
            <div className="flex space-x-4">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="text-gray-400 hover:text-primary-400 transition-colors"
              >
                <Facebook size={20} />
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="text-gray-400 hover:text-primary-400 transition-colors"
              >
                <Instagram size={20} />
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Twitter"
                className="text-gray-400 hover:text-primary-400 transition-colors"
              >
                <Twitter size={20} />
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-white font-medium text-lg mb-4">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/tourism" className="text-gray-400 hover:text-primary-400 transition-colors">
                  Explore Attractions
                </Link>
              </li>
              <li>
                <Link to="/events" className="text-gray-400 hover:text-primary-400 transition-colors">
                  Upcoming Events
                </Link>
              </li>
              <li>
                <Link to="/directory" className="text-gray-400 hover:text-primary-400 transition-colors">
                  Village Directory
                </Link>
              </li>
              <li>
                <Link to="/news" className="text-gray-400 hover:text-primary-400 transition-colors">
                  Latest News &amp; Alerts
                </Link>
              </li>
              <li>
                <Link to="/services" className="text-gray-400 hover:text-primary-400 transition-colors">
                  Online Services
                </Link>
              </li>
              <li>
                <Link to="/gallery" className="text-gray-400 hover:text-primary-400 transition-colors">
                  Photo Gallery
                </Link>
              </li>
              <li>
                <Link to="/track" className="text-gray-400 hover:text-primary-400 transition-colors">
                  Track Request / Ticket
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-medium text-lg mb-4">Contact Information</h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start">
                <MapPin className="w-4 h-4 text-primary-400 mr-2.5 mt-0.5 shrink-0" />
                <span className="text-gray-400">{settings.address}</span>
              </li>
              <li className="flex items-center">
                <Phone className="w-4 h-4 text-primary-400 mr-2.5 shrink-0" />
                <span className="text-gray-400">{settings.phone}</span>
              </li>
              <li className="flex items-center">
                <Mail className="w-4 h-4 text-primary-400 mr-2.5 shrink-0" />
                <span className="text-gray-400">{settings.email}</span>
              </li>
              <li className="flex items-start">
                <Clock className="w-4 h-4 text-primary-400 mr-2.5 mt-0.5 shrink-0" />
                <span className="text-gray-400">
                  Tourism Office Hours:
                  <br />
                  {settings.office_hours}
                </span>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-medium text-lg mb-4">Stay Updated</h4>
            <p className="text-gray-400 text-sm mb-4">
              Subscribe to our newsletter for the latest events, news, and tourist information.
            </p>
            <form onSubmit={handleSubscribe} className="space-y-3" aria-label="Footer newsletter">
              <div>
                <label htmlFor="footer-newsletter-email" className="visually-hidden">
                  Email address
                </label>
                <input
                  id="footer-newsletter-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-md focus-visible:outline-primary-400 text-gray-100 text-sm"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="bg-primary-500 hover:bg-primary-600 disabled:opacity-60 text-white font-medium py-2.5 px-4 rounded-md transition-colors w-full text-sm"
              >
                {submitting ? "Subscribing…" : "Subscribe"}
              </button>
              {statusMsg && (
                <p
                  role="status"
                  aria-live="polite"
                  className={`text-xs ${
                    statusMsg.type === "ok" ? "text-primary-300" : "text-red-300"
                  }`}
                >
                  {statusMsg.text}
                </p>
              )}
            </form>
          </div>
        </div>

        <div className="pt-8 border-t border-gray-800 text-center text-gray-400 text-sm">
          <p>© {year} Emerald Valley Tourism. All rights reserved.</p>
          <div className="mt-2 space-x-4">
            <Link to="/privacy" className="hover:text-primary-400 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-primary-400 transition-colors">
              Terms of Service
            </Link>
            <Link to="/sitemap" className="hover:text-primary-400 transition-colors">
              Sitemap
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
