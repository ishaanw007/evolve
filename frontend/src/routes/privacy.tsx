import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, type LegalSection } from "@/components/site/LegalPage";
import { contact } from "@/components/site/data";

const title = "Privacy Policy | Evolve Life Sciences";
const description =
  "How Evolve Life Sciences collects, uses, shares and protects personal information when you use our website, accounts, quotations and orders.";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: "/privacy" },
    ],
    links: [{ rel: "canonical", href: "/privacy" }],
  }),
  component: Privacy,
});

const sections: LegalSection[] = [
  {
    heading: "Who we are",
    body: (
      <>
        <p>
          Evolve Life Sciences ("we", "us" or "our") is a supplier of laboratory chemicals,
          reagents, biologicals and scientific instruments based in {contact.address}. This Privacy
          Policy explains how we handle personal information when you use{" "}
          <a href="https://evolvelifesciences.in">evolvelifesciences.in</a>, create an account,
          request a quotation, place an order or contact us.
        </p>
        <p>
          This policy should be read together with our <Link to="/terms">Terms of Service</Link>.
        </p>
      </>
    ),
  },
  {
    heading: "Information we collect",
    body: (
      <>
        <p>We collect only the information needed to serve you:</p>
        <ul>
          <li>
            <span className="font-medium text-foreground">Account information</span> — your name,
            email address and password (stored only in encrypted, hashed form).
          </li>
          <li>
            <span className="font-medium text-foreground">Google sign-in</span> — if you choose
            "Continue with Google", we receive your name and email address from Google. We do not
            receive your Google password.
          </li>
          <li>
            <span className="font-medium text-foreground">Business and order details</span> —
            organisation or institute name, phone number, billing and shipping addresses, GSTIN,
            products in your cart, quotation requests, orders and invoices.
          </li>
          <li>
            <span className="font-medium text-foreground">Communications</span> — messages you
            send us through forms, email or phone.
          </li>
          <li>
            <span className="font-medium text-foreground">Technical information</span> — standard
            server logs such as IP address, browser type and the pages requested, used to keep the
            website secure and working.
          </li>
        </ul>
      </>
    ),
  },
  {
    heading: "How we use your information",
    body: (
      <ul>
        <li>To create and manage your account and let you sign in.</li>
        <li>To prepare quotations, process orders, arrange delivery and issue invoices.</li>
        <li>
          To send transactional emails such as quotation, order and billing updates and password
          reset messages.
        </li>
        <li>To respond to your enquiries and provide technical and customer support.</li>
        <li>To protect the website and our customers against fraud and misuse.</li>
        <li>To meet our legal, tax and accounting obligations, including GST requirements.</li>
      </ul>
    ),
  },
  {
    heading: "Browser storage",
    body: (
      <p>
        We do not use advertising or third-party tracking cookies. To keep you signed in, our
        website stores a login token in your browser's local storage. If you are not signed in,
        your cart is also saved in local storage so it is not lost between visits. You can clear
        this at any time by signing out or clearing your browser's site data.
      </p>
    ),
  },
  {
    heading: "How we share information",
    body: (
      <>
        <p>
          We do not sell or rent your personal information. We share it only with service
          providers that help us run our business, and only as needed:
        </p>
        <ul>
          <li>
            <span className="font-medium text-foreground">Amazon Web Services</span> — website
            hosting, file storage and transactional email delivery.
          </li>
          <li>
            <span className="font-medium text-foreground">Neon</span> — secure database hosting.
          </li>
          <li>
            <span className="font-medium text-foreground">Google</span> — sign-in, if you choose
            to use it.
          </li>
          <li>
            <span className="font-medium text-foreground">
              Manufacturers, logistics and courier partners
            </span>{" "}
            — the details required to source and deliver your order.
          </li>
          <li>
            <span className="font-medium text-foreground">Authorities</span> — where required by
            law, regulation or a valid legal request.
          </li>
        </ul>
      </>
    ),
  },
  {
    heading: "Data security",
    body: (
      <p>
        Information is transmitted over encrypted HTTPS connections. Passwords are stored as
        one-way hashes, and access to our systems is restricted to authorised personnel. No method
        of transmission or storage is completely secure, but we take reasonable measures to
        protect your information.
      </p>
    ),
  },
  {
    heading: "Data retention",
    body: (
      <p>
        We keep account information while your account is active. Order, invoice and tax records
        are retained for as long as required by Indian tax and accounting laws. When information
        is no longer needed, we delete or anonymise it.
      </p>
    ),
  },
  {
    heading: "Your rights",
    body: (
      <>
        <p>Subject to applicable law, including the Digital Personal Data Protection Act, 2023, you may:</p>
        <ul>
          <li>Access and correct the personal information we hold about you.</li>
          <li>Ask us to delete your account and personal information.</li>
          <li>Withdraw consent for optional communications.</li>
        </ul>
        <p>
          To make a request, email <a href={`mailto:${contact.email}`}>{contact.email}</a> from the
          address linked to your account. Some records may need to be kept to meet legal
          obligations.
        </p>
      </>
    ),
  },
  {
    heading: "Children",
    body: (
      <p>
        Our website and products are intended for professional and institutional customers. We do
        not knowingly collect personal information from anyone under 18.
      </p>
    ),
  },
  {
    heading: "Changes to this policy",
    body: (
      <p>
        We may update this Privacy Policy from time to time. The updated version will be posted on
        this page with a revised "Last updated" date.
      </p>
    ),
  },
  {
    heading: "Contact us",
    body: (
      <p>
        For privacy questions or requests, contact us at{" "}
        <a href={`mailto:${contact.email}`}>{contact.email}</a> or{" "}
        <a href={`tel:${contact.phone.replace(/\s/g, "")}`}>{contact.phone}</a>, or write to us at{" "}
        {contact.address}.
      </p>
    ),
  },
];

function Privacy() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy Policy"
      subtitle="How we collect, use and protect your information when you use the Evolve Life Sciences website, accounts and ordering services."
      lastUpdated="25 December 2026"
      sections={sections}
    />
  );
}
