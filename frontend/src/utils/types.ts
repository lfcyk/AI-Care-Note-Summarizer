export type SummaryStatus = "pending" | "done" | "failed";

export type CareNote = {
  id: number;
  text: string;
  patient_name: string | null;
  created_at: string;
  family: number | null;
  family_name: string | null;
  tenant: number;
  summary_en: string | null;
  summary_jp: string | null;
  summary_status: SummaryStatus;
  author: string;
};

export type FamilySummary = {
  id: number;
  summary_en: string;
  summary_jp: string;
  patient_name: string | null;
  created_at: string;
  author: string;
  family: number;
};

export type FamilyMember = {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
};

export type Me = {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: "caregiver" | "family" | "admin";
  tenant: number;
};

export type Language = "en" | "jp" | "both";
