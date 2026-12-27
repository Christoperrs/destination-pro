import React from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CreditCard,
  Info,
  Search,
  Store,
  Wallet,
} from "lucide-react";
import { useSettings } from "../context/SettingsContext";
import { Button } from "../components/Button";
import { Card, CardBody, Section, SectionTitle } from "../components/UI";

const SERVICES = [
  {
    slug: "utility-payments",
    name: "Utility Bill Payments",
    description:
      "Look up and pay your electricity, water, sanitation, and village levy bills online with instant official receipt.",
    icon: Wallet,
    badge: "Instant Receipt",
  },
  {
    slug: "id-application",
    name: "Village ID Application",
    description:
      "Apply for a new resident ID card, renew an expiring card, or request a replacement online.",
    icon: CreditCard,
    badge: "Fee: $10",
  },
  {
    slug: "business-registration",
    name: "Business Registration",
    description:
      "Register a new village business or renew your operating license. Approved listings can be published directly to the Directory.",
    icon: Store,
    badge: "Fee: $35",
  },
  {
    slug: "hall-booking",
    name: "Community Hall Booking",
    description:
      "Check real-time slot availability and reserve Emerald Valley Community Hall without double-booking conflicts.",
    icon: Calendar,
    badge: "Live Calendar",
  },
  {
    slug: "report-issue",
    name: "Report an Issue",
    description:
      "Report road damage, street lights, safety concerns, or sanitation issues with priority tracking.",
    icon: AlertTriangle,
    badge: "Free Service",
  },
  {
    slug: "tourist-info",
    name: "Tourist Information Request",
    description:
      "Plan a tailored visit with help from our local tourism desk regarding stays, routes, and private guides.",
    icon: Info,
    badge: "Free Concierge",
  },
];

export const ServicesPage: React.FC = () => {
  const { settings } = useSettings();

  return (
    <main>
      <section
        className="relative pt-32 pb-20 bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(to bottom, rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.7)), url(https://images.pexels.com/photos/1550337/pexels-photo-1550337.jpeg)",
        }}
      >
        <div className="container-custom relative z-10 text-white flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Village Services</h1>
            <p className="text-xl text-gray-200">
              Access essential village services, pay bills, submit applications, and track every request online.
            </p>
          </div>
          <Link to="/track">
            <Button variant="accent">
              <Search className="w-4 h-4 mr-2" /> Track Existing Request
            </Button>
          </Link>
        </div>
      </section>

      <Section bgColor="bg-gray-50">
        <SectionTitle
          title="Available Online Services"
          subtitle="All forms are backed by our database and tracked with a unique reference ticket."
        />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SERVICES.map((srv) => {
            const Icon = srv.icon;
            return (
              <Card key={srv.slug} className="group hover:shadow-xl h-full">
                <CardBody className="p-6 flex flex-col h-full">
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="bg-primary-50 p-3.5 rounded-lg text-primary-600 group-hover:bg-primary-500 group-hover:text-white transition-colors">
                      <Icon className="w-7 h-7" />
                    </div>
                    <span className="bg-gray-100 text-gray-700 text-xs font-medium px-2.5 py-1 rounded-full">
                      {srv.badge}
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{srv.name}</h3>
                  <p className="text-gray-600 text-sm mb-5 flex-grow">{srv.description}</p>
                  <Link
                    to={`/services/${srv.slug}`}
                    className="inline-flex items-center text-primary-600 hover:text-primary-700 font-semibold text-sm"
                  >
                    Access Service <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Link>
                </CardBody>
              </Card>
            );
          })}
        </div>
      </Section>

      <Section bgColor="bg-white">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-3">Need Assistance?</h2>
          <p className="text-gray-600 mb-8">
            Our Village Office team is happy to assist residents and travelers with any online submission.
          </p>
          <div className="bg-gray-50 p-8 rounded-xl border border-gray-200 grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
            <div>
              <strong className="block text-gray-900 mb-1">Phone</strong>
              <span className="text-gray-600">{settings.phone}</span>
            </div>
            <div>
              <strong className="block text-gray-900 mb-1">Support Email</strong>
              <span className="text-gray-600">{settings.support_email}</span>
            </div>
            <div>
              <strong className="block text-gray-900 mb-1">Office Hours</strong>
              <span className="text-gray-600">{settings.office_hours}</span>
            </div>
          </div>
        </div>
      </Section>
    </main>
  );
};
