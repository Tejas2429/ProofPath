import type { Assessment, Criterion, SourceDocument, Vendor } from "./types";

export const vendors: Vendor[] = [
  { id: "northstar", name: "Northstar CX", short: "N", color: "plum", tagline: "Human-first support suite", annualCost: 38400 },
  { id: "orbit", name: "OrbitDesk", short: "O", color: "blue", tagline: "AI-native service platform", annualCost: 31200 },
  { id: "cedar", name: "Cedarline", short: "C", color: "green", tagline: "Flexible, connected support", annualCost: 42600 },
];

export const criteria: Criterion[] = [
  { id: "security", name: "Security & privacy", detail: "SSO, encryption, data retention", weight: 30, icon: "shield" },
  { id: "integration", name: "Core integrations", detail: "HubSpot, Slack, data export", weight: 25, icon: "plug" },
  { id: "support", name: "Support coverage", detail: "24/7 response, escalation path", weight: 20, icon: "headset" },
  { id: "usability", name: "Team usability", detail: "Onboarding and agent workflow", weight: 15, icon: "users" },
  { id: "budget", name: "Annual budget", detail: "Under $40,000 for 50 seats", weight: 10, icon: "coins" },
];

export const demoSources: SourceDocument[] = [
  { id: "ns-security", vendorId: "northstar", name: "Northstar — Security Brief.pdf", createdAt: "Added today", text: "Northstar supports SAML-based single sign-on for Enterprise plans. Customer data is encrypted at rest using AES-256 and in transit with TLS 1.2 or higher. Audit logs are retained for 180 days. The vendor's standard retention period for deleted workspaces is 30 days." },
  { id: "ns-support", vendorId: "northstar", name: "Northstar — Service Schedule.pdf", createdAt: "Added today", text: "Enterprise customers receive 24/7 critical incident support. Critical issues receive an initial response within one hour. Standard support operates Monday through Friday, 8:00 to 18:00 Eastern Time." },
  { id: "ns-price", vendorId: "northstar", name: "Northstar — Commercial Proposal.pdf", createdAt: "Added today", text: "Annual subscription total for 50 seats: $38,400. Includes Enterprise plan, onboarding, and standard data export." },
  { id: "orbit-security", vendorId: "orbit", name: "OrbitDesk — Trust Center Export.pdf", createdAt: "Added today", text: "OrbitDesk encrypts customer content at rest with AES-256 and in transit with TLS 1.3. SAML SSO is available on the Growth plan. Data is hosted in US regions. Deleted data is removed from active systems within 14 days and backups within 60 days." },
  { id: "orbit-support", vendorId: "orbit", name: "OrbitDesk — Order Form.pdf", createdAt: "Added today", text: "The Growth plan provides support Monday to Friday, 9:00 to 17:00 Pacific Time. Priority incidents receive an initial response within four business hours. The order form does not specify an after-hours escalation service." },
  { id: "orbit-price", vendorId: "orbit", name: "OrbitDesk — Order Form.pdf", createdAt: "Added today", text: "Annual subscription total for 50 seats: $31,200. The Growth plan includes onboarding and data export." },
  { id: "orbit-sales", vendorId: "orbit", name: "OrbitDesk — Sales Overview.pdf", createdAt: "Added today", text: "Our team is here for you around the clock, every day of the year." },
  { id: "cedar-security", vendorId: "cedar", name: "Cedarline — Security Overview.pdf", createdAt: "Added today", text: "Cedarline supports SAML SSO and SCIM provisioning. All production data is encrypted at rest with AES-256 and in transit using TLS 1.3. Customers can select US or EU data residency. Security event logs are retained for 365 days." },
  { id: "cedar-support", vendorId: "cedar", name: "Cedarline — Support Addendum.pdf", createdAt: "Added today", text: "The Premium support add-on provides 24/7 coverage with a 30-minute first response target for P1 incidents. Premium support is priced separately. The base plan includes email support with a two-business-day target." },
  { id: "cedar-price", vendorId: "cedar", name: "Cedarline — Commercial Proposal.pdf", createdAt: "Added today", text: "Annual subscription total for 50 seats: $42,600. Premium support is priced separately." },
];

export const demoAssessments: Assessment[] = [
  { vendorId: "northstar", criterionId: "security", status: "supported", summary: "SAML SSO and strong encryption are documented. Retention controls need a reviewer check against policy.", evidence: [{ id: "ev-1", source: "Northstar — Security Brief.pdf", page: 4, quote: "Customer data is encrypted at rest using AES-256 and in transit with TLS 1.2 or higher.", status: "verified" }, { id: "ev-2", source: "Northstar — Security Brief.pdf", page: 5, quote: "SAML-based single sign-on for Enterprise plans.", status: "verified" }] },
  { vendorId: "northstar", criterionId: "support", status: "supported", summary: "24/7 critical coverage meets the requirement; the one-hour initial response target is documented.", evidence: [{ id: "ev-3", source: "Northstar — Service Schedule.pdf", page: 2, quote: "24/7 critical incident support. Critical issues receive an initial response within one hour.", status: "verified" }] },
  { vendorId: "northstar", criterionId: "budget", status: "supported", summary: "The quoted annual price is within the $40,000 ceiling.", evidence: [{ id: "ev-4", source: "Northstar — Commercial Proposal.pdf", page: 1, quote: "Annual subscription total for 50 seats: $38,400.", status: "verified" }] },
  { vendorId: "orbit", criterionId: "security", status: "partial", summary: "Encryption and SSO are documented. Backup deletion takes 60 days; compare with the retention policy.", evidence: [{ id: "ev-5", source: "OrbitDesk — Trust Center Export.pdf", page: 1, quote: "Deleted data is removed from active systems within 14 days and backups within 60 days.", status: "verified" }] },
  { vendorId: "orbit", criterionId: "support", status: "conflict", summary: "The sales deck says 24/7 support, while the signed order form only lists weekday hours. Resolve before selection.", evidence: [{ id: "ev-6", source: "OrbitDesk — Sales Overview.pdf", page: 8, quote: "Our team is here for you around the clock, every day of the year.", status: "needs-review" }, { id: "ev-7", source: "OrbitDesk — Order Form.pdf", page: 3, quote: "Support Monday to Friday, 9:00 to 17:00 Pacific Time.", status: "verified" }] },
  { vendorId: "orbit", criterionId: "budget", status: "supported", summary: "The quoted annual price is within budget and is the lowest of the three proposals.", evidence: [{ id: "ev-8", source: "OrbitDesk — Order Form.pdf", page: 2, quote: "Annual subscription total for 50 seats: $31,200.", status: "verified" }] },
  { vendorId: "cedar", criterionId: "security", status: "supported", summary: "SSO, SCIM, encryption, and regional hosting are documented. Verify the selected residency region in the contract.", evidence: [{ id: "ev-9", source: "Cedarline — Security Overview.pdf", page: 2, quote: "Customers can select US or EU data residency.", status: "verified" }] },
  { vendorId: "cedar", criterionId: "support", status: "partial", summary: "24/7 coverage requires a separately priced add-on; base-plan coverage does not meet the requirement.", evidence: [{ id: "ev-10", source: "Cedarline — Support Addendum.pdf", page: 1, quote: "Premium support is priced separately. The base plan includes email support with a two-business-day target.", status: "verified" }] },
  { vendorId: "cedar", criterionId: "budget", status: "conflict", summary: "Base subscription is over budget before adding the required Premium support option.", evidence: [{ id: "ev-11", source: "Cedarline — Commercial Proposal.pdf", page: 1, quote: "Annual subscription total for 50 seats: $42,600.", status: "verified" }] },
];
