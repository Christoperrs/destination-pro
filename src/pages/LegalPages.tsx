import React from "react";
import { Link } from "react-router-dom";
import { Section } from "../components/UI";
import { Button } from "../components/Button";

export const PrivacyPage: React.FC = () => (
  <main className="pt-28 pb-16 bg-gray-50">
    <Section bgColor="bg-gray-50">
      <div className="max-w-3xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-gray-200 space-y-4 text-gray-700 text-sm leading-relaxed">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Privacy Policy</h1>
        <p>Emerald Valley Village values your privacy. Information submitted through our tour booking, event RSVP, directory inquiry, newsletter, and village service forms is stored solely to process your requests and improve community services.</p>
        <p>We do not sell or distribute resident or visitor contact details to third parties. Authentication passwords are stored exclusively as salted bcrypt hashes, and personal tickets require matching reference codes and email addresses for public lookup.</p>
        <p>To update your profile or request deletion of an account record, please sign in to your Account portal or contact support@emeraldvalley.com.</p>
      </div>
    </Section>
  </main>
);

export const TermsPage: React.FC = () => (
  <main className="pt-28 pb-16 bg-gray-50">
    <Section bgColor="bg-gray-50">
      <div className="max-w-3xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-gray-200 space-y-4 text-gray-700 text-sm leading-relaxed">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Terms of Service</h1>
        <p>By using the Emerald Valley Village Tourism &amp; Services Portal, you agree to provide accurate contact information for bookings, RSVPs, directory submissions, and utility bill payments.</p>
        <p>Community hall reservations and guided tour bookings are subject to daily capacity limits and may be cancelled through your Account portal. User-submitted gallery photos, directory listings, and testimonials are moderated prior to public display.</p>
        <p>Payment flows on this demonstration deployment record simulated transactions in PostgreSQL for portal verification and receipt issuance.</p>
      </div>
    </Section>
  </main>
);

export const SitemapPage: React.FC = () => (
  <main className="pt-28 pb-16 bg-gray-50">
    <Section bgColor="bg-gray-50">
      <div className="max-w-3xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-gray-200">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Sitemap</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 text-sm">
          <div>
            <h2 className="text-lg font-bold mb-3">Explore &amp; Community</h2>
            <ul className="space-y-2 text-primary-700">
              <li><Link to="/" className="hover:underline">Home</Link></li>
              <li><Link to="/tourism" className="hover:underline">Tourism &amp; Attractions</Link></li>
              <li><Link to="/events" className="hover:underline">Events &amp; Festivals</Link></li>
              <li><Link to="/directory" className="hover:underline">Village Directory</Link></li>
              <li><Link to="/news" className="hover:underline">News &amp; Emergency Alerts</Link></li>
              <li><Link to="/gallery" className="hover:underline">Community Photo Gallery</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="text-lg font-bold mb-3">Online Services</h2>
            <ul className="space-y-2 text-primary-700">
              <li><Link to="/services" className="hover:underline">All Village Services</Link></li>
              <li><Link to="/services/utility-payments" className="hover:underline">Utility Bill Payments</Link></li>
              <li><Link to="/services/id-application" className="hover:underline">Village ID Application</Link></li>
              <li><Link to="/services/business-registration" className="hover:underline">Business Registration</Link></li>
              <li><Link to="/services/hall-booking" className="hover:underline">Community Hall Booking</Link></li>
              <li><Link to="/services/report-issue" className="hover:underline">Report an Issue</Link></li>
              <li><Link to="/services/tourist-info" className="hover:underline">Tourist Information Request</Link></li>
              <li><Link to="/track" className="hover:underline">Track Request / Ticket</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="text-lg font-bold mb-3">Account</h2>
            <ul className="space-y-2 text-primary-700">
              <li><Link to="/login" className="hover:underline">Sign In</Link></li>
              <li><Link to="/register" className="hover:underline">Create Account</Link></li>
              <li><Link to="/forgot-password" className="hover:underline">Forgot Password</Link></li>
              <li><Link to="/account" className="hover:underline">Resident / Visitor Portal</Link></li>
              <li><Link to="/admin" className="hover:underline">Admin Dashboard</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="text-lg font-bold mb-3">Legal</h2>
            <ul className="space-y-2 text-primary-700">
              <li><Link to="/privacy" className="hover:underline">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:underline">Terms of Service</Link></li>
            </ul>
          </div>
        </div>
      </div>
    </Section>
  </main>
);

export const NotFoundPage: React.FC = () => (
  <main className="min-h-[70vh] flex items-center justify-center pt-24 pb-16 px-4 bg-gray-50">
    <div className="text-center max-w-md space-y-4">
      <p className="text-6xl font-serif font-bold text-primary-600">404</p>
      <h1 className="text-3xl font-bold text-gray-900">Page Not Found</h1>
      <p className="text-gray-600 text-sm">
        The trail you followed doesn't exist in Emerald Valley. Let's guide you back to the village square.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <Link to="/"><Button>Return Home</Button></Link>
        <Link to="/tourism"><Button variant="outline">Explore Attractions</Button></Link>
      </div>
    </div>
  </main>
);
