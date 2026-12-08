export type Evidence = {
  id: string;
  source: string;
  page: number;
  quote: string;
  status: "verified" | "needs-review";
};

export type Assessment = {
  vendorId: string;
  criterionId: string;
  status: "supported" | "partial" | "unknown" | "conflict";
  summary: string;
  evidence: Evidence[];
  reviewerNote?: string;
};

export type Vendor = {
  id: string;
  name: string;
  short: string;
  color: string;
  tagline: string;
  annualCost: number;
};

export type Criterion = {
  id: string;
  name: string;
  detail: string;
  weight: number;
  icon: string;
};

export type SourceDocument = {
  id: string;
  name: string;
  vendorId: string;
  text: string;
  createdAt: string;
};
