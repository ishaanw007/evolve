import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, type LegalSection } from "@/components/site/LegalPage";
import { contact } from "@/components/site/data";

const title = "Terms of Service | Evolve Life Sciences";
const description =
  "Terms governing the use of the Evolve Life Sciences website, accounts, quotations and orders for laboratory products.";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: "/terms" },
    ],
    links: [{ rel: "canonical", href: "/terms" }],
  }),
  component: Terms,
});

const sections: LegalSection[] = [
  {
    heading: "About these terms",
    body: (
      <>
        <p>
          These Terms of Service ("Terms") govern your access to and use of the website{" "}
          <a href="https://evolvelifesciences.in">evolvelifesciences.in</a>, customer accounts,
          quotation requests and orders placed with Evolve Life Sciences ("Evolve Life Sciences",
          "we", "us" or "our"), a business based in {contact.address} (GSTIN {contact.gstin}).
        </p>
        <p>
          By browsing the website, creating an account, requesting a quotation or placing an
          order, you agree to these Terms and to our{" "}
          <Link to="/privacy">Privacy Policy</Link>. If you are using the website on behalf of an
          organisation, you confirm that you are authorised to accept these Terms on its behalf.
        </p>
      </>
    ),
  },
  {
    heading: "Who we serve",
    body: (
      <p>
        We supply laboratory chemicals, research reagents, biologicals, consumables and scientific
        instruments to universities, research institutes, hospitals, pharmaceutical and
        biotechnology companies and other professional laboratories. Our products are intended
        for research, laboratory and professional use only and are not intended for personal,
        household, diagnostic or therapeutic use unless explicitly stated by the manufacturer.
      </p>
    ),
  },
  {
    heading: "Accounts",
    body: (
      <ul>
        <li>
          You must provide accurate and complete information when creating an account and keep it
          up to date.
        </li>
        <li>
          You are responsible for keeping your login credentials confidential and for all activity
          that takes place under your account.
        </li>
        <li>
          Notify us immediately at <a href={`mailto:${contact.email}`}>{contact.email}</a> if you
          suspect unauthorised use of your account.
        </li>
        <li>
          We may suspend or close accounts that provide false information, misuse the website or
          breach these Terms.
        </li>
      </ul>
    ),
  },
  {
    heading: "Product information",
    body: (
      <p>
        We make reasonable efforts to keep product descriptions, specifications, pack sizes and
        images accurate. Product data is largely provided by manufacturers and may change without
        notice. Please verify critical specifications, grades and certificates of analysis before
        use. Images are for illustration only.
      </p>
    ),
  },
  {
    heading: "Quotations and pricing",
    body: (
      <ul>
        <li>
          Prices shown on the website or in a quotation are in Indian Rupees and, unless stated
          otherwise, are exclusive of GST, freight, cold-chain packaging and other applicable
          charges.
        </li>
        <li>
          Quotations are valid for the period stated on them. Prices for imported and indent items
          may change due to manufacturer price revisions, exchange rates or duties.
        </li>
        <li>
          We may correct pricing or typographical errors at any time, including after a quotation
          has been issued, before the order is accepted.
        </li>
      </ul>
    ),
  },
  {
    heading: "Orders",
    body: (
      <ul>
        <li>
          An order placed through the website, by purchase order or by email is an offer to buy.
          An order is accepted only when we confirm it in writing or dispatch the products.
        </li>
        <li>
          We may decline or cancel an order, in whole or in part, for reasons including product
          unavailability, pricing errors, regulatory restrictions or incomplete customer
          information. Any amount paid for a cancelled item will be refunded.
        </li>
        <li>
          Some products (for example controlled chemicals or restricted biologicals) may require
          end-use declarations, licences or other documents before supply.
        </li>
      </ul>
    ),
  },
  {
    heading: "Payment",
    body: (
      <p>
        Payment terms are as stated on the quotation, proforma invoice or invoice. Unless agreed
        otherwise in writing, payment is due before dispatch. Invoices are issued in accordance
        with applicable GST rules. We may suspend supply on accounts with overdue payments.
      </p>
    ),
  },
  {
    heading: "Shipping and delivery",
    body: (
      <ul>
        <li>
          Delivery timelines are estimates. Stocked items typically dispatch within 24–48 hours;
          indent and import items depend on manufacturer lead times.
        </li>
        <li>
          Temperature-sensitive products are shipped in appropriate cold-chain packaging. Please
          ensure someone is available to receive and store them correctly on arrival.
        </li>
        <li>
          Risk in the products passes to you on delivery to the address you provide. We are not
          responsible for delays caused by carriers, incorrect addresses or events beyond our
          reasonable control.
        </li>
      </ul>
    ),
  },
  {
    heading: "Returns, damages and cancellations",
    body: (
      <ul>
        <li>
          Inspect consignments on receipt. Report shortages, damage or incorrect products within 48
          hours of delivery with photographs and the invoice number.
        </li>
        <li>
          Temperature-sensitive, sterile, hazardous, custom, imported and indent items cannot be
          returned or cancelled once ordered, except where the product is damaged, defective or
          not as ordered.
        </li>
        <li>
          Where a claim is accepted, we will, at our option, replace the product, issue a credit
          note or refund the price paid for that product.
        </li>
      </ul>
    ),
  },
  {
    heading: "Use of products",
    body: (
      <p>
        You are responsible for handling, storing, using and disposing of products safely and in
        accordance with the manufacturer's instructions, safety data sheets and all applicable
        laws. Products must not be resold or used for any unlawful purpose.
      </p>
    ),
  },
  {
    heading: "Acceptable use of the website",
    body: (
      <ul>
        <li>Do not attempt to gain unauthorised access to the website, accounts or systems.</li>
        <li>
          Do not scrape, copy or republish website content, pricing or product data at scale
          without our written permission.
        </li>
        <li>Do not upload unlawful, misleading or harmful content or malware.</li>
      </ul>
    ),
  },
  {
    heading: "Intellectual property",
    body: (
      <p>
        The website, its design, text and graphics are owned by or licensed to Evolve Life
        Sciences. Product names, logos and trademarks belong to their respective manufacturers and
        owners and are used for identification only.
      </p>
    ),
  },
  {
    heading: "Limitation of liability",
    body: (
      <p>
        To the maximum extent permitted by law, our total liability for any claim relating to a
        product or order is limited to the price paid for that product. We are not liable for any
        indirect or consequential loss, including loss of research data, experiments, profit or
        business, arising from the use of the website or products. Manufacturer warranties, where
        provided, apply to the products.
      </p>
    ),
  },
  {
    heading: "Changes to these terms",
    body: (
      <p>
        We may update these Terms from time to time. The updated version will be posted on this
        page with a revised "Last updated" date. Continued use of the website after changes are
        posted means you accept the updated Terms.
      </p>
    ),
  },
  {
    heading: "Governing law",
    body: (
      <p>
        These Terms are governed by the laws of India. Courts at Faridabad, Haryana shall have
        exclusive jurisdiction over any dispute arising out of or in connection with these Terms.
      </p>
    ),
  },
  {
    heading: "Contact us",
    body: (
      <p>
        For questions about these Terms, contact us at{" "}
        <a href={`mailto:${contact.email}`}>{contact.email}</a> or{" "}
        <a href={`tel:${contact.phone.replace(/\s/g, "")}`}>{contact.phone}</a>, or visit our{" "}
        <Link to="/contact">Contact page</Link>.
      </p>
    ),
  },
];

function Terms() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Terms of Service"
      subtitle="The terms that apply when you use our website, create an account, request a quotation or place an order with Evolve Life Sciences."
      lastUpdated="25 December 2026"
      sections={sections}
    />
  );
}
