"use client";
import { PersonalFilters } from "./personal-filters";
import {staffTimezones,type StaffDetails} from "@/lib/staff-details";

import Image from "next/image";
import {TaskBoard} from "./task-board";
import accessStyles from "./staff-function-access.module.css";
import {StaffFunctionAccess,FunctionAccessFields} from "./staff-function-access";
import {FunctionAccessContext,useFunctionAccess,useFunctionEdit} from "./function-access-context";
import {canUse,canEdit,stageFunction,type FunctionAccess} from "@/lib/function-access";
import { MobileNavigation } from "./mobile-navigation";
import { browserWorkspaceReturn, connectGoogleWorkspace, isNativeApp, reportMobileError, saveDownload } from "@/lib/mobile-platform";
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { orgDate, orgDateTime, orgGreeting } from "@/lib/timezone";
import { buildWorkbook, columnsFromRows, workbookFileName, type SheetSpec } from "@/lib/workbook";
import { ClientProfileEditor } from "./client-profile-editor";
import { useOverlayFocus } from "./use-overlay-focus";
import { AgreementsPanel } from "./agreements-panel";
import { CaseFormsPanel, FormTemplatesPanel } from "./case-forms-panel";
import { CaseDocumentRequests } from "./case-document-requests";
import { CaseFollowUpForm } from "./case-follow-up-form";
import { CaseBranchTransfer } from "./case-branch-transfer";
import { ComboBox } from "./combo-box";
import { CALLING_CODES, COUNTRIES, LANGUAGES, stateOptions } from "@/lib/reference-lists";
import { CourseMasters } from "./course-masters";
import { DocumentActions } from "./document-actions";
import { StaffDeleteDialog } from "./staff-delete-dialog";
import { CopilotProvider, useCopilot } from "./copilot-provider";
import { WorkspaceConnection } from "./workspace-connection";
import {
  Activity,
  AlertTriangle,
  Archive,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Command,
  Copy,
  Download,
  ClipboardList,
  FileCheck2,
  FileText,
  FolderOpen,
  GraduationCap,
  Inbox,
  LockKeyhole,
  LogOut,
  Mail,
  Menu,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Search,
  School,
  Settings,
  ShieldCheck,
  Trash2,
  UserCog,
  Users,
  Workflow,
  X,
  CalendarCheck2,
  Cloud,
  Link2,
  RefreshCw,
  Send,
  Sparkles,
  Star,
} from "lucide-react";

type ModuleKey =
  | "dashboard"
  | "portal"
  | "ai"
  | "work"
  | "calendar"
  | "enquiries"
  | "students"
  | "applications"
  | "visas"
  | "direct_visas"
  | "defer"
  | "case_complete"
  | "documents"
  | "forms"
  | "communications"
  | "courseFinder"
  | "templates"
  | "finance"
  | "reports"
  | "workflows"
  | "compliance"
  | "administration"
  | "integrations";
type AppRole = "super_admin" | "admin" | "staff" | "client";
type LifecycleStage =
  | "enquiry"
  | "student"
  | "application"
  | "visa"
  | "deferred"
  | "completed";
type ServiceMode = "study" | "direct_visa";
type ModalType =
  | "case"
  | "task"
  | "appointment"
  | "document"
  | "visaChecklist"
  | "message"
  | "invoice"
  | "template"
  | "workflow"
  | null;
type CaseRecord = {
  dbId?: string;
  clientId?: string;
  branchId?: string;
  id: string;
  name: string;
  email: string;
  phone: string;
  dob?: string;
  nationality?: string;
  type: string;
  serviceType: string;
  matterType: string;
  target: string;
  stage: string;
  owner: string;
  ownerId: string;
  collaboratorIds?: string[];
  branch: string;
  due: string;
  health: "healthy" | "attention" | "critical";
  progress: number;
  status: "active" | "waiting" | "completed";
  lifecycleStage: LifecycleStage;
  visaExpiry: string;
  deferredApplications: number;
  completedAt: string;
  reopenedAt: string;
  stageEnteredAt?: string;
  /** When anything was last done on the case; what the lists are ordered by. */
  lastActivityAt?: string;
  createdAt: string;
  destinationCountry: string;
  intake: string;
  source: string;
  campaign: string;
  priority: string;
  passportMasked: string;
  partner: string;
  documentSummary: string;
  deferReason: string;
  leadScore: number;
  lostReason: string;
  applicationStatus: string;
  visaCategory: string;
  latestNote: string;
  latestNoteAt: string;
  latestNoteDateLabel?: string;
  latestNoteAuthor: string;
  notesUnavailable?: boolean;
  enquiryStatus?: string;
  detailedStatus?: string;
  visaType?: string;
  nextFollowUpAt?: string;
  updatedAt?: string;
  alternatePhone?: string;
  highestQualification?: string;
  yearPassed?: string;
  testGiven?: string;
  spouseIncluded?: string;
};
type GlobalSearchResult = {
  type: "client" | "case";
  id: string;
  clientId?: string | null;
  caseId?: string | null;
  reference?: string | null;
  title: string;
  subtitle?: string | null;
  service?: string | null;
  stage?: string | null;
  target?: string | null;
  branchId?: string | null;
};
type EnquiryDirectoryFilters = {
  branchId: string;
  destination: string;
  service: string;
  priority: string;
  documents: string;
  followUp: string;
  ownerId: string;
  status: string;
  source: string;
  intake: string;
  qualification: string;
  testGiven: string;
  spouse: string;
  createdFrom: string;
  createdTo: string;
  updatedFrom: string;
  updatedTo: string;
};
// One student can hold several offers at once, so an application is a record in
// its own right rather than something inferred from the case it belongs to.
type ApplicationRow = {
  id: string;
  caseId: string;
  caseNumber: string;
  client: string;
  email: string;
  phone: string;
  passportMasked: string;
  institution: string;
  course: string;
  campus: string;
  intake: string;
  reference: string;
  status: string;
  submittedOn: string;
  offerOn: string;
  coeOn: string;
  deadlineOn: string;
  owner: string;
  branch: string;
  associate: string;
  partner: string;
  notes: string;
  documentSummary: string;
  latestNote: string;
  latestNoteBy: string;
  latestNoteAt: string;
  latestNoteDateLabel?: string;
  archived: boolean;
};
type VisaMatterRow = {
  id: string;
  caseId: string;
  caseNumber: string;
  client: string;
  email: string;
  phone: string;
  passportMasked: string;
  matterType: string;
  currentVisa: string;
  subclass: string;
  stream: string;
  destination: string;
  currentVisaExpiry: string;
  bridgingVisa: string;
  lodgedOn: string;
  trn: string;
  reference: string;
  agent: string;
  marn: string;
  status: string;
  informationDueOn: string;
  informationProvidedOn: string;
  decisionOn: string;
  outcome: string;
  owner: string;
  branch: string;
  documentSummary: string;
  latestNote: string;
  latestNoteBy: string;
  latestNoteAt: string;
  latestNoteDateLabel?: string;
};
// A client who already looks like the person being entered, and why they
// matched. Shown before a second record is created for one human being.
type DuplicateMatch = {
  id: string;
  reference: string;
  name: string;
  email: string;
  phone: string;
  passport: string;
  dateOfBirth: string;
  stage: string;
  caseCount: number;
  reasons: string[];
};
type TaskRecord = {
  id: string;
  title: string;
  description: string;
  caseId: string;
  due: string;
  priority: string;
  type: string;
  branch: string;
  assignedTo: string;
  createdBy: string;
  completedBy: string;
  createdAt: string;
  updatedAt: string;
  completed: boolean;
};
type AppointmentRecord = {
  id: string;
  title: string;
  client: string;
  date: string;
  time: string;
  type: string;
  status: string;
  responseNote?: string;
};
type DocumentRecord = {
  id: string;
  title: string;
  client: string;
  folder: string;
  fileName: string;
  status: string;
  createdAt: string;
  caseId?: string;
  checklistKey?: string;
  note?: string;
  due?: string;
  clientVisible?: boolean;
};
type MessageRecord = {
  id: string;
  channel: "email" | "whatsapp" | "sms";
  to: string;
  subject: string;
  body: string;
  caseId: string;
  status: string;
  createdAt: string | null;
  sentAt: string | null;
};
type CampaignRecord = {
  id: string;
  name: string;
  channel: "email" | "whatsapp" | "sms";
  subject: string;
  body: string;
  status: string;
  scheduledAt: string;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  createdAt: string;
};
type InvoiceRecord = {
  id: string;
  caseId: string;
  invoiceNumber: string;
  client: string;
  currency: string;
  subtotal: number;
  discount: number;
  tax: number;
  amount: number;
  paid: number;
  credited: number;
  balance: number;
  type: string;
  paymentMethod: string;
  description: string;
  createdBy: string;
  issued: string;
  due: string;
  status: string;
  pdfDocumentId: string;
};
type CommissionClaimRecord = {
  id: string;
  partnerName: string;
  institution: string;
  counterpartyType: string;
  counterpartyEmail: string;
  invoiceNumber: string;
  currency: string;
  netAmount: number;
  taxRate: number;
  taxAmount: number;
  expectedAmount: number;
  receivedAmount: number;
  pendingAmount: number;
  studentCount: number;
  caseIds: string[];
  status: string;
  issuedOn: string;
  dueOn: string;
};
type JourneyMilestone = {
  caseId: string;
  fromStage: string;
  toStage: string;
  at: string;
  reason: string;
};
type ClientDeclaration = {
  id: string;
  clientId: string;
  type: string;
  response: boolean | null;
  declaredAt: string | null;
};
type TemplateRecord = {
  id: string;
  name: string;
  type: string;
  content: string;
  updatedAt: string;
};
type WorkflowRecord = {
  id: string;
  name: string;
  stages: string[];
  active: boolean;
};
type AuditRecord = { id: string; text: string; at: string };
type ChecklistItem = {
  id: string;
  title: string;
  status: string;
  required: boolean;
  due_at: string | null;
};
type CaseNote = {
  sourceAuthorName?: string;
  sourceDateLabel?: string;
  id: string;
  body: string;
  visibility: string;
  created_at: string;
  author_id: string | null;
};
// "key" is the template's database id -- named to match the visaDoc_${key}
// form field and checklist_key metadata this replaced a hard-coded list for.
type ChecklistTemplateRecord = {
  key: string;
  category: string;
  title: string;
  guidance: string;
  active: boolean;
};
type EmailTemplateRecord = {
  id: string;
  kind: string;
  subject: string;
  body: string;
};
type BranchRecord = { id: string; name: string; code: string };
type StaffRecord = {
  function_access?: FunctionAccess | null;
  id: string;
  display_name: string;
  email: string;
  level: string;
  active: boolean;
};
type LiveIdentity = {
  functionAccess?: FunctionAccess | null;
  profileId: string;
  organisationId: string;
  branchId: string | null;
  displayName: string;
  email: string;
  department: string | null;
  sourceLevel: string;
  role: AppRole;
};

const STUDY_MATTER_TYPES = [
  "Education enquiry",
  "Student admission",
  "Student visa",
];

const COMMON_VISA_TYPES = [
  "Student Subclass 500",
  "Visitor Subclass 600",
  "Temporary Graduate Subclass 485",
  "Training Visa Subclass 407",
  "Employer Sponsored Subclass 482",
  "Skilled Independent Subclass 189",
  "Skilled Nominated Subclass 190",
  "Skilled Work Regional Subclass 491",
  "Partner 820/801",
  "Partner 309/100",
  "Protection Subclass 866",
  "Other",
] as const;

const ENQUIRY_MAIN_STATUSES = [
  "New Inquiry",
  "Potential",
  "Follow Up",
  "Waiting for Documents",
  "Documents Received",
  "Confirmed",
  "Prospect",
  "Looking for Employer",
  "Not Responding",
  "Processed",
  "Cancelled",
  "Not Interested",
] as const;

const ENQUIRY_DETAIL_STATUSES = [
  "No status",
  "Call back",
  "Appointment booked",
  "Missing documents",
  "Application underway",
  "Payment pending",
  "Future intake",
  "Not responding",
  "Wrong number",
  "Rejected",
] as const;

const ENQUIRY_SOURCES = [
  "Walk in",
  "Referral",
  "Website",
  "Social media",
  "Facebook",
  "WhatsApp",
  "Email marketing",
  "Phone enquiry",
  "Education expo",
  "Agent",
  "Existing client",
] as const;

// A dropdown can only show a value it has an option for. Records brought over
// from the old CRM carry wording this product never offered ("Hot lead"), and
// statuses are stored in snake_case ("follow_up"), so an edit form that simply
// passed the recorded value to a <select> fell back to its first option, and
// saving then overwrote what was on file. This matches the recorded value to
// the list loosely and, when it is not there, keeps it as an extra choice.
const choiceKey = (value: unknown) =>
  String(value ?? "").toLowerCase().replace(/[\s_-]+/g, " ").trim();
function recordedChoice(
  options: readonly string[],
  recorded: unknown,
  fallback = "",
  aliases: Record<string, string> = {},
): { options: string[]; value: string } {
  const raw = String(recorded ?? "").trim();
  if (!raw) return { options: [...options], value: fallback };
  const key = choiceKey(raw);
  const match = options.find((option) => choiceKey(option) === key) ?? aliases[key];
  if (match) return { options: [...options], value: match };
  return { options: [...options, raw], value: raw };
}
const choiceLabel = (value: string) =>
  value.includes("_") ? value.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) : value;

type StudyChoiceDraft = {
  institutionId: string;
  institution: string;
  course: string;
  campus: string;
  intake: string;
  start: string;
  end: string;
  reference: string;
  status: string;
  deadline: string;
  associate: string;
  partner: string;
};

type EducationDraft = {
  qualification: string;
  institution: string;
  field: string;
  country: string;
  start: string;
  end: string;
  result: string;
  backlogs: string;
};

type EmploymentDraft = {
  employer: string;
  position: string;
  country: string;
  start: string;
  end: string;
  hours: string;
  duties: string;
};

const blankStudyChoice = (): StudyChoiceDraft => ({
  institutionId: "", institution: "", course: "", campus: "", intake: "",
  start: "", end: "", reference: "", status: "draft", deadline: "",
  associate: "", partner: "",
});
const blankEducation = (): EducationDraft => ({
  qualification: "", institution: "", field: "", country: "", start: "",
  end: "", result: "", backlogs: "",
});
const blankEmployment = (): EmploymentDraft => ({
  employer: "", position: "", country: "", start: "", end: "", hours: "",
  duties: "",
});

const DIRECT_VISA_MATTER_TYPES = [
  "Migration enquiry",
  "Student Subclass 500",
  "Visitor Subclass 600",
  "Temporary Graduate Subclass 485",
  "Training Visa Subclass 407",
  "407 Training Visa",
  "Employer Sponsored Subclass 482",
  "482 Work Visa",
  "408 Temporary work activity",
  "485 Visa",
  "Offshore",
  "Subclass 408",
  "EOI / ROI",
  "EOI lodgement",
  "ACS Skill Assessment",
  "PSA Registration",
  "JRP Registration",
  "JRWA Registration",
  "CPA Skill Assessment",
  "Skill Assessment",
  "Skill assessment program",
  "Engineers Australia Skill Assessment",
  "494 Regional Work Visa",
  "500 Student Dependent",
  "Partner visa 820/801",
  "Partner visa 309/100",
  "Protection Visa 866",
  "600 Visitor Visa",
];

const DESTINATION_COUNTRIES = [
  "Australia",
  "Bangladesh",
  "Bhutan",
  "Canada",
  "China",
  "Finland",
  "France",
  "Georgia",
  "India",
  "Ireland",
  "Malaysia",
  "Malta",
  "Nepal",
  "New Zealand",
  "Pakistan",
  "Poland",
  "Singapore",
  "South Korea",
  "Sri Lanka",
  "Sweden",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
];

if (
  typeof window !== "undefined" &&
  globalThis.crypto &&
  !globalThis.crypto.randomUUID
) {
  Object.defineProperty(globalThis.crypto, "randomUUID", {
    value: () =>
      `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
  });
}

const studyNavGroups = [
  {
    label: "Student journey",
    items: [
      ["enquiries", "Enquiries", Users],
      ["students", "Students", GraduationCap],
      ["courseFinder", "Course Finder", School],
      ["applications", "Applications", BookOpen],
      ["visas", "Visa", BriefcaseBusiness],
      ["defer", "Defer", Clock3],
      ["case_complete", "Completed", FileCheck2],
    ],
  },
] as const;

const directVisaNavGroups = [
  {
    label: "Migration journey",
    items: [
      ["enquiries", "Enquiries", Users],
      ["direct_visas", "Clients", UserCog],
      ["visas", "Visa Applications", ShieldCheck],
      ["defer", "Deferred", Clock3],
      ["case_complete", "Case Complete", FileCheck2],
    ],
  },
] as const;

const clientNavGroups = [
  {
    label: "My journey",
    items: [
      ["portal", "Journey", GraduationCap],
      ["courseFinder", "Find a course", School],
      ["calendar", "Appointments", CalendarDays],
      ["documents", "Documents", FolderOpen],
      ["forms", "Forms", FileCheck2],
      ["communications", "Messages", Mail],
      ["finance", "Invoices", CircleDollarSign],
    ],
  },
] as const;

const dailyNavGroups = [
  {
    label: "Workspace",
    items: [
      ["calendar", "Calendar", CalendarDays],
      ["work", "Tasks", Check],
    ],
  },
] as const;

const staffToolGroups = [
  {
    label: "Case tools",
    items: [
      ["documents", "File Manager", FolderOpen],
      ["communications", "Messages", Mail],
    ],
  },
] as const;

const adminToolGroups = [
  {
    label: "Operations",
    items: [
      ["finance", "Accounts", CircleDollarSign],
      ["reports", "Reports", BarChart3],
      ["documents", "File Manager", FolderOpen],
    ],
  },
  {
    label: "Communication",
    items: [
      ["communications", "Messages", Mail],
      ["templates", "Templates", FileCheck2],
    ],
  },
  {
    label: "Branch management",
    items: [
      ["workflows", "Workflow Templates", Workflow],
      ["administration", "Staff management", Settings],
      ["compliance", "Activity & Compliance", LockKeyhole],
    ],
  },
] as const;

const superAdminToolGroups = [
  ...adminToolGroups,
  {
    label: "Organisation",
    items: [["integrations", "Integrations", Workflow]],
  },
] as const;

// The case pipeline. Cases move forward or back between the active stages, a
// visa case is completed once the visa is approved, and a completed case can be
// reopened into whichever stage the work resumes at. These rules mirror
// public.move_case_lifecycle, which enforces them.
const LIFECYCLE_STAGES: LifecycleStage[] = [
  "enquiry",
  "student",
  "application",
  "visa",
  "deferred",
  "completed",
];
// The stages a case is actively worked at. Deferred is a real pipeline
// position, but it is a case put down rather than a step forward, so it is not
// part of the straight line.
const WORKING_STAGES: LifecycleStage[] = [
  "enquiry",
  "student",
  "application",
  "visa",
];
const stageLabels: Record<LifecycleStage, string> = {
  enquiry: "Enquiry",
  student: "Student",
  application: "Application",
  visa: "Visa",
  deferred: "Deferred",
  completed: "Completed",
};
/** Direct Visa calls the same lifecycle stage by the agency's own words. */
function stageLabelFor(stage: LifecycleStage, direct: boolean): string {
  if (direct && stage === "student") return "Client";
  return stageLabels[stage];
}
/** The one sentence an agent needs about where this file is, shown under the pipeline. */
function stageFocusFor(stage: LifecycleStage, direct: boolean): string {
  const study: Record<LifecycleStage, string> = {
    enquiry: "Capture the client's details, book the first conversation and convert the enquiry.",
    student: "Collect academic and identity documents, confirm the course choices and lodge the applications.",
    application: "Track offers and the CoE, collect the fees and start preparing the visa file.",
    visa: "Lodge the visa, answer health and character requests and watch for the decision.",
    deferred: "Parked until the next intake. Keep the client warm and resume when they are ready.",
    completed: "Visa granted and the case closed. Records stay on file for the retention period.",
  };
  const migration: Record<LifecycleStage, string> = {
    enquiry: "Confirm the visa pathway, check eligibility and convert the enquiry.",
    student: "Collect identity, work, relationship and character documents for the application.",
    application: "Prepare the application, the forms and the statements, and check everything before lodgement.",
    visa: "Lodge the visa, answer health and character requests and watch for the decision.",
    deferred: "Parked for now. Keep the client informed and resume when the matter can proceed.",
    completed: "Visa granted and the case closed. Records stay on file for the retention period.",
  };
  return (direct ? migration : study)[stage];
}
const stageModule: Record<LifecycleStage, ModuleKey> = {
  enquiry: "enquiries",
  student: "students",
  application: "applications",
  visa: "visas",
  deferred: "defer",
  completed: "case_complete",
};
function allowedStageMoves(from: LifecycleStage): LifecycleStage[] {
  // A completed case reopens, and a deferred case resumes, into whichever
  // stage the work actually restarts at.
  if (from === "completed" || from === "deferred") return [...WORKING_STAGES];
  const moves: LifecycleStage[] = WORKING_STAGES.filter(
    (stage) => stage !== from,
  );
  moves.push("deferred");
  if (from === "visa") moves.push("completed");
  return moves;
}

/**
 * How each chip on the pipeline track is drawn. A deferred case is parked: the
 * record does not say which stage it was parked at, so nothing behind it is
 * claimed as done rather than guessed at.
 */
function stageChipState(step: LifecycleStage, stage: LifecycleStage): string {
  if (step === stage) return "current";
  if (stage === "deferred" || step === "deferred") return "";
  if (stage === "completed") return "done";
  const at = WORKING_STAGES.indexOf(stage);
  const here = WORKING_STAGES.indexOf(step);
  return here >= 0 && at >= 0 && here < at ? "done" : "";
}

const roleConfig: Record<
  AppRole,
  {
    label: string;
    legacy: string;
    scope: string;
    initials: string;
    modules: ModuleKey[];
  }
> = {
  super_admin: {
    label: "Super Admin",
    legacy: "Super Admin · Operational Head",
    scope: "All branches, users, configuration and records",
    initials: "SA",
    modules: [
      "dashboard",
      "ai",
      "work",
      "calendar",
      "enquiries",
      "students",
      "applications",
      "visas",
      "direct_visas",
      "defer",
      "case_complete",
      "documents",
      "communications",
      "courseFinder",
      "templates",
      "finance",
      "reports",
      "workflows",
      "compliance",
      "administration",
      "integrations",
    ],
  },
  admin: {
    label: "Admin",
    legacy: "Admin · Branch Manager / Manager",
    scope: "Own branch staff and operational records",
    initials: "AD",
    modules: [
      "dashboard",
      "ai",
      "work",
      "calendar",
      "enquiries",
      "students",
      "applications",
      "visas",
      "direct_visas",
      "defer",
      "case_complete",
      "documents",
      "communications",
      "courseFinder",
      "templates",
      "finance",
      "reports",
      "workflows",
      "compliance",
      "administration",
    ],
  },
  staff: {
    label: "Staff",
    legacy: "Employee teams",
    scope: "All cases and operational records in their branch",
    initials: "ST",
    modules: [
      "dashboard",
      "ai",
      "work",
      "calendar",
      "enquiries",
      "students",
      "applications",
      "visas",
      "direct_visas",
      "defer",
      "case_complete",
      "documents",
      "communications",
      "courseFinder",
      "templates",
      "finance",
      "reports",
      "workflows",
      "compliance",
    ],
  },
  client: {
    label: "Client / Student",
    legacy: "Student login",
    scope: "Only the linked personal journey and documents",
    initials: "CL",
    modules: ["portal", "courseFinder", "calendar", "documents", "forms", "communications", "finance"],
  },
};

const permissionRows = [
  ["Organisation, branches and integrations", true, false, false, false],
  ["Staff invitations, activation and roles", true, true, false, false],
  ["All organisation cases", true, false, false, false],
  ["All cases in their branch", true, true, true, false],
  ["Branch-wide shared case work", true, true, true, false],
  ["Own journey and next steps", false, false, false, true],
  ["Documents", true, true, true, true],
  ["Gmail and internal communication", true, true, true, true],
  ["Case invoices, receipts and payments", true, true, true, true],
  ["Reports and case audit history", true, true, true, false],
] as const;

const featureCoverage = [
  [
    "Client operations",
    "Enquiries, students/clients, dependants, education applications, visa matters and case notes",
    "Working model + backend",
  ],
  [
    "Team administration",
    "Branches, staff invitations, activation, configurable staff roles and login activity",
    "Backend ready",
  ],
  [
    "Master configuration",
    "Organisation defaults, branches, staff, statuses, document checklists, workflows, courses and institutions",
    "Working model + backend",
  ],
  [
    "Daily workflow",
    "Tasks, appointments, case stages, deadlines, handovers and branch reporting",
    "Working model + backend",
  ],
  [
    "Google Workspace",
    "Student-named Drive folders, document jobs, staff Gmail connections and case-linked email threads",
    "Connector required",
  ],
  [
    "Finance",
    "Invoices, payments, refunds and institution commission claims",
    "Working model + backend",
  ],
  [
    "Client portal",
    "Own case, approved milestones, appointments, documents, messages and invoices only",
    "Working model + RLS",
  ],
  [
    "Governance upgrades",
    "Case health, audit history, consent, AI citations and human approval for AI actions",
    "Backend ready",
  ],
] as const;

/**
 * What each screen is called in the client portal. The staff labels name
 * commissions, partner claims and internal drafts; a client must never see any
 * of that, so their screens are titled separately rather than reworded.
 */
const clientMeta: Partial<Record<ModuleKey, [string, string, string]>> = {
  portal: [
    "My journey",
    "Maximus",
    "Where your application has got to, and what we need from you next.",
  ],
  courseFinder: [
    "Find a course",
    "Study options",
    "Search and compare current courses, fees, intakes and entry requirements.",
  ],
  calendar: [
    "My appointments",
    "Maximus",
    "Consultations and reviews booked with your case team.",
  ],
  documents: [
    "My documents",
    "Maximus",
    "The documents we have asked you for, and the ones you have sent us.",
  ],
  forms: [
    "My forms",
    "Maximus",
    "The questions your case team needs answered before your application is lodged.",
  ],
  communications: [
    "My messages",
    "Maximus",
    "Messages between you and your case team.",
  ],
  finance: [
    "My invoices",
    "Maximus",
    "What you have been invoiced, what you have paid and what is outstanding.",
  ],
};

const meta: Record<ModuleKey, [string, string, string]> = {
  dashboard: [
    "Operations dashboard",
    "Workspace overview",
    "Live activity, reminders, missed follow-ups and team handovers.",
  ],
  portal: [
    "Client portal experience",
    "Customer view",
    "The portal reflects the client records you create.",
  ],
  ai: [
    "Copilot",
    "Your writing workspace",
    "Case information, messages and detailed emails.",
  ],
  work: [
    "Task management",
    "Tasks",
    "Priority, status, type, branch, assignee and due-date tracking.",
  ],
  calendar: [
    "CRM calendar",
    "Appointments",
    "Enquiry, student, application, visa and invoice events.",
  ],
  enquiries: [
    "Enquiries",
    "Client intake",
    "Capture enquiries, follow-ups and appointments before conversion.",
  ],
  students: [
    "Students",
    "Study Abroad",
    "Manage converted students, academics, tests and partner assignment.",
  ],
  applications: [
    "Applications",
    "Admissions",
    "Track university, course, intake, offers, documents and defer requests.",
  ],
  visas: [
    "Visa applications",
    "Case management",
    "Track evidence, lodgement, comments and outcomes.",
  ],
  direct_visas: [
    "Clients",
    "Direct Visa",
    "Manage migration clients independently from the education pathway.",
  ],
  defer: [
    "Deferred",
    "Study Abroad",
    "Cases parked at the deferred stage, and applications moved to a later intake.",
  ],
  case_complete: [
    "Completed cases",
    "Direct Visa",
    "Review finalised migration matters and their outcomes.",
  ],
  documents: [
    "File Manager",
    "Documents",
    "Manage standard documents and client documents.",
  ],
  forms: [
    "Client forms",
    "Documents",
    "Visa questionnaires sent to clients and the answers that came back.",
  ],
  communications: [
    "Messages",
    "Communication",
    "Send and receive case-linked Gmail conversations using the address saved in each client profile.",
  ],
  courseFinder: [
    "Course Finder",
    "Advising reference",
    "Institutions and the courses they offer, for advising a client on their options.",
  ],
  templates: [
    "Templates",
    "Reusable content",
    "Approved wording for messages and document requests.",
  ],
  finance: [
    "Accounts",
    "Client fees",
    "Client invoices, payments and outstanding balances.",
  ],
  reports: [
    "Reports",
    "Operational intelligence",
    "Enquiry, client, follow-up, appointment, application, visa, finance and activity reports.",
  ],
  workflows: [
    "Statuses & document checklists",
    "Master configuration",
    "Configure the existing CRM statuses and checklists.",
  ],
  compliance: [
    "Activity & compliance",
    "Governance",
    "Login activity, staff activity and audit controls.",
  ],
  administration: [
    "Staff management",
    "Organisation settings",
    "Manage your team’s accounts, roles and access.",
  ],
  integrations: [
    "Integrations",
    "Connected services",
    "Manage Google Workspace, WhatsApp, email and external service connections.",
  ],
};

/**
 * True on a phone-sized screen. Used where the layout has to change rather than
 * just reflow -- nine tabs across a 390px drawer is a scroll bar, not a
 * navigation.
 */
function useCompactScreen() {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 760px)");
    const apply = () => setCompact(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);
  return compact;
}

function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === "undefined") return initial;
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value]);
  return [value, setValue] as const;
}
/**
 * A case field you can type into: matching cases pop up by client name, case
 * number, email or phone, instead of scrolling a dropdown of every case. The
 * chosen case is submitted as a hidden `name` field, so forms read it exactly
 * as they read the old select.
 */
function CasePicker({
  cases,
  name = "caseId",
  required = false,
  emptyLabel,
  placeholder = "Type a name or case number…",
}: {
  cases: CaseRecord[];
  name?: string;
  required?: boolean;
  /** Offered as the first choice when a case is optional, e.g. "General". */
  emptyLabel?: string;
  placeholder?: string;
}) {
  const listId = `case-picker-${name}-options`;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selected, setSelected] = useState<CaseRecord | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const caseValue = (record: CaseRecord) => record.dbId || record.id;
  const caseLabel = (record: CaseRecord) => `${record.name || "Client name not recorded"} · ${record.id}`;

  const matches = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const found = words.length
      ? cases.filter((record) => {
          const haystack = [record.name, record.id, record.email, record.phone, record.branch]
            .filter(Boolean).join(" ").toLowerCase();
          return words.every((word) => haystack.includes(word));
        })
      : cases;
    return found.slice(0, 50);
  }, [cases, query]);
  // "No case" is offered until a search starts, so Enter picks the first match.
  const options: (CaseRecord | null)[] = emptyLabel !== undefined && !query.trim() ? [null, ...matches] : matches;

  // An unfinished search must not submit silently: ask for a pick from the list.
  useEffect(() => {
    const missing = !selected && (required || query.trim() !== "");
    inputRef.current?.setCustomValidity(missing ? "Choose a case from the list." : "");
  }, [selected, required, query]);

  const choose = (record: CaseRecord | null) => {
    setSelected(record);
    setQuery("");
    setOpen(false);
  };

  return (
    <div className="casePicker">
      <div className="institutionPickerControl casePickerControl">
        <Search size={16} aria-hidden="true" />
        <input
          ref={inputRef}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-label="Search cases"
          autoComplete="off"
          required={required}
          value={open || !selected ? query : caseLabel(selected)}
          placeholder={selected ? caseLabel(selected) : emptyLabel && !open ? emptyLabel : placeholder}
          onFocus={() => { setOpen(true); setHighlight(0); }}
          onBlur={() => setOpen(false)}
          onChange={(event) => { setQuery(event.target.value); setSelected(null); setOpen(true); setHighlight(0); }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); setHighlight((value) => Math.min(value + 1, options.length - 1)); }
            else if (event.key === "ArrowUp") { event.preventDefault(); setHighlight((value) => Math.max(value - 1, 0)); }
            else if (event.key === "Enter" && open && options.length) { event.preventDefault(); choose(options[Math.min(highlight, options.length - 1)]); }
            else if (event.key === "Escape" && open) { event.preventDefault(); event.stopPropagation(); setOpen(false); }
          }}
        />
        {(selected || query) && (
          <button type="button" aria-label="Clear case" onMouseDown={(event) => event.preventDefault()} onClick={() => { choose(null); inputRef.current?.focus(); }}>
            <X size={15} />
          </button>
        )}
      </div>
      <input type="hidden" name={name} value={selected ? caseValue(selected) : ""} />
      {open && (
        <div className="institutionOptions casePickerOptions" id={listId} role="listbox">
          {options.map((record, index) => (
            <button
              type="button"
              role="option"
              key={record ? caseValue(record) : "none"}
              aria-selected={index === highlight}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setHighlight(index)}
              onClick={() => choose(record)}
            >
              {record ? (
                <>
                  <span>{record.name || "Client name not recorded"}</span>
                  <small>{[record.id, record.email, record.branch].filter(Boolean).join(" · ")}</small>
                </>
              ) : (
                <span>{emptyLabel}</span>
              )}
            </button>
          ))}
          {matches.length === 0 && <p>No cases match “{query.trim()}”.</p>}
        </div>
      )}
    </div>
  );
}

function Status({ value }: { value: string }) {
  const cls = /critical|overdue|unpaid/i.test(value)
    ? "danger"
    : /attention|waiting|draft/i.test(value)
      ? "warning"
      : "success";
  return <span className={`status ${cls}`}>{value}</span>;
}
function EmptyState({
  icon: Icon,
  title,
  copy,
  action,
  onAction,
}: {
  icon: typeof Users;
  title: string;
  copy: string;
  // A read-only role sees the explanation without a call to action.
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="emptyState">
      <div>
        <Icon size={25} />
      </div>
      <h3>{title}</h3>
      <p>{copy}</p>
      {action && onAction && (
        <button className="primaryButton" onClick={onAction}>
          <Plus size={15} />
          {action}
        </button>
      )}
    </div>
  );
}

/** Shared selection behaviour for operational lists. Keeping it here makes
 * every bulk-enabled screen use the same select-all, clear and stale-record
 * handling instead of each page inventing a slightly different interaction. */
function useBulkSelection<T extends { id: string }>(items: T[]) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const membership = items.map((item) => item.id).join("|");
  const [selectionMembership, setSelectionMembership] = useState(membership);
  if (selectionMembership !== membership) {
    setSelectionMembership(membership);
    setSelectedIds(new Set());
  }
  const selected = items.filter((item) => selectedIds.has(item.id));
  const toggle = (id: string) =>
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAll = () =>
    setSelectedIds(
      selected.length === items.length
        ? new Set()
        : new Set(items.map((item) => item.id)),
    );
  const clear = () => setSelectedIds(new Set());
  return {
    selected,
    selectedIds,
    toggle,
    toggleAll,
    clear,
    allSelected: items.length > 0 && selected.length === items.length,
  };
}

function SelectAllControl({
  checked,
  onChange,
  label = "Select all shown records",
}: {
  checked: boolean;
  onChange: () => void;
  label?: string;
}) {
  return (
    <label className="bulkSelectAll">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span>{label}</span>
    </label>
  );
}

function BulkActionBar({
  count,
  onClear,
  children,
}: {
  count: number;
  onClear: () => void;
  children: React.ReactNode;
}) {
  if (!count) return null;
  return (
    <div className="bulkActionBar" role="region" aria-label="Bulk actions">
      <strong>{count} selected</strong>
      <div className="bulkActionChoices">{children}</div>
      <button type="button" className="linkButton" onClick={onClear}>
        Clear selection
      </button>
    </div>
  );
}

function RowSelection({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <label className="bulkRowSelect" onClick={(event) => event.stopPropagation()}>
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        aria-label={label}
      />
    </label>
  );
}

/**
 * Every "Export" in the CRM produces an Excel workbook: the file managers
 * open, filter and pivot without conversion. The export is recorded on the
 * audit trail first, against the person, with what they took.
 */
async function downloadWorkbook(label: string, sheets: SheetSpec[], filters: [string, string][] = []) {
  const count = sheets.reduce((total, sheet) => total + sheet.rows.length, 0);
  const response = await fetch("/api/crm/operations", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"record_export",scope:label,count})});
  if (!response.ok) { alert("Export is not enabled for your account."); return false; }
  if (!count) { alert("There is nothing to export for this selection."); return false; }
  let exportedBy = "";
  try { exportedBy = String((await (await fetch("/api/auth/session", { cache: "no-store" })).json()).identity?.email ?? ""); } catch { /* the summary names nobody */ }
  const blob = await buildWorkbook(sheets, { title: label, exportedBy, filters, generatedAt: new Date() });
  saveDownload(blob, workbookFileName(label));
  return true;
}
/** A single-sheet export of plain rows, used by every "Export selected" button. */
const caseExportColumns: SheetSpec["columns"] = [
  { key: "createdAt", header: "Enquiry date", type: "date" }, { key: "id", header: "Case number" }, { key: "name", header: "Client" },
  { key: "email", header: "Email" }, { key: "phone", header: "Mobile" }, { key: "nationality", header: "Nationality" }, { key: "dob", header: "Date of birth", type: "date" },
  { key: "branch", header: "Office" }, { key: "serviceType", header: "Service stream" }, { key: "matterType", header: "Matter type" }, { key: "target", header: "Course / visa target" },
  { key: "destinationCountry", header: "Destination" }, { key: "intake", header: "Intake" }, { key: "source", header: "Lead source" }, { key: "campaign", header: "Campaign" },
  { key: "enquiryStatus", header: "Lead status" }, { key: "detailedStatus", header: "Detailed status" }, { key: "leadScore", header: "Lead score", type: "number" },
  { key: "stage", header: "Stage" }, { key: "health", header: "Health" }, { key: "priority", header: "Priority" }, { key: "owner", header: "Assigned to" },
  { key: "nextFollowUpAt", header: "Next follow-up", type: "date" }, { key: "due", header: "Due", type: "date" }, { key: "visaExpiry", header: "Visa expiry", type: "date" },
  { key: "applicationStatus", header: "Application status" }, { key: "visaCategory", header: "Visa category" }, { key: "documentSummary", header: "Documents" },
  { key: "highestQualification", header: "Highest qualification" }, { key: "testGiven", header: "English test" }, { key: "spouseIncluded", header: "Spouse / dependant" },
  { key: "latestNote", header: "Latest note" }, { key: "latestNoteAt", header: "Latest note at", type: "date" }, { key: "lostReason", header: "Lost reason" },
  { key: "deferReason", header: "Deferral reason" }, { key: "completedAt", header: "Completed", type: "date" }, { key: "updatedAt", header: "Updated", type: "date" },
];
function caseExportRows(records: CaseRecord[]): Record<string, unknown>[] {
  return records.map((record) => ({
    ...record,
    serviceType: record.serviceType === "direct_visa" ? "Direct Visa" : record.serviceType === "study_abroad" ? "Study Abroad" : record.serviceType,
    stage: stageLabelFor(record.lifecycleStage, record.serviceType === "direct_visa"),
    createdAt: record.createdAt?.slice(0, 10) ?? "",
  }));
}

async function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  const label = filename.replace(/\.(csv|xlsx)$/i, "").replace(/[-_]+/g, " ");
  await downloadWorkbook(label, [{ name: label.slice(0, 28), columns: columnsFromRows(rows), rows }]);
}

function downloadCalendarFile(filename: string, appointments: AppointmentRecord[]) {
  if (!appointments.length) return;
  const escapeIcs = (value: string) =>
    value.replaceAll("\\", "\\\\").replaceAll(",", "\\,").replaceAll(";", "\\;").replaceAll("\n", "\\n");
  const events = appointments.flatMap((appointment) => {
    const start = `${appointment.date.replaceAll("-", "")}T${appointment.time.replaceAll(":", "").padEnd(6, "0")}`;
    return [
      "BEGIN:VEVENT",
      `UID:${appointment.id}@maximus-crm`,
      `DTSTART:${start}`,
      `SUMMARY:${escapeIcs(appointment.title)}`,
      `DESCRIPTION:${escapeIcs(`${appointment.type} appointment with Maximus`)}`,
      "END:VEVENT",
    ];
  });
  const calendar = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Maximus CRM//Client appointments//EN", ...events, "END:VCALENDAR"].join("\r\n");
  saveDownload(new Blob([calendar], { type: "text/calendar;charset=utf-8" }), filename);
}

function downloadDocumentFiles(documentIds: string[]) {
  if (window.maximusNative) {
    void window.maximusNative.downloadDocuments(documentIds).catch(reportMobileError);
    return;
  }
  documentIds.forEach((documentId, index) => {
    window.setTimeout(() => {
      const anchor = document.createElement("a");
      anchor.href = `/api/crm/documents?documentId=${encodeURIComponent(documentId)}`;
      anchor.download = "";
      anchor.rel = "noopener";
      anchor.click();
    }, index * 180);
  });
}

function matchesSearch(query: string, values: unknown[]) {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return true;
  return values.some((value) =>
    String(value ?? "").toLocaleLowerCase().includes(needle),
  );
}

function enquiryDestinations(record: Pick<CaseRecord, "destinationCountry" | "target">) {
  const raw = String(record.destinationCountry || record.target || "");
  return Array.from(
    new Set(
      raw
        .split("|")
        .map((country) => country.trim())
        .filter(Boolean),
    ),
  );
}

function enquiryDestinationLabel(record: Pick<CaseRecord, "destinationCountry" | "target">) {
  const destinations = enquiryDestinations(record);
  if (!destinations.length) return "Destination not recorded";
  if (destinations.length <= 2) return destinations.join(" · ");
  return `${destinations.slice(0, 2).join(" · ")} +${destinations.length - 2} more`;
}

function ListFilterBar({
  query,
  onQuery,
  placeholder,
  children,
  resultCount,
}: {
  query: string;
  onQuery: (value: string) => void;
  placeholder: string;
  children?: React.ReactNode;
  resultCount: number;
}) {
  return (
    <div className="listFilterBar">
      <label className="listFilterSearch">
        <Search size={16} aria-hidden="true" />
        <input
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
        />
        {query && (
          <button type="button" onClick={() => onQuery("")} aria-label="Clear search">
            <X size={14} />
          </button>
        )}
      </label>
      {children}
      <span className="filterResultCount">{resultCount.toLocaleString()} shown</span>
    </div>
  );
}
function LiveLogin({ onLogin }: { onLogin: () => Promise<void> }) {
  const [portal, setPortal] = useState<"staff" | "client">("staff"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [showPassword, setShowPassword] = useState(false),
    [resetting, setResetting] = useState(false),
    [resetEmail, setResetEmail] = useState(""),
    [resetMessage, setResetMessage] = useState(""),
    [resetBusy, setResetBusy] = useState(false);
  const requestReset = async () => {
    setResetBusy(true);
    setResetMessage("");
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail }),
      });
      const result = await response.json().catch(() => ({}));
      setResetMessage(result.message || result.error || "The reset link could not be requested.");
    } catch {
      setResetMessage("The reset link could not be requested. Check your connection and try again.");
    } finally {
      setResetBusy(false);
    }
  };
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(e.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(form.get("email") || ""),
          password: String(form.get("password") || ""),
        }),
      });
      const result = (await response.json()) as {
        ok?: boolean;
        error?: string;
        next?: string;
      };
      if (!response.ok) throw new Error(result.error || "Sign-in failed.");
      const workspaceReturn = browserWorkspaceReturn();
      if (workspaceReturn) { window.location.assign(workspaceReturn); return; }
      await onLogin();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="demoLogin unifiedLogin">
      <header className="loginBrand">
        <div className="brandMark">M</div>
        <div>
          <strong>MAXIMUS</strong>
          <span>Education & Migration CRM</span>
        </div>
      </header>
      <div className="unifiedLoginShell">
        <section className="loginStory">
          <div className="loginGlow">
            <Sparkles size={17} />
            Secure Maximus workspace
          </div>
          <span>MAXIMUS EDUCATION & MIGRATION</span>
          <h1>Welcome back to Maximus.</h1>
          <p>
            One secure place for your education and migration work. Sign in and
            we will open the right workspace for your account.
          </p>
          <div className="loginBenefits">
            <div>
              <Check size={18} />
              <span>
                <b>Connected records</b>
                <small>Cases, tasks and communication together</small>
              </span>
            </div>
            <div>
              <CalendarCheck2 size={18} />
              <span>
                <b>Clear next steps</b>
                <small>Deadlines and appointments in one view</small>
              </span>
            </div>
            <div>
              <ShieldCheck size={18} />
              <span>
                <b>Role-based access</b>
                <small>Only the right people see each workspace</small>
              </span>
            </div>
          </div>
        </section>
        <form className="unifiedLoginCard" onSubmit={submit}>
          <div
            className="portalSwitch"
            role="group"
            aria-label="Choose login type"
          >
            <button
              type="button"
              className={portal === "staff" ? "active" : ""}
              onClick={() => setPortal("staff")}
            >
              <UserCog size={19} />
              <span>
                <b>Staff workspace</b>
                <small>Super Admin, Admin &amp; Staff</small>
              </span>
            </button>
            <button
              type="button"
              className={portal === "client" ? "active" : ""}
              onClick={() => setPortal("client")}
            >
              <GraduationCap size={19} />
              <span>
                <b>Student / Client</b>
                <small>Personal journey portal</small>
              </span>
            </button>
          </div>
          <div className="loginCardTitle">
            <span>
              {portal === "staff" ? "STAFF ACCESS" : "STUDENT & CLIENT ACCESS"}
            </span>
            <h2>
              {portal === "staff"
                ? "Sign in to Maximus"
                : "Open your journey"}
            </h2>
            <p>
              Use the email address registered with your Maximus account.
            </p>
          </div>
          <div className="loginFields">
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder={
                  portal === "staff"
                    ? "name@maximuseducation.com.au"
                    : "Your registered email"
                }
              />
            </label>
            <label>
              Password
              <span className="passwordField">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="passwordVisibility"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  title={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? <EyeOff size={21} /> : <Eye size={21} />}
                </button>
              </span>
            </label>
            <button
              type="button"
              className="forgotPassword"
              onClick={() => {
                setResetMessage("");
                setResetting((value) => !value);
                const typed = (document.querySelector('.loginFields input[name="email"]') as HTMLInputElement | null)?.value ?? "";
                if (typed) setResetEmail(typed);
              }}
            >
              Forgot your password?
            </button>
            {resetting && (
              <div className="resetPassword" role="group" aria-label="Reset your password">
                <p>We will email you a one-time link to choose a new password.</p>
                <label>
                  Email address for the reset link
                  <input
                    type="email"
                    autoComplete="email"
                    value={resetEmail}
                    onChange={(event) => setResetEmail(event.target.value)}
                  />
                </label>
                <button type="button" className="ghostButton" disabled={resetBusy || !resetEmail.trim()} onClick={() => void requestReset()}>
                  {resetBusy ? "Sending…" : "Send reset link"}
                </button>
                {resetMessage && <p role="status" className="resetMessage">{resetMessage}</p>}
              </div>
            )}
          </div>
          {error ? (
            <div className="loginError">
              <AlertTriangle size={16} />
              {error}
            </div>
          ) : null}
          <button className="singleLoginButton" type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
            <ArrowRight size={18} />
          </button>
          <footer>
            <LockKeyhole size={16} />
            Secure, role-based access to your Maximus workspace.
          </footer>
        </form>
      </div>
    </main>
  );
}

function Sidebar({
  active,
  setActive,
  open,
  setOpen,
  docked = false,
  role,
  serviceMode,
  mobileAccount,
}: {
  active: ModuleKey;
  setActive: (x: ModuleKey) => void;
  open: boolean;
  setOpen: (x: boolean) => void;
  /** Docked beside the content on a wide screen: a plain navigation landmark, never a dialog. */
  docked?: boolean;
  role: AppRole;
  serviceMode: ServiceMode;
  mobileAccount?: React.ReactNode;
}) {
  const allowed = useFunctionAccess();
  const navigationRef = useRef<HTMLElement | null>(null);
  const overlay = role !== "client" && !docked;
  useOverlayFocus(overlay && open, navigationRef, () => setOpen(false));
  const config = roleConfig[role],
    journey = serviceMode === "study" ? studyNavGroups : directVisaNavGroups,
    tools =
      role === "super_admin"
        ? superAdminToolGroups
        : role === "admin"
          ? adminToolGroups
          : staffToolGroups,
    source = role === "client" ? clientNavGroups : [...journey, ...tools],
    groups = source
      .map((g) => ({
        ...g,
        items: g.items.filter(([key]) =>
          config.modules.includes(key as ModuleKey) && allowed(key),
        ),
      }))
      .filter((g) => g.items.length);
  return (
    <aside ref={navigationRef} className={`sidebar ${open ? "open" : ""}`} inert={overlay && !open} aria-hidden={overlay && !open} role={overlay ? "dialog" : undefined} aria-modal={overlay && open ? true : undefined} aria-label="CRM navigation" tabIndex={-1}>
      <div className="brand">
        <button
          className="brandHome"
          onClick={() => {
            setActive(role === "client" ? "portal" : "dashboard");
            setOpen(false);
          }}
          aria-label={role === "client" ? "Open my journey" : "Open dashboard"}
          title={role === "client" ? "Open my journey" : "Open dashboard"}
        >
          <span className="brandMark" aria-hidden="true">M</span>
          <span className="brandWords">
            <strong>MAXIMUS</strong>
            <span>Education &amp; Migration</span>
          </span>
        </button>
        <button
          className="mobileClose"
          onClick={() => setOpen(false)}
          aria-label="Close menu"
          title="Close menu"
        >
          <X size={20} />
        </button>
      </div>
      <div className="sidebarContext">
        <span>
          {role === "client"
            ? "My journey"
            : serviceMode === "study"
              ? "Study Abroad"
              : "Direct Visa"}
        </span>
        <strong>{role === "client" ? "Client portal" : config.label}</strong>
      </div>
      <nav>
        {groups.map((g) => (
          <div className={`navGroup ${["Operations", "Communication", "Branch management", "Organisation"].includes(g.label) ? "navDropdownGroup" : ""}`} key={g.label}>
            <p>{g.label}{["Operations", "Communication", "Branch management", "Organisation"].includes(g.label) ? <ChevronDown size={12} /> : null}</p>
            {g.items.map(([key, label, Icon]) => (
              <button
                key={key}
                className={active === key ? "active" : ""}
                onClick={() => {
                  setActive(key as ModuleKey);
                  setOpen(false);
                }}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        ))}
      </nav>
      {mobileAccount}
      <div className="sidebarFooter">
        <div className="avatar">{config.initials}</div>
        <div>
          <strong>{config.label}</strong>
          <span>
            {role === "client"
              ? "Client portal"
              : serviceMode === "study"
                ? "Study Abroad"
                : "Direct Visa"}
          </span>
        </div>
      </div>
    </aside>
  );
}

function ProfileServiceSwitch({
  serviceMode,
  setServiceMode,
  setActive,
}: {
  serviceMode: ServiceMode;
  setServiceMode: (x: ServiceMode) => void;
  setActive: (x: ModuleKey) => void;
}) {
  const allowed = useFunctionAccess();
  const switchMode = (next: ServiceMode) => {
    if (!allowed(next === "study" ? "study_access" : "direct_visa_access")) return;
    setServiceMode(next);
    setActive("dashboard");
  };
  return (
    <div
      className="profileServiceSwitch"
      role="group"
      aria-label="Choose service workspace"
    >
      <button
        className={serviceMode === "study" ? "active" : ""}
        onClick={() => switchMode("study")}
        disabled={!allowed("study_access")}
        aria-label="Study Abroad workspace"
        title="Study Abroad workspace"
      >
        <GraduationCap size={16} />
        <span>Study Abroad</span>
      </button>
      <button
        className={serviceMode === "direct_visa" ? "active" : ""}
        onClick={() => switchMode("direct_visa")}
        disabled={!allowed("direct_visa_access")}
        aria-label="Direct Visa workspace"
        title="Direct Visa workspace"
      >
        <ShieldCheck size={16} />
        <span>Direct Visa</span>
      </button>
    </div>
  );
}

function DailyTopNav({
  active,
  setActive,
}: {
  active: ModuleKey;
  setActive: (x: ModuleKey) => void;
}) {
  const allowed=useFunctionAccess();
  return (
    <nav className="dailyTopNav" aria-label="Daily workspace navigation">
      {dailyNavGroups[0].items.filter(([key])=>allowed(key)).map(([key, label, Icon]) => (
        <button
          key={key}
          className={active === key ? "active" : ""}
          onClick={() => setActive(key)}
          aria-label={label}
          title={label}
        >
          <Icon size={17} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}

function WorkspaceDashboard({
  cases,
  tasks,
  appointments,
  documents,
  openModal,
  setActive,
  onOpenCase,
  serviceMode,
  role,
  enquiriesTotal = 0,
}: {
  cases: CaseRecord[];
  tasks: TaskRecord[];
  appointments: AppointmentRecord[];
  documents: DocumentRecord[];
  openModal: (x: ModalType) => void;
  setActive: (x: ModuleKey) => void;
  onOpenCase: (x: CaseRecord) => void;
  serviceMode: ServiceMode;
  role: AppRole;
  enquiriesTotal?: number;
}) {
  const [dashboardSearch, setDashboardSearch] = useState("");
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const [branchFilter, setBranchFilter] = useState("");
  const [countryFilter, setCountryFilter] = useState("");
  const [intakeFilter, setIntakeFilter] = useState("");
  const [visaTypeFilter, setVisaTypeFilter] = useState("");
  const [createdFrom, setCreatedFrom] = useState("");
  const [createdTo, setCreatedTo] = useState("");
  const direct = serviceMode === "direct_visa",
    // Classify by the recorded service stream, never by the matter label: a
    // "Student visa" matter belongs to study abroad, not migration.
    allWorkspaceCases = cases.filter((c) =>
      direct
        ? c.serviceType === "direct_visa"
        : c.serviceType !== "direct_visa",
    ),
    workspaceCases = allWorkspaceCases.filter((c) => {
      const searchable = `${c.name} ${c.id} ${c.email} ${c.phone} ${c.target} ${c.matterType}`.toLowerCase();
      const created = c.createdAt?.slice(0, 10) ?? "";
      const destinations = enquiryDestinations(c);
      return (
        (!dashboardSearch || searchable.includes(dashboardSearch.toLowerCase())) &&
        (!branchFilter || c.branch === branchFilter) &&
        (!countryFilter || destinations.includes(countryFilter)) &&
        (!intakeFilter || c.intake.toLowerCase().includes(intakeFilter.toLowerCase())) &&
        (!visaTypeFilter || c.visaCategory === visaTypeFilter) &&
        (!createdFrom || created >= createdFrom) &&
        (!createdTo || created <= createdTo)
      );
    }),
    attention = workspaceCases.filter((c) => c.status !== "completed" && overdue(c.due)).length,
    today = orgDate(new Date(clock).toISOString()),
    openTasks = tasks.filter((task) => !task.completed),
    dueToday = openTasks.filter((task) => task.due === today),
    overdueTasks = openTasks.filter((task) => task.due && task.due < today),
    pendingDocuments = documents.filter(
      (document) => !["received", "completed", "uploaded"].includes(document.status.toLowerCase()),
    ),
    upcomingAppointments = appointments
      .filter((appointment) => appointment.date >= today)
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)),
    nextAppointments = upcomingAppointments.slice(0, 3),
    visaDeadlines = workspaceCases.filter(
      (record) => record.status !== "completed" && record.visaExpiry && orgDate(record.visaExpiry) <= orgDate(new Date(clock + 30 * 86400000).toISOString()),
    ),
    priorityCases = [...workspaceCases].sort((a, b) => {
      return (a.due || "9999").localeCompare(b.due || "9999");
    }),
    openList = direct ? "direct_visas" : "students",
    branchOptions = [...new Set(allWorkspaceCases.map((c) => c.branch).filter(Boolean))].sort(),
    countryOptions = [...new Set(allWorkspaceCases.flatMap(enquiryDestinations))].sort(),
    visaTypeOptions = [...new Set(allWorkspaceCases.map((c) => c.visaCategory).filter(Boolean))].sort(),
    categoryCounts = [...workspaceCases.reduce((map, record) => {
      const key = direct ? record.visaCategory || "Uncategorised" : humanise(record.lifecycleStage);
      map.set(key, (map.get(key) ?? 0) + 1);
      return map;
    }, new Map<string, number>())].sort((a, b) => b[1] - a[1]),
    statusCounts = [...workspaceCases.reduce((map, record) => {
      const key = direct ? record.stage || "Not set" : humanise(record.applicationStatus || record.stage || "Not set");
      map.set(key, (map.get(key) ?? 0) + 1);
      return map;
    }, new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  return (
    <>
      <section
        className={`workspaceHero ${direct ? "migration" : "education"}`}
      >
        <div className="heroEyebrow">
          {direct ? "MAXIMUS MIGRATION SERVICES" : "MAXIMUS EDUCATION SERVICES"}
        </div>
        <div className="workspaceHeroGrid">
          <div>
            <h2>
              {direct
                ? "Migration operations desk"
                : "Student operations desk"}
            </h2>
            <p>
              {direct
                ? "See the matters that need action, the deadlines at risk and the next client commitments from one place."
                : "See the students who need action, the work due today and the next application commitments from one place."}
            </p>
            <div className="welcomeActions">
              <button className="heroPrimary" onClick={() => openModal("case")}>
                <Plus size={16} />
                {direct ? "Add client" : "Add enquiry"}
              </button>
              <button
                className="heroSecondary"
                onClick={() => openModal("task")}
              >
                <Check size={16} />
                Create task
              </button>
            </div>
          </div>
          <div className="heroSummary">
            <span>
              {direct ? "MIGRATION WORKSPACE" : "STUDY ABROAD WORKSPACE"}
            </span>
            <strong>
              {workspaceCases.filter((c) => c.status !== "completed").length}
            </strong>
            <small>
              active {direct ? "client matters" : "student journeys"}
            </small>
            <div>
              <i />
              <b>{attention ? `${attention} follow-ups overdue` : "No overdue case follow-ups"}</b>
            </div>
          </div>
        </div>
      </section>
      <details className="dashboardFilterPanel"><summary>Filter dashboard</summary>
      <section className="dashboardFilters" aria-label="Dashboard filters">
        <div className="dashboardFilterSearch">
          <Search size={16} />
          <input value={dashboardSearch} onChange={(event) => setDashboardSearch(event.target.value)} placeholder="Search client, case, email, mobile or target" />
        </div>
        <select aria-label="Filter dashboard by branch" value={branchFilter} onChange={(event) => setBranchFilter(event.target.value)}><option value="">All branches</option>{branchOptions.map((value) => <option key={value}>{value}</option>)}</select>
        <select aria-label="Filter dashboard by country" value={countryFilter} onChange={(event) => setCountryFilter(event.target.value)}><option value="">All countries</option>{countryOptions.map((value) => <option key={value}>{value}</option>)}</select>
        {direct ? (
          <select aria-label="Filter dashboard by visa category" value={visaTypeFilter} onChange={(event) => setVisaTypeFilter(event.target.value)}><option value="">All visa categories</option>{visaTypeOptions.map((value) => <option key={value}>{value}</option>)}</select>
        ) : (
          <input aria-label="Filter dashboard by intake" value={intakeFilter} onChange={(event) => setIntakeFilter(event.target.value)} placeholder="Intake" />
        )}
        <label>Created from<input type="date" value={createdFrom} onChange={(event) => setCreatedFrom(event.target.value)} /></label>
        <label>Created to<input type="date" value={createdTo} onChange={(event) => setCreatedTo(event.target.value)} /></label>
        <button className="ghostButton" onClick={() => { setDashboardSearch(""); setBranchFilter(""); setCountryFilter(""); setIntakeFilter(""); setVisaTypeFilter(""); setCreatedFrom(""); setCreatedTo(""); }}>Reset</button>
        <span>{workspaceCases.length} of {allWorkspaceCases.length} records</span>
      </section>
      </details>
      <section className="operationsBrief" aria-label="Today's priorities">
        <div className="sectionIntro">
          <div>
            <span className="kicker">Today</span>
            <h2>What needs your team&apos;s attention</h2>
          </div>
          <p>Open the queue and continue the work without searching across modules.</p>
        </div>
        <div className="priorityStrip">
          <button onClick={() => setActive("work")} className={overdueTasks.length ? "urgent" : ""}>
            <span><Check size={18} /></span>
            <strong>{overdueTasks.length}</strong>
            <small>overdue task{overdueTasks.length === 1 ? "" : "s"}</small>
            <ArrowRight size={15} />
          </button>
          <button onClick={() => setActive("documents")}>
            <span><FileCheck2 size={18} /></span>
            <strong>{pendingDocuments.length}</strong>
            <small>document request{pendingDocuments.length === 1 ? "" : "s"} open</small>
            <ArrowRight size={15} />
          </button>
          <button onClick={() => setActive("calendar")}>
            <span><CalendarDays size={18} /></span>
            <strong>{upcomingAppointments.length}</strong>
            <small>upcoming appointment{upcomingAppointments.length === 1 ? "" : "s"}</small>
            <ArrowRight size={15} />
          </button>
        </div>
      </section>
      <section className="dashboardBreakdowns" aria-label="Operational breakdowns">
        <article className="panel">
          <div className="panelHead"><div><span className="kicker">Workload mix</span><h2>{direct ? "Visa category summary" : "Journey stage summary"}</h2></div></div>
          <div className="summaryRows">
            {categoryCounts.length ? categoryCounts.map(([label, count]) => <div key={label}><span>{label}</span><strong>{count}</strong></div>) : <p>No categorised records yet.</p>}
          </div>
        </article>
        <article className="panel">
          <div className="panelHead"><div><span className="kicker">Status visibility</span><h2>{direct ? "Client status summary" : "Application status summary"}</h2></div></div>
          <div className="summaryRows">
            {statusCounts.length ? statusCounts.map(([label, count]) => <div key={label}><span>{label}</span><strong>{count}</strong></div>) : <p>No status updates recorded yet.</p>}
          </div>
        </article>
      </section>
      <section className="signalGrid">
        <button className="signal ocean" onClick={() => setActive(direct ? openList : "enquiries")}>
          <div>
            <span>{direct ? "Active visa matters" : "Total enquiries"}</span>
            <strong>
              {direct
                ? workspaceCases.filter((c) => c.status !== "completed").length.toLocaleString()
                : (enquiriesTotal || workspaceCases.filter((c) => c.lifecycleStage === "enquiry").length).toLocaleString()}
            </strong>
            <small>{direct ? `${workspaceCases.length.toLocaleString()} records in view` : role === "super_admin" ? "Across every permitted office" : "For your permitted office"}</small>
          </div>
          <div className="signalIcon blue">
            {direct ? <ShieldCheck size={22} /> : <GraduationCap size={22} />}
          </div>
        </button>
        <button className="signal sunshine" onClick={() => setActive("work")}>
          <div>
            <span>Due today</span>
            <strong className={dueToday.length ? "attention" : ""}>{dueToday.length}</strong>
            <small>Open tasks requiring action</small>
          </div>
          <div className="signalIcon amber">
            <AlertTriangle size={22} />
          </div>
        </button>
        <button className="signal coral" onClick={() => setActive("documents")}>
          <div>
            <span>Awaiting documents</span>
            <strong className={pendingDocuments.length ? "attention" : ""}>{pendingDocuments.length}</strong>
            <small>Document requests still open</small>
          </div>
          <div className="signalIcon">
            <Clock3 size={22} />
          </div>
        </button>
        <button className="signal mint" onClick={() => setActive("visas")}>
          <div>
            <span>Visa deadlines</span>
            <strong className={visaDeadlines.length ? "attention" : ""}>{visaDeadlines.length}</strong>
            <small>Expired or expiring within 30 days</small>
          </div>
          <div className="signalIcon green">
            <Check size={22} />
          </div>
        </button>
      </section>
      <section className="dashboardGrid">
        <article className="panel pipelinePanel">
          <div className="panelHead">
            <div>
              <span className="kicker">Live workspace</span>
              <h2>Priority cases</h2>
            </div>
            <button className="ghostButton" onClick={() => setActive(openList)}>
              View all <ArrowRight size={15} />
            </button>
          </div>
          {workspaceCases.length === 0 ? (
            <EmptyState
              icon={direct ? ShieldCheck : GraduationCap}
              title={
                direct ? "No migration clients yet" : "No student journeys yet"
              }
              copy={
                direct
                  ? "Add the first Direct Visa enquiry or client when you are ready."
                  : "Add the first Study Abroad enquiry or student when you are ready."
              }
              action={direct ? "Add client" : "Add enquiry"}
              onAction={() => openModal("case")}
            />
          ) : (
            <div className="caseTable priorityCaseTable">
              <div className="caseTableHeader" aria-hidden="true">
                <span>Client &amp; case</span><span>Stage</span><span>Next action</span><span>Due</span><span />
              </div>
              {priorityCases.slice(0, 5).map((c) => {
                const nextAction = c.lifecycleStage === "enquiry"
                  ? enquiryDestinationLabel(c)
                  : c.target || "Open case workspace";
                return (
                  <button
                    className="caseRow compactRecord"
                    key={c.id}
                    onClick={() => onOpenCase(c)}
                  >
                    <span className="clientCell">
                      <b>{c.name || "Client name not recorded"}</b>
                      <small>
                        {c.id} · {humanise(c.serviceType)}
                      </small>
                    </span>
                    <span>
                      <b>{c.stage}</b>
                      <small>{c.branch}</small>
                    </span>
                    <span>
                      <b title={c.target || undefined}>{nextAction}</b>
                      <small>{humanise(c.applicationStatus || c.matterType || "Review enquiry")}</small>
                    </span>
                    <span>{c.due || "No due date"}</span>
                    <ArrowRight size={16} />
                  </button>
                );
              })}
            </div>
          )}
        </article>
        <aside className="rightRail">
          <article className="panel attentionPanel">
            <div className="panelHead">
              <div>
                <span className="kicker">Action centre</span>
                <h2>Today&apos;s workload</h2>
              </div>
              <Activity size={19} />
            </div>
            <button
              className="radarItem actionRow"
              onClick={() => setActive("work")}
            >
              <div className="radarIcon amber">
                <Check size={17} />
              </div>
              <div>
                <strong>
                  {tasks.filter((t) => !t.completed).length} open tasks
                </strong>
                <span>View and update assignments</span>
              </div>
              <ArrowRight size={15} />
            </button>
            <button
              className="radarItem actionRow"
              onClick={() => setActive("documents")}
            >
              <div className="radarIcon blue">
                <FileCheck2 size={17} />
              </div>
              <div>
                <strong>{documents.length} documents</strong>
                <span>Open the file manager</span>
              </div>
              <ArrowRight size={15} />
            </button>
            {nextAppointments.length > 0 ? (
              <div className="dashboardAppointments">
                <span className="kicker">Next appointments</span>
                {nextAppointments.map((appointment) => (
                  <button key={appointment.id} onClick={() => setActive("calendar")}>
                    <CalendarDays size={15} />
                    <span>
                      <strong>{appointment.client || appointment.title}</strong>
                      <small>{appointment.date} · {appointment.time || "Time not set"}</small>
                    </span>
                    <ArrowRight size={14} />
                  </button>
                ))}
              </div>
            ) : null}
            {(role === "admin" || role === "super_admin") ? (
              <div className="dashboardAdminTools">
                <span className="kicker">Admin tools</span>
                <button onClick={() => setActive("administration")}><UserCog size={16} /><span><strong>Invite staff</strong><small>Add a team member</small></span><ArrowRight size={14} /></button>
                <button onClick={() => setActive("administration")}><Settings size={16} /><span><strong>Staff &amp; Masters</strong><small>Roles, branches and master data</small></span><ArrowRight size={14} /></button>
                <button onClick={() => setActive("workflows")}><Workflow size={16} /><span><strong>Workflow Templates</strong><small>Manage repeatable processes</small></span><ArrowRight size={14} /></button>
              </div>
            ) : null}
          </article>
        </aside>
      </section>
    </>
  );
}

function CaseWorkspace({
  title,
  module,
  cases,
  scopeLabel = "",
  query = "",
  onQueryChange,
  searchResults = [],
  searchLoading = false,
  searchError = "",
  onOpenSearchResult,
  serverPaged = false,
  serverPage = 1,
  onServerPageChange,
  filterBranches = [],
  filterStaff = [],
  onDirectoryFiltersChange,
  loading = false,
  syncing = false,
  totalRecords,
  error = "",
  onRetry,
  openModal,
  onSelect,
  onQuickAction,
  onOpenFull,
  onMoveStage,
  onExport,
}: {
  title: string;
  module: string;
  cases: CaseRecord[];
  /** Exports every record matching the current filters, not only the visible page. */
  onExport?: () => Promise<void> | void;
  scopeLabel?: string;
  query?: string;
  onQueryChange?: (query: string) => void;
  searchResults?: GlobalSearchResult[];
  searchLoading?: boolean;
  searchError?: string;
  onOpenSearchResult?: (result: GlobalSearchResult) => void;
  serverPaged?: boolean;
  serverPage?: number;
  onServerPageChange?: (page: number) => void;
  filterBranches?: BranchRecord[];
  filterStaff?: StaffRecord[];
  onDirectoryFiltersChange?: (filters: EnquiryDirectoryFilters) => void;
  loading?: boolean;
  syncing?: boolean;
  totalRecords?: number;
  error?: string;
  onRetry?: () => void;
  openModal: (x: ModalType) => void;
  onSelect: (x: CaseRecord) => void;
  onQuickAction: (record: CaseRecord, tab: CaseTab) => void;
  onOpenFull: (record: CaseRecord) => void;
  onMoveStage: (record: CaseRecord, stage: LifecycleStage, reason: string) => Promise<void>;
}) {
  const [rowActionId, setRowActionId] = useState("");
  const [page, setPage] = useState(1);
  const searchDraft = query;
  const [searchSelection, setSearchSelection] = useState({ query, results: searchResults, index: -1 });
  const directorySearchIndex = searchSelection.query === query && searchSelection.results === searchResults ? searchSelection.index : -1;
  const setDirectorySearchIndex = (update: number | ((index: number) => number)) => {
    setSearchSelection(previous => {
      const index = previous.query === query && previous.results === searchResults ? previous.index : -1;
      return { query, results: searchResults, index: typeof update === "function" ? update(index) : update };
    });
  };
  const [directorySearchOpen, setDirectorySearchOpen] = useState(false);
  const [officeFilter, setOfficeFilter] = useState("");
  const [destinationFilter, setDestinationFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [documentFilter, setDocumentFilter] = useState("");
  const [followUpFilter, setFollowUpFilter] = useState("");
  const [assignedStaffFilter, setAssignedStaffFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [intakeFilter, setIntakeFilter] = useState("");
  const [qualificationFilter, setQualificationFilter] = useState("");
  const [testFilter, setTestFilter] = useState("");
  const [spouseFilter, setSpouseFilter] = useState("");
  const [createdFrom, setCreatedFrom] = useState("");
  const [createdTo, setCreatedTo] = useState("");
  const [updatedFrom, setUpdatedFrom] = useState("");
  const [updatedTo, setUpdatedTo] = useState("");
  const directorySetters: Record<string, (value: string) => void> = {
    branchId: setOfficeFilter, destination: setDestinationFilter, service: setServiceFilter, priority: setPriorityFilter,
    documents: setDocumentFilter, followUp: setFollowUpFilter, ownerId: setAssignedStaffFilter, status: setStatusFilter,
    source: setSourceFilter, intake: setIntakeFilter, qualification: setQualificationFilter, testGiven: setTestFilter,
    spouse: setSpouseFilter, createdFrom: setCreatedFrom, createdTo: setCreatedTo, updatedFrom: setUpdatedFrom, updatedTo: setUpdatedTo,
  };
  const pageSize = 50;
  const officeOptions = useMemo(
    () => filterBranches.length
      ? filterBranches.map((branch) => ({ value: branch.id, label: branch.name }))
      : Array.from(new Set(cases.map((record) => record.branch).filter(Boolean)))
          .sort()
          .map((office) => ({ value: office, label: office })),
    [cases, filterBranches],
  );
  const destinationOptions = useMemo(
    () => module === "enquiries" && serverPaged
      ? DESTINATION_COUNTRIES
      : Array.from(new Set(cases.flatMap(enquiryDestinations))).sort(),
    [cases, module, serverPaged],
  );
  const filteredCases = useMemo(
    () => serverPaged && module === "enquiries"
      ? cases
      :
      cases.filter((record) => {
        const destinations = enquiryDestinations(record);
        const matchesFollowUp =
          !followUpFilter ||
          (followUpFilter === "scheduled" && Boolean(record.due)) ||
          (followUpFilter === "noted" && Boolean(record.latestNote)) ||
          (followUpFilter === "needed" && !record.due && !record.latestNote);
        const hasDocuments = record.documentSummary !== "No documents";
        const hasWaitingDocuments = record.documentSummary.includes("waiting");
        const matchesDocuments =
          !documentFilter ||
          (documentFilter === "ready" && hasDocuments && !hasWaitingDocuments) ||
          (documentFilter === "waiting" && hasWaitingDocuments) ||
          (documentFilter === "missing" && !hasDocuments);
        return matchesSearch(query, [
            record.name,
            record.id,
            record.email,
            record.phone,
            record.branch,
            record.source,
            record.campaign,
            record.target,
            record.destinationCountry,
            record.intake,
            record.latestNote,
          ]) &&
          (!officeFilter || record.branchId === officeFilter || record.branch === officeFilter) &&
          (!destinationFilter || destinations.includes(destinationFilter)) &&
          (!serviceFilter || record.serviceType === serviceFilter) &&
          (!priorityFilter || record.priority === priorityFilter) &&
          (!assignedStaffFilter || record.ownerId === assignedStaffFilter) &&
          (!statusFilter || record.lifecycleStage === statusFilter) &&
          (!sourceFilter || `${record.source} ${record.campaign}`.toLowerCase().includes(sourceFilter.toLowerCase())) &&
          (!intakeFilter || record.intake.toLowerCase().includes(intakeFilter.toLowerCase())) &&
          (!qualificationFilter || (record.highestQualification || "").toLowerCase().includes(qualificationFilter.toLowerCase())) &&
          (!testFilter || (testFilter === "yes") === Boolean(record.testGiven && !/^(no|none|not given)$/i.test(record.testGiven))) &&
          (!spouseFilter || (spouseFilter === "yes") === /^(yes|true|1)$/i.test(record.spouseIncluded || "")) &&
          (!createdFrom || record.createdAt.slice(0, 10) >= createdFrom) &&
          (!createdTo || Boolean(record.createdAt) && record.createdAt.slice(0, 10) <= createdTo) &&
          (!updatedFrom || (record.updatedAt || record.createdAt).slice(0, 10) >= updatedFrom) &&
          (!updatedTo || Boolean(record.updatedAt || record.createdAt) && (record.updatedAt || record.createdAt).slice(0, 10) <= updatedTo) &&
          matchesDocuments &&
          matchesFollowUp;
      }),
    [cases, query, officeFilter, destinationFilter, serviceFilter, priorityFilter, documentFilter, followUpFilter, assignedStaffFilter, statusFilter, sourceFilter, intakeFilter, qualificationFilter, testFilter, spouseFilter, createdFrom, createdTo, updatedFrom, updatedTo, module, serverPaged],
  );
  const hasDirectoryFilters = Boolean(
    officeFilter || destinationFilter || serviceFilter || priorityFilter || documentFilter || followUpFilter ||
      assignedStaffFilter || statusFilter || sourceFilter || intakeFilter || qualificationFilter || testFilter || spouseFilter ||
      createdFrom || createdTo || updatedFrom || updatedTo,
  );
  const allowedFunction = useFunctionAccess();
  const canExport = allowedFunction("action_export");
  // The filters as a person would read them, for the workbook's Summary sheet.
  const activeFilterLabels = (): [string, string][] => {
    const labels: [string, string][] = [];
    if (query.trim()) labels.push(["Search", query.trim()]);
    const named: [string, string][] = [
      ["Office", filterBranches.find((b) => b.id === officeFilter)?.name ?? officeFilter], ["Destination", destinationFilter],
      ["Service", serviceFilter === "study_abroad" ? "Study Abroad" : serviceFilter === "direct_visa" ? "Direct Visa" : serviceFilter],
      ["Priority", priorityFilter], ["Documents", documentFilter], ["Follow-up", followUpFilter],
      ["Assigned staff", filterStaff.find((p) => p.id === assignedStaffFilter)?.display_name ?? assignedStaffFilter],
      ["Status", statusFilter], ["Source", sourceFilter], ["Intake", intakeFilter], ["Qualification", qualificationFilter],
      ["English test", testFilter], ["Spouse / dependant", spouseFilter], ["Created from", createdFrom], ["Created to", createdTo],
      ["Updated from", updatedFrom], ["Updated to", updatedTo],
    ];
    for (const [label, value] of named) if (value) labels.push([label, value]);
    return labels;
  };
  const exportRegister = async () => {
    if (onExport) { await onExport(); return; }
    await downloadWorkbook(title, [{ name: title.slice(0, 28), columns: caseExportColumns, rows: caseExportRows(filteredCases) }], activeFilterLabels());
  };
  const isServerDirectory = module === "enquiries" && serverPaged;
  const isUnfilteredDirectory = module === "enquiries" && !query.trim() && !hasDirectoryFilters;
  const recordCount = isServerDirectory && typeof totalRecords === "number"
    ? totalRecords
    : isUnfilteredDirectory && typeof totalRecords === "number" && totalRecords > 0
    ? totalRecords
    : filteredCases.length;
  const pageCount = Math.max(1, Math.ceil(recordCount / pageSize));
  const safePage = Math.min(isServerDirectory ? serverPage : page, pageCount);
  const firstRecord = filteredCases.length ? (safePage - 1) * pageSize + 1 : 0;
  const lastRecord = isServerDirectory
    ? Math.min(firstRecord + filteredCases.length - 1, recordCount)
    : Math.min(safePage * pageSize, filteredCases.length);
  const visibleCases = isServerDirectory
    ? filteredCases
    : filteredCases.slice(firstRecord ? firstRecord - 1 : 0, lastRecord);
  const enquirySearchResults = useMemo(() => {
    const localResults: GlobalSearchResult[] = searchDraft.trim().length < 2
      ? []
      : cases
          .filter((record) => matchesSearch(searchDraft, [record.name, record.id, record.email, record.phone]))
          .slice(0, 8)
          .map((record) => ({
            type: "case",
            id: record.dbId || record.id,
            clientId: record.clientId,
            caseId: record.dbId,
            reference: record.id,
            title: record.name,
            subtitle: record.email || record.phone,
            service: record.serviceType,
            stage: record.lifecycleStage,
            target: record.target || record.destinationCountry,
            branchId: record.branchId,
          }));
    const remoteResults = searchResults.filter(
      (result) =>
        (!result.stage || result.stage === "enquiry") &&
        matchesSearch(searchDraft, [result.title, result.reference, result.subtitle, result.target]),
    );
    const seen = new Set<string>();
    return [...localResults, ...remoteResults]
      .filter((result) => {
        const key = result.caseId || `${result.type}-${result.id}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 8);
  }, [cases, searchDraft, searchResults]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (isServerDirectory) onServerPageChange?.(1);
      else setPage(1);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [module, query, officeFilter, destinationFilter, serviceFilter, priorityFilter, documentFilter, followUpFilter, assignedStaffFilter, statusFilter, sourceFilter, intakeFilter, qualificationFilter, testFilter, spouseFilter, createdFrom, createdTo, updatedFrom, updatedTo, isServerDirectory, onServerPageChange]);
  useEffect(() => {
    if (!isServerDirectory) return;
    onDirectoryFiltersChange?.({
      branchId: officeFilter,
      destination: destinationFilter,
      service: serviceFilter,
      priority: priorityFilter,
      documents: documentFilter,
      followUp: followUpFilter,
      ownerId: assignedStaffFilter,
      status: statusFilter,
      source: sourceFilter,
      intake: intakeFilter,
      qualification: qualificationFilter,
      testGiven: testFilter,
      spouse: spouseFilter,
      createdFrom,
      createdTo,
      updatedFrom,
      updatedTo,
    });
  }, [isServerDirectory, officeFilter, destinationFilter, serviceFilter, priorityFilter, documentFilter, followUpFilter, assignedStaffFilter, statusFilter, sourceFilter, intakeFilter, qualificationFilter, testFilter, spouseFilter, createdFrom, createdTo, updatedFrom, updatedTo, onDirectoryFiltersChange]);
  const headings = module === "enquiries"
    ? ["Client & office", "Contact", "Destination & status", "Follow-up / latest note", "Actions"]
    : module === "students"
      ? ["Student", "Study plan", "Journey", "Latest note", "Actions"]
      : module === "direct_visas"
        ? ["Client", "Visa profile", "Journey", "Latest note", "Actions"]
        : module === "defer"
          ? ["Client", "Deferred matter", "Next step", "Latest note", "Actions"]
          : module === "case_complete"
            ? ["Client", "Final outcome", "Completed", "Last note", "Actions"]
            : ["Client", "Matter", "Journey", "Latest note", "Actions"];

  const contextFor = (record: CaseRecord) => {
    if (module === "enquiries") return {
      primary: record.email || "No email recorded",
      secondary: [record.phone, record.alternatePhone].filter(Boolean).join(" · ") || "No source recorded",
      tertiary: [record.enquiryStatus && humanise(record.enquiryStatus), `${humanise(record.priority)} priority`, record.documentSummary].filter(Boolean).join(" · "),
    };
    if (module === "students") return {
      primary: record.target || record.type || "Study plan not recorded",
      secondary: [record.destinationCountry, record.intake].filter(Boolean).join(" · ") || "Destination and intake not recorded",
      tertiary: [record.source, record.partner, record.passportMasked && `Passport ${record.passportMasked}`, record.documentSummary].filter(Boolean).join(" · "),
    };
    if (module === "direct_visas" || module === "visas") return {
      primary: record.visaCategory || record.type || "Visa category not recorded",
      secondary: [record.destinationCountry, record.visaExpiry ? `Current visa expires ${orgDate(record.visaExpiry)}` : ""].filter(Boolean).join(" · ") || "Visa details not recorded",
      tertiary: [record.passportMasked && `Passport ${record.passportMasked}`, record.documentSummary].filter(Boolean).join(" · "),
    };
    if (module === "defer") return {
      primary: record.target || record.type || "Deferred case",
      secondary: record.deferReason || record.lostReason || (record.deferredApplications ? `${record.deferredApplications} deferred application${record.deferredApplications === 1 ? "" : "s"}` : "Reason not recorded"),
      tertiary: [record.intake && `New intake ${record.intake}`, record.documentSummary].filter(Boolean).join(" · "),
    };
    if (module === "case_complete") return {
      primary: record.target || record.type || "Case completed",
      secondary: record.destinationCountry || record.applicationStatus || "Outcome details available in the case",
      tertiary: [record.documentSummary, record.partner].filter(Boolean).join(" · "),
    };
    return {
      primary: record.type || "Matter not recorded",
      secondary: record.target || record.destinationCountry || "No target recorded",
      tertiary: record.documentSummary,
    };
  };

  const journeyFor = (record: CaseRecord) => {
    if (module === "enquiries") return {
      primary: enquiryDestinationLabel(record),
      secondary: record.intake
        ? `Intake ${record.intake}`
        : record.highestQualification
          ? `${record.highestQualification}${record.yearPassed ? ` · ${record.yearPassed}` : ""}`
          : choiceLabel(record.enquiryStatus || "") || "Status not set",
    };
    if (module === "defer") return {
      primary: record.due ? `Review ${orgDate(record.due)}` : "Review date not set",
      secondary: record.applicationStatus || "Waiting for the case to resume",
    };
    if (module === "case_complete") return {
      primary: record.completedAt ? orgDate(record.completedAt) : "Completion date not recorded",
      secondary: record.reopenedAt ? `Last reopened ${orgDate(record.reopenedAt)}` : "Case completed",
    };
    return {
      primary: stageLabelFor(record.lifecycleStage, record.serviceType === "direct_visa"),
      secondary: [record.applicationStatus, record.due ? `Due ${orgDate(record.due)}` : ""].filter(Boolean).join(" · "),
    };
  };

  return (
    <article className={`panel journeyListPanel journeyList-${module}`} aria-busy={loading}>
      {module !== "enquiries" ? (
        <div className="journeyListIntro">
          <div>
            <span className="kicker">Full {title.toLowerCase()} view</span>
            <h2>{title}</h2>
            <p>Everything the branch needs for the next action, without opening each case.</p>
          </div>
          <div className="journeyRecordSummary">
            <span className="journeyRecordCount"><strong>{recordCount.toLocaleString()}</strong> records</span>
            {!loading && !error && filteredCases.length > 0 ? (
              <small>Showing {firstRecord.toLocaleString()}–{lastRecord.toLocaleString()}</small>
            ) : null}
            {canExport ? <button type="button" className="ghostButton registerExport" onClick={() => void exportRegister()}><Download size={14} /> Export to Excel</button> : null}
          </div>
        </div>
      ) : null}
        <div className="enquiryDirectoryTools" aria-label={`${title} filters`}>
          {module === "enquiries" ? <div
            className="enquiryDirectorySearchShell"
            onFocus={() => setDirectorySearchOpen(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null))
                setDirectorySearchOpen(false);
            }}
          >
            <form
              className="enquiryDirectorySearch"
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                setDirectorySearchOpen(false);
                onQueryChange?.(searchDraft.trim());
              }}
            >
              <Search size={18} aria-hidden="true" />
              <input
                value={searchDraft}
                onChange={(event) => {
                  onQueryChange?.(event.target.value);
                  setDirectorySearchOpen(true);
                }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown" && enquirySearchResults.length) {
                    event.preventDefault();
                    setDirectorySearchIndex((index) => Math.min(index + 1, enquirySearchResults.length - 1));
                  } else if (event.key === "ArrowUp" && enquirySearchResults.length) {
                    event.preventDefault();
                    setDirectorySearchIndex((index) => Math.max(index - 1, 0));
                  } else if (event.key === "Enter" && directorySearchIndex >= 0 && enquirySearchResults[directorySearchIndex]) {
                    event.preventDefault();
                    setDirectorySearchOpen(false);
                    onOpenSearchResult?.(enquirySearchResults[directorySearchIndex]);
                  }
                }}
                placeholder="Search client name, reference, email, phone, office or country"
                aria-label="Search enquiries"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={directorySearchOpen && searchDraft.trim().length >= 2}
                aria-controls="enquiry-search-suggestions"
              />
              {searchDraft ? (
                <button
                  type="button"
                  className="enquirySearchReset"
                  aria-label="Clear enquiry search"
                  onClick={() => {
                    onQueryChange?.("");
                    setDirectorySearchOpen(false);
                  }}
                >
                  <X size={15} />
                </button>
              ) : null}
              <button type="submit" className="enquirySearchButton" aria-label="Search enquiries">
                <Search size={15} /> <span>Search</span>
              </button>
            </form>
            {directorySearchOpen && searchDraft.trim().length >= 2 ? (
              <div className="enquirySearchSuggestions" id="enquiry-search-suggestions" role="listbox">
                {searchError ? (
                  <div className="enquirySearchSuggestionState" role="alert"><AlertTriangle size={16} /> {searchError}</div>
                ) : searchLoading && !enquirySearchResults.length ? (
                  <div className="enquirySearchSuggestionState"><RefreshCw size={16} /> Searching permitted enquiries…</div>
                ) : enquirySearchResults.length ? (
                  enquirySearchResults.map((result, index) => (
                    <button
                      type="button"
                      role="option"
                      aria-selected={index === directorySearchIndex}
                      className={index === directorySearchIndex ? "active" : ""}
                      key={`${result.type}-${result.id}`}
                      onMouseEnter={() => setDirectorySearchIndex(index)}
                      onClick={() => {
                        setDirectorySearchOpen(false);
                        onOpenSearchResult?.(result);
                      }}
                    >
                      <span className="enquirySearchAvatar">{result.title.slice(0, 2).toUpperCase()}</span>
                      <span><strong>{result.title}</strong><small>{[result.reference, result.subtitle].filter(Boolean).join(" · ") || "Enquiry record"}</small></span>
                      <ArrowRight size={15} />
                    </button>
                  ))
                ) : (
                  <div className="enquirySearchSuggestionState"><Search size={16} /> No permitted enquiry matches this search.</div>
                )}
              </div>
            ) : null}
          </div> : null}
          <div className="enquiryScopeLabel">
            <Building2 size={17} />
            <span><small>Access</small><strong>{scopeLabel || "Your permitted offices"}</strong></span>
          </div>
          <div className="enquiryDirectorySummary" aria-live="polite">
            <strong>{recordCount.toLocaleString()}</strong>
            {syncing ? (
              <span>Refreshing this page…</span>
            ) : !loading && !error && filteredCases.length > 0 ? (
              <span>{firstRecord.toLocaleString()}–{lastRecord.toLocaleString()} visible</span>
            ) : (
              <span>Total records</span>
            )}
          </div>
          {canExport ? <button type="button" className="ghostButton registerExport" onClick={() => void exportRegister()} title="Every enquiry matching the filters and dates above, as an Excel workbook"><Download size={15} /> Export to Excel</button> : null}
          <PersonalFilters key={module} module={module} label={title} query={query}
            standard={module === "enquiries" ? ["branchId", "status", "ownerId", "service", "source", "createdFrom", "createdTo"] : undefined}
            values={{ branchId: officeFilter, destination: destinationFilter, service: serviceFilter, priority: priorityFilter,
              documents: documentFilter, followUp: followUpFilter, ownerId: assignedStaffFilter, status: statusFilter,
              source: sourceFilter, intake: intakeFilter, qualification: qualificationFilter, testGiven: testFilter,
              spouse: spouseFilter, createdFrom, createdTo, updatedFrom, updatedTo }}
            onChange={(key, value) => directorySetters[key]?.(value)}
            onApply={(values, search) => { for (const [key, setter] of Object.entries(directorySetters)) setter(values[key] || ""); onQueryChange?.(search); }}
            fields={[
              { key: "branchId", label: "Office", options: officeOptions },
              { key: "destination", label: "Destination", options: destinationOptions.map(value => ({ value, label: value })) },
              { key: "service", label: "Service", options: [{ value: "study_abroad", label: "Study Abroad" }, { value: "direct_visa", label: "Direct Visa" }] },
              { key: "priority", label: "Priority", options: ["high", "medium", "low"].map(value => ({ value, label: humanise(value) })) },
              { key: "documents", label: "Documents", options: [{ value: "ready", label: "Ready" }, { value: "waiting", label: "Waiting" }, { value: "missing", label: "No documents" }] },
              { key: "followUp", label: "Follow-up", options: [{ value: "scheduled", label: "Scheduled" }, { value: "noted", label: "Notes recorded" }, { value: "needed", label: "Needs follow-up" }] },
              { key: "ownerId", label: "Assigned staff", options: filterStaff.map(person => ({ value: person.id, label: person.display_name })) },
              { key: "status", label: module === "enquiries" ? "Enquiry status" : "Journey stage", options: (module === "enquiries"
                ? Array.from(new Set([...ENQUIRY_MAIN_STATUSES, ...ENQUIRY_DETAIL_STATUSES]))
                : ["student", "application", "visa", "deferred", "completed"]).map(value => ({ value, label: humanise(value) })) },
              { key: "source", label: "Source / reference", placeholder: "Facebook, walk-in, partner…" },
              { key: "intake", label: "Intake", placeholder: "February 2027" },
              { key: "qualification", label: "Highest qualification", placeholder: "Bachelor, Diploma…" },
              { key: "testGiven", label: "English test", options: [{ value: "yes", label: "Test recorded" }, { value: "no", label: "No test recorded" }] },
              { key: "spouse", label: "Spouse / dependant", options: [{ value: "yes", label: "Recorded" }, { value: "no", label: "Not recorded" }] },
              { key: "createdFrom", label: "Created from", type: "date" }, { key: "createdTo", label: "Created to", type: "date" },
              { key: "updatedFrom", label: "Updated from", type: "date" }, { key: "updatedTo", label: "Updated to", type: "date" },
            ]} />
        </div>
      {loading && cases.length > 0 ? <p className="caseWorkEmpty" role="status">Updating results…</p> : null}
      {loading && cases.length === 0 ? (
        <EmptyState
          icon={RefreshCw}
          title="Loading enquiries…"
          copy="Retrieving the first 50 permitted records."
        />
      ) : error ? (
        <EmptyState
          icon={AlertTriangle}
          title="Enquiries could not be loaded"
          copy={error}
          action="Retry"
          onAction={onRetry}
        />
      ) : filteredCases.length === 0 ? (
        <EmptyState
          icon={Users}
          title={query ? "No matching enquiries" : `No ${title.toLowerCase()} found`}
          copy={query ? "Try a name, reference, email, phone, branch or destination." : "Create a secure record in the shared Maximus workspace."}
          action={query ? undefined : "New enquiry"}
          onAction={query ? undefined : () => openModal("case")}
        />
      ) : (
        <>
          <div className="journeyDataTable">
            <div className="journeyDataHeader">
              {headings.map((heading) => <span key={heading}>{heading}</span>)}
            </div>
            {visibleCases.map((record) => {
              const context = contextFor(record);
              const journey = journeyFor(record);
              return (
                <div className="journeyDataRow" key={record.id}>
                  <button type="button" className="journeyPrimaryCell" onClick={() => onSelect(record)}>
                    <strong>{record.name || "Name not recorded"}</strong>
                    <span>{record.id}</span>
                    <small>{record.branch || "Branch not recorded"}{module === "enquiries" ? ` · ${record.serviceType === "direct_visa" ? "Direct Visa" : "Study Abroad"}` : ""}</small>
                  </button>
                  <button type="button" className="journeyInfoCell" onClick={() => onSelect(record)}>
                    <strong title={String(context.primary)}>{context.primary}</strong>
                    <span title={String(context.secondary)}>{context.secondary}</span>
                  </button>
                  <button type="button" className="journeyInfoCell journeyInterestCell" onClick={() => onSelect(record)}>
                    <strong title={String(journey.primary)}>{journey.primary}</strong>
                    <span>{journey.secondary}</span>
                    {/* The status is stored as "new_inquiry"; it reads as words, and is not repeated when the line above already says it. */}
                    {module === "enquiries" && record.enquiryStatus && choiceLabel(record.enquiryStatus) !== journey.secondary && <small className="registerState">{choiceLabel(record.enquiryStatus)}</small>}
                  </button>
                  <div className="journeyNoteCell">
                    <button type="button" onClick={() => onQuickAction(record, "timeline")}>
                      <strong title={record.latestNote || ""}>{record.notesUnavailable ? "Notes could not be loaded" : record.latestNote || "No notes yet"}</strong>
                      <span>{record.notesUnavailable ? "Open notes to retry" : record.latestNoteAt ? `${record.latestNoteAuthor || "Team member"} · ${record.latestNoteDateLabel || orgDate(record.latestNoteAt)}` : record.due ? `Follow up ${orgDate(record.due)}` : "No follow-up recorded"}</span>
                    </button>
                  </div>
                  <div className="journeyActionsCell">
                    <select
                      aria-label={`Move ${record.name || record.id} to another section`}
                      disabled={rowActionId === record.id}
                      defaultValue=""
                      onChange={async (event) => {
                        const stage = event.target.value as LifecycleStage;
                        if (!stage) return;
                        const reason = window.prompt(
                          `Reason for moving ${record.name || record.id} to ${stageLabelFor(stage, record.serviceType === "direct_visa")}`,
                          "Progressed to the next section",
                        );
                        if (reason === null) {
                          event.target.value = "";
                          return;
                        }
                        setRowActionId(record.id);
                        await onMoveStage(record, stage, reason);
                        setRowActionId("");
                        event.target.value = "";
                      }}
                    >
                      <option value="">Move to…</option>
                      {allowedStageMoves(record.lifecycleStage).map((stage) => (
                        <option key={stage} value={stage}>{stageLabelFor(stage, record.serviceType === "direct_visa")}</option>
                      ))}
                    </select>
                    <RegisterActions
                      name={record.name || record.id}
                      onNote={() => onQuickAction(record, "timeline")}
                      onEmail={() => onQuickAction(record, "communication")}
                      onDocuments={() => onQuickAction(record, "documents")}
                      onOpen={() => onOpenFull(record)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          {pageCount > 1 ? (
            <nav className="journeyPagination" aria-label={`${title} pages`}>
              <span>{firstRecord}–{lastRecord} of {recordCount}</span>
              <div>
                <button type="button" className="ghostButton" disabled={safePage === 1 || loading} onClick={() => isServerDirectory ? onServerPageChange?.(Math.max(1, safePage - 1)) : setPage((value) => Math.max(1, value - 1))}>
                  <ChevronLeft size={15} /> Previous
                </button>
                <strong>Page {safePage} of {pageCount}</strong>
                <button type="button" className="ghostButton" disabled={safePage === pageCount || loading} onClick={() => isServerDirectory ? onServerPageChange?.(Math.min(pageCount, safePage + 1)) : setPage((value) => Math.min(pageCount, value + 1))}>
                  Next <ArrowRight size={15} />
                </button>
              </div>
            </nav>
          ) : null}
        </>
      )}
    </article>
  );
}

/**
 * Applications and visa matters are records in their own right: a student can
 * hold three offers at once, and a visa matter carries the references and
 * deadlines the case row knows nothing about. These two screens list those
 * records; selecting one opens the case it belongs to.
 */
const overdue = (date: string) =>
  Boolean(date) && date < new Date().toISOString().slice(0, 10);

function BoardEmpty({ what }: { what: string }) {
  return <p className="boardEmpty">No {what} recorded yet.</p>;
}

function RegisterActions({ name, onNote, onEmail, onDocuments, onOpen }: {
  name: string; onNote: () => void; onEmail: () => void; onDocuments: () => void; onOpen: () => void;
}) {
  return <div className="registerActions" role="group" aria-label={`Actions for ${name}`}>
    <button type="button" title="Add or read notes" onClick={onNote}><Pencil size={15} /><span>Notes</span></button>
    <button type="button" title="Email and conversation" onClick={onEmail}><Mail size={15} /><span>Email</span></button>
    <button type="button" title="Documents and checklist" onClick={onDocuments}><FileText size={15} /><span>Files</span></button>
    <button type="button" title={isNativeApp() ? "Open full case" : "Open full case in a new tab"} onClick={onOpen}><ArrowRight size={15} /><span>Open case</span></button>
  </div>;
}

type OperationFilterField = { key: string; label: string; options?: string[]; type?: "date" | "text" };
const filterOptions = (values: string[]) => [...new Set(values.filter(Boolean))].sort();
function OperationalFilters({ label, fields, values, onChange, onApply, query }: {
  label: string; fields: OperationFilterField[]; values: Record<string, string>; query: string;
  onChange: (key: string, value: string) => void; onApply: (values: Record<string, string>, query: string) => void;
}) {
  return <div className="operationalFilters" style={{ padding: 0, border: 0, background: "transparent" }}>
    <PersonalFilters module={label === "Applications" ? "applications" : "visas"} label={label} values={values} query={query}
      onChange={onChange} onApply={onApply}
      fields={fields.map(field => ({ ...field, options: field.options?.map(value => ({ value, label: humanise(value) })) }))} />
  </div>;
}

function ApplicationsBoard({
  rows,
  cases,
  query,
  onQuery,
  onOpen,
  onPreview,
}: {
  rows: ApplicationRow[];
  cases: CaseRecord[];
  query: string;
  onQuery: (value: string) => void;
  onOpen: (caseId: string) => void;
  onPreview: (caseId: string, tab: CaseTab) => void;
}) {
  const [showArchived, setShowArchived] = useState(false);
  const archivedCount = rows.filter((row) => row.archived).length;

  const [adding, setAdding] = useState(false);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const countryFor = (row: ApplicationRow) => cases.find(record => record.dbId === row.caseId)?.destinationCountry || "";
  const shown = rows.filter(row => (showArchived || !row.archived) &&
    (!filters.branch || row.branch === filters.branch) && (!filters.status || row.status === filters.status) &&
    (!filters.institution || row.institution === filters.institution) && (!filters.intake || row.intake === filters.intake) &&
    (!filters.country || countryFor(row) === filters.country) &&
    (!filters.from || row.submittedOn.slice(0, 10) >= filters.from) &&
    (!filters.to || Boolean(row.submittedOn) && row.submittedOn.slice(0, 10) <= filters.to) &&
    (!filters.deadline || (filters.deadline === "overdue" ? overdue(row.deadlineOn) : !row.deadlineOn)) &&
    matchesSearch(query, [row.client, row.caseNumber, row.email, row.phone, row.institution, row.course, row.intake, row.reference, row.branch, row.notes, row.latestNote]));
  return (
    <article className="panel detailedRecordsPanel">
      <div className="detailedRecordsHead">
        <div>
          <span className="kicker">Every application</span>
          <h2>Institution applications</h2>
          <p>Course, institution, references and important dates in one complete view.</p>
        </div>
        <div className="detailedRecordsSummary">
          <span><strong>{shown.length}</strong> applications</span>
          {archivedCount > 0 && (
            <button className="ghostButton" onClick={() => setShowArchived(!showArchived)}>
              {showArchived ? "Hide withdrawn" : `Show ${archivedCount} withdrawn`}
            </button>
          )}
        </div>
      </div>
      <OperationalFilters label="Applications" values={filters} onChange={(key, value) => setFilters(previous => ({ ...previous, [key]: value }))} query={query} onApply={(values, search) => { setFilters(values); onQuery(search); }} fields={[
        { key: "branch", label: "Branch / office", options: filterOptions(rows.map(row => row.branch)) },
        { key: "status", label: "Application status", options: filterOptions(rows.map(row => row.status)) },
        { key: "institution", label: "Institution", options: filterOptions(rows.map(row => row.institution)) },
        { key: "intake", label: "Intake", options: filterOptions(rows.map(row => row.intake)) },
        { key: "country", label: "Destination", options: filterOptions(rows.map(countryFor)) },
        { key: "from", label: "Submitted from", type: "date" },
        { key: "to", label: "Submitted to", type: "date" },
        { key: "deadline", label: "Deadline", options: ["overdue", "not_set"] },
      ]} />
      <div className="registerCreateAction">
        <button className="primaryButton" type="button" onClick={() => setAdding(!adding)} aria-expanded={adding}><Plus size={15} /> New application</button>
        {adding && <form onSubmit={event => { event.preventDefault(); const id = String(new FormData(event.currentTarget).get("caseId") || ""); if (id) { onPreview(id, "applications"); setAdding(false); } }}>
          <label>Client / case<CasePicker cases={cases} required /></label>
          <button className="ghostButton">Continue</button>
          <button className="ghostButton" type="button" onClick={() => setAdding(false)}>Cancel</button>
        </form>}
      </div>
      {shown.length === 0 ? (
        <BoardEmpty what={rows.length ? "matching applications" : "applications"} />
      ) : (
        <div className="detailedRecordList">
          {shown.map((row) => (
            <article key={row.id} className={`detailedRecordCard${row.archived ? " archivedRow" : ""}`}>
              <div className="detailedRecordIdentity">
                <span className="recordStatusPill">{humanise(row.status)}{row.archived ? " · Withdrawn" : ""}</span>
                <h3><button type="button" onClick={() => onPreview(row.caseId, "overview")}>{row.client || "Student not recorded"}</button></h3>
                <p>{row.institution || "Institution not recorded"}</p>
                <small>{row.caseNumber || "Case reference pending"}</small>
                <small>{[row.email, row.phone].filter(Boolean).join(" · ") || "Contact not recorded"}</small>
              </div>
              <div className="registerSummary">
                <span><small>Course & intake</small><strong>{row.course || "Course not recorded"}</strong><span>{[row.campus, row.intake].filter(Boolean).join(" · ") || "Intake not set"}</span></span>
                <span><small>Application reference</small><strong>{row.reference || "Not issued"}</strong><span>{row.deadlineOn ? `Due ${orgDate(row.deadlineOn)}` : row.submittedOn ? `Submitted ${orgDate(row.submittedOn)}` : "Not submitted"}</span></span>
                <button type="button" className="registerLatestNote" onClick={() => onPreview(row.caseId, "timeline")}><small>Latest note</small><strong>{row.latestNote || row.notes || "No notes yet"}</strong><span>{row.latestNoteAt ? (row.latestNoteDateLabel || orgDateTime(row.latestNoteAt)) : "Add a note"}</span></button>
              </div>
              <RegisterActions name={row.client || "client"} onNote={() => onPreview(row.caseId, "timeline")} onEmail={() => onPreview(row.caseId, "communication")} onDocuments={() => onPreview(row.caseId, "documents")} onOpen={() => onOpen(row.caseId)} />
              <details className="registerAllDetails"><summary>All application details</summary>
              <div className="detailedRecordFacts applicationFacts">
                <span><small>Course</small><strong>{row.course || "Not recorded"}</strong></span>
                <span><small>Campus &amp; intake</small><strong>{[row.campus, row.intake].filter(Boolean).join(" · ") || "Not recorded"}</strong></span>
                <span><small>Application reference</small><strong>{row.reference || "Not issued"}</strong></span>
                <span><small>Partner / associate</small><strong>{[row.partner, row.associate].filter(Boolean).join(" · ") || "Direct"}</strong></span>
                <span><small>Submitted</small><strong>{row.submittedOn ? orgDate(row.submittedOn) : "Not submitted"}</strong></span>
                <span><small>Offer / CoE</small><strong>{[row.offerOn && `Offer ${orgDate(row.offerOn)}`, row.coeOn && `CoE ${orgDate(row.coeOn)}`].filter(Boolean).join(" · ") || "Waiting"}</strong></span>
                <span className={overdue(row.deadlineOn) ? "overdueFact" : ""}><small>Deadline</small><strong>{row.deadlineOn ? orgDate(row.deadlineOn) : "Not set"}</strong></span>
                <span><small>Branch &amp; passport</small><strong>{[row.branch, row.passportMasked && `Passport ${row.passportMasked}`].filter(Boolean).join(" · ") || "Not recorded"}</strong></span>
                <span><small>Documents</small><strong>{row.documentSummary}</strong></span>
                <span><small>Application note</small><strong>{row.notes || "No application note"}</strong></span>
                <span><small>Latest case note</small><strong>{row.latestNote || "No case note"}{row.latestNoteAt ? ` · ${row.latestNoteBy || "Branch staff"} ${(row.latestNoteDateLabel || orgDateTime(row.latestNoteAt))}` : ""}</strong></span>
              </div>
              </details>
            </article>
          ))}
        </div>
      )}
    </article>
  );
}

function VisaMattersBoard({
  rows,
  cases,
  query,
  onQuery,
  onOpen,
  onPreview,
}: {
  rows: VisaMatterRow[];
  cases: CaseRecord[];
  query: string;
  onQuery: (value: string) => void;
  onOpen: (caseId: string) => void;
  onPreview: (caseId: string, tab: CaseTab) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const shown = rows.filter(row => (!filters.branch || row.branch === filters.branch) &&
    (!filters.status || row.status === filters.status) && (!filters.country || row.destination === filters.country) &&
    (!filters.subclass || (row.subclass || row.matterType) === filters.subclass) && (!filters.outcome || row.outcome === filters.outcome) &&
    (!filters.from || row.currentVisaExpiry.slice(0, 10) >= filters.from) &&
    (!filters.to || Boolean(row.currentVisaExpiry) && row.currentVisaExpiry.slice(0, 10) <= filters.to) &&
    matchesSearch(query, [row.client, row.caseNumber, row.email, row.phone, row.subclass, row.matterType, row.reference, row.trn, row.branch, row.destination, row.latestNote]));
  return (
    <article className="panel detailedRecordsPanel">
      <div className="detailedRecordsHead">
        <div>
          <span className="kicker">Every visa matter</span>
          <h2>Visa matters</h2>
          <p>Visa identity, lodgement, compliance dates and outcome together.</p>
        </div>
        <span className="detailedRecordsSummary"><strong>{shown.length}</strong> visa matters</span>
      </div>
      <OperationalFilters label="Visa" values={filters} onChange={(key, value) => setFilters(previous => ({ ...previous, [key]: value }))} query={query} onApply={(values, search) => { setFilters(values); onQuery(search); }} fields={[
        { key: "branch", label: "Branch / office", options: filterOptions(rows.map(row => row.branch)) },
        { key: "status", label: "Visa status", options: filterOptions(rows.map(row => row.status)) },
        { key: "country", label: "Destination", options: filterOptions(rows.map(row => row.destination)) },
        { key: "subclass", label: "Visa category", options: filterOptions(rows.map(row => row.subclass || row.matterType)) },
        { key: "outcome", label: "Outcome", options: filterOptions(rows.map(row => row.outcome)) },
        { key: "from", label: "Visa expiry from", type: "date" },
        { key: "to", label: "Visa expiry to", type: "date" },
      ]} />
      <div className="registerCreateAction">
        <button className="primaryButton" type="button" onClick={() => setAdding(!adding)} aria-expanded={adding}><Plus size={15} /> New visa matter</button>
        {adding && <form onSubmit={event => { event.preventDefault(); const id = String(new FormData(event.currentTarget).get("caseId") || ""); if (id) { onPreview(id, "visa"); setAdding(false); } }}>
          <label>Client / case<CasePicker cases={cases} required /></label>
          <button className="ghostButton">Continue</button>
          <button className="ghostButton" type="button" onClick={() => setAdding(false)}>Cancel</button>
        </form>}
      </div>
      {shown.length === 0 ? (
        <BoardEmpty what={rows.length ? "matching visa matters" : "visa matters"} />
      ) : (
        <div className="detailedRecordList">
          {shown.map((row) => (
            <article key={row.id} className="detailedRecordCard">
              <div className="detailedRecordIdentity">
                <span className="recordStatusPill">{humanise(row.status)}</span>
                <h3><button type="button" onClick={() => onPreview(row.caseId, "overview")}>{row.client || "Client not recorded"}</button></h3>
                <p>{row.subclass || row.matterType || "Visa type not recorded"}</p>
                <small>{row.caseNumber || "Case reference pending"}</small>
                <small>{[row.email, row.phone].filter(Boolean).join(" · ") || "Contact not recorded"}</small>
              </div>
              <div className="registerSummary">
                <span><small>Visa & destination</small><strong>{row.subclass || row.matterType || "Type not recorded"}</strong><span>{row.destination || "Destination not recorded"}</span></span>
                <span><small>Lodgement & next date</small><strong>{row.trn || row.reference || "Reference not issued"}</strong><span className={overdue(row.informationDueOn || row.currentVisaExpiry) ? "overdueFact" : ""}>{row.informationDueOn && !row.informationProvidedOn ? `Information due ${orgDate(row.informationDueOn)}` : row.currentVisaExpiry ? `Visa expires ${orgDate(row.currentVisaExpiry)}` : "No deadline recorded"}</span></span>
                <button type="button" className="registerLatestNote" onClick={() => onPreview(row.caseId, "timeline")}><small>Latest note</small><strong>{row.latestNote || "No notes yet"}</strong><span>{row.latestNoteAt ? (row.latestNoteDateLabel || orgDateTime(row.latestNoteAt)) : "Add a note"}</span></button>
              </div>
              <RegisterActions name={row.client || "client"} onNote={() => onPreview(row.caseId, "timeline")} onEmail={() => onPreview(row.caseId, "communication")} onDocuments={() => onPreview(row.caseId, "documents")} onOpen={() => onOpen(row.caseId)} />
              <details className="registerAllDetails"><summary>All visa details</summary>
              <div className="detailedRecordFacts visaFacts">
                <span><small>Destination</small><strong>{row.destination || "Not recorded"}</strong></span>
                <span className={overdue(row.currentVisaExpiry) ? "overdueFact" : ""}><small>Current visa &amp; expiry</small><strong>{[row.currentVisa, row.currentVisaExpiry && orgDate(row.currentVisaExpiry)].filter(Boolean).join(" · ") || "Not recorded"}</strong></span>
                <span><small>Lodged / TRN</small><strong>{[row.lodgedOn && orgDate(row.lodgedOn), row.trn || row.reference].filter(Boolean).join(" · ") || "Not lodged"}</strong></span>
                <span><small>Agent / MARN</small><strong>{[row.agent || row.owner, row.marn].filter(Boolean).join(" · ") || "Not recorded"}</strong></span>
                <span className={row.informationDueOn && !row.informationProvidedOn && overdue(row.informationDueOn) ? "overdueFact" : ""}><small>Information request</small><strong>{row.informationDueOn ? `${orgDate(row.informationDueOn)}${row.informationProvidedOn ? " · Answered" : " · Pending"}` : "None"}</strong></span>
                <span><small>Decision / outcome</small><strong>{[row.decisionOn && orgDate(row.decisionOn), row.outcome && humanise(row.outcome)].filter(Boolean).join(" · ") || "Pending"}</strong></span>
                <span><small>Branch &amp; passport</small><strong>{[row.branch, row.passportMasked && `Passport ${row.passportMasked}`].filter(Boolean).join(" · ") || "Not recorded"}</strong></span>
                <span><small>Documents</small><strong>{row.documentSummary}</strong></span>
                <span><small>Latest case note</small><strong>{row.latestNote || "No case note"}{row.latestNoteAt ? ` · ${row.latestNoteBy || "Branch staff"} ${(row.latestNoteDateLabel || orgDateTime(row.latestNoteAt))}` : ""}</strong></span>
              </div>
              </details>
            </article>
          ))}
        </div>
      )}
    </article>
  );
}


function CalendarView({
  items,
  openModal,
  setItems,
  setActive,
  onBulkAction,
  onRespond,
}: {
  items: AppointmentRecord[];
  openModal: (x: ModalType) => void;
  setItems: (x: AppointmentRecord[]) => void;
  setActive: (x: ModuleKey) => void;
  onBulkAction: (resource: string, operation: string, ids: string[]) => Promise<void>;
  onRespond: (appointment: AppointmentRecord, status: "scheduled" | "declined") => void;
}) {
  const [calendarNow] = useState(() => new Date());
  const [connection, setConnection] = useState<MailboxStatus | null>(null);
  const [connectionError, setConnectionError] = useState("");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    today = calendarNow.getDay();
  const types = [...new Set(items.map((item) => item.type).filter(Boolean))].sort();
  const shown = items
    .filter((item) => !type || item.type === type)
    .filter((item) => matchesSearch(query, [item.title, item.client, item.type, item.date, item.time]));
  const selection = useBulkSelection(shown);

  const loadConnection = async () => {
    try {
      const response = await fetch("/api/crm/calendar-connection", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "The calendar connection could not be read.");
      setConnection(result);
      setConnectionError("");
    } catch (reason) {
      setConnectionError(
        reason instanceof Error
          ? reason.message
          : "The calendar connection could not be read.",
      );
    }
  };
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (!cancelled) await loadConnection();
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const disconnectCalendar = async () => {
    if (!confirm("Disconnect your Google Calendar? You can reconnect at any time."))
      return;
    try {
      const response = await fetch("/api/crm/calendar-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "disconnect" }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || "Your calendar could not be disconnected.");
      }
      await loadConnection();
    } catch (reason) {
      setConnectionError(
        reason instanceof Error
          ? reason.message
          : "Your calendar could not be disconnected.",
      );
    }
  };

  return (
    <section className="calendarWorkspace">
      <article className="calendarConnectBar">
        <div className="googleG">G</div>
        {!connection ? (
          <div>
            <span>Google Calendar</span>
            <strong>Checking your connection…</strong>
          </div>
        ) : !connection.oauthConfigured ? (
          <>
            <div>
              <span>Google Calendar</span>
              <strong>Calendar sync is ready for administrator setup</strong>
              <small>
                Once configured, a new appointment is created on the calendar
                of whoever it is assigned to. Nothing is read back from
                Google -- moving or deleting an event there does not change
                the CRM.
              </small>
            </div>
            <Status value="Setup required" />
            <button
              className="ghostButton"
              onClick={() => setActive("integrations")}
            >
              <Link2 size={15} />
              Configure
            </button>
          </>
        ) : connection.connected ? (
          <>
            <div>
              <span>Google Calendar</span>
              <strong>Connected as {connection.email}</strong>
              <small>
                New appointments you own are created on this calendar.
                Nothing is read back from Google.
              </small>
            </div>
            <Status value="Connected" />
            <button className="ghostButton" onClick={() => void disconnectCalendar()}>
              Disconnect
            </button>
          </>
        ) : (
          <>
            <div>
              <span>Google Calendar</span>
              <strong>Your calendar is not connected</strong>
              <small>
                Connect your own Google Calendar so appointments assigned to
                you appear on it automatically.
              </small>
            </div>
            <button
              className="ghostButton"
              onClick={() => {
                connectGoogleWorkspace();
              }}
            >
              <Link2 size={15} />
              Connect Calendar
            </button>
          </>
        )}
      </article>
      {connectionError && <p className="caseWorkError">{connectionError}</p>}
      <section className="calendarLayout">
        <article className="panel calendarBoard">
          <div className="panelHead">
            <div>
              <span className="kicker">Team week</span>
              <h2>Appointments and CRM deadlines</h2>
            </div>
            <div className="calendarActions">
              <button className="ghostButton" onClick={() => setActive("work")}>
                <Check size={15} />
                Tasks
              </button>
              <button
                className="primaryButton"
                onClick={() => openModal("appointment")}
              >
                <Plus size={16} />
                New appointment
              </button>
            </div>
          </div>
          <ListFilterBar query={query} onQuery={setQuery} placeholder="Search appointment, client or date" resultCount={shown.length}>
            <label className="compactFilter">Type<select value={type} onChange={(event) => setType(event.target.value)}><option value="">All types</option>{types.map((item) => <option key={item} value={item}>{humanise(item)}</option>)}</select></label>
          </ListFilterBar>
          <div className="weekGrid">
            {days.map((day, index) => (
              <div className={today === index + 1 ? "today" : ""} key={day}>
                <header>
                  <span>{day.slice(0, 3)}</span>
                  <b>
                    {String(
                      new Date(
                        calendarNow.getTime() + (index + 1 - today) * 86400000,
                      ).getDate(),
                    ).padStart(2, "0")}
                  </b>
                </header>
                {shown
                  .filter(
                    (a) =>
                      new Date(`${a.date}T00:00:00`).getDay() === index + 1,
                  )
                  .map((a) => (
                    <button
                      key={a.id}
                      className="calendarEvent"
                      onClick={() =>
                        alert(
                          `${a.title}\n${a.client || "Internal"} · ${a.time || "Time not set"}`,
                        )
                      }
                    >
                      <time>{a.time || "TBC"}</time>
                      <strong>{a.title}</strong>
                      <small>{a.client || "Internal"}</small>
                    </button>
                  ))}
                {!shown.some(
                  (a) => new Date(`${a.date}T00:00:00`).getDay() === index + 1,
                ) ? (
                  <span className="freeDay">No CRM events</span>
                ) : null}
              </div>
            ))}
          </div>
        </article>
        <aside className="panel calendarAgenda">
          <div className="panelHead">
            <div>
              <span className="kicker">Upcoming</span>
              <h2>Team agenda</h2>
            </div>
            <CalendarCheck2 size={19} />
          </div>
          {shown.length === 0 ? (
            <div className="agendaEmpty">
              <CalendarDays size={28} />
              <strong>Your schedule is clear</strong>
              <p>
                Create an appointment now. Google events will appear here after
                connection.
              </p>
              <button
                className="primaryButton"
                onClick={() => openModal("appointment")}
              >
                <Plus size={15} />
                Add appointment
              </button>
            </div>
          ) : (
            <>
            <div className="listSelectionTools compactSelectionTools">
              <SelectAllControl checked={selection.allSelected} onChange={selection.toggleAll} />
            </div>
            <BulkActionBar count={selection.selected.length} onClear={selection.clear}>
              <button className="ghostButton dangerAction" onClick={async () => {
                if (!confirm(`Cancel ${selection.selected.length} selected appointment${selection.selected.length === 1 ? "" : "s"}? Connected Google Calendar events will also be cancelled.`)) return;
                await onBulkAction("appointment", "delete", selection.selected.map((item) => item.id));
                selection.clear();
              }}>
                <Trash2 size={14} /> Cancel selected
              </button>
            </BulkActionBar>
            {shown.slice(0, 12).map((a) => (
              <div className="agendaItem" key={a.id}>
                <RowSelection checked={selection.selectedIds.has(a.id)} onChange={() => selection.toggle(a.id)} label={`Select ${a.title}`} />
                <div className="dateTile">
                  <b>{a.date?.slice(8, 10) || "–"}</b>
                  <span>{a.time || "TBC"}</span>
                </div>
                <div>
                  <strong>{a.title}</strong>
                  <span>
                    {a.client || "Internal"} · {a.type}
                  </span>
                  {a.responseNote ? <small>{a.responseNote}</small> : null}
                </div>
                <Status value={a.status} />
                {a.status === "requested" ? (
                  <div className="staffActions">
                    <button className="linkButton" onClick={() => onRespond(a, "scheduled")}>Confirm</button>
                    <button className="linkButton dangerLink" onClick={() => onRespond(a, "declined")}>Decline</button>
                  </div>
                ) : null}
                <button
                  className="iconButton"
                  onClick={() => setItems(items.filter((x) => x.id !== a.id))}
                  aria-label="Delete appointment"
                  title="Delete appointment"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
            </>
          )}
        </aside>
      </section>
    </section>
  );
}
function DocumentsView({
  items,
  setItems,
  storageConnected,
  onBulkAction,
  checklistTemplates = [],
}: {
  items: DocumentRecord[];
  setItems: (x: DocumentRecord[]) => void;
  storageConnected: boolean;
  onBulkAction: (resource: string, operation: string, ids: string[]) => Promise<void>;
  checklistTemplates?: ChecklistTemplateRecord[];
}) {
  // An archived document is kept for the retention period but is not part of
  // the working file, so it is out of the way until it is asked for.
  const [showArchived, setShowArchived] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const archivedCount = items.filter((d) => d.status === "archived").length;
  const statuses = [...new Set(items.map((item) => item.status).filter(Boolean))].sort();
  const shown = (showArchived
    ? items
    : items.filter((d) => d.status !== "archived"))
    .filter((item) => !status || item.status === status)
    .filter((item) => matchesSearch(query, [item.client, item.title, item.folder, item.fileName, item.status]));
  // Every file, grouped by the client it belongs to -- an archive to browse
  // and download from, not where a request gets started. Requesting a
  // document happens from that client's own case now, so it is never out of
  // step with which case it was actually asked for on.
  const byClient = new Map<string, DocumentRecord[]>();
  for (const d of shown) {
    const key = d.client || "No client";
    byClient.set(key, [...(byClient.get(key) ?? []), d]);
  }
  const selection = useBulkSelection(shown);
  return (
    <section className="moduleGrid">
      <article className="panel widePanel">
        <div className="panelHead">
          <div>
            <span className="kicker">Document index</span>
            <h2>Documents</h2>
          </div>
          <div className="panelHeadActions">
            {archivedCount > 0 && (
              <button
                className="ghostButton"
                onClick={() => setShowArchived(!showArchived)}
              >
                {showArchived
                  ? "Hide archived"
                  : `Show ${archivedCount} archived`}
              </button>
            )}
          </div>
        </div>
        <ListFilterBar query={query} onQuery={setQuery} placeholder="Search client, document, folder or filename" resultCount={shown.length}>
          <label className="compactFilter">Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{humanise(item)}</option>)}</select></label>
        </ListFilterBar>
        {shown.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title={
              archivedCount > 0
                ? "Nothing in the working file"
                : "No documents requested"
            }
            copy={
              storageConnected
                ? "Every document requested from a client, across every case, ends up here once it's on file. Open a case's Documents tab to request one -- this screen is the archive, not where a request starts."
                : "Every document requested from a client, across every case, ends up here once it's on file. Shared Drive storage is not configured, so files cannot be uploaded yet."
            }
          />
        ) : (
          <>
          <div className="listSelectionTools">
            <SelectAllControl checked={selection.allSelected} onChange={selection.toggleAll} />
          </div>
          <BulkActionBar count={selection.selected.length} onClear={selection.clear}>
            <button className="ghostButton" onClick={() => downloadCsv("documents-selected.csv", selection.selected.map((document) => ({
              client: document.client, title: document.title, folder: document.folder,
              fileName: document.fileName, status: document.status, createdAt: document.createdAt,
            })))}><Download size={14} /> Export index</button>
            <button className="ghostButton dangerAction" onClick={async () => {
              if (!confirm(`Archive ${selection.selected.length} selected document record${selection.selected.length === 1 ? "" : "s"}? Files stay in Drive for retention.`)) return;
              await onBulkAction("document", "delete", selection.selected.map((item) => item.id));
              selection.clear();
            }}><Trash2 size={14} /> Archive selected</button>
          </BulkActionBar>
          {[...byClient.entries()].map(([client, docs]) => (
            <div className="documentClientGroup" key={client}>
              <h3 className="documentClientGroupHead">{client}</h3>
              {docs.map((d) => (
                <div className="functionalRow bulkEnabled" key={d.id}>
                  <RowSelection checked={selection.selectedIds.has(d.id)} onChange={() => selection.toggle(d.id)} label={`Select ${d.title}`} />
                  <div className="docIcon">
                    <FileText size={18} />
                  </div>
                  <div>
                    <strong>{d.title}</strong>
                    <span>
                      {d.folder || "Unfiled"} · {d.fileName}
                    </span>
                    <small>{d.note || "No document instructions"}</small>
                    <small>{d.due ? `Due ${orgDate(d.due)}` : "No due date"}{d.createdAt ? ` · Recorded ${orgDateTime(d.createdAt)}` : ""}</small>
                  </div>
                  <Status value={d.status} />
                  <button
                    className="iconButton"
                    onClick={() => setItems(items.filter((x) => x.id !== d.id))}
                    aria-label="Remove document"
                    title="Remove document"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          ))}
          </>
        )}
      </article>
      <aside className="panel drivePanel">
        <FolderOpen size={27} />
        <h2>
          {storageConnected
            ? "Shared Drive connected"
            : "Shared Drive not configured"}
        </h2>
        <p>
          {storageConnected
            ? "Files are uploaded to the organisation's Google Shared Drive, filed under each client, and downloaded back through this CRM."
            : "Requests and metadata are stored in Supabase, but no file can be uploaded until the Shared Drive service account is configured."}
        </p>
        <p className="drivePanelHint">
          {storageConnected
            ? "Configured through the Shared Drive service account."
            : "An administrator connects it under Integrations."}
        </p>
      </aside>
      <StandardDocumentsPanel templates={checklistTemplates} />
    </section>
  );
}

/** The agency's own document checklist, grouped the way a request form shows it. */
function StandardDocumentsPanel({ templates }: { templates: ChecklistTemplateRecord[] }) {
  const active = templates.filter((item) => item.active);
  const groups = new Map<string, ChecklistTemplateRecord[]>();
  for (const item of active) groups.set(item.category, [...(groups.get(item.category) ?? []), item]);
  return (
    <article className="panel listPanel standardDocumentsPanel">
      <div className="panelHead">
        <div>
          <span className="kicker">Standard documents</span>
          <h2>What Maximus asks clients for</h2>
        </div>
        <span className="templateResultCount">{active.length} active item{active.length === 1 ? "" : "s"}</span>
      </div>
      {active.length === 0 ? (
        <p className="restrictedEmpty">No document checklist is set up yet. Add the items under Templates.</p>
      ) : (
        <div className="standardDocumentGroups">
          {[...groups.entries()].map(([category, items]) => (
            <div className="standardDocumentGroup" key={category}>
              <h3 className="documentClientGroupHead">{category}</h3>
              <ul>
                {items.map((item) => (
                  <li key={item.key}>
                    <strong>{item.title}</strong>
                    {item.guidance ? <span>{item.guidance}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
/** A draft has never been sent, so it is dated by when it was written. */
function messageWhen(message: MessageRecord): string {
  const when = message.sentAt ?? message.createdAt;
  if (!when) return "Not sent";
  const stamp = orgDateTime(when);
  if (!stamp) return "Not sent";
  return message.sentAt ? `Sent ${stamp}` : `Drafted ${stamp}`;
}

type MailboxStatus = {
  oauthConfigured: boolean;
  connected: boolean;
  email: string | null;
};

function MessagesView({
  items,
  campaigns,
  cases,
  openModal,
  canSend,
  onClose,
  emailTemplates = [],
}: {
  items: MessageRecord[];
  campaigns: CampaignRecord[];
  emailTemplates?: EmailTemplateRecord[];
  cases: CaseRecord[];
  openModal: (x: ModalType) => void;
  setItems: (x: MessageRecord[]) => void;
  // A client's own portal login can raise a message to their case team, but
  // only staff ever dispatch mail as the agency.
  canSend: boolean;
  onBulkAction: (resource: string, operation: string, ids: string[], extra?: Record<string, unknown>) => Promise<void>;
  onCampaignChange: () => Promise<void>;
  onClose: () => void;
}) {
  const [mailbox, setMailbox] = useState<MailboxStatus | null>(null);
  const [mailboxError, setMailboxError] = useState("");
  const [gmailMessages, setGmailMessages] = useState<Array<{
    id: string; threadId: string; from: string; to: string; subject: string;
    date: string; snippet: string; body: string; unread: boolean; inbox: boolean; sent: boolean; starred: boolean;
  }>>([]);
  const [gmailSearch, setGmailSearch] = useState("");
  const [gmailLoading, setGmailLoading] = useState(false);
  const [openGmailId, setOpenGmailId] = useState<string | null>(null);
  const [mailFolder, setMailFolder] = useState<"inbox" | "starred" | "sent" | "drafts">("inbox");
  const [localStars, setLocalStars] = useState<Set<string>>(new Set());
  const loadMailbox = async () => {
    try {
      const response = await fetch("/api/crm/mailbox", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "The mailbox status could not be read.");
      setMailbox(result);
      setMailboxError("");
    } catch (reason) {
      setMailboxError(
        reason instanceof Error
          ? reason.message
          : "The mailbox status could not be read.",
      );
    }
  };

  useEffect(() => {
    if (!canSend) return;
    let cancelled = false;
    void (async () => {
      if (!cancelled) await loadMailbox();
    })();
    return () => {
      cancelled = true;
    };
  }, [canSend]);

  const disconnectMailbox = async () => {
    if (!confirm("Disconnect your Gmail account? You can reconnect at any time."))
      return;
    try {
      const response = await fetch("/api/crm/mailbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "disconnect" }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || "Your Gmail account could not be disconnected.");
      }
      await loadMailbox();
    } catch (reason) {
      setMailboxError(
        reason instanceof Error
          ? reason.message
          : "Your Gmail account could not be disconnected.",
      );
    }
  };

  const loadGmailInbox = async (
    search = gmailSearch,
    folder: "inbox" | "starred" | "sent" | "drafts" = mailFolder,
  ) => {
    if (folder === "drafts") return;
    setGmailLoading(true);
    setMailboxError("");
    try {
      const params = new URLSearchParams({ view: "inbox" });
      const folderQuery = folder === "inbox" ? "in:inbox" : folder === "sent" ? "in:sent" : "is:starred";
      params.set("q", `${folderQuery}${search.trim() ? ` ${search.trim()}` : ""}`);
      const response = await fetch(`/api/crm/mailbox?${params}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Gmail could not be loaded.");
      setMailbox(result);
      setGmailMessages(result.messages ?? []);
    } catch (reason) {
      setMailboxError(reason instanceof Error ? reason.message : "Gmail could not be loaded.");
    } finally {
      setGmailLoading(false);
    }
  };

  useEffect(() => {
    if (!canSend || !mailbox?.connected) return;
    const controller = new AbortController();
    void fetch("/api/crm/mailbox?view=inbox&q=in%3Ainbox", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Gmail could not be loaded.");
        if (!controller.signal.aborted) setGmailMessages(result.messages ?? []);
      })
      .catch(reason => {
        if (!controller.signal.aborted) setMailboxError(reason instanceof Error ? reason.message : "Gmail could not be loaded.");
      });
    return () => controller.abort();
  }, [canSend, mailbox?.connected]);

  const discarded = (message: MessageRecord) => message.status.toLowerCase() === "discarded";
  const draftMessages = items.filter((message) =>
    message.channel === "email" && !discarded(message) && message.status.toLowerCase() !== "sent",
  );
  const sentMessages = items.filter((message) => message.channel === "email" && message.status.toLowerCase() === "sent");
  // Who can be written to from here while Gmail is not connected: each client with an email on file, once.
  const clientsToWrite = cases.filter((item) => item.email).filter((item, index, all) => all.findIndex((other) => other.email === item.email) === index).slice(0, 12);
  const openedGmail = gmailMessages.find((message) => message.id === openGmailId) ?? null;
  const copilot = useCopilot();
  const setCopilotContext = copilot.setContext;
  useEffect(() => {
    if (!canSend) return;
    setCopilotContext(openedGmail ? { key: `email:${openedGmail.id}`, label: openedGmail.subject || "Open email", email: { subject: openedGmail.subject, from: openedGmail.from, body: openedGmail.body || openedGmail.snippet } } : { key: "general", label: "General writing" });
    return () => setCopilotContext({ key: "general", label: "General writing" });
  }, [openedGmail, canSend, setCopilotContext]);

  const openFolder = (folder: "inbox" | "starred" | "sent" | "drafts") => {
    setMailFolder(folder);
    setOpenGmailId(null);
    if (folder !== "drafts") void loadGmailInbox("", folder);
  };
  const formatMailDate = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  };
  return (
    <section className="gmailWorkspace" aria-label="Gmail workspace">
      <header className="gmailWorkspaceHeader">
        <button className="gmailBackToCrm" onClick={onClose} title="Back to CRM dashboard">
          <ChevronLeft size={20} />
          <Image src="/maximus-logo.svg" alt="Maximus Education and Migration" width={150} height={40} unoptimized />
        </button>
        <h1 className="gmailBrand"><Mail size={25} /><span>Gmail</span></h1>
        <form className="gmailSearchBar" onSubmit={(event) => { event.preventDefault(); void loadGmailInbox(gmailSearch, mailFolder); }}>
          <Search size={20} />
          <input value={gmailSearch} onChange={(event) => setGmailSearch(event.target.value)} placeholder="Search Gmail exactly as you would in Gmail" />
          <button disabled={gmailLoading} aria-label="Search Gmail">Search</button>
        </form>
        <button className="copilotTrigger gmailCopilotTrigger" onClick={copilot.toggle} aria-expanded={copilot.isOpen} aria-controls="crm-copilot"><Sparkles size={19} />Copilot</button>
        <div className="gmailAccount">
          <span><strong>{mailbox?.email || "Maximus Gmail"}</strong><small>{!mailbox ? "Checking connection…" : mailbox.connected ? "Connected to CRM" : "Not connected"}</small></span>
          <div>{(mailbox?.email || "MG").slice(0, 2).toUpperCase()}</div>
        </div>
      </header>
      <div className="gmailWorkspaceBody">
        <aside className="gmailFolderRail">
          <button className="gmailCompose" onClick={() => openModal("message")}><Plus size={20} />Compose</button>
          <nav>
            <button aria-label="Inbox" title="Inbox" className={mailFolder === "inbox" ? "active" : ""} onClick={() => openFolder("inbox")}><Inbox size={18} /><span>Inbox</span>{gmailMessages.filter((message) => message.unread).length > 0 ? <b>{gmailMessages.filter((message) => message.unread).length}</b> : null}</button>
            <button aria-label="Starred" title="Starred" className={mailFolder === "starred" ? "active" : ""} onClick={() => openFolder("starred")}><Star size={18} /><span>Starred</span></button>
            <button aria-label="Sent" title="Sent" className={mailFolder === "sent" ? "active" : ""} onClick={() => openFolder("sent")}><Send size={18} /><span>Sent</span></button>
            <button aria-label="Drafts" title="Drafts" className={mailFolder === "drafts" ? "active" : ""} onClick={() => openFolder("drafts")}><FileText size={18} /><span>Drafts</span>{draftMessages.length > 0 ? <b>{draftMessages.length}</b> : null}</button>
          </nav>
          <div className="gmailCaseNote"><Link2 size={15} /><span>Messages sent here remain linked to the client case.</span></div>
          {mailbox?.connected ? <button className="gmailDisconnect" onClick={() => void disconnectMailbox()}>Disconnect Gmail</button> : null}
        </aside>
        <main className={`gmailMailboxPane${!mailbox || !mailbox.oauthConfigured || !mailbox.connected ? " offline" : ""}`}>
          {!mailbox ? (
            <div className="gmailConnectState" role="status">
              <Mail size={42} />
              <h2>{mailboxError ? "Gmail status could not be loaded" : "Checking your Gmail connection…"}</h2>
              {mailboxError ? <><p>{mailboxError}</p><button onClick={() => void loadMailbox()}>Try again</button></> : <p>Your mailbox will appear here when the connection check finishes.</p>}
            </div>
          ) : !mailbox.oauthConfigured || !mailbox.connected ? (
            <div className="gmailOffline">
              <div className="gmailConnectState">
                <Mail size={28} />
                <h2>Connect your Gmail inbox</h2>
                <p>Open your complete Maximus mailbox here and keep every client conversation connected to the correct case.</p>
                <ul>
                  <li>Your inbox, starred and sent mail appear in the folders on the left.</li>
                  <li>Replies written here are sent from your own Gmail address.</li>
                  <li>Every message stays linked to the client&apos;s case file.</li>
                </ul>
                {mailbox?.oauthConfigured ? <button onClick={connectGoogleWorkspace}><Link2 size={17} />Connect Gmail</button> : <span>Gmail OAuth is not configured for this deployment. An administrator connects it under Integrations.</span>}
                {mailboxError ? <em>{mailboxError}</em> : null}
              </div>
              <div className="gmailOfflineLog">
                <div className="gmailMailboxToolbar"><strong>Sent from the CRM</strong><span>{sentMessages.length} messages</span></div>
                {sentMessages.length === 0 ? <p className="gmailOfflineEmpty">Nothing has been sent from the CRM yet. Compose a message to a client and it is recorded here against their case.</p> : (
                  <div className="gmailMailList">
                    {sentMessages.map((message) => (
                      <div className="gmailMailRow" key={message.id}>
                        <div className="gmailMailOpen">
                          <strong>To: {message.to}</strong>
                          <span><b>{message.subject}</b><em> — {message.body}</em></span>
                          <time>{messageWhen(message).replace("Sent ", "")}</time>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="gmailMailboxToolbar"><strong>Drafts</strong><span>{draftMessages.length} drafts</span></div>
                {draftMessages.length === 0 ? <p className="gmailOfflineEmpty">No saved drafts.</p> : (
                  <div className="gmailMailList">
                    {draftMessages.map((message) => (
                      <div className="gmailMailRow" key={message.id}>
                        <button className="gmailMailOpen" onClick={() => openModal("message")}>
                          <strong>{cases.find((item) => (item.dbId || item.id) === message.caseId)?.name || "Linked case"}</strong>
                          <span><b>{message.subject}</b><em> — {message.body}</em></span>
                          <time>{messageWhen(message).replace("Drafted ", "")}</time>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="gmailMailboxToolbar"><strong>Client email templates</strong><span>{emailTemplates.length} ready to send</span></div>
                {emailTemplates.length === 0 ? <p className="gmailOfflineEmpty">No templates yet. Approved wording is kept under Templates.</p> : (
                  <div className="gmailMailList">
                    {emailTemplates.map((template) => (
                      <div className="gmailMailRow" key={template.id}>
                        <div className="gmailMailOpen">
                          <strong>{humanise(template.kind)}</strong>
                          <span><b>{template.subject}</b><em> — {template.body}</em></span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="gmailMailboxToolbar"><strong>Campaigns</strong><span>{campaigns.length} campaign{campaigns.length === 1 ? "" : "s"}</span></div>
                {campaigns.length === 0 ? <p className="gmailOfflineEmpty">No campaigns yet. A campaign sends one approved message to a list of clients and records who received it.</p> : (
                  <div className="gmailMailList">
                    {campaigns.map((campaign) => (
                      <div className="gmailMailRow" key={campaign.id}>
                        <div className="gmailMailOpen">
                          <strong>{campaign.name}</strong>
                          <span><b>{campaign.subject || humanise(campaign.channel)}</b><em> — {humanise(campaign.status)} · {campaign.sentCount} of {campaign.recipientCount} sent</em></span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="gmailMailboxToolbar"><strong>Write to a client</strong><span>{clientsToWrite.length} with an email on file</span></div>
                {clientsToWrite.length === 0 ? <p className="gmailOfflineEmpty">No client has an email address on file yet.</p> : (
                  <div className="gmailMailList">
                    {clientsToWrite.map((item) => (
                      <div className="gmailMailRow" key={item.dbId || item.id}>
                        <div className="gmailMailOpen gmailClientRow">
                          <strong>{item.name}</strong>
                          <span><b>{item.email}</b><em> — {item.id} · {item.stage}</em></span>
                          <button className="ghostButton" onClick={() => openModal("message")}><Mail size={14} /> Compose</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : openedGmail ? (
            <article className="gmailReader">
              <div className="gmailMailboxToolbar">
                <button onClick={() => setOpenGmailId(null)} aria-label="Back to message list"><ChevronLeft size={19} /></button>
                <button aria-label="Archive"><Archive size={18} /></button>
                <button aria-label="Delete"><Trash2 size={18} /></button>
              </div>
              <div className="gmailReaderContent">
                <h1>{openedGmail.subject}</h1>
                <div className="gmailSenderLine"><div>{(openedGmail.sent ? openedGmail.to : openedGmail.from).slice(0, 2).toUpperCase()}</div><span><strong>{openedGmail.sent ? `To: ${openedGmail.to}` : openedGmail.from}</strong><small>to {openedGmail.sent ? openedGmail.to : openedGmail.to || mailbox.email}</small></span><time>{new Date(openedGmail.date).toLocaleString()}</time></div>
                <pre>{openedGmail.body || openedGmail.snippet}</pre>
                <div className="gmailReplyActions"><button onClick={() => openModal("message")}><ArrowRight size={16} />Reply</button><button onClick={() => openModal("message")}><Send size={16} />Forward</button></div>
              </div>
            </article>
          ) : (
            <>
              <div className="gmailMailboxToolbar">
                <input type="checkbox" aria-label="Select all messages" />
                <button disabled={gmailLoading} onClick={() => void loadGmailInbox("", mailFolder)} aria-label="Refresh inbox"><RefreshCw size={18} /></button>
                <button aria-label="Archive"><Archive size={18} /></button>
                <strong>{mailFolder === "drafts" ? "Drafts" : humanise(mailFolder)}</strong>
                <span>{mailFolder === "drafts" ? `${draftMessages.length} drafts` : `${gmailMessages.length} messages`}</span>
              </div>
              {mailboxError ? <p className="gmailMailboxError">{mailboxError}</p> : null}
              {gmailLoading ? <div className="gmailLoading"><RefreshCw size={20} />Loading messages…</div> : mailFolder === "drafts" ? (
                <div className="gmailMailList">
                  {draftMessages.length === 0 ? <div className="gmailEmptyFolder">No saved drafts.</div> : draftMessages.map((message) => (
                    <div className="gmailMailRow" key={message.id}>
                      <input type="checkbox" aria-label={`Select ${message.subject}`} />
                      <Star size={17} />
                      <button className="gmailMailOpen" onClick={() => openModal("message")}>
                        <strong>{cases.find((item) => (item.dbId || item.id) === message.caseId)?.name || "Linked case"}</strong>
                        <span><b>{message.subject}</b><em> — {message.body}</em></span>
                        <time>{messageWhen(message).replace("Drafted ", "")}</time>
                      </button>
                    </div>
                  ))}
                </div>
              ) : gmailMessages.length === 0 ? (
                <div className="gmailEmptyFolder">No messages in {mailFolder}.</div>
              ) : (
                <div className="gmailMailList">
                  {gmailMessages.map((message) => {
                    const starred = message.starred || localStars.has(message.id);
                    return <div className={`gmailMailRow ${message.unread ? "unread" : ""}`} key={message.id}>
                      <input type="checkbox" aria-label={`Select ${message.subject}`} />
                      <button className={starred ? "gmailStar starred" : "gmailStar"} onClick={() => setLocalStars((current) => { const next = new Set(current); if (next.has(message.id)) next.delete(message.id); else next.add(message.id); return next; })} aria-label={starred ? "Unstar message" : "Star message"}><Star size={17} fill={starred ? "currentColor" : "none"} /></button>
                      <button className="gmailMailOpen" onClick={() => setOpenGmailId(message.id)}>
                        <strong>{message.sent ? `To: ${message.to}` : message.from}</strong>
                        <span><b>{message.subject}</b><em> — {message.snippet}</em></span>
                        <time>{formatMailDate(message.date)}</time>
                      </button>
                    </div>;
                  })}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </section>
  );
}

// Notify other same-origin CRM tabs only after a mutation, never after a read.
function notifyWorkspaceChanged() {
  window.dispatchEvent(new Event("maximus:records-changed"));
  try { window.localStorage.setItem("maximus.workspaceRefresh", crypto.randomUUID()); }
  catch { /* Saving a record must not fail when browser storage is unavailable. */ }
}

function FinanceView({
  items,
  openModal,
  canManage,
  onRefund,
  onCreditNote,
  onPayment,
  onReminder,
  onBulkAction,
}: {
  items: InvoiceRecord[];
  openModal: (x: ModalType) => void;
  // Invoices are writable only by manager level and above, so a case officer
  // sees the ledger without controls the database would refuse.
  canManage: boolean;
  onRefund: (invoice: InvoiceRecord) => void;
  onCreditNote: (invoice: InvoiceRecord) => void;
  onPayment: (invoice: InvoiceRecord) => void;
  onReminder: (invoice: InvoiceRecord) => void;
  onBulkAction: (resource: string, operation: string, ids: string[]) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const total = items.filter(x => x.status !== "Void").reduce((s, x) => s + x.amount, 0);
  const outstanding = items.reduce((s, x) => s + x.balance, 0);
  const received = items.reduce((s, x) => s + x.paid, 0);
  const statuses = [...new Set(items.map((item) => item.status).filter(Boolean))].sort();
  const types = [...new Set(items.map((item) => item.type).filter(Boolean))].sort();
  const shown = items
    .filter((item) => !status || item.status === status)
    .filter((item) => !type || item.type === type)
    .filter((item) => matchesSearch(query, [item.invoiceNumber, item.client, item.type, item.status, item.due, item.amount]));
  const selection = useBulkSelection(shown);
  return (
    <>
      <div className="miniStats">
        <article>
          <span>Total invoiced</span>
          <strong>${total.toLocaleString()}</strong>
          <small>{items.length} invoices</small>
        </article>
        <article>
          <span>Outstanding</span>
          <strong>
            ${outstanding.toLocaleString()}
          </strong>
          <small>Live CRM total</small>
        </article>
        <article>
          <span>Paid</span>
          <strong>
            ${received.toLocaleString()}
          </strong>
          <small>Live CRM total</small>
        </article>
      </div>
      <article className="panel listPanel">
        <div className="panelHead">
          <div>
            <span className="kicker">Invoices</span>
            <h2>Financial records</h2>
          </div>
          {canManage && (
            <button
              className="primaryButton"
              onClick={() => openModal("invoice")}
            >
              <Plus size={16} />
              New invoice
            </button>
          )}
        </div>
        <ListFilterBar query={query} onQuery={setQuery} placeholder="Search invoice number, client, type or due date" resultCount={shown.length}>
          <label className="compactFilter">Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{humanise(item)}</option>)}</select></label>
          <label className="compactFilter">Type<select value={type} onChange={(event) => setType(event.target.value)}><option value="">All types</option>{types.map((item) => <option key={item} value={item}>{humanise(item)}</option>)}</select></label>
        </ListFilterBar>
        {shown.length === 0 ? (
          <EmptyState
            icon={CircleDollarSign}
            title="No invoices"
            copy={
              canManage
                ? "Create an invoice to start tracking fees and payments."
                : "Invoices raised by your managers will appear here."
            }
            action={canManage ? "Create invoice" : undefined}
            onAction={canManage ? () => openModal("invoice") : undefined}
          />
        ) : (
          <>
          <div className="listSelectionTools">
            <SelectAllControl checked={selection.allSelected} onChange={selection.toggleAll} />
          </div>
          <BulkActionBar count={selection.selected.length} onClear={selection.clear}>
            <button className="ghostButton" onClick={() => downloadCsv("invoices-selected.csv", selection.selected.map((invoice) => ({
              invoiceNumber: invoice.invoiceNumber, client: invoice.client,
              type: invoice.type, currency: invoice.currency, subtotal: invoice.subtotal,
              discount: invoice.discount, tax: invoice.tax, total: invoice.amount, paid: invoice.paid,
              balance: invoice.balance, issued: invoice.issued, due: invoice.due,
              paymentMethod: invoice.paymentMethod, description: invoice.description,
              status: invoice.status,
            })))}><Download size={14} /> Export selected</button>
            {canManage && (
              <button className="ghostButton dangerAction" onClick={async () => {
                if (!confirm(`Void ${selection.selected.length} selected invoice${selection.selected.length === 1 ? "" : "s"}? This keeps the accounting history and cannot be changed back here.`)) return;
                await onBulkAction("invoice", "delete", selection.selected.map((item) => item.id));
                selection.clear();
              }}><Trash2 size={14} /> Void selected</button>
            )}
          </BulkActionBar>
          <div className="invoiceRecordList">
          {shown.map((i) => (
            <article className="invoiceRecordCard" key={i.id}>
              <RowSelection checked={selection.selectedIds.has(i.id)} onChange={() => selection.toggle(i.id)} label={`Select invoice ${i.invoiceNumber || i.client}`} />
              <div className="invoiceIdentity">
                <Status value={i.status} />
                <strong>{i.invoiceNumber || "Invoice"}</strong>
                <span>{i.client}</span>
                <small>{humanise(i.type)} · Issued {i.issued ? orgDate(i.issued) : "not recorded"}</small>
                <small className={overdue(i.due) && i.balance > 0 ? "overdueFact" : ""}>Due {i.due ? orgDate(i.due) : "not set"}{i.createdBy ? ` · Created by ${i.createdBy}` : ""}</small>
              </div>
              <div className="invoiceFacts">
                <span><small>Subtotal</small><strong>{i.currency} {i.subtotal.toLocaleString()}</strong></span>
                <span><small>Discount</small><strong>{i.currency} {i.discount.toLocaleString()}</strong></span>
                <span><small>Tax / GST</small><strong>{i.currency} {i.tax.toLocaleString()}</strong></span>
                <span><small>Grand total</small><strong>{i.currency} {i.amount.toLocaleString()}</strong></span>
                <span><small>Paid / credited</small><strong>{i.currency} {i.paid.toLocaleString()} / {i.credited.toLocaleString()}</strong></span>
                <span className={i.balance > 0 ? "overdueFact" : ""}><small>Balance</small><strong>{i.currency} {i.balance.toLocaleString()}</strong></span>
                <span><small>Payment mode</small><strong>{i.paymentMethod ? humanise(i.paymentMethod) : "Not recorded"}</strong></span>
                <span className="invoiceDescription"><small>Description</small><strong>{i.description || "No description"}</strong></span>
              </div>
              <div className="invoiceActions">
                {i.pdfDocumentId ? (
                  <a className="ghostButton" href={`/api/crm/documents?documentId=${i.pdfDocumentId}`}><FileText size={14} /> Invoice PDF</a>
                ) : null}
                {canManage ? (
                  <>
                  <button
                    className="ghostButton"
                    onClick={() => onPayment(i)}
                    disabled={i.balance <= 0 || i.status === "Void"}
                  >
                    Record payment
                  </button>
                  {i.status === "Paid" && (
                    <button className="ghostButton" onClick={() => onRefund(i)}>
                      Record refund
                    </button>
                  )}
                  {i.status !== "Paid" && i.status !== "Void" && (
                    <button className="ghostButton" onClick={() => onCreditNote(i)}>
                      Credit note
                    </button>
                  )}
                  {i.balance > 0 && i.status !== "Void" ? (
                    <button className="ghostButton" onClick={() => onReminder(i)}>Send reminder</button>
                  ) : null}
                  <button
                    className="iconButton"
                    onClick={() => {
                      if (confirm(`Void invoice ${i.invoiceNumber}? Its history will be retained.`)) void onBulkAction("invoice", "delete", [i.id]);
                    }}
                    aria-label="Void invoice"
                    title="Void invoice"
                  >
                    <Trash2 size={16} />
                  </button>
                  </>
                ) : null}
              </div>
            </article>
          ))}
          </div>
          </>
        )}
      </article>
    </>
  );
}
/** Commissions an institution or partner owes the agency -- a table that
 * existed with no way in or out of it: raised nowhere, received nowhere. */
function CommissionClaimsPanel({
  items,
  cases,
  canManage,
  onCreate,
  onMarkReceived,
  onSendInvoice,
  onSendReceipt,
}: {
  items: CommissionClaimRecord[];
  cases: CaseRecord[];
  canManage: boolean;
  onCreate: (data: { counterpartyType: string; partnerName: string; institution: string; counterpartyEmail: string; netAmount: number; taxRate: number; currency: string; dueOn: string; caseIds: string[] }) => void;
  onMarkReceived: (claim: CommissionClaimRecord) => void;
  onSendInvoice: (claim: CommissionClaimRecord) => void;
  onSendReceipt: (claim: CommissionClaimRecord) => void;
}) {
  const [adding, setAdding] = useState(false);
  if (!canManage) return null;
  return (
    <article className="panel listPanel">
      <div className="panelHead">
        <div>
          <span className="kicker">Commissions</span>
          <h2>Partner and institution claims</h2>
        </div>
        <button className="primaryButton" onClick={() => setAdding(!adding)}>
          <Plus size={16} />
          {adding ? "Close" : "New claim"}
        </button>
      </div>
      {adding && (
        <form
          className="stackedForm"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            onCreate({
              counterpartyType: String(data.get("counterpartyType") || "partner"),
              partnerName: String(data.get("partnerName") || ""),
              institution: String(data.get("institution") || ""),
              counterpartyEmail: String(data.get("counterpartyEmail") || ""),
              netAmount: Number(data.get("netAmount") || 0),
              taxRate: Number(data.get("taxRate") || 0),
              currency: String(data.get("currency") || "AUD"),
              dueOn: String(data.get("dueOn") || ""),
              caseIds: data.getAll("caseIds").map(String),
            });
            setAdding(false);
          }}
        >
          <label>
            Account type
            <select name="counterpartyType" defaultValue="partner">
              <option value="partner">Partner invoice</option>
              <option value="university">University invoice</option>
            </select>
          </label>
          <label>
            Partner / university *<input name="partnerName" required />
          </label>
          <label>
            Institution
            <input name="institution" />
          </label>
          <label>
            Accounts email
            <input name="counterpartyEmail" type="email" />
          </label>
          <label>
            Net commission *
            <input name="netAmount" type="number" min="0.01" step="0.01" required />
          </label>
          <label>
            Tax %
            <input name="taxRate" type="number" min="0" max="100" step="0.01" defaultValue="0" />
          </label>
          <label>
            Currency
            <select name="currency" defaultValue="AUD">
              {["AUD", "USD", "GBP", "CAD", "NZD", "AED", "EUR", "INR", "LKR"].map((currency) => <option key={currency}>{currency}</option>)}
            </select>
          </label>
          <label>
            Due
            <input name="dueOn" type="date" />
          </label>
          <label>
            Students included
            <select name="caseIds" multiple size={Math.min(8, Math.max(3, cases.length))}>
              {cases.filter((caseItem) => caseItem.dbId).map((caseItem) => (
                <option key={caseItem.id} value={caseItem.dbId}>{caseItem.name} · {caseItem.id}</option>
              ))}
            </select>
          </label>
          <div className="formActions">
            <button className="primaryButton">
              <Check size={15} />
              Raise claim
            </button>
          </div>
        </form>
      )}
      {items.length === 0 ? (
        <EmptyState
          icon={CircleDollarSign}
          title="No commission claims"
          copy="Raise a claim when a partner or institution owes the agency a commission."
          action="New claim"
          onAction={() => setAdding(true)}
        />
      ) : (
        items.map((claim) => (
          <div className="functionalRow" key={claim.id}>
            <div>
              <strong>{claim.invoiceNumber || "Commission invoice"} · {claim.partnerName}</strong>
              <span>
                {claim.counterpartyType === "university" ? "University" : "Partner"}
                {claim.institution ? ` · ${claim.institution}` : ""}
                {` · ${claim.studentCount} student${claim.studentCount === 1 ? "" : "s"}`}
                {claim.dueOn ? ` · Due ${claim.dueOn}` : ""}
              </span>
              <span>Net {claim.currency} {claim.netAmount.toLocaleString()} · Tax {claim.taxRate}% ({claim.taxAmount.toLocaleString()})</span>
            </div>
            <b>
              {claim.currency} {claim.receivedAmount.toLocaleString()} received · {claim.pendingAmount.toLocaleString()} pending
            </b>
            <div className="rowActions">
              <button className="ghostButton" onClick={() => onSendInvoice(claim)}>Send invoice</button>
              {claim.receivedAmount > 0 ? <button className="ghostButton" onClick={() => onSendReceipt(claim)}>Send receipt</button> : null}
              {claim.status !== "received" ? (
              <button
                className="ghostButton"
                onClick={() => onMarkReceived(claim)}
              >
                Add payment
              </button>
              ) : <Status value="Received" />}
            </div>
          </div>
        ))
      )}
    </article>
  );
}
function TemplatesView({
  items,
  openModal,
  setItems,
  canManage,
  onBulkAction,
}: {
  items: TemplateRecord[];
  openModal: (x: ModalType) => void;
  setItems: (x: TemplateRecord[]) => void;
  // Approved templates are writable only by manager level and above.
  canManage: boolean;
  onBulkAction: (resource: string, operation: string, ids: string[]) => Promise<void>;
}) {
  const selection = useBulkSelection(items);
  return (
    <article className="panel listPanel">
      <div className="panelHead">
        <div>
          <span className="kicker">Approved content</span>
          <h2>Templates</h2>
        </div>
        {canManage && (
          <button
            className="primaryButton"
            onClick={() => openModal("template")}
          >
            <Plus size={16} />
            New template
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="No templates"
          copy={
            canManage
              ? "Create reusable emails, notes and document requests."
              : "Approved templates published by your managers will appear here."
          }
          action={canManage ? "Create template" : undefined}
          onAction={canManage ? () => openModal("template") : undefined}
        />
      ) : (
        <>
        <div className="listSelectionTools">
          <SelectAllControl checked={selection.allSelected} onChange={selection.toggleAll} />
        </div>
        <BulkActionBar count={selection.selected.length} onClear={selection.clear}>
          <button className="ghostButton" onClick={() => navigator.clipboard?.writeText(selection.selected.map((item) => `${item.name}\n${item.content}`).join("\n\n---\n\n")).then(() => alert("Selected templates copied."))}>
            Copy selected
          </button>
          {canManage && <button className="ghostButton dangerAction" onClick={async () => {
            if (!confirm(`Delete ${selection.selected.length} selected template${selection.selected.length === 1 ? "" : "s"}?`)) return;
            await onBulkAction("template", "delete", selection.selected.map((item) => item.id));
            selection.clear();
          }}><Trash2 size={14} /> Delete</button>}
        </BulkActionBar>
        {items.map((t) => (
          <div className="functionalRow bulkEnabled" key={t.id}>
            <RowSelection checked={selection.selectedIds.has(t.id)} onChange={() => selection.toggle(t.id)} label={`Select ${t.name}`} />
            <div className="docIcon">
              <FileText size={17} />
            </div>
            <div>
              <strong>{t.name}</strong>
              <span>
                {t.type} · Updated {orgDate(t.updatedAt)}
              </span>
            </div>
            <button
              className="ghostButton"
              onClick={() =>
                navigator.clipboard
                  ?.writeText(t.content)
                  .then(() => alert("Template copied."))
              }
            >
              Copy
            </button>
            {canManage && (
              <button
                className="iconButton"
                onClick={() => setItems(items.filter((x) => x.id !== t.id))}
                aria-label="Delete template"
                title="Delete template"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        ))}
        </>
      )}
    </article>
  );
}

function TemplatesWorkspace({
  items, checklistTemplates, emailTemplates, openModal, setItems,
  canManage, reloadChecklist, reloadEmails, onBulkAction,
}: {
  items: TemplateRecord[]; checklistTemplates: ChecklistTemplateRecord[];
  emailTemplates: EmailTemplateRecord[]; openModal: (x: ModalType) => void;
  setItems: (x: TemplateRecord[]) => void; canManage: boolean;
  reloadChecklist: () => Promise<void>; reloadEmails: () => Promise<void>;
  onBulkAction: (resource: string, operation: string, ids: string[]) => Promise<void>;
}) {
  const [section, setSection] = useState<"documents" | "forms" | "emails" | "content">("documents");
  const sections = [
    { key: "documents" as const, label: "Document requests", icon: FileCheck2, count: checklistTemplates.length },
    { key: "forms" as const, label: "Client forms", icon: ClipboardList, count: 0 },
    { key: "emails" as const, label: "Client emails", icon: Mail, count: emailTemplates.length },
    { key: "content" as const, label: "Reusable content", icon: FileText, count: items.length },
  ];
  return (
    <section className="templateWorkspace">
      <div className="templateWorkspaceIntro">
        <div>
          <span className="kicker">Control centre</span>
          <h2>Standardise every client interaction</h2>
          <p>Maintain the approved requests and messages your team uses every day, without making staff search through one long settings page.</p>
        </div>
        <div className="templateWorkspaceSummary">
          <strong>{checklistTemplates.filter((item) => item.active).length}</strong>
          <span>active document requests</span>
        </div>
      </div>
      <div className="templateWorkspaceTabs" role="tablist" aria-label="Template types">
        {sections.map(({ key, label, icon: Icon, count }) => (
          <button key={key} role="tab" aria-selected={section === key}
            className={section === key ? "active" : ""} onClick={() => setSection(key)}>
            <Icon size={17} /><span>{label}</span>{count ? <b>{count}</b> : null}
          </button>
        ))}
      </div>
      {section === "documents" && <DocumentChecklistTemplatesPanel templates={checklistTemplates} canManage={canManage} reload={reloadChecklist} />}
      {section === "forms" && <FormTemplatesPanel canManage={canManage} />}
      {section === "emails" && <EmailTemplatesPanel templates={emailTemplates} canManage={canManage} reload={reloadEmails} />}
      {section === "content" && <TemplatesView items={items} openModal={openModal} setItems={setItems} canManage={canManage} onBulkAction={onBulkAction} />}
    </section>
  );
}
function WorkflowView({
  items,
  openModal,
  setItems,
  canManage,
  onBulkAction,
  checklistTemplates = [],
  onOpenTemplates,
}: {
  items: WorkflowRecord[];
  openModal: (x: ModalType) => void;
  setItems: (x: WorkflowRecord[]) => void;
  canManage: boolean;
  onBulkAction: (resource: string, operation: string, ids: string[], extra?: Record<string, unknown>) => Promise<void>;
  checklistTemplates?: ChecklistTemplateRecord[];
  onOpenTemplates?: () => void;
}) {
  const selection = useBulkSelection(items);
  const checklistByCategory = new Map<string, number>();
  for (const item of checklistTemplates) if (item.active) checklistByCategory.set(item.category, (checklistByCategory.get(item.category) ?? 0) + 1);
  return (
    <div className="workflowScreen">
    <article className="panel listPanel pipelineStagesPanel">
      <div className="panelHead">
        <div>
          <span className="kicker">Fixed pipeline</span>
          <h2>The stages every case passes through</h2>
        </div>
      </div>
      <ol className="pipelineStages">
        <li><strong>Enquiry</strong><span>A new lead: who they are, the course or visa in mind, and who follows up.</span></li>
        <li><strong>Student</strong><span>The client has engaged Maximus; the profile, qualifications and documents are collected.</span></li>
        <li><strong>Application</strong><span>Institution applications are lodged and offers, deferrals and CoEs recorded.</span></li>
        <li><strong>Visa</strong><span>The visa matter is lodged, information requests answered and the decision recorded.</span></li>
        <li><strong>Completed</strong><span>The matter is closed and the file kept for the retention period.</span></li>
      </ol>
      <p className="coverageIntro">Study-abroad cases pass through all five; a direct visa matter goes from enquiry to visa.</p>
    </article>
    <article className="panel listPanel">
      <div className="panelHead">
        <div>
          <span className="kicker">Case workflows</span>
          <h2>Stage templates</h2>
        </div>
        {canManage && (
          <button
            className="primaryButton"
            onClick={() => openModal("workflow")}
          >
            <Plus size={16} />
            New workflow
          </button>
        )}
      </div>
      <p className="coverageIntro">
        Every case also follows the fixed pipeline — enquiry, student,
        application, visa and completed. These templates add the stages your
        team works through inside it.
      </p>
      {items.length === 0 ? (
        <EmptyState
          icon={Workflow}
          title="No workflows yet"
          copy={
            canManage
              ? "Create a workflow to define the stages a case moves through."
              : "Workflows published by your managers will appear here."
          }
          action={canManage ? "Create workflow" : undefined}
          onAction={canManage ? () => openModal("workflow") : undefined}
        />
      ) : (
        <>
        <div className="listSelectionTools">
          <SelectAllControl checked={selection.allSelected} onChange={selection.toggleAll} />
        </div>
        <BulkActionBar count={selection.selected.length} onClear={selection.clear}>
          {canManage && <>
            <button className="ghostButton" onClick={async () => { await onBulkAction("workflow", "toggle", selection.selected.map((item) => item.id), { active: true }); selection.clear(); }}>Activate</button>
            <button className="ghostButton" onClick={async () => { await onBulkAction("workflow", "toggle", selection.selected.map((item) => item.id), { active: false }); selection.clear(); }}>Deactivate</button>
          </>}
          <button className="ghostButton" onClick={() => downloadCsv("workflow-templates-selected.csv", selection.selected.map((item) => ({ name: item.name, stages: item.stages, active: item.active })))}><Download size={14} /> Export</button>
        </BulkActionBar>
        {items.map((w) => (
          <div className="functionalRow bulkEnabled" key={w.id}>
            <RowSelection checked={selection.selectedIds.has(w.id)} onChange={() => selection.toggle(w.id)} label={`Select ${w.name}`} />
            <div className="workflowIcon">
              <Workflow size={17} />
            </div>
            <div>
              <strong>{w.name}</strong>
              <span>
                {w.stages.length
                  ? w.stages.join(" → ")
                  : "No stages configured"}
              </span>
            </div>
            <Status value={w.active ? "Active" : "Inactive"} />
            {canManage && (
              <button
                className="ghostButton"
                onClick={() =>
                  setItems(
                    items.map((x) =>
                      x.id === w.id ? { ...x, active: !x.active } : x,
                    ),
                  )
                }
              >
                {w.active ? "Deactivate" : "Activate"}
              </button>
            )}
          </div>
        ))}
        </>
      )}
    </article>
    <aside className="workflowRail">
      <h3 className="railHeading">Document checklists</h3>
      <article className="panel listPanel">
        <div className="panelHead">
          <div>
            <span className="kicker">Document checklists</span>
            <h2>What a request draws from</h2>
          </div>
          {onOpenTemplates ? <button className="ghostButton" onClick={onOpenTemplates}>Open Templates</button> : null}
        </div>
        {checklistByCategory.size === 0 ? (
          <p className="restrictedEmpty">No checklist items are active yet.</p>
        ) : (
          <div className="checklistSummary">
            {[...checklistByCategory.entries()].map(([category, count]) => (
              <div key={category}><strong className="num">{count}</strong><span>{category}</span></div>
            ))}
          </div>
        )}
        <p className="coverageIntro">Requesting a document from a case picks from these items, so the wording a client sees is the same on every file.</p>
      </article>
    </aside>
    </div>
  );
}

/**
 * The document-request checklist offered on any case, not just a visa
 * matter -- masters data now, so an agency can add, reword or retire an
 * item without a code change. Every organisation starts with the same 35
 * items the code used to hard-code; this is where they get edited from
 * that point on.
 */
function DocumentChecklistTemplatesPanel({
  templates,
  canManage,
  reload,
}: {
  templates: ChecklistTemplateRecord[];
  canManage: boolean;
  reload: () => Promise<void>;
}) {
  const [adding, setAdding] = useState(false);
  const [editingKey, setEditingKey] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("active");

  const send = async (body: Record<string, unknown>) => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/crm/document-checklist-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(result.error || "That could not be saved.");
        return false;
      }
      await reload();
      return true;
    } finally {
      setBusy(false);
    }
  };

  const categories = [...new Set(templates.map((item) => item.category))].sort();
  const visibleTemplates = templates.filter((item) => {
    const haystack = `${item.title} ${item.guidance} ${item.category}`.toLowerCase();
    return (!query.trim() || haystack.includes(query.trim().toLowerCase())) &&
      (categoryFilter === "all" || item.category === categoryFilter) &&
      (statusFilter === "all" || (statusFilter === "active" ? item.active : !item.active));
  });
  const byCategory = new Map<string, ChecklistTemplateRecord[]>();
  for (const t of visibleTemplates)
    byCategory.set(t.category, [...(byCategory.get(t.category) ?? []), t]);
  const checklistSelection = useBulkSelection(
    visibleTemplates.map((item) => ({ ...item, id: item.key })),
  );

  const bulkSetActive = async (active: boolean) => {
    const ok = await send({
      action: "bulk_update",
      templateIds: checklistSelection.selected.map((item) => item.key),
      active,
    });
    if (ok) checklistSelection.clear();
  };

  return (
    <article className="panel listPanel checklistTemplatesPanel">
      <div className="panelHead">
        <div>
          <span className="kicker">Document requests</span>
          <h2>Document checklist</h2>
        </div>
        {canManage && (
          <button className="primaryButton" onClick={() => setAdding(!adding)}>
            <Plus size={16} />
            {adding ? "Close" : "Add item"}
          </button>
        )}
      </div>
      <p className="coverageIntro">
        What &ldquo;Document checklist&rdquo; offers when requesting documents
        from a client, on any case. Deactivating an item removes it from new
        requests without touching anything already asked for under it.
      </p>
      {templates.length > 0 && (
        <div className="templateFilters">
          <label className="templateSearch"><Search size={16} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search document requests" aria-label="Search document requests" />
          </label>
          <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="Filter by category">
            <option value="all">All categories</option>
            {categories.map((category) => <option value={category} key={category}>{category}</option>)}
          </select>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status">
            <option value="active">Active only</option><option value="inactive">Inactive only</option><option value="all">All statuses</option>
          </select>
          <span className="templateResultCount">{visibleTemplates.length} of {templates.length}</span>
        </div>
      )}
      {error && <p className="caseWorkError">{error}</p>}
      {adding && (
        <form
          className="stackedForm"
          onSubmit={async (event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const ok = await send({
              action: "create",
              category: data.get("category"),
              title: data.get("title"),
              guidance: data.get("guidance"),
            });
            if (ok) setAdding(false);
          }}
        >
          <label>
            Category *<input name="category" required placeholder="e.g. Identity" />
          </label>
          <label>
            Title *<input name="title" required placeholder="e.g. Passport bio page" />
          </label>
          <label className="wide">
            Guidance
            <input name="guidance" placeholder="What the client should actually send" />
          </label>
          <button className="primaryButton" disabled={busy}>
            {busy ? "Saving…" : "Add to checklist"}
          </button>
        </form>
      )}
      {templates.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="No checklist items yet"
          copy={
            canManage
              ? "Add the documents your team asks clients for most often."
              : "Your managers have not set up the document checklist yet."
          }
          action={canManage ? "Add item" : undefined}
          onAction={canManage ? () => setAdding(true) : undefined}
        />
      ) : visibleTemplates.length === 0 ? (
        <EmptyState icon={Search} title="No matching document requests" copy="Clear a filter or search with a broader phrase." />
      ) : (
        <>
        <div className="listSelectionTools">
          <SelectAllControl checked={checklistSelection.allSelected} onChange={checklistSelection.toggleAll} />
        </div>
        <BulkActionBar count={checklistSelection.selected.length} onClear={checklistSelection.clear}>
          {canManage && <>
            <button className="ghostButton" disabled={busy} onClick={() => void bulkSetActive(true)}>Activate selected</button>
            <button className="ghostButton" disabled={busy} onClick={() => void bulkSetActive(false)}>Deactivate selected</button>
          </>}
          <button className="ghostButton" onClick={() => downloadCsv("document-checklist-selected.csv", checklistSelection.selected.map((item) => ({ category: item.category, title: item.title, guidance: item.guidance, status: item.active ? "Active" : "Inactive" })))}><Download size={14} /> Export</button>
        </BulkActionBar>
        {[...byCategory.entries()].map(([category, items]) => (
          <div key={category}>
            <h3 className="documentClientGroupHead">{category}</h3>
            {items.map((item) =>
              editingKey === item.key ? (
                <form
                  className="stackedForm"
                  key={item.key}
                  onSubmit={async (event) => {
                    event.preventDefault();
                    const data = new FormData(event.currentTarget);
                    const ok = await send({
                      action: "update",
                      templateId: item.key,
                      category: data.get("category"),
                      title: data.get("title"),
                      guidance: data.get("guidance"),
                    });
                    if (ok) setEditingKey("");
                  }}
                >
                  <label>
                    Category *
                    <input name="category" required defaultValue={item.category} />
                  </label>
                  <label>
                    Title *<input name="title" required defaultValue={item.title} />
                  </label>
                  <label className="wide">
                    Guidance
                    <input name="guidance" defaultValue={item.guidance} />
                  </label>
                  <button className="primaryButton" disabled={busy}>
                    {busy ? "Saving…" : "Save"}
                  </button>
                  <button
                    type="button"
                    className="ghostButton"
                    onClick={() => setEditingKey("")}
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <div className="functionalRow bulkEnabled" key={item.key}>
                  <RowSelection checked={checklistSelection.selectedIds.has(item.key)} onChange={() => checklistSelection.toggle(item.key)} label={`Select ${item.title}`} />
                  <div className="docIcon">
                    <FileCheck2 size={17} />
                  </div>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.guidance || "No guidance added"}</span>
                  </div>
                  <Status value={item.active ? "Active" : "Inactive"} />
                  {canManage && (
                    <>
                      <button
                        className="ghostButton"
                        onClick={() => setEditingKey(item.key)}
                      >
                        Edit
                      </button>
                      <button
                        className="ghostButton"
                        disabled={busy}
                        onClick={() =>
                          void send({
                            action: "update",
                            templateId: item.key,
                            active: !item.active,
                          })
                        }
                      >
                        {item.active ? "Deactivate" : "Activate"}
                      </button>
                    </>
                  )}
                </div>
              ),
            )}
          </div>
        ))}
        </>
      )}
    </article>
  );
}

const EMAIL_TEMPLATE_LABELS: Record<string, string> = {
  document_request: "Document requested",
  invoice_request: "Invoice raised",
  portal_welcome: "Portal access sent",
};

function EmailTemplatesPanel({
  templates,
  canManage,
  reload,
}: {
  templates: EmailTemplateRecord[];
  canManage: boolean;
  reload: () => Promise<void>;
}) {
  const [editingId, setEditingId] = useState("");
  const [previewId, setPreviewId] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (templateId: string, subject: string, body: string) => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/crm/email-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update", templateId, subject, body }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(result.error || "That could not be saved.");
        return false;
      }
      await reload();
      return true;
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="panel listPanel checklistTemplatesPanel">
      <div className="panelHead">
        <div>
          <span className="kicker">Client notices</span>
          <h2>Email templates</h2>
        </div>
      </div>
      <p className="coverageIntro">
        What the CRM sends a client on its own: a document request, an
        invoice, and the message that goes out when a staff member sends
        portal access. <code>{"{{tokens}}"}</code> are filled in automatically
        when each email is sent.
      </p>
      {error && <p className="caseWorkError">{error}</p>}
      {templates.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="Email templates are not set up yet"
          copy="These are seeded automatically for every organisation. Reload if you don't see them."
        />
      ) : (
        templates.map((item) =>
          editingId === item.id ? (
            <form
              className="stackedForm"
              key={item.id}
              onSubmit={async (event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                const ok = await save(
                  item.id,
                  String(data.get("subject") || ""),
                  String(data.get("body") || ""),
                );
                if (ok) setEditingId("");
              }}
            >
              <label className="wide">
                Subject *
                <input name="subject" required defaultValue={item.subject} />
              </label>
              <label className="wide">
                Body *
                <textarea name="body" required rows={6} defaultValue={item.body} />
              </label>
              <button className="primaryButton" disabled={busy}>
                {busy ? "Saving…" : "Save"}
              </button>
              <button
                type="button"
                className="ghostButton"
                onClick={() => setEditingId("")}
              >
                Cancel
              </button>
            </form>
          ) : (
            <div className="emailTemplateCard" key={item.id}>
              <div className="emailTemplateCardHead">
                <div className="docIcon"><Mail size={17} /></div>
                <div><strong>{EMAIL_TEMPLATE_LABELS[item.kind] || item.kind}</strong><span>{item.subject}</span></div>
                <button className="ghostButton" onClick={() => setPreviewId(previewId === item.id ? "" : item.id)}>
                  <Eye size={15} />{previewId === item.id ? "Close preview" : "Preview"}
                </button>
                {canManage && <button className="primaryButton" onClick={() => setEditingId(item.id)}><Pencil size={15} />Edit wording</button>}
              </div>
              {previewId === item.id && (
                <div className="emailTemplatePreview">
                  <div><b>Subject</b><p>{item.subject}</p></div>
                  <div><b>Message</b><p>{item.body}</p></div>
                  <div className="templateTokens"><b>Automatic fields</b>
                    {[...new Set(`${item.subject} ${item.body}`.match(/{{[^}]+}}/g) || [])].map((token) => <code key={token}>{token}</code>)}
                  </div>
                </div>
              )}
            </div>
          ),
        )
      )}
    </article>
  );
}

const REQUIRED_CONSENTS: { type: string; label: string; detail: string }[] = [
  {
    type: "privacy_policy",
    label: "Privacy policy",
    detail: "How Maximus collects, stores and uses your personal information.",
  },
  {
    type: "data_processing",
    label: "Data processing consent",
    detail:
      "Sharing what your case needs with institutions, visa authorities and other parties involved in it.",
  },
];

function PortalView({
  cases,
  journeyHistory,
  declarations,
  invoices,
  documents,
}: {
  cases: CaseRecord[];
  journeyHistory: JourneyMilestone[];
  declarations: ClientDeclaration[];
  invoices: InvoiceRecord[];
  documents: DocumentRecord[];
}) {
  const [editingContact, setEditingContact] = useState(false);
  const [contactError, setContactError] = useState("");
  const [savingContact, setSavingContact] = useState(false);
  const [consentError, setConsentError] = useState("");
  const [savingConsent, setSavingConsent] = useState("");

  const c = cases[0];
  if (!c)
    return (
      <article className="panel clientEmpty">
        <div>
          <GraduationCap size={28} />
        </div>
        <h2>No client account is linked yet</h2>
        <p>
          This restricted portal will display only the student/client record
          linked to the signed-in account. No demonstration data has been
          added.
        </p>
        <button
          className="ghostButton"
          onClick={() =>
            alert(
              "Please contact your Maximus case officer to link your account.",
            )
          }
        >
          Contact Maximus
        </button>
      </article>
    );

  const milestones = journeyHistory
    .filter((row) => row.caseId === c.dbId)
    .slice()
    .reverse();
  const ownDeclarations = declarations.filter((row) => row.clientId === c.clientId);
  const acknowledge = async (type: string) => {
    setSavingConsent(type);
    setConsentError("");
    try {
      const response = await fetch("/api/crm/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "acknowledge_consent",
          declarationType: type,
          response: true,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "That could not be recorded.");
      window.location.reload();
    } catch (reason) {
      setConsentError(reason instanceof Error ? reason.message : "That could not be recorded.");
    } finally {
      setSavingConsent("");
    }
  };

  return (
    <section className="clientPortal">
      <div className="clientPortalMain">
      <article className="panel listPanel clientNextSteps" id="student-actions">
        <div className="panelHead">
          <div>
            <span className="kicker">To do</span>
            <h2>Your next steps</h2>
          </div>
        </div>
        <div className="clientNextStepsGrid">
          <div>
            <h3>Documents</h3>
            <p>{documents.filter(d => d.clientVisible !== false && /request|reject/i.test(d.status)).length} document requests awaiting upload.</p>
            {/* A full load: the portal reads ?portal= only when the page starts. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a className="primaryButton" href="/?portal=documents">View requests and upload documents</a>
          </div>
          <div>
            <h3>Amounts due</h3>
            {[...new Set(invoices.map(i=>i.currency))].map(currency=><p key={currency}><strong>{currency} {invoices.filter(i=>i.currency===currency).reduce((sum,i)=>sum+i.balance,0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</strong> outstanding</p>)}
            {!invoices.length&&<p>No invoices have been raised.</p>}
            <p>Open Invoices for the details. Contact your case team for payment instructions.</p>
          </div>
        </div>
      </article>
      <article className="panel clientJourney">
        <div className="panelHead">
          <div>
            <span className="kicker">Your journey</span>
            <h2>{c.target || c.type}</h2>
          </div>
          <Status value={c.status} />
        </div>
        <div className="clientNext">
          <div className="nextIcon">
            <Check size={20} />
          </div>
          <div>
            <span>Current stage</span>
            <strong>{c.stage}</strong>
            <small>{c.due ? `Due ${c.due}` : "No deadline set"}</small>
          </div>
          <button
            className="heroPrimary"
            onClick={() =>
              document.getElementById("student-agreements")?.scrollIntoView({behavior:"smooth"})
            }
          >
            Review agreements
          </button>
        </div>
        {milestones.length > 0 && (
          <div className="journeyTimeline">
            <span className="kicker">How you got here</span>
            {milestones.map((m, index) => (
              <div className="journeyStep" key={`${m.at}-${index}`}>
                <div className="journeyDot" />
                <div>
                  <strong>{m.toStage}</strong>
                  <small>
                    {m.fromStage ? `from ${m.fromStage} · ` : ""}
                    {orgDateTime(m.at)}
                  </small>
                </div>
              </div>
            ))}
          </div>
        )}
      </article>
      <AgreementsPanel student/>
      </div>
      <aside className="clientPortalRail">
      <h3 className="railHeading">Your account</h3>
      <article className="panel clientWelcome">
        <div className="clientAvatar">
          {c.name
            .split(" ")
            .map((x) => x[0])
            .slice(0, 2)
            .join("")}
        </div>
        <div>
          <span>Private client portal</span>
          <h2>{c.name}</h2>
          <p>
            Your {humanise(c.type).toLowerCase()} journey is at {c.stage}. Your case officer is {c.owner || "being assigned"}{c.branch ? ` at the ${c.branch} office` : ""}.
          </p>
        </div>
      </article>
      <h3 className="railHeading">Your details</h3>
      <article className="panel listPanel">
        <div className="panelHead">
          <div>
            <span className="kicker">My details</span>
            <h2>Contact information</h2>
          </div>
          <button className="ghostButton" onClick={() => setEditingContact(!editingContact)}>
            {editingContact ? "Close" : "Edit"}
          </button>
        </div>
        {editingContact ? (
          <form
            className="stackedForm"
            onSubmit={async (event) => {
              event.preventDefault();
              setSavingContact(true);
              setContactError("");
              const data = new FormData(event.currentTarget);
              try {
                const response = await fetch("/api/crm/workspace", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "update_own_contact",
                    email: data.get("email"),
                    mobile: data.get("mobile"),
                    preferredName: data.get("preferredName"),
                  }),
                });
                const result = await response.json();
                if (!response.ok) throw new Error(result.error || "Your details could not be updated.");
                window.location.reload();
              } catch (reason) {
                setContactError(
                  reason instanceof Error ? reason.message : "Your details could not be updated.",
                );
              } finally {
                setSavingContact(false);
              }
            }}
          >
            <label>
              Email
              <input name="email" type="email" defaultValue={c.email} />
            </label>
            <label>
              Mobile
              <input name="mobile" type="tel" defaultValue={c.phone} />
            </label>
            <label>
              Preferred name
              <input name="preferredName" placeholder="What should we call you?" />
            </label>
            {contactError && <p className="caseWorkError">{contactError}</p>}
            <button className="primaryButton" type="submit" disabled={savingContact}>
              {savingContact ? "Saving…" : "Save changes"}
            </button>
          </form>
        ) : (
          <div className="functionalRow">
            <div>
              <strong>{c.email || "No email on file"}</strong>
              <span>{c.phone || "No mobile on file"}</span>
            </div>
          </div>
        )}
      </article>

      <h3 className="railHeading">Consent</h3>
      <article className="panel listPanel">
        <div className="panelHead">
          <div>
            <span className="kicker">Consent</span>
            <h2>Privacy and data acknowledgements</h2>
          </div>
        </div>
        {consentError && <p className="caseWorkError">{consentError}</p>}
        {REQUIRED_CONSENTS.map((item) => {
          const given = ownDeclarations.find(
            (row) => row.type === item.type && row.response === true,
          );
          return (
            <div className="consentRow" key={item.type}>
              <div>
                <strong>{item.label}</strong>
                <span>{item.detail}</span>
              </div>
              {given ? (
                <Status value="Acknowledged" />
              ) : (
                <button
                  className="ghostButton"
                  disabled={savingConsent === item.type}
                  onClick={() => void acknowledge(item.type)}
                >
                  {savingConsent === item.type ? "Saving…" : "I acknowledge"}
                </button>
              )}
            </div>
          );
        })}
      </article>
      </aside>
    </section>
  );
}

/** The case team and what is still wanted from the client, beside every portal screen. */
function ClientTeamRail({ client, documents, invoices, openModal }: { client: CaseRecord; documents: DocumentRecord[]; invoices: InvoiceRecord[]; openModal: (x: ModalType) => void }) {
  const requested = documents.filter((d) => d.clientVisible !== false && /request|reject/i.test(d.status)).length;
  const outstanding = invoices.reduce((sum, i) => sum + i.balance, 0);
  const currency = invoices[0]?.currency || "AUD";
  return (
    <aside className="clientPortalRail">
      <h3 className="railHeading">Your case team</h3>
      <article className="panel listPanel clientTeamCard">
        <div className="clientTeamFacts">
          <div><span>Case officer</span><strong>{client.owner || "Your Maximus case team"}</strong></div>
          <div><span>Office</span><strong>{client.branch || "Maximus"}</strong></div>
          <div><span>Service</span><strong>{humanise(client.type)}</strong></div>
          <div><span>Stage</span><strong>{client.stage}</strong></div>
        </div>
        <div className="clientTeamActions">
          <button className="primaryButton" onClick={() => openModal("message")}><Mail size={15} /> Send a message</button>
          <button className="ghostButton" onClick={() => openModal("appointment")}><CalendarDays size={15} /> Request an appointment</button>
        </div>
      </article>
      <h3 className="railHeading">Still wanted from you</h3>
      <article className="panel listPanel">
        <div className="clientTeamFacts">
          <div><span>Documents to upload</span><strong className="num">{requested}</strong></div>
          <div><span>Amount outstanding</span><strong className="num">{currency} {outstanding.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></div>
        </div>
        <p className="coverageIntro">{requested > 0 ? "Upload what has been asked for from the Documents page; your case officer is told as soon as it arrives." : "Nothing is waiting on you right now. We will message you when the next step needs something."}</p>
      </article>
    </aside>
  );
}

function ClientModuleView(props: {
  module: ModuleKey;
  client: CaseRecord | undefined;
  appointments: AppointmentRecord[];
  documents: DocumentRecord[];
  storageConnected: boolean;
  messages: MessageRecord[];
  invoices: InvoiceRecord[];
  openModal: (x: ModalType) => void;
}) {
  const body = <ClientModuleBody {...props} />;
  if (!props.client) return body;
  return (
    <section className="clientModule">
      <div className="clientModuleMain">{body}</div>
      <ClientTeamRail client={props.client} documents={props.documents} invoices={props.invoices} openModal={props.openModal} />
    </section>
  );
}

function ClientModuleBody({
  module,
  client,
  appointments,
  documents,
  storageConnected,
  messages,
  invoices,
  openModal,
}: {
  module: ModuleKey;
  client: CaseRecord | undefined;
  appointments: AppointmentRecord[];
  documents: DocumentRecord[];
  storageConnected: boolean;
  messages: MessageRecord[];
  invoices: InvoiceRecord[];
  openModal: (x: ModalType) => void;
}) {
  const [uploading, setUploading] = useState("");
  const [portalError, setPortalError] = useState("");
  const [confirming, setConfirming] = useState("");
  const [confirmedIds, setConfirmedIds] = useState<Set<string>>(new Set());
  const [appointmentQuery, setAppointmentQuery] = useState("");
  const [documentQuery, setDocumentQuery] = useState("");
  const [messageQuery, setMessageQuery] = useState("");
  const [invoiceQuery, setInvoiceQuery] = useState("");
  const ownAppointments = appointments
    .filter((x) => Boolean(client) && x.client === client?.name)
    .filter((x) => matchesSearch(appointmentQuery, [x.title, x.date, x.time, x.type]));
  const ownDocuments = documents.filter(
    (x) => Boolean(client) && x.client === client?.name && x.clientVisible !== false && x.status !== "archived",
  ).filter((x) => matchesSearch(documentQuery, [x.title, x.folder, x.fileName, x.status]));
  const ownMessages = messages
    .filter((x) => Boolean(client) && x.caseId === client?.id)
    .filter((x) => matchesSearch(messageQuery, [x.subject, x.body, x.status, messageWhen(x)]));
  const ownInvoices = invoices.filter(
    (x) => Boolean(client) && x.client === client?.name && CLIENT_INVOICE_TYPES.includes(x.type),
  ).filter((x) => matchesSearch(invoiceQuery, [x.invoiceNumber, x.type, x.status, x.due, x.amount]));
  const appointmentSelection = useBulkSelection(ownAppointments);
  const documentSelection = useBulkSelection(ownDocuments);
  const messageSelection = useBulkSelection(ownMessages);
  const invoiceSelection = useBulkSelection(ownInvoices);
  // Acknowledging a document or invoice request reached them -- recorded on
  // the case history and told to the case owner. It never changes the
  // record's own state, so the confirmation is tracked locally rather than
  // read back from a field that does not exist on it.
  const confirmReceipt = async (kind: "confirm_document" | "confirm_invoice", id: string) => {
    setConfirming(id);
    setPortalError("");
    try {
      const response = await fetch("/api/crm/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: kind, id }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(result.error || "That could not be confirmed.");
      setConfirmedIds((current) => new Set(current).add(id));
    } catch (reason) {
      setPortalError(
        reason instanceof Error ? reason.message : "That could not be confirmed.",
      );
    } finally {
      setConfirming("");
    }
  };
  const confirmSelectedReceipts = async (
    kind: "confirm_document" | "confirm_invoice",
    ids: string[],
    clear: () => void,
  ) => {
    for (const id of ids.filter((itemId) => !confirmedIds.has(itemId))) {
      await confirmReceipt(kind, id);
    }
    clear();
  };
  // A client supplies a document that was asked of them. The API and the
  // database both limit this to their own requested documents.
  const uploadOwn = async (documentId: string, chosen: File) => {
    setUploading(documentId);
    setPortalError("");
    try {
      const body = new FormData();
      body.append("documentId", documentId);
      body.append("file", chosen);
      const response = await fetch("/api/crm/documents", {
        method: "POST",
        body,
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "The file was not sent.");
      window.location.reload();
    } catch (reason) {
      setPortalError(
        reason instanceof Error ? reason.message : "The file was not sent.",
      );
    } finally {
      setUploading("");
    }
  };

  if (!client)
    return (
      <article className="panel clientEmpty">
        <LockKeyhole size={28} />
        <h2>Your file is not connected to this login yet</h2>
        <p>
          Your Maximus case team needs to connect your file to this account
          before your journey, documents, appointments and invoices appear here.
          Contact your case officer and they can do it in a moment.
        </p>
      </article>
    );
  if (module === "forms") return <CaseFormsPanel student />;
  if (module === "documents") {
    const own = ownDocuments;
    return (
      <article className="panel listPanel">
        <div className="panelHead">
          <div>
            <span className="kicker">My files</span>
            <h2>Documents Maximus has asked for</h2>
          </div>
        </div>
        <ListFilterBar query={documentQuery} onQuery={setDocumentQuery} placeholder="Search my documents" resultCount={own.length} />
        {own.length ? (
          <>
          <div className="listSelectionTools">
            <SelectAllControl checked={documentSelection.allSelected} onChange={documentSelection.toggleAll} label="Select all my documents" />
          </div>
          <BulkActionBar count={documentSelection.selected.length} onClear={documentSelection.clear}>
            <button className="ghostButton" onClick={() => downloadCsv("my-documents-selected.csv", documentSelection.selected as unknown as Record<string, unknown>[])}>
              <Download size={14} /> Export selected
            </button>
            {documentSelection.selected.some((item) => Boolean(item.fileName)) && (
              <button className="ghostButton" onClick={() => downloadDocumentFiles(documentSelection.selected.filter((item) => Boolean(item.fileName)).map((item) => item.id))}>
                <Download size={14} /> Download files
              </button>
            )}
            <button className="ghostButton" disabled={Boolean(confirming)} onClick={() => void confirmSelectedReceipts("confirm_document", documentSelection.selected.map((item) => item.id), documentSelection.clear)}>
              <Check size={14} /> Confirm received
            </button>
          </BulkActionBar>
          {own.map((d) => (
            <div className="functionalRow bulkEnabled" key={d.id}>
              <RowSelection checked={documentSelection.selectedIds.has(d.id)} onChange={() => documentSelection.toggle(d.id)} label={`Select ${d.title}`} />
              <FileText size={18} />
              <div>
                <strong>{d.title}</strong>
                <span>
                  {d.folder || "Client uploads"} · {d.fileName}
                </span>
                {d.note ? <small>{d.note}</small> : null}
                {d.due ? <small>Requested by {d.due}</small> : null}
              </div>
              <Status value={d.status} />
              {confirmedIds.has(d.id) ? (
                <span className="portalConfirmed">
                  <Check size={14} /> Confirmed
                </span>
              ) : (
                <button
                  type="button"
                  className="ghostButton"
                  disabled={confirming === d.id}
                  onClick={() => void confirmReceipt("confirm_document", d.id)}
                >
                  {confirming === d.id ? "Confirming…" : "Confirm received"}
                </button>
              )}
              {storageConnected && /request|reject/i.test(d.status) ? (
                <label className="ghostButton fileButton">
                  <Cloud size={14} />
                  {uploading === d.id ? "Sending…" : "Upload"}
                  <input
                    type="file"
                    disabled={uploading === d.id}
                    onChange={(event) => {
                      const chosen = event.target.files?.[0];
                      event.target.value = "";
                      if (chosen) void uploadOwn(d.id, chosen);
                    }}
                  />
                </label>
              ) : null}
            </div>
          ))}
          </>
        ) : (
          <EmptyState
            icon={FolderOpen}
            title="Nothing has been asked for yet"
            copy="When your case officer requests a document it appears here with what is needed and when. You upload it from this page and we confirm once it is checked."
          />
        )}
        {portalError && <p className="caseWorkError">{portalError}</p>}
      </article>
    );
  }
  if (module === "calendar") {
    const own = ownAppointments;
    return (
      <article className="panel listPanel">
        <div className="panelHead">
          <div>
            <span className="kicker">My appointments</span>
            <h2>Consultations and reviews</h2>
          </div>
          {/* While nothing is booked the empty state carries the one action, so the screen offers it once. */}
          {own.length > 0 && (
            <button
              className="primaryButton"
              onClick={() => openModal("appointment")}
            >
              <Plus size={16} />
              Request appointment
            </button>
          )}
        </div>
        <ListFilterBar query={appointmentQuery} onQuery={setAppointmentQuery} placeholder="Search my appointments" resultCount={own.length} />
        {own.length ? (
          <>
          <div className="listSelectionTools">
            <SelectAllControl checked={appointmentSelection.allSelected} onChange={appointmentSelection.toggleAll} label="Select all my appointments" />
          </div>
          <BulkActionBar count={appointmentSelection.selected.length} onClear={appointmentSelection.clear}>
            <button className="ghostButton" onClick={() => downloadCalendarFile("maximus-appointments.ics", appointmentSelection.selected)}>
              <CalendarDays size={14} /> Add to calendar
            </button>
            <button className="ghostButton" onClick={() => downloadCsv("my-appointments-selected.csv", appointmentSelection.selected as unknown as Record<string, unknown>[])}>
              <Download size={14} /> Export selected
            </button>
          </BulkActionBar>
          {own.map((a) => (
            <div className="functionalRow bulkEnabled" key={a.id}>
              <RowSelection checked={appointmentSelection.selectedIds.has(a.id)} onChange={() => appointmentSelection.toggle(a.id)} label={`Select ${a.title}`} />
              <CalendarDays size={18} />
              <div>
                <strong>{a.title}</strong>
                <span>
                  {a.date} · {a.time}
                </span>
              </div>
              <Status value={a.type} />
            </div>
          ))}
          </>
        ) : (
          <EmptyState
            icon={CalendarDays}
            title="No appointments are booked"
            copy="Request a consultation or a review and your case team will confirm a time. Confirmed appointments appear here and can be added to your own calendar."
            action="Request appointment"
            onAction={() => openModal("appointment")}
          />
        )}
      </article>
    );
  }
  if (module === "communications") {
    const own = ownMessages;
    return (
      <article className="panel listPanel">
        <div className="panelHead">
          <div>
            <span className="kicker">My messages</span>
            <h2>Contact your case team</h2>
          </div>
          {own.length > 0 && (
            <button
              className="primaryButton"
              onClick={() => openModal("message")}
            >
              <Mail size={16} />
              New message
            </button>
          )}
        </div>
        <ListFilterBar query={messageQuery} onQuery={setMessageQuery} placeholder="Search my messages" resultCount={own.length} />
        {own.length ? (
          <>
          <div className="listSelectionTools">
            <SelectAllControl checked={messageSelection.allSelected} onChange={messageSelection.toggleAll} label="Select all my messages" />
          </div>
          <BulkActionBar count={messageSelection.selected.length} onClear={messageSelection.clear}>
            <button className="ghostButton" onClick={() => downloadCsv("my-messages-selected.csv", messageSelection.selected as unknown as Record<string, unknown>[])}>
              <Download size={14} /> Export selected
            </button>
            <button className="ghostButton" onClick={() => void navigator.clipboard.writeText(messageSelection.selected.map((item) => `${item.subject}\n${item.body || ""}`).join("\n\n---\n\n"))}>
              <Copy size={14} /> Copy messages
            </button>
          </BulkActionBar>
          {own.map((m) => (
            <div className="functionalRow bulkEnabled" key={m.id}>
              <RowSelection checked={messageSelection.selectedIds.has(m.id)} onChange={() => messageSelection.toggle(m.id)} label={`Select ${m.subject}`} />
              <Mail size={18} />
              <div>
                <strong>{m.subject}</strong>
                <span>{messageWhen(m)}</span>
              </div>
              <Status value={m.status} />
            </div>
          ))}
          </>
        ) : (
          <EmptyState
            icon={Mail}
            title="No messages yet"
            copy="Messages between you and your case team are kept here against your case, so nothing is lost in an inbox. Send one whenever you have a question."
            action="New message"
            onAction={() => openModal("message")}
          />
        )}
      </article>
    );
  }
  // Only what this client has been billed. A commission claim raised against a
  // partner or an institution is never a client's business and never appears
  // here, whatever else the finance module holds.
  const own = ownInvoices;
  const billed = own.reduce((sum, i) => sum + i.amount, 0);
  const paid = own.reduce((sum, i) => sum + i.paid, 0);
  const outstanding = own.reduce((sum, i) => sum + i.balance, 0);
  const money = (value: number) =>
    `$${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  return (
    <>
      <div className="miniStats">
        <article>
          <span>Invoiced</span>
          <strong>{money(billed)}</strong>
          <small>
            {own.length} invoice{own.length === 1 ? "" : "s"}
          </small>
        </article>
        <article>
          <span>Paid</span>
          <strong>{money(paid)}</strong>
          <small>Thank you</small>
        </article>
        <article>
          <span>Outstanding</span>
          <strong>{money(outstanding)}</strong>
          <small>
            {outstanding > 0 ? "Balance still to pay" : "Nothing outstanding"}
          </small>
        </article>
      </div>
      <article className="panel listPanel">
        <div className="panelHead">
          <div>
            <span className="kicker">My account</span>
            <h2>Invoices and receipts</h2>
          </div>
          <LockKeyhole size={18} />
        </div>
        <ListFilterBar query={invoiceQuery} onQuery={setInvoiceQuery} placeholder="Search my invoices" resultCount={own.length} />
        {own.length ? (
          <>
          <div className="listSelectionTools">
            <SelectAllControl checked={invoiceSelection.allSelected} onChange={invoiceSelection.toggleAll} label="Select all my invoices" />
          </div>
          <BulkActionBar count={invoiceSelection.selected.length} onClear={invoiceSelection.clear}>
            <button className="ghostButton" onClick={() => downloadCsv("my-invoices-selected.csv", invoiceSelection.selected as unknown as Record<string, unknown>[])}>
              <Download size={14} /> Export selected
            </button>
            {invoiceSelection.selected.some((item) => Boolean(item.pdfDocumentId)) && (
              <button className="ghostButton" onClick={() => downloadDocumentFiles(invoiceSelection.selected.flatMap((item) => item.pdfDocumentId ? [item.pdfDocumentId] : []))}>
                <FileText size={14} /> Download invoice PDFs
              </button>
            )}
            <button className="ghostButton" disabled={Boolean(confirming)} onClick={() => void confirmSelectedReceipts("confirm_invoice", invoiceSelection.selected.map((item) => item.id), invoiceSelection.clear)}>
              <Check size={14} /> Confirm received
            </button>
          </BulkActionBar>
          {own.map((i) => (
            <div className="functionalRow bulkEnabled" key={i.id}>
              <RowSelection checked={invoiceSelection.selectedIds.has(i.id)} onChange={() => invoiceSelection.toggle(i.id)} label={`Select invoice ${i.invoiceNumber || i.id}`} />
              <CircleDollarSign size={18} />
              <div>
                <strong>{i.invoiceNumber || money(i.amount)}</strong>
                <span>
                  {i.currency} {i.amount.toLocaleString()} · {i.issued ? `Issued ${i.issued} · ` : ""}Due{" "}
                  {i.due || "not set"} · Paid {money(i.paid)} · Balance{" "}
                  {money(i.balance)}
                </span>
              </div>
              <Status value={i.status} />
              {i.pdfDocumentId ? (
                <a className="ghostButton" href={`/api/crm/documents?documentId=${i.pdfDocumentId}`}>
                  <FileText size={14} /> View invoice
                </a>
              ) : null}
              {confirmedIds.has(i.id) ? (
                <span className="portalConfirmed">
                  <Check size={14} /> Confirmed
                </span>
              ) : (
                <button
                  type="button"
                  className="ghostButton"
                  disabled={confirming === i.id}
                  onClick={() => void confirmReceipt("confirm_invoice", i.id)}
                >
                  {confirming === i.id ? "Confirming…" : "Confirm received"}
                </button>
              )}
            </div>
          ))}
          </>
        ) : (
          <p className="restrictedEmpty">
            You have not been invoiced for anything yet.
          </p>
        )}
        {portalError && <p className="caseWorkError">{portalError}</p>}
      </article>
    </>
  );
}
type AgencyReport = {
  pipeline: {
    total: number;
    open: number;
    byStage: Record<string, number>;
    byStream: Record<string, number>;
    byMatter: Record<string, number>;
    byHealth: Record<string, number>;
  };
  conversion: {
    enquiries: number;
    converted: number;
    conversionRate: number;
    applicationsSubmitted: number;
    offers: number;
    offerRate: number;
    coes: number;
    coeRate: number;
    deferred: number;
    deferralRate: number;
  };
  leads: {
    total: number;
    averageScore: number;
    missedFollowUps: number;
    byStatus: Record<string, number>;
    bySource: Record<string, number>;
    lostReasons: Record<string, number>;
  };
  campaignPerformance: {
    id: string; name: string; channel: string; status: string;
    recipients: number; sent: number; failed: number; deliveryRate: number; createdAt: string;
  }[];
  visas: {
    matters: number;
    lodged: number;
    granted: number;
    refused: number;
    grantRate: number;
    awaitingDecision: number;
  };
  deadlines: {
    informationRequests: {
      caseId: string;
      caseNumber?: string | null;
      dueAt: string;
      daysRemaining: number | null;
    }[];
    informationOverdue: number;
    visaExpiry: { in30: number; in60: number; in90: number; expired: number };
    applicationDeadlines: number;
    overdueTasks: number;
    documentsOutstanding: number;
    casesPastDue: number;
  };
  workload: {
    staffId: string;
    name: string;
    branch: string;
    openCases: number;
    needingAttention: number;
    openTasks: number;
    overdueTasks: number;
  }[];
  branches: {
    branchId: string;
    name: string;
    cases: number;
    open: number;
    completed: number;
  }[];
  finance: {
    invoiced: number | null;
    collected: number | null;
    outstanding: number | null;
    byCurrency: { currency: string; invoiced: number; collected: number; outstanding: number }[];
    overdueInvoices: number;
    byState: Record<string, number>;
  };
  generatedAt: string;
};

/**
 * Every figure here is something a person acts on, so each is shown as a number
 * to read rather than a shape to interpret. Urgency is always carried by a word
 * as well as a colour.
 */
function Attention({
  label,
  count,
  detail,
  level,
}: {
  label: string;
  count: number;
  detail: string;
  level: "critical" | "serious" | "warning" | "calm";
}) {
  const settled = count === 0;
  const shown = settled ? "calm" : level;
  return (
    <div className={`attentionRow level-${shown}`}>
      {shown === "calm" ? <Check size={16} /> : <AlertTriangle size={16} />}
      <div>
        <b>{label}</b>
        <small>{settled ? "Nothing outstanding" : detail}</small>
      </div>
      <strong>{count}</strong>
    </div>
  );
}

type CourseFinderCourse = {
  id: string;
  institution_name: string;
  country: string;
  institution_city: string | null;
  institution_website: string | null;
  institution_id: string;
  name: string;
  level: string | null;
  field_of_study: string | null;
  duration_months: number | null;
  tuition_fee: number | null;
  currency: string;
  intake_months: string | null;
  notes: string | null;
  active: boolean;
  campus: string | null;
  website: string | null;
  application_fee: number | null;
  expected_commission: string | null;
  ielts_overall: number | null;
  ielts_band: string | null;
  toefl_overall: number | null;
  toefl_band: string | null;
  pte_overall: number | null;
  pte_band: string | null;
  duolingo_score: number | null;
  gpa_score: string | null;
  application_deadline: string | null;
  entry_requirements: string | null;
  scholarship: string | null;
  source_key: string | null;
  external_code?: string | null;
  source_url?: string | null;
  institution_source_url?: string | null;
  catalogue_verified_at?: string | null;
  source_updated_at: string | null;
  legacy_data: Record<string, string | null> | null;
};
type CourseFacet = { value: string; amount: number };
type CourseInstitution = { id: string; name: string; country: string; city: string | null };
type CourseCatalogueHealth = {
  course_count: number;
  institution_count: number;
  country_count: number;
  stale_count: number;
  missing_fee_count: number;
  missing_website_count: number;
  last_verified_at: string | null;
};
type CourseSourceStatus = {
  country_code: string;
  country_name: string;
  source_name: string;
  source_url: string;
  coverage: string;
  sync_mode: string;
  status: string;
  last_success_at: string | null;
};

function cleanCatalogueText(value: string | null | undefined, fallback = "Not supplied") {
  if (!value?.trim()) return fallback;
  // The legacy MySQL export contains UTF-8 bytes that were previously read as
  // Windows-1252. Unicode escapes keep these repairs stable through every
  // compiler and deployment environment.
  return value
    .replace(/\u00e2\u20ac\u2122/g, "’").replace(/\u00e2\u20ac\u02dc/g, "‘")
    .replace(/\u00e2\u20ac\u0153/g, "“").replace(/\u00e2\u20ac\ufffd/g, "”")
    .replace(/\u00e2\u20ac\u201c/g, "–").replace(/\u00e2\u20ac\u201d/g, "—")
    .replace(/\u00e2\u20ac\u00a6/g, "…").replace(/\u00e2\u201a\u00ac/g, "€")
    .replace(/\u00c2\u00b7/g, "·")
    .replace(/\u00c3\u00a9/g, "é").replace(/\u00c3\u00a8/g, "è").replace(/\u00c3\u00aa/g, "ê").replace(/\u00c3\u00ab/g, "ë")
    .replace(/\u00c3\u00a1/g, "á").replace(/\u00c3\u00a0/g, "à").replace(/\u00c3\u00a2/g, "â").replace(/\u00c3\u00a4/g, "ä")
    .replace(/\u00c3\u00ad/g, "í").replace(/\u00c3\u00ac/g, "ì").replace(/\u00c3\u00ae/g, "î").replace(/\u00c3\u00af/g, "ï")
    .replace(/\u00c3\u00b3/g, "ó").replace(/\u00c3\u00b2/g, "ò").replace(/\u00c3\u00b4/g, "ô").replace(/\u00c3\u00b6/g, "ö")
    .replace(/\u00c3\u00ba/g, "ú").replace(/\u00c3\u00b9/g, "ù").replace(/\u00c3\u00bb/g, "û").replace(/\u00c3\u00bc/g, "ü")
    .replace(/\u00c3\u00b1/g, "ñ").replace(/\u00c3\u00a7/g, "ç").replace(/\u00c2/g, "")
    .replace(/\s+/g, " ").trim();
}

function catalogueLevelLabel(value: string | null | undefined) {
  const clean = cleanCatalogueText(value, "Unclassified");
  return /^\d+(?:\.\d+)?$/.test(clean) ? "Other / Unclassified" : clean;
}

/**
 * Institutions and the courses they offer -- reference data for advising a
 * client, not tied to any one case. "Course or visa target" on a case has
 * always been free text; this is the canonical list it was never backed by.
 */
function CourseFinderView({ canManage }: { canManage: boolean }) {
  const [catalogueNow] = useState(() => Date.now());
  const [universityId, setUniversityId] = useState("");
  const institutionsLoaded = useRef(false);
  const [courses, setCourses] = useState<CourseFinderCourse[]>([]);
  const [countries, setCountries] = useState<CourseFacet[]>([]);
  const [levels, setLevels] = useState<CourseFacet[]>([]);
  const [fields, setFields] = useState<CourseFacet[]>([]);
  const [institutions, setInstitutions] = useState<CourseInstitution[]>([]);
  const [health, setHealth] = useState<CourseCatalogueHealth | null>(null);
  const [sources, setSources] = useState<CourseSourceStatus[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("");
  const [level, setLevel] = useState("");
  const [field, setField] = useState("");
  const [intake, setIntake] = useState("");
  const [maxFee, setMaxFee] = useState("");
  const [maxDuration, setMaxDuration] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [institution, setInstitution] = useState("");
  const [institutionQuery, setInstitutionQuery] = useState("");
  const [institutionOpen, setInstitutionOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(null);
  const pageSize = 50;
  const availableInstitutions = useMemo(() => {
    const needle = institutionQuery.trim().toLocaleLowerCase();
    return institutions
      .filter((item) => !country || item.country === country)
      .filter((item) => !needle || [item.name, item.city, item.country].some((part) =>
        cleanCatalogueText(part, "").toLocaleLowerCase().includes(needle),
      ))
      .slice(0, 12);
  }, [institutions, country, institutionQuery]);
  const selectedInstitution = institutions.find((item) => item.id === institution);
  // A destination change can leave the picked institution in a country no
  // longer selected. Cleared during render on the pattern React recommends
  // for adjusting state from a prop, rather than in an effect.
  const [institutionCountryCheckpoint, setInstitutionCountryCheckpoint] = useState(country);
  if (country !== institutionCountryCheckpoint) {
    setInstitutionCountryCheckpoint(country);
    if (selectedInstitution && country && selectedInstitution.country !== country) {
      setInstitution("");
      setInstitutionQuery("");
    }
  }

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
      if (query.trim()) params.set("q", query.trim());
      if (country) params.set("country", country);
      if (level) params.set("level", level);
      if (field) params.set("field", field);
      if (intake.trim()) params.set("intake", intake.trim());
      if (maxFee) params.set("maxFee", maxFee);
      if (maxDuration) params.set("maxDuration", maxDuration);
      if (verifiedOnly) params.set("verified", "true");
      if (institution) params.set("institution", institution);
      if (institutionsLoaded.current) params.set("institutions", "0");
      const response = await fetch(`/api/crm/course-finder?${params}`, { cache: "no-store", signal });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Course Finder could not be loaded.");
      setCourses(result.courses || []);
      setCountries(result.countries || []);
      setLevels(result.levels || []);
      setFields(result.fields || []);
      // The institution list comes with the first load only; later searches
      // ask for it to be left out and keep the one already here.
      if (result.institutions) { setInstitutions(result.institutions); institutionsLoaded.current = true; }
      setHealth(result.health || null);
      setSources(result.sources || []);
      setTotal(Number(result.total) || 0);
      setError("");
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === "AbortError") return;
      setError(
        reason instanceof Error ? reason.message : "Course Finder could not be loaded.",
      );
    } finally {
      setLoaded(true);
    }
  }, [query, country, level, field, intake, maxFee, maxDuration, verifiedOnly, institution, page]);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void load(controller.signal), 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [load]);

  // A university's name opens that university: its details and its courses
  // by sector, with the forms to change them for those who maintain the
  // catalogue. Coming back re-reads the results, which may have changed.
  if (universityId)
    return <CourseMasters institutionId={universityId} canManage={canManage} onClose={() => { setUniversityId(""); institutionsLoaded.current = false; void load(); }} />;
  if (!loaded)
    return (
      <article className="panel listPanel" aria-busy="true">
        <p className="reportProgress">Loading Course Finder…</p>
      </article>
    );
  if (error && courses.length === 0)
    return (
      <article className="panel listPanel">
        <p className="caseWorkError">{error}</p>
      </article>
    );

  return (
    <article className="panel listPanel courseFinderPanel">
      <div className="panelHead">
        <div>
          <span className="kicker">Global course catalogue</span>
          <h2>Find the right study option</h2>
          <p className="courseFinderIntro">Compare institutions, entry requirements, intakes and fees without leaving the client conversation.</p>
        </div>
        <span className="catalogueCount">{total.toLocaleString()} courses</span>
      </div>
      {health && (
        <div className="catalogueHealthStrip">
          <span><b>{health.country_count.toLocaleString()}</b> countries</span>
          <span><b>{health.institution_count.toLocaleString()}</b> institutions</span>
          <span><b>{health.course_count.toLocaleString()}</b> active courses</span>
          <span className={health.stale_count ? "catalogueNeedsReview" : "catalogueCurrent"}>
            <RefreshCw size={14} /> {health.stale_count ? `${health.stale_count.toLocaleString()} need source review` : "Sources current"}
          </span>
        </div>
      )}
      {canManage && sources.length > 0 ? (
        <details className="catalogueSourceCoverage">
          <summary>Official source coverage by destination</summary>
          <div className="sourceCoverageGrid">
            {sources.map((source) => (
              <div key={`${source.country_code}-${source.source_name}`}>
                <strong>{source.country_name}</strong>
                <span>{humanise(source.coverage)} · {humanise(source.sync_mode)}</span>
                <Status value={source.status} />
                <a href={source.source_url} target="_blank" rel="noreferrer">{source.source_name}</a>
              </div>
            ))}
          </div>
        </details>
      ) : null}
      <div className="courseFinderFilters courseFinderFilterGrid">
        <label className="searchField courseFinderMainSearch">Course, institution, campus or course code<input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder="Search Bachelor of Nursing, Monash, CRICOS code…" /></label>
        <label>Destination<select value={country} onChange={(e) => { setCountry(e.target.value); setPage(1); }}><option value="">All countries</option>{countries.map((item) => <option value={item.value} key={item.value}>{item.value} ({item.amount.toLocaleString()})</option>)}</select></label>
        <label>Study level<select value={level} onChange={(e) => { setLevel(e.target.value); setPage(1); }}><option value="">All levels</option>{levels.map((item) => <option value={item.value} key={item.value}>{catalogueLevelLabel(item.value)} ({item.amount.toLocaleString()})</option>)}</select></label>
        <label>Field of study<select value={field} onChange={(e) => { setField(e.target.value); setPage(1); }}><option value="">All fields</option>{fields.map((item) => <option value={item.value} key={item.value}>{cleanCatalogueText(item.value)} ({item.amount.toLocaleString()})</option>)}</select></label>
        <div className="institutionPicker">
          <label htmlFor="course-institution-search">Institution</label>
          <div className="institutionPickerControl">
            <Search size={16} aria-hidden="true" />
            <input
              id="course-institution-search"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={institutionOpen}
              aria-controls="course-institution-options"
              value={institutionOpen ? institutionQuery : selectedInstitution ? cleanCatalogueText(selectedInstitution.name) : institutionQuery}
              onFocus={() => { setInstitutionOpen(true); if (selectedInstitution) setInstitutionQuery(""); }}
              onChange={(event) => { setInstitutionQuery(event.target.value); setInstitution(""); setInstitutionOpen(true); setPage(1); }}
              placeholder="Search institution…"
            />
            {(institution || institutionQuery) && <button type="button" aria-label="Clear institution" onClick={() => { setInstitution(""); setInstitutionQuery(""); setInstitutionOpen(false); setPage(1); }}><X size={15} /></button>}
          </div>
          {institutionOpen && <div className="institutionOptions" id="course-institution-options" role="listbox">
            <button type="button" role="option" aria-selected={!institution} onClick={() => { setInstitution(""); setInstitutionQuery(""); setInstitutionOpen(false); setPage(1); }}>
              <span>All institutions</span><small>{country ? `Across ${cleanCatalogueText(country)}` : "Across all destinations"}</small>
            </button>
            {availableInstitutions.map((item) => <button type="button" role="option" aria-selected={item.id === institution} key={item.id} onClick={() => { setInstitution(item.id); setInstitutionQuery(""); setInstitutionOpen(false); setPage(1); }}>
              <span>{cleanCatalogueText(item.name)}</span><small>{[cleanCatalogueText(item.country, ""), cleanCatalogueText(item.city, "")].filter(Boolean).join(" · ")}</small>
            </button>)}
            {availableInstitutions.length === 0 && <p>No institutions match this search.</p>}
          </div>}
        </div>
        <label>Intake<input value={intake} onChange={(event) => { setIntake(event.target.value); setPage(1); }} placeholder="February, July, 2027…" /></label>
        <label>Maximum annual tuition<input type="number" min="0" step="1000" value={maxFee} onChange={(event) => { setMaxFee(event.target.value); setPage(1); }} placeholder="e.g. 40000" /></label>
        <label>Maximum duration<select value={maxDuration} onChange={(event) => { setMaxDuration(event.target.value); setPage(1); }}><option value="">Any duration</option><option value="12">Up to 1 year</option><option value="24">Up to 2 years</option><option value="36">Up to 3 years</option><option value="48">Up to 4 years</option></select></label>
        <label className="verifiedCourseFilter"><input type="checkbox" checked={verifiedOnly} onChange={(event) => { setVerifiedOnly(event.target.checked); setPage(1); }} /> Source checked in the last 6 months</label>
        {(query || country || level || field || institution || intake || maxFee || maxDuration || verifiedOnly) && (
          <button type="button" className="ghostButton clearCourseFilters" onClick={() => { setQuery(""); setCountry(""); setLevel(""); setField(""); setInstitution(""); setInstitutionQuery(""); setIntake(""); setMaxFee(""); setMaxDuration(""); setVerifiedOnly(false); setPage(1); }}>Clear all filters</button>
        )}
      </div>
      {error && <p className="caseWorkError">{error}</p>}
      {courses.length === 0 ? (
        <EmptyState icon={School} title="No matching courses" copy="Try removing a filter or using a broader course name." />
      ) : (
        <div className="courseCardGrid">
          {courses.map((course) => {
            const verifiedAt = course.catalogue_verified_at || course.source_updated_at;
            const current = verifiedAt ? catalogueNow - new Date(verifiedAt).valueOf() < 180 * 86400000 : false;
            return (
              <article className={`courseResultCard ${expanded === course.id ? "open" : ""}`} key={course.id}>
                <header>
                  <div className="courseInstitutionMark"><School size={19} /></div>
                  <div>
                    <span>{cleanCatalogueText(course.country)} · {cleanCatalogueText(course.campus || course.institution_city, "Campus to confirm")}</span>
                    <button type="button" className="courseInstitutionLink" title="See this university and its courses by sector" onClick={() => setUniversityId(course.institution_id)}>{cleanCatalogueText(course.institution_name)}</button>
                  </div>
                  <span className={current ? "sourceCurrentBadge" : "sourceReviewBadge"}>{current ? "Source checked" : "Verify with provider"}</span>
                </header>
                <div className="courseCardBody">
                  <div className="courseCardTitle">
                    <span>{catalogueLevelLabel(course.level)}</span>
                    <h3>{cleanCatalogueText(course.name)}</h3>
                    <p>{cleanCatalogueText(course.field_of_study, "Field of study not classified")}{course.external_code ? ` · ${course.external_code}` : ""}</p>
                  </div>
                  <div className="courseQuickFacts">
                    <div><Clock3 size={16} /><span>Duration<b>{course.duration_months ? `${course.duration_months} months` : "Confirm"}</b></span></div>
                    <div><CalendarDays size={16} /><span>Intakes<b>{cleanCatalogueText(course.intake_months, "Confirm")}</b></span></div>
                    <div><CircleDollarSign size={16} /><span>Tuition<b>{course.tuition_fee ? `${cleanCatalogueText(course.currency, "")} ${Number(course.tuition_fee).toLocaleString()}` : "On request"}</b></span></div>
                    <div><GraduationCap size={16} /><span>English<b>{course.ielts_overall ? `IELTS ${course.ielts_overall}` : course.pte_overall ? `PTE ${course.pte_overall}` : "See requirements"}</b></span></div>
                  </div>
                  {(course.scholarship || course.application_deadline) && <div className="courseHighlights">{course.scholarship && <span><Sparkles size={14} /> {cleanCatalogueText(course.scholarship)}</span>}{course.application_deadline && <span><Clock3 size={14} /> Apply by {cleanCatalogueText(course.application_deadline)}</span>}</div>}
                </div>
                <footer>
                  {(course.website || course.institution_website || course.source_url || course.institution_source_url) && <a className="ghostButton" href={course.website || course.institution_website || course.source_url || course.institution_source_url || "#"} target="_blank" rel="noreferrer">Official course page <ArrowRight size={14} /></a>}
                  <button className="primaryButton courseDetailsButton" onClick={() => setExpanded(expanded === course.id ? null : course.id)}>{expanded === course.id ? "Close details" : "Compare full details"}</button>
                </footer>
                {expanded === course.id && <CourseFinderDetails course={course} canManage={canManage} />}
              </article>
            );
          })}
        </div>
      )}
      {total > pageSize && <div className="cataloguePager"><button className="ghostButton" disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button><span>Page {page} of {Math.ceil(total / pageSize)}</span><button className="ghostButton" disabled={page * pageSize >= total} onClick={() => setPage((value) => value + 1)}>Next</button></div>}
      {canManage && <p className="catalogueAdminNote">Catalogue maintenance is restricted to administrators; staff can safely search and advise.</p>}
    </article>
  );
}

function CourseFinderDetails({ course, canManage }: { course: CourseFinderCourse; canManage: boolean }) {
  const money = (value: number | null, applicationFee = false) =>
    value === null || value <= 0
      ? "Not supplied"
      : applicationFee && course.tuition_fee && value > course.tuition_fee
        ? "Verify with provider"
        : `${course.currency} ${Number(value).toLocaleString()}`;
  const english = (score: number | null, band: string | null) =>
    [score && score > 0 ? score : null, band].filter((value) => value !== null && value !== "").join(" · ") || "Not supplied";
  return <div className="legacyCourseDetails">
    <section><h4>Course information</h4><dl><div><dt>Country</dt><dd>{cleanCatalogueText(course.country)}</dd></div><div><dt>Institution</dt><dd>{cleanCatalogueText(course.institution_name)}</dd></div><div><dt>Campus</dt><dd>{cleanCatalogueText(course.campus)}</dd></div><div><dt>Course level</dt><dd>{catalogueLevelLabel(course.level)}</dd></div><div><dt>Field of study</dt><dd>{cleanCatalogueText(course.field_of_study)}</dd></div><div><dt>Duration</dt><dd>{course.duration_months ? `${course.duration_months} months` : "Not supplied"}</dd></div><div><dt>Intake</dt><dd>{cleanCatalogueText(course.intake_months)}</dd></div><div><dt>Application deadline</dt><dd>{cleanCatalogueText(course.application_deadline)}</dd></div></dl></section>
    <section><h4>Fees and commercial information</h4><dl><div><dt>Tuition fee</dt><dd>{money(course.tuition_fee)}</dd></div><div><dt>Application fee</dt><dd>{money(course.application_fee, true)}</dd></div><div><dt>Currency</dt><dd>{cleanCatalogueText(course.currency)}</dd></div><div><dt>Expected commission</dt><dd>{cleanCatalogueText(course.expected_commission)}</dd></div><div><dt>Scholarship</dt><dd>{cleanCatalogueText(course.scholarship)}</dd></div></dl></section>
    <section><h4>English and academic requirements</h4><dl><div><dt>IELTS score / bands</dt><dd>{english(course.ielts_overall, course.ielts_band)}</dd></div><div><dt>TOEFL score / bands</dt><dd>{english(course.toefl_overall, course.toefl_band)}</dd></div><div><dt>PTE score / bands</dt><dd>{english(course.pte_overall, course.pte_band)}</dd></div><div><dt>Duolingo score</dt><dd>{course.duolingo_score ?? "Not supplied"}</dd></div><div><dt>GPA requirement</dt><dd>{cleanCatalogueText(course.gpa_score)}</dd></div></dl>{course.entry_requirements && <div className="requirementNote"><b>Complete entry requirements</b><p>{cleanCatalogueText(course.entry_requirements)}</p></div>}</section>
    <section><h4>Links and source</h4><dl><div><dt>Catalogue status</dt><dd>{course.active ? "Active" : "Inactive"}</dd></div><div><dt>Last source update</dt><dd>{course.source_updated_at ? new Date(course.source_updated_at).toLocaleDateString() : course.legacy_data?.updated_date || "Not supplied"}</dd></div>{canManage && <><div><dt>Legacy course ID</dt><dd>{course.source_key || "Not supplied"}</dd></div><div><dt>Legacy institution ID</dt><dd>{course.legacy_data?.legacy_university_id || "Not supplied"}</dd></div><div><dt>Created by / date</dt><dd>{[course.legacy_data?.created_by, course.legacy_data?.created_date].filter(Boolean).join(" · ") || "Not supplied"}</dd></div><div><dt>Updated by / date</dt><dd>{[course.legacy_data?.updated_by, course.legacy_data?.updated_date].filter(Boolean).join(" · ") || "Not supplied"}</dd></div></>}</dl>{(course.website || course.institution_website) ? <a className="primaryButton courseWebsiteLink" href={course.website || course.institution_website || "#"} target="_blank" rel="noreferrer">Open official website</a> : <p className="courseMissingValue">Official website not supplied</p>}</section>
  </div>;
}

type ReportExportSheet = { name: string; columns: SheetSpec["columns"]; rows: Record<string, unknown>[]; notes?: string[] };
type ReportExportResult = { sheets: ReportExportSheet[]; filtersApplied: [string, string][]; generatedAt: string };
const REPORT_DATASETS: [string, string, string][] = [
  ["enquiries", "Enquiries & leads", "One row per enquiry: who, where from, status, who owns it, whether it converted and how long that took."],
  ["cases", "Pipeline", "Every case in range with its stage, health, owner and dates."],
  ["applications", "Applications", "Institution applications with submission, offer and CoE dates."],
  ["visas", "Visa matters", "Lodgements, decisions, outcomes and information requests."],
  ["finance", "Finance", "Invoices with paid and outstanding amounts (management only)."],
  ["staff", "Staff performance", "Enquiries, conversions, open and overdue work per person."],
  ["patterns", "Patterns", "The same enquiries grouped by month, source, office, target, nationality, status and staff."],
];
function reportPreset(preset: string): { from: string; to: string } {
  const today = new Date();
  const iso = (date: Date) => date.toISOString().slice(0, 10);
  const startOfMonth = (date: Date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  if (preset === "this_month") return { from: iso(startOfMonth(today)), to: iso(today) };
  if (preset === "last_month") {
    const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1));
    const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 0));
    return { from: iso(start), to: iso(end) };
  }
  if (preset === "last_90") { const start = new Date(today); start.setUTCDate(start.getUTCDate() - 90); return { from: iso(start), to: iso(today) }; }
  if (preset === "this_quarter") { const q = Math.floor(today.getUTCMonth() / 3) * 3; return { from: iso(new Date(Date.UTC(today.getUTCFullYear(), q, 1))), to: iso(today) }; }
  if (preset === "financial_year") {
    // The Australian financial year runs July to June.
    const year = today.getUTCMonth() >= 6 ? today.getUTCFullYear() : today.getUTCFullYear() - 1;
    return { from: `${year}-07-01`, to: iso(today) };
  }
  if (preset === "this_year") return { from: `${today.getUTCFullYear()}-01-01`, to: iso(today) };
  return { from: "", to: "" };
}
function ReportBuilder({ serviceMode, canSeeFinance, offices, staff, sources, statuses, exportedBy }: {
  serviceMode: ServiceMode; canSeeFinance: boolean; offices: { id: string; name: string }[]; staff: { id: string; name: string }[];
  sources: string[]; statuses: string[]; exportedBy: string;
}) {
  const [preset, setPreset] = useState("last_90");
  const [range, setRange] = useState(() => reportPreset("last_90"));
  const [branchId, setBranchId] = useState("");
  const [stream, setStream] = useState<"current" | "both">("current");
  const [ownerId, setOwnerId] = useState("");
  const [stage, setStage] = useState("");
  const [source, setSource] = useState("");
  const [status, setStatus] = useState("");
  const [datasets, setDatasets] = useState<string[]>(REPORT_DATASETS.map(([key]) => key).filter((key) => key !== "finance" || canSeeFinance));
  const [result, setResult] = useState<ReportExportResult | null>(null);
  const [breakdown, setBreakdown] = useState("Lead source");
  const [busy, setBusy] = useState<"" | "preview" | "export">("");
  const [error, setError] = useState("");
  const choosePreset = (value: string) => { setPreset(value); if (value !== "custom") setRange(reportPreset(value)); };
  const params = () => {
    const query = new URLSearchParams({ export: "true", datasets: datasets.join(",") });
    if (range.from) query.set("from", range.from);
    if (range.to) query.set("to", range.to);
    if (branchId) query.set("branchId", branchId);
    if (stream === "current") query.set("stream", serviceMode === "direct_visa" ? "direct_visa" : "study_abroad");
    if (ownerId) query.set("ownerId", ownerId);
    if (stage) query.set("stage", stage);
    if (source) query.set("source", source);
    if (status) query.set("status", status);
    return query;
  };
  const load = async (): Promise<ReportExportResult | null> => {
    const response = await fetch(`/api/crm/reports?${params()}`, { cache: "no-store" });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "The report could not be built.");
    return body as ReportExportResult;
  };
  const preview = async () => {
    setBusy("preview"); setError("");
    try { setResult(await load()); } catch (reason) { setError(reason instanceof Error ? reason.message : "The report could not be built."); } finally { setBusy(""); }
  };
  const exportExcel = async () => {
    setBusy("export"); setError("");
    try {
      const built = await load();
      if (!built) return;
      setResult(built);
      const blob = await buildWorkbook(built.sheets, { title: "Maximus CRM report", exportedBy, filters: built.filtersApplied, generatedAt: new Date() });
      saveDownload(blob, workbookFileName(`maximus-report-${serviceMode === "direct_visa" ? "direct-visa" : "study-abroad"}`));
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The report could not be exported."); } finally { setBusy(""); }
  };
  const patterns = (result?.sheets.find((sheet) => sheet.name === "Patterns")?.rows ?? []) as { breakdown: string; value: string; enquiries: number; converted: number; conversionRate: number; lost: number; averageScore: number; averageDaysToConvert: number | null }[];
  const breakdowns = Array.from(new Set(patterns.map((row) => row.breakdown)));
  const shown = patterns.filter((row) => row.breakdown === (breakdowns.includes(breakdown) ? breakdown : breakdowns[0]));
  const staffRows = (result?.sheets.find((sheet) => sheet.name === "Staff performance")?.rows ?? []) as Record<string, unknown>[];
  const leadsSheet = result?.sheets.find((sheet) => sheet.name === "Enquiries & leads");
  const leadsTotal = leadsSheet?.rows.length ?? 0;
  const leadsConverted = leadsSheet?.rows.filter((row) => row.converted === "Yes").length ?? 0;
  return (
    <article className="panel listPanel reportBuilder">
      <div className="panelHead">
        <div>
          <span className="kicker">Report builder</span>
          <h2>Analyse and export by date range</h2>
          <p className="reportBuilderIntro">Pick the period and filters, preview the leads and patterns, then export the matching records to Excel with the filters recorded on the first sheet.</p>
        </div>
        <div className="titleActions">
          <button className="ghostButton" disabled={busy !== ""} onClick={() => void preview()}><BarChart3 size={15} /> {busy === "preview" ? "Building…" : "Preview analysis"}</button>
          <button className="primaryButton" disabled={busy !== "" || !datasets.length} onClick={() => void exportExcel()}><Download size={15} /> {busy === "export" ? "Preparing Excel…" : "Export to Excel"}</button>
        </div>
      </div>
      <div className="reportBuilderGrid">
        <label>Period<select value={preset} onChange={(event) => choosePreset(event.target.value)}>
          <option value="this_month">This month</option><option value="last_month">Last month</option><option value="last_90">Last 90 days</option>
          <option value="this_quarter">This quarter</option><option value="financial_year">This financial year (Jul–Jun)</option><option value="this_year">This calendar year</option>
          <option value="all">All time</option><option value="custom">Custom dates</option></select></label>
        <label>From<input type="date" value={range.from} max={range.to || undefined} onChange={(event) => { setPreset("custom"); setRange({ ...range, from: event.target.value }); }} /></label>
        <label>To<input type="date" value={range.to} min={range.from || undefined} onChange={(event) => { setPreset("custom"); setRange({ ...range, to: event.target.value }); }} /></label>
        <label>Office<select value={branchId} onChange={(event) => setBranchId(event.target.value)}><option value="">All offices</option>{offices.map((office) => <option key={office.id} value={office.id}>{office.name}</option>)}</select></label>
        <label>Service stream<select value={stream} onChange={(event) => setStream(event.target.value as "current" | "both")}><option value="current">{serviceMode === "direct_visa" ? "Direct Visa" : "Study Abroad"} (this workspace)</option><option value="both">Both streams</option></select></label>
      </div>
      <details className="reportBuilderMore">
        <summary>More filters</summary>
        <div className="reportBuilderGrid">
        <label>Assigned staff<select value={ownerId} onChange={(event) => setOwnerId(event.target.value)}><option value="">Everyone</option>{staff.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
        <label>Stage<select value={stage} onChange={(event) => setStage(event.target.value)}><option value="">Any stage</option><option value="enquiry">Enquiry</option><option value="student">{serviceMode === "direct_visa" ? "Client" : "Student"}</option><option value="application">Application</option><option value="visa">Visa</option><option value="deferred">Deferred</option><option value="completed">Completed</option></select></label>
        <label>Lead source<ComboBox value={source} onChange={setSource} options={sources} placeholder="Any source" ariaLabel="Lead source" /></label>
        <label>Lead status<ComboBox value={status} onChange={setStatus} options={statuses} placeholder="Any status" ariaLabel="Lead status" /></label>
        </div>
      </details>
      <div className="datasetChips" role="group" aria-label="Sheets to export">
        {REPORT_DATASETS.filter(([key]) => key !== "finance" || canSeeFinance).map(([key, label, detail]) => (
          <label key={key} title={detail}><input type="checkbox" checked={datasets.includes(key)} onChange={(event) => setDatasets(event.target.checked ? [...datasets, key] : datasets.filter((d) => d !== key))} /> {label}</label>
        ))}
      </div>
      {error ? <p className="formError" role="alert">{error}</p> : null}
      {result ? (
        <div className="reportPreview">
          <div className="miniStats">
            <article><span>Enquiries in range</span><strong>{leadsTotal}</strong><small>{result.filtersApplied.length ? result.filtersApplied.map(([label, value]) => `${label}: ${value}`).join(" · ") : "No filters"}</small></article>
            <article><span>Converted</span><strong>{leadsTotal ? Math.round((leadsConverted / leadsTotal) * 1000) / 10 : 0}%</strong><small>{leadsConverted} moved past enquiry</small></article>
            {result.sheets.filter((sheet) => !["Enquiries & leads", "Patterns"].includes(sheet.name)).map((sheet) => (
              <article key={sheet.name}><span>{sheet.name}</span><strong>{sheet.rows.length}</strong><small>rows in the export</small></article>
            ))}
          </div>
          {patterns.length ? (
            <>
              <div className="panelHead reportPreviewHead">
                <div><span className="kicker">Patterns</span><h3>Where enquiries come from and what converts</h3></div>
                <label className="reportBreakdownPick">Group by<select value={breakdowns.includes(breakdown) ? breakdown : breakdowns[0]} onChange={(event) => setBreakdown(event.target.value)}>{breakdowns.map((value) => <option key={value}>{value}</option>)}</select></label>
              </div>
              <div className="recordTableWrap"><table className="recordTable"><thead><tr><th>{breakdowns.includes(breakdown) ? breakdown : breakdowns[0]}</th><th className="num">Enquiries</th><th className="num">Converted</th><th className="num">Conversion</th><th className="num">Lost</th><th className="num">Avg lead score</th><th className="num">Avg days to convert</th></tr></thead>
                <tbody>{shown.map((row) => <tr key={row.value}><td>{row.value}</td><td className="num">{row.enquiries}</td><td className="num">{row.converted}</td><td className="num">{row.conversionRate}%</td><td className="num">{row.lost}</td><td className="num">{row.averageScore}</td><td className="num">{row.averageDaysToConvert ?? "—"}</td></tr>)}</tbody></table></div>
            </>
          ) : null}
          {staffRows.length ? (
            <>
              <div className="panelHead reportPreviewHead"><div><span className="kicker">Staff performance</span><h3>Who is carrying the work</h3></div></div>
              <div className="recordTableWrap"><table className="recordTable"><thead><tr><th>Staff</th><th>Office</th><th className="num">Enquiries</th><th className="num">Converted</th><th className="num">Conversion</th><th className="num">Open cases</th><th className="num">Open tasks</th><th className="num">Overdue tasks</th><th className="num">Notes</th></tr></thead>
                <tbody>{staffRows.map((row) => <tr key={String(row.staff)}><td>{String(row.staff)}</td><td>{String(row.office)}</td><td className="num">{String(row.enquiries)}</td><td className="num">{String(row.converted)}</td><td className="num">{String(row.conversionRate)}%</td><td className="num">{String(row.openCases)}</td><td className="num">{String(row.tasksOpen)}</td><td className="num">{String(row.tasksOverdue)}</td><td className="num">{String(row.notes)}</td></tr>)}</tbody></table></div>
            </>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

function ReportsView({
  exportedBy,
  canSeeFinance,
  serviceMode,
}: {
  exportedBy: string;
  canSeeFinance: boolean;
  serviceMode: ServiceMode;
}) {
  const [reloadVersion, setReloadVersion] = useState(0);
  const [report, setReport] = useState<AgencyReport | null>(null);
  const [error, setError] = useState("");
  const stream = serviceMode === "direct_visa" ? "direct_visa" : "study_abroad";
  // Switching workspace must not show the other workspace's figures while the
  // new report loads. Cleared during render on the pattern React recommends
  // for adjusting state from a prop, rather than in the effect below.
  const [reportFor, setReportFor] = useState(stream);
  if (stream !== reportFor) {
    setReportFor(stream);
    setReport(null);
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(`/api/crm/reports?stream=${stream}`, {
          cache: "no-store",
        });
        const result = await response.json();
        if (cancelled) return;
        if (!response.ok)
          throw new Error(result.error || "The report could not be built.");
        setReport(result.report as AgencyReport);
        setError("");
      } catch (reason) {
        if (!cancelled)
          setError(
            reason instanceof Error
              ? reason.message
              : "The report could not be built.",
          );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [stream, reloadVersion]);

  if (error)
    return (
      <article className="panel listPanel">
        <p className="caseWorkError" role="alert">{error}</p>
        <button className="ghostButton" onClick={() => { setError(""); setReport(null); setReloadVersion(value => value + 1); }}>Retry report</button>
      </article>
    );
  if (!report)
    return (
      <>
        <div className="miniStats" aria-hidden="true">
          {[0, 1, 2, 3].map((slot) => (
            <article key={slot} className="skeletonStat">
              <span className="skeletonBar short" />
              <span className="skeletonBar tall" />
              <span className="skeletonBar" />
            </article>
          ))}
        </div>
        <article className="panel listPanel" aria-busy="true">
          <div className="panelHead">
            <div>
              <span className="kicker">Needs attention</span>
              <h2>Building the report</h2>
            </div>
          </div>
          <p className="reportProgress">
            Reading the pipeline, applications, visa matters, deadlines and
            invoices across every case you can see. This takes a moment on a
            large workspace.
          </p>
          {[0, 1, 2, 3, 4].map((slot) => (
            <div className="skeletonRow" key={slot}>
              <span className="skeletonBar" />
              <span className="skeletonBar short" />
            </div>
          ))}
        </article>
      </>
    );

  const {
    pipeline,
    conversion,
    leads,
    campaignPerformance,
    visas,
    deadlines,
    workload,
    branches,
    finance,
  } = report;
  const money = (value: number) =>
    `$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

  const exportAttention = () => {
    const rows = [
      { item: "Requests for further information overdue", count: deadlines.informationOverdue, detail: "A s56 request left unanswered can end the application" },
      { item: "Visas already expired", count: deadlines.visaExpiry.expired, detail: "Open cases whose recorded visa expiry has passed" },
      { item: "Visas expiring within 30 days", count: deadlines.visaExpiry.in30, detail: "Lodge or arrange a bridging visa" },
      { item: "Visas expiring in 31 to 60 days", count: deadlines.visaExpiry.in60, detail: "" },
      { item: "Visas expiring in 61 to 90 days", count: deadlines.visaExpiry.in90, detail: "" },
      { item: "Cases past their next action date", count: deadlines.casesPastDue, detail: "The follow-up date has gone by" },
      { item: "Overdue tasks", count: deadlines.overdueTasks, detail: "Assigned work past its due date" },
      { item: "Documents still outstanding", count: deadlines.documentsOutstanding, detail: "Requested from clients and not yet provided" },
      { item: "Application deadlines within 30 days", count: deadlines.applicationDeadlines, detail: "Institution closing dates approaching" },
    ];
    void downloadWorkbook("What falls due next", [
      { name: "Needs attention", columns: [{ key: "item", header: "Item" }, { key: "count", header: "Count", type: "number" }, { key: "detail", header: "Why it matters" }], rows },
      { name: "Information requests", columns: [{ key: "caseNumber", header: "Case number" }, { key: "dueAt", header: "Due", type: "date" }, { key: "daysRemaining", header: "Days remaining", type: "number" }], rows: deadlines.informationRequests.map((entry) => ({ caseNumber: entry.caseNumber ?? entry.caseId, dueAt: entry.dueAt, daysRemaining: entry.daysRemaining })) },
      { name: "Staff workload", columns: [{ key: "name", header: "Staff" }, { key: "branch", header: "Office" }, { key: "openCases", header: "Open cases", type: "number" }, { key: "needingAttention", header: "Needing attention", type: "number" }, { key: "openTasks", header: "Open tasks", type: "number" }, { key: "overdueTasks", header: "Overdue tasks", type: "number" }], rows: workload as unknown as Record<string, unknown>[] },
      { name: "Offices", columns: [{ key: "name", header: "Office" }, { key: "cases", header: "Cases", type: "number" }, { key: "open", header: "Open", type: "number" }, { key: "completed", header: "Completed", type: "number" }], rows: branches as unknown as Record<string, unknown>[] },
    ], [["Service stream", serviceMode === "direct_visa" ? "Direct Visa" : "Study Abroad"]]);
  };

  return (
    <>
      <ReportBuilder
        serviceMode={serviceMode}
        canSeeFinance={canSeeFinance}
        offices={branches.map((row) => ({ id: row.branchId, name: row.name }))}
        staff={workload.map((row) => ({ id: row.staffId, name: row.name }))}
        sources={Object.keys(leads.bySource).filter((key) => key !== "unset")}
        statuses={Object.keys(leads.byStatus).filter((key) => key !== "unset")}
        exportedBy={exportedBy}
      />
      <div className="miniStats">
        <article>
          <span>Open cases</span>
          <strong>{pipeline.open}</strong>
          <small>{pipeline.total} on file</small>
        </article>
        <article>
          <span>Enquiry conversion</span>
          <strong>{conversion.conversionRate}%</strong>
          <small>
            {conversion.converted} of {conversion.enquiries} moved past enquiry
          </small>
        </article>
        <article>
          <span>Visa grant rate</span>
          <strong>{visas.grantRate}%</strong>
          <small>
            {visas.granted} granted · {visas.refused} refused
          </small>
        </article>
        {canSeeFinance && (
          <article>
            <span>Outstanding fees</span>
            <strong>{finance.byCurrency?.length > 1 ? `${finance.byCurrency.length} currencies` : finance.byCurrency?.length ? `${finance.byCurrency[0].currency} ${(finance.outstanding ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}` : "No invoices"}</strong>
            <small>{finance.byCurrency?.length > 1 ? "See fees by currency below" : "After payments and credit notes"}</small>
          </article>
        )}
      </div>
      {/* The time-sensitive list and the tables take the main column; the summaries sit in a headed rail. */}
      <div className="reportsColumns">
        <div className="reportsMain">
        <article className="panel listPanel">
          <div className="panelHead">
            <div>
              <span className="kicker">Needs attention</span>
              <h2>What falls due next</h2>
            </div>
            <button className="ghostButton" onClick={exportAttention}>
              <Download size={15} />
              Export to Excel
            </button>
          </div>
          <Attention
            label="Requests for further information overdue"
            count={deadlines.informationOverdue}
            detail="A s56 request left unanswered can end the application"
            level="critical"
          />
          <Attention
            label="Visas already expired"
            count={deadlines.visaExpiry.expired}
            detail="Open cases whose recorded visa expiry has passed"
            level="critical"
          />
          <Attention
            label="Visas expiring within 30 days"
            count={deadlines.visaExpiry.in30}
            detail="Lodge or arrange a bridging visa"
            level="serious"
          />
          <Attention
            label="Cases past their next action date"
            count={deadlines.casesPastDue}
            detail="The follow-up date has gone by"
            level="serious"
          />
          <Attention
            label="Overdue tasks"
            count={deadlines.overdueTasks}
            detail="Assigned work past its due date"
            level="warning"
          />
          <Attention
            label="Documents still outstanding"
            count={deadlines.documentsOutstanding}
            detail="Requested from clients and not yet provided"
            level="warning"
          />
          <Attention
            label="Application deadlines within 30 days"
            count={deadlines.applicationDeadlines}
            detail="Institution closing dates approaching"
            level="warning"
          />
          {deadlines.informationRequests.length > 0 && (
            <div className="recordTableWrap">
              <table className="recordTable">
                <thead>
                  <tr>
                    <th>Request for further information</th>
                    <th>Due</th>
                    <th className="num">Days left</th>
                  </tr>
                </thead>
                <tbody>
                  {deadlines.informationRequests.slice(0, 10).map((entry) => (
                    <tr key={entry.caseId}>
                      <td>{entry.caseNumber || `Case ${String(entry.caseId).slice(0, 8)}`}</td>
                      <td>{String(entry.dueAt).slice(0, 10)}</td>
                      <td className="num">
                        {entry.daysRemaining === null
                          ? "—"
                          : entry.daysRemaining < 0
                            ? `${Math.abs(entry.daysRemaining)} overdue`
                            : entry.daysRemaining}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
        <article className="panel listPanel">
          <div className="panelHead">
            <div>
              <span className="kicker">
                {serviceMode === "direct_visa" ? "Migration pipeline" : "Education pipeline"}
              </span>
              <h2>
                {serviceMode === "direct_visa"
                  ? "Enquiry to visa outcome"
                  : "Enquiry to confirmation of enrolment"}
              </h2>
            </div>
          </div>
          <ol className="funnel">
            {(
              serviceMode === "direct_visa"
                ? [
                    ["Enquiries", conversion.enquiries, ""],
                    [
                      "Converted to client",
                      conversion.converted,
                      `${conversion.conversionRate}% of enquiries`,
                    ],
                    ["Visa matters lodged", visas.lodged, `of ${visas.matters} matters`],
                    [
                      "Granted",
                      visas.granted,
                      `${visas.grantRate}% of lodged and decided`,
                    ],
                    ["Refused", visas.refused, ""],
                  ]
                : [
                    ["Enquiries", conversion.enquiries, ""],
                    [
                      "Converted",
                      conversion.converted,
                      `${conversion.conversionRate}% of enquiries`,
                    ],
                    ["Applications submitted", conversion.applicationsSubmitted, ""],
                    [
                      "Offers received",
                      conversion.offers,
                      `${conversion.offerRate}% of submitted`,
                    ],
                    [
                      "CoEs received",
                      conversion.coes,
                      `${conversion.coeRate}% of offers`,
                    ],
                    [
                      "Deferred to a later intake",
                      conversion.deferred,
                      `${conversion.deferralRate}% of submitted`,
                    ],
                  ]
            ).map(([label, value, note]) => (
              <li key={label}>
                <span>
                  <b>{label}</b>
                  {note ? <small>{note}</small> : null}
                </span>
                <strong>{value}</strong>
              </li>
            ))}
          </ol>
        </article>
        <article className="panel listPanel">
          <div className="panelHead">
            <div>
              <span className="kicker">Team</span>
              <h2>Workload</h2>
            </div>
          </div>
          {workload.length === 0 ? (
            <p className="caseWorkEmpty">No staff accounts to report on.</p>
          ) : (
            <div className="recordTableWrap">
              <table className="recordTable">
                <thead>
                  <tr>
                    <th>Staff</th>
                    <th>Branch</th>
                    <th className="num">Open cases</th>
                    <th className="num">Follow-ups overdue</th>
                    <th className="num">Open tasks</th>
                    <th className="num">Overdue</th>
                  </tr>
                </thead>
                <tbody>
                  {workload.map((person) => (
                    <tr key={person.staffId}>
                      <td>{person.name || "—"}</td>
                      <td>{person.branch || "—"}</td>
                      <td className="num">{person.openCases}</td>
                      <td className="num">{person.needingAttention}</td>
                      <td className="num">{person.openTasks}</td>
                      <td className="num">{person.overdueTasks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
        <article className="panel listPanel">
          <div className="panelHead">
            <div>
              <span className="kicker">Branches</span>
              <h2>Performance</h2>
            </div>
          </div>
          {branches.length === 0 ? (
            <p className="caseWorkEmpty">No branches to report on.</p>
          ) : (
            <div className="recordTableWrap">
              <table className="recordTable">
                <thead>
                  <tr>
                    <th>Branch</th>
                    <th className="num">Cases</th>
                    <th className="num">Open</th>
                    <th className="num">Completed</th>
                  </tr>
                </thead>
                <tbody>
                  {branches.map((branch) => (
                    <tr key={branch.branchId}>
                      <td>{branch.name || "—"}</td>
                      <td className="num">{branch.cases}</td>
                      <td className="num">{branch.open}</td>
                      <td className="num">{branch.completed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
        </div>
        <div className="reportsRail">
          <h3 className="railHeading">Campaigns</h3>
        <article className="panel listPanel">
          <div className="panelHead"><div><span className="kicker">Campaign performance</span><h2>Email and WhatsApp delivery</h2></div></div>
          {campaignPerformance.length === 0 ? <p className="caseWorkEmpty">No campaigns have been launched yet.</p> : <div className="recordTableWrap"><table className="recordTable"><thead><tr><th>Campaign</th><th>Channel</th><th className="num">Recipients</th><th className="num">Sent</th><th className="num">Failed</th><th className="num">Delivery</th><th>Status</th></tr></thead><tbody>{campaignPerformance.map((item) => <tr key={item.id}><td>{item.name}</td><td>{humanise(item.channel)}</td><td className="num">{item.recipients}</td><td className="num">{item.sent}</td><td className="num">{item.failed}</td><td className="num">{item.deliveryRate}%</td><td><Status value={item.status} /></td></tr>)}</tbody></table></div>}
        </article>
          <h3 className="railHeading">Leads &amp; follow-up</h3>
        <article className="panel listPanel">
          <div className="panelHead"><div><span className="kicker">Leads &amp; follow-up</span><h2>Enquiry operations</h2></div></div>
          <div className="miniStats inline">
            <article><span>Enquiries recorded</span><strong>{leads.total}</strong><small>Lead records</small></article>
            <article><span>Average lead score</span><strong>{leads.averageScore}</strong><small>Out of 100</small></article>
            <article><span>Missed follow-ups</span><strong>{leads.missedFollowUps}</strong><small>Past SLA date and not converted</small></article>
          </div>
          <div className="recordTableWrap"><table className="recordTable"><thead><tr><th>Status</th><th className="num">Count</th></tr></thead><tbody>{Object.entries(leads.byStatus).map(([label, count]) => <tr key={label}><td>{humanise(label)}</td><td className="num">{count}</td></tr>)}</tbody></table></div>
        </article>
          <h3 className="railHeading">Visa matters</h3>
        <article className="panel listPanel">
          <div className="panelHead">
            <div>
              <span className="kicker">Visa matters</span>
              <h2>Lodgement and decisions</h2>
            </div>
          </div>
          <div className="miniStats inline">
            <article>
              <span>Lodged</span>
              <strong>{visas.lodged}</strong>
              <small>of {visas.matters} matters</small>
            </article>
            <article>
              <span>Awaiting decision</span>
              <strong>{visas.awaitingDecision}</strong>
              <small>Lodged, no decision recorded</small>
            </article>
            <article>
              <span>Granted</span>
              <strong>{visas.granted}</strong>
              <small>Recorded outcome</small>
            </article>
            <article>
              <span>Refused</span>
              <strong>{visas.refused}</strong>
              <small>Recorded outcome</small>
            </article>
          </div>
        </article>
          {canSeeFinance && (
            <>
              <h3 className="railHeading">Fees</h3>
            <article className="panel listPanel">
              <div className="panelHead">
                <div>
                  <span className="kicker">Finance</span>
                  <h2>Fees</h2>
                </div>
              </div>
              {finance.byCurrency?.length ? <div className="recordTableWrap"><table className="recordTable">
                <thead><tr><th>Currency</th><th className="num">Invoiced</th><th className="num">Collected</th><th className="num">Outstanding</th></tr></thead>
                <tbody>{finance.byCurrency.map(bucket => <tr key={bucket.currency}><td>{bucket.currency}</td><td className="num">{money(bucket.invoiced)}</td><td className="num">{money(bucket.collected)}</td><td className="num">{money(bucket.outstanding)}</td></tr>)}</tbody>
              </table></div> : <p className="caseWorkEmpty">No active invoices recorded.</p>}
              <p className="caseWorkEmpty">{finance.overdueInvoices} overdue invoices. Outstanding balances include credit notes. Covers all invoices permitted for your account.</p>
            </article>
            </>
          )}
        </div>
      </div>

      <p className="reportFooter">
        Scoped to what your account may see. Built{" "}
        {orgDateTime(report.generatedAt)}.
      </p>
    </>
  );
}

type IntegrationStatus = {
  key: string;
  name: string;
  purpose: string;
  state: "connected" | "attention" | "not_configured" | "not_built";
  detail: string;
  setup: string[];
};

const integrationLabels: Record<IntegrationStatus["state"], string> = {
  connected: "Connected",
  attention: "Needs attention",
  not_configured: "Not configured",
  not_built: "Not built",
};

function GoogleWorkspaceView() {
  const [verifyingFiles, setVerifyingFiles] = useState(false);
  const [fileNotice, setFileNotice] = useState("");
  const verifyLegacyFiles = async () => {
    setVerifyingFiles(true);
    let count = 0;
    try {
      for (;;) {
        setFileNotice(`Verifying stored legacy files: ${count} checked…`);
        const response = await fetch("/api/crm/import/verify-files", { method: "POST" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "File verification failed.");
        if (result.done) { setFileNotice(`All legacy files verified. ${count} checked in this run.`); break; }
        count += result.verified;
      }
    } catch (error) { setFileNotice(`${count} files verified. ${error instanceof Error ? error.message : "Verification stopped."}`); }
    finally { setVerifyingFiles(false); }
  };
  const [backupNotice, setBackupNotice] = useState("");
  const [backupStarting, setBackupStarting] = useState(false);
  const startBackup = async () => {
    setBackupStarting(true);
    try {
      const response = await fetch("/api/crm/integrations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "run_backup" }) });
      const result = await response.json();
      setBackupNotice(response.ok ? result.message : result.error || "Backup could not start.");
    } catch { setBackupNotice("Backup could not start. Check your connection."); }
    finally { setBackupStarting(false); }
  };
  const [integrations, setIntegrations] = useState<IntegrationStatus[] | null>(
    null,
  );
  const [error, setError] = useState("");
  const [checkedAt, setCheckedAt] = useState("");
  const [checking, setChecking] = useState(false);

  // Reads the status without touching React state, so the mount effect and the
  // button can each decide what to do with the answer.
  const read = async () => {
    const response = await fetch("/api/crm/integrations", {
      cache: "no-store",
    });
    const result = await response.json();
    if (!response.ok)
      throw new Error(result.error || "The status could not be read.");
    return result as { integrations: IntegrationStatus[]; checkedAt: string };
  };

  const check = async () => {
    setChecking(true);
    try {
      const result = await read();
      setIntegrations(result.integrations);
      setCheckedAt(String(result.checkedAt || ""));
      setError("");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "The status could not be read.",
      );
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const result = await read();
        if (cancelled) return;
        setIntegrations(result.integrations);
        setCheckedAt(String(result.checkedAt || ""));
      } catch (reason) {
        if (!cancelled)
          setError(
            reason instanceof Error
              ? reason.message
              : "The status could not be read.",
          );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const connected = (integrations ?? []).filter(
    (row) => row.state === "connected",
  ).length;
  const configurable = (integrations ?? []).filter(
    (row) => row.state !== "not_built",
  ).length;

  return (
    <section className="workspaceHub">
      <article className="panel listPanel">
        <div className="panelHead">
          <div>
            <span className="kicker">Checked, not assumed</span>
            <h2>Integration status</h2>
          </div>
          <button
            className="ghostButton"
            onClick={() => void check()}
            disabled={checking}
          >
            <RefreshCw size={15} />
            {checking ? "Checking…" : "Check again"}
          </button>
        </div>
        <button className="ghostButton" disabled={backupStarting} onClick={() => void startBackup()}>{backupStarting ? "Starting backup…" : "Run backup verification"}</button>
        <button className="ghostButton" disabled={verifyingFiles} onClick={() => void verifyLegacyFiles()}>{verifyingFiles ? "Verifying legacy files…" : "Verify imported files"}</button>
        {fileNotice && <p role="status">{fileNotice}</p>}
        {backupNotice && <p role="status">{backupNotice}</p>}
        {error && <p className="caseWorkError">{error}</p>}
        {!integrations && !error ? (
          <div className="skeletonRow">
            <span className="skeletonBar" />
            <span className="skeletonBar short" />
          </div>
        ) : null}
        {integrations && (
          <>
            <p className="coverageIntro">
              {connected} of {configurable} configurable integrations are
              working. Everything marked <b>Not built</b> is absent from this
              CRM: no amount of configuration turns it on, and nothing in the
              interface pretends otherwise.
            </p>
            {integrations.map((row) => (
              <div className="integrationRow" key={row.key}>
                <div>
                  <strong>{row.name}</strong>
                  <span>{row.purpose}</span>
                  <small>{row.detail}</small>
                  {row.setup.length > 0 && row.state !== "connected" ? (
                    <small className="integrationSetup">
                      Set {row.setup.join(", ")} in the deployment environment.
                    </small>
                  ) : null}
                </div>
                <span className={`integrationState ${row.state}`}>
                  {row.state === "connected" ? (
                    <Check size={13} />
                  ) : (
                    <AlertTriangle size={13} />
                  )}
                  {integrationLabels[row.state]}
                </span>
              </div>
            ))}
            {checkedAt ? (
              <p className="reportFooter">
                Checked {orgDateTime(checkedAt)}.
              </p>
            ) : null}
          </>
        )}
      </article>
    </section>
  );
}

/** The controls that protect the record, read from the same checks Integrations runs. */
function ComplianceControls() {
  const [rows, setRows] = useState<Array<{ key: string; name: string; purpose: string; state: string; detail: string }> | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/crm/integrations", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "The controls could not be checked.");
        const wanted = ["field_encryption", "retention", "backup_restore", "monitoring", "security_headers", "staff_logins"];
        if (!cancelled) setRows((result.integrations ?? []).filter((row: { key: string }) => wanted.includes(row.key)));
      } catch (reason) {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "The controls could not be checked.");
      }
    })();
    return () => { cancelled = true; };
  }, []);
  const labels: Record<string, string> = { connected: "In force", attention: "Needs attention", not_configured: "Not configured", not_built: "Not built" };
  return (
    <aside className="complianceRail">
      <h3 className="railHeading">Controls in force</h3>
      <article className="panel listPanel">
        <div className="panelHead">
          <div>
            <span className="kicker">Checked, not assumed</span>
            <h2>How the record is protected</h2>
          </div>
        </div>
        {error ? <p className="caseWorkError">{error}</p> : null}
        {!rows && !error ? <p className="restrictedEmpty">Checking the controls…</p> : null}
        {rows?.map((row) => (
          <div className="controlRow" key={row.key}>
            <div>
              <strong>{row.name}</strong>
              <span>{row.purpose}</span>
            </div>
            <span className={`integrationState ${row.state}`}>{labels[row.state] ?? humanise(row.state)}</span>
          </div>
        ))}
        <p className="coverageIntro">Exports, access changes and every edit to a client record are written to the audit trail, which staff cannot alter.</p>
      </article>
    </aside>
  );
}

function FeatureCoverage() {
  return (
    <article className="panel coveragePanel">
      <div className="panelHead">
        <div>
          <span className="kicker">Earlier CRM + uplift</span>
          <h2>Functional coverage and connection status</h2>
        </div>
        <Status value="No placeholder claims" />
      </div>
      <p className="coverageIntro">
        This register separates usable screens from database-ready functions and
        integrations that still require Google approval. It prevents unfinished
        connectors from being presented as working.
      </p>
      <div className="coverageTable">
        <div>
          <b>Area</b>
          <b>Included functions</b>
          <b>Status</b>
        </div>
        {featureCoverage.map(([area, features, status]) => (
          <div key={area}>
            <strong>{area}</strong>
            <span>{features}</span>
            <Status value={status} />
          </div>
        ))}
      </div>
    </article>
  );
}
function ReadinessPanel() {
  const [state, setState] = useState<{
    status?: string;
    latencyMs?: number;
    readiness?: Record<string, unknown>;
    schema?: { expected: string; found: string | null; upToDate: boolean; hint: string | null };
    error?: string;
  } | null>(null);
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/crm/health", { cache: "no-store" });
        const result = await response.json();
        if (!cancelled)
          setState(
            response.ok
              ? result
              : { error: result.error || "Readiness is unavailable." },
          );
      } catch {
        if (!cancelled) setState({ error: "Readiness is unavailable." });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  const labels: Record<string, string> = {
    active_branches: "Active branches",
    active_internal_users: "Internal users",
    workflow_templates: "Active workflows",
    retention_rules: "Retention rules",
    open_incidents: "Open incidents",
    pending_import_rows: "Import rows to resolve",
  };
  return (
    <article className="panel listPanel">
      <div className="panelHead">
        <div>
          <span className="kicker">Production readiness</span>
          <h2>Live service check</h2>
        </div>
        {state?.status && (
          <Status value={state.status === "healthy" ? "Healthy" : "Degraded"} />
        )}
      </div>
      {!state ? (
        <p className="coverageIntro">Checking the database…</p>
      ) : state.error ? (
        <p className="coverageIntro">{state.error}</p>
      ) : (
        <>
          <p className="coverageIntro">
            Database responded in {state.latencyMs ?? 0}ms.
          </p>
          {state.schema ? (
            state.schema.upToDate ? (
              <p className="coverageIntro">Database schema {state.schema.found} matches this build.</p>
            ) : (
              <p className="caseWorkError">{state.schema.hint}</p>
            )
          ) : null}
          <div className="miniStats">
            {Object.entries(labels).map(([key, label]) => (
              <article key={key}>
                <span>{label}</span>
                <strong>
                  {String(
                    (state.readiness as Record<string, unknown>)?.[key] ?? 0,
                  )}
                </strong>
                <small>
                  {key === "open_incidents" || key === "pending_import_rows"
                    ? "Lower is better"
                    : "Configured"}
                </small>
              </article>
            ))}
          </div>
        </>
      )}
    </article>
  );
}

const STAFF_LEVELS: [string, string][] = [
  ["staff", "Staff — enabled functions in their branch"],
  ["partner", "Partner — every case in their branch"],
  ["manager", "Manager — their branch's cases and finance"],
  ["branch_admin", "Branch Manager — their branch, staff and finance"],
  ["super_admin", "Super Admin — everything, every branch"],
  ["student", "Client / Student — their own file only"],
];
const levelLabel = (level: string) =>
  STAFF_LEVELS.find(([key]) => key === level)?.[1].split(" — ")[0] ??
  humanise(level);

type AdminProfile = {
  staff_details?: StaffDetails;
  function_access?: FunctionAccess | null;
  id: string;
  display_name: string;
  email: string;
  level: string;
  department: string | null;
  branch_id: string | null;
  active: boolean;
  created_at: string;
};
type AdminInvitation = {
  id: string;
  email: string;
  display_name: string | null;
  level: string | null;
  branch_id: string | null;
  status: string;
  expires_at: string;
  created_at: string;
};
type AdminBranch = {
  id: string;
  name: string;
  code: string;
  country_code: string;
  active: boolean;
};
type MasterSettings = {
  timezone: string;
  default_currency: string;
  tax_label: string;
  tax_rate: number;
  invoice_prefix: string;
  receipt_prefix: string;
  credit_note_prefix: string;
  payment_terms_days: number;
  overdue_reminders_enabled: boolean;
  appointment_duration_minutes: number;
};

type ClientSearchResult = { id: string; title: string; subtitle: string };

/** A live-search picker for one client record, used twice by MergeClientsPanel. */
function ClientPicker({
  label,
  selected,
  onSelect,
}: {
  label: string;
  selected: ClientSearchResult | null;
  onSelect: (x: ClientSearchResult | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ClientSearchResult[]>([]);
  const searchable = !selected && query.trim().length >= 2;
  useEffect(() => {
    if (!searchable) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const response = await fetch(`/api/crm/search?q=${encodeURIComponent(query)}`);
          const result = await response.json();
          if (cancelled || !response.ok) return;
          setResults(
            (result.results ?? [])
              .filter((row: { type: string }) => row.type === "client")
              .map((row: { id: string; title: string; subtitle: string }) => ({
                id: row.id,
                title: row.title,
                subtitle: row.subtitle,
              })),
          );
        } catch {
          if (!cancelled) setResults([]);
        }
      })();
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, searchable]);

  if (selected)
    return (
      <label>
        {label}
        <div className="pickedRecord">
          <span>{selected.title}</span>
          <button
            type="button"
            className="iconButton"
            aria-label={`Change ${label.toLowerCase()}`}
            onClick={() => onSelect(null)}
          >
            <X size={14} />
          </button>
        </div>
      </label>
    );
  return (
    <label>
      {label}
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search by name, email or mobile…"
      />
      {results.length > 0 && (
        <div className="searchResults">
          {results.map((row) => (
            <button
              type="button"
              key={row.id}
              onClick={() => {
                onSelect(row);
                setQuery("");
              }}
            >
              <b>{row.title}</b>
              <small>{row.subtitle}</small>
            </button>
          ))}
        </div>
      )}
    </label>
  );
}

/** Two duplicate client records that turned out to be the same person,
 * merged into one -- everything on the duplicate moves to the survivor. */
function MergeClientsPanel() {
  const [keep, setKeep] = useState<ClientSearchResult | null>(null);
  const [away, setAway] = useState<ClientSearchResult | null>(null);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const merge = async () => {
    if (!keep || !away) return;
    if (
      !confirm(
        `Merge "${away.title}" into "${keep.title}"? Everything on ${away.title}'s record -- cases, documents, invoices -- moves to ${keep.title}, and the duplicate record is then removed. This cannot be undone.`,
      )
    )
      return;
    setWorking(true);
    setError("");
    try {
      const response = await fetch("/api/crm/duplicates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "merge", keepClientId: keep.id, mergeClientId: away.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The records could not be merged.");
      setMessage(`Merged. "${away.title}" no longer exists as a separate record.`);
      setKeep(null);
      setAway(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The records could not be merged.");
    } finally {
      setWorking(false);
    }
  };

  return (
    <article className="panel listPanel">
      <div className="panelHead">
        <div>
          <span className="kicker">Data quality</span>
          <h2>Merge duplicate clients</h2>
        </div>
      </div>
      <p className="coverageIntro">
        Two records that turned out to be the same person. Everything on the
        duplicate -- cases, documents, invoices, messages -- moves onto the
        one you keep, and the duplicate is removed.
      </p>
      <div className="stackedForm">
        <ClientPicker label="Keep this record" selected={keep} onSelect={setKeep} />
        <ClientPicker label="Merge this one away" selected={away} onSelect={setAway} />
        {error && <p className="caseWorkError">{error}</p>}
        {message && <p className="coverageIntro">{message}</p>}
        <button
          type="button"
          className="primaryButton"
          disabled={!keep || !away || keep.id === away.id || working}
          onClick={() => void merge()}
        >
          {working ? "Merging…" : "Merge records"}
        </button>
      </div>
    </article>
  );
}

const LEGACY_IMPORT_TYPES = [
  ["study_records", "Original Study Abroad enquiry / student export (automatic)"],
  ["direct_visa_records", "Original Direct Visa enquiry / client export (automatic)"],
  ["clients", "Clients / students / enquiries"],
  ["cases", "Study Abroad and Direct Visa cases"],
  ["applications", "Education applications"],
  ["visa_matters", "Visa applications"],
  ["notes", "History, notes and remarks"],
  ["tasks", "Tasks and follow-ups"],
  ["appointments", "Appointments"],
  ["communications", "Email, SMS and WhatsApp history"],
  ["documents", "Document metadata"],
  ["invoices", "Client invoices"],
  ["payments", "Payments"],
  ["commission_claims", "Partner and university commission invoices"],
  ["commission_payments", "Commission payments and receipts"],
  ["dependants", "Spouses, children and dependants"],
  ["education_history", "Education history (all rows)"],
  ["employment_history", "Employment history (all rows)"],
  ["test_results", "English test history (all attempts)"],
  ["study_preferences", "Study preferences"],
  ["visa_history", "Previous visa history"],
  ["lifecycle_events", "Case status and stage history"],
  ["application_comments", "Application comments and history"],
  ["visa_comments", "Visa comments and history"],
  ["task_comments", "Task comments and history"],
  ["payment_receipts", "Client payment receipts"],
  ["finance_line_items", "Invoice and commission line items"],
  ["campaigns", "Communication campaigns"],
  ["campaign_recipients", "Campaign recipient and delivery history"],
  ["email_templates", "Email and message templates"],
  ["standard_documents", "Standard document library"],
  ["staff_history", "Staff directory and inactive staff"],
  ["login_activity", "Historical login activity"],
  ["activity_events", "Audit and activity history"],
  ["master_records", "Master lists and reference data"],
  ["file_manifest", "Attachment copy/checksum manifest"],
] as const;

function legacyHeader(value: unknown): string {
  return String(value ?? "").trim().replace(/^\uFEFF/, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

function parseLegacyCsv(text: string): Record<string, unknown>[] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"' && quoted && text[index + 1] === '"') { cell += '"'; index += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) { row.push(cell); cell = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(cell); if (row.some((value) => value.trim())) rows.push(row); row = []; cell = "";
    } else cell += char;
  }
  row.push(cell); if (row.some((value) => value.trim())) rows.push(row);
  const headers = (rows.shift() ?? []).map(legacyHeader);
  return rows.map((values) => Object.fromEntries(headers.map((header, index) => [header, values[index]?.trim() ?? ""])));
}

async function readLegacyWorkbook(file: File): Promise<Record<string, unknown>[]> {
  if (/\.csv$/i.test(file.name)) return parseLegacyCsv(await file.text());
  const ExcelJS = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  const sheet = workbook.worksheets[0];
  if (!sheet) return [];
  const cells = (row: import("exceljs").Row) => row.values as unknown[];
  const headers = cells(sheet.getRow(1)).slice(1).map(legacyHeader);
  const rows: Record<string, unknown>[] = [];
  sheet.eachRow((excelRow, rowNumber) => {
    if (rowNumber === 1) return;
    const values = cells(excelRow).slice(1);
    const record = Object.fromEntries(headers.map((header, index) => [header, values[index] instanceof Date ? (values[index] as Date).toISOString() : values[index] ?? ""]));
    if (Object.values(record).some((value) => String(value).trim())) rows.push(record);
  });
  return rows;
}

function LegacyImportPanel({ branches }: { branches: AdminBranch[] }) {
  const [entityType, setEntityType] = useState("clients");
  const [branchId, setBranchId] = useState("");
  const [sourceTimezone, setSourceTimezone] = useState("Australia/Melbourne");
  const [batchId, setBatchId] = useState("");
  const [summary, setSummary] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [working, setWorking] = useState(false);
  const validateFile = async (file: File) => {
    setWorking(true); setErrors([]); setBatchId("");
    try {
      const rows = await readLegacyWorkbook(file);
      if (!rows.length) throw new Error("The selected export has no data rows.");
      let currentBatch = "", result: {batchId:string;total:number;received:number;valid:number;invalid:number;ready:boolean;errors:Array<{row:number;errors:string[]}>}|null = null;
      const validationErrors:string[]=[];
      for(let offset=0;offset<rows.length;offset+=100){
        const chunk=rows.slice(offset,offset+100);
        const response=await fetch("/api/crm/import",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"validate",entityType,branchId:branchId||null,fileName:file.name,sourceSystem:"legacy_maximus",sourceTimezone,batchId:currentBatch||null,rowOffset:offset,totalRows:rows.length,finalChunk:offset+chunk.length===rows.length,rows:chunk})});
        const chunkResult:{batchId:string;total:number;received:number;valid:number;invalid:number;ready:boolean;errors:Array<{row:number;errors:string[]}>;error?:string}=await response.json();
        if(!response.ok)throw new Error(chunkResult.error||"The export could not be validated.");
        result=chunkResult;
        currentBatch=chunkResult.batchId;
        validationErrors.push(...(chunkResult.errors??[]).flatMap(item=>item.errors.map(error=>`Row ${item.row}: ${error}`)));
      }
      if(!result)throw new Error("The export could not be validated.");
      setSummary(`${result.received} of ${result.total} rows checked · ${result.valid} ready · ${result.invalid} need correction`);
      setErrors(validationErrors);if(result.ready)setBatchId(result.batchId);
    } catch (reason) { setErrors([reason instanceof Error ? reason.message : "The export could not be read."]); }
    finally { setWorking(false); }
  };
  const commit = async () => {
    setWorking(true); setErrors([]);
    try {
      let result:{remaining:boolean;importedTotal:number;reconciliation?:{summary?:string;pendingFiles?:unknown[]};error?:string}={remaining:true,importedTotal:0};
      do{const response=await fetch("/api/crm/import",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"commit",batchId})});result=await response.json();if(!response.ok){const detail=result.reconciliation?.summary;throw new Error(detail||result.error||"The import could not be completed.");}}while(result.remaining);
      setSummary(result.reconciliation?.summary||`${result.importedTotal} ${humanise(entityType)} records imported and reconciled.`); setBatchId("");
    } catch (reason) { setErrors([reason instanceof Error ? reason.message : "The import could not be completed."]); }
    finally { setWorking(false); }
  };
  return (
    <article className="panel listPanel">
      <div className="panelHead"><div><span className="kicker">Old CRM migration</span><h2>Import legacy Excel or CSV exports</h2></div></div>
      <p className="coverageIntro">Use either automatic mode for the original combined Enquiry, Student or Client Excel export. The detailed modes support separate module exports. Stable old CRM IDs reconnect every row instead of restarting client progress.</p>
      <div className="stackedForm">
        <label>Export type<select value={entityType} onChange={(event) => { setEntityType(event.target.value); setBatchId(""); setSummary(""); setErrors([]); }}>{LEGACY_IMPORT_TYPES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label>Default branch<select value={branchId} onChange={(event) => setBranchId(event.target.value)}><option value="">Use branch column / my branch</option>{branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></label>
        <label>Old CRM timezone<select value={sourceTimezone} onChange={(event)=>setSourceTimezone(event.target.value)}><option value="Australia/Melbourne">Australia/Melbourne</option><option value="Asia/Colombo">Asia/Colombo</option><option value="Asia/Dhaka">Asia/Dhaka</option><option value="UTC">UTC</option></select></label>
        <label>Old CRM export<input type="file" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" disabled={working} onChange={(event) => { const file = event.target.files?.[0]; if (file) void validateFile(file); }} /></label>
        {summary && <p className="coverageIntro">{summary}</p>}
        {errors.length > 0 && <div className="caseWorkError" role="alert">{errors.slice(0, 25).map((error) => <div key={error}>{error}</div>)}</div>}
        {batchId && <button className="primaryButton" disabled={working} onClick={() => void commit()}><Check size={15} /> {working ? "Importing…" : "Import validated records"}</button>}
      </div>
    </article>
  );
}

/**
 * Staff & Masters. This is where an agency owner adds a person to the team,
 * which is the one thing the screen never used to do: it showed role artwork
 * and a permission table, and the invitation the API could write was read by
 * nothing.
 */
function AdminView({
  roles,
  isOwner,
  currentProfileId,
  clients,
}: {
  roles: { id: string; name: string; scope: string }[];
  isOwner: boolean;
  currentProfileId: string;
  clients: { id: string; name: string }[];
}) {
  const canUseAdminFunction = useFunctionAccess();
  const [accessStaff,setAccessStaff]=useState<AdminProfile|null>(null);
  const [newStaffAccess,setNewStaffAccess]=useState<FunctionAccess|null>(null);
  const [newStaffLevel,setNewStaffLevel]=useState("staff");
  const [profiles, setProfiles] = useState<AdminProfile[]>([]);
  const [invitations, setInvitations] = useState<AdminInvitation[]>([]);
  const [adminBranches, setAdminBranches] = useState<AdminBranch[]>([]);
  const [clientLinks, setClientLinks] = useState<
    { profile_id: string; client_id: string }[]
  >([]);
  const [settings, setSettings] = useState<MasterSettings | null>(null);
  const [deletingStaff, setDeletingStaff] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const [adding, setAdding] = useState(false);
  const [section, setSection] = useState<"staff" | "clients" | "invitations" | "branches" | "settings" | "courses">("staff");
  const [addingBranch, setAddingBranch] = useState(false);
  const [staffSearch, setStaffSearch] = useState("");
  const [staffStatus, setStaffStatus] = useState("all");
  const [staffBranch, setStaffBranch] = useState("");
  const [handover, setHandover] = useState<{
    message: string;
    setupLink?: string;
  } | null>(null);

  const read = async () => {
    const response = await fetch("/api/crm/admin", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok)
      throw new Error(result.error || "Administration could not be loaded.");
    return result as {
      profiles: AdminProfile[];
      invitations: AdminInvitation[];
      branches: AdminBranch[];
      clientLinks: { profile_id: string; client_id: string }[];
      settings: MasterSettings | null;
    };
  };
  const apply = (result: {
    profiles: AdminProfile[];
    invitations: AdminInvitation[];
    branches: AdminBranch[];
    clientLinks: { profile_id: string; client_id: string }[];
    settings: MasterSettings | null;
  }) => {
    setProfiles(result.profiles ?? []);
    setInvitations(result.invitations ?? []);
    setAdminBranches(result.branches ?? []);
    setClientLinks(result.clientLinks ?? []);
    setSettings(result.settings ?? null);
  };
  const reload = async () => {
    try {
      apply(await read());
      setError("");
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "That could not be loaded.",
      );
    }
  };

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const result = await read();
        if (!cancelled) {
          apply(result);
          setLoading(false);
        }
      } catch (reason) {
        if (!cancelled) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Administration could not be loaded.",
          );
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /** Posts an administration action and refreshes the screen. */
  const send = async (body: Record<string, unknown>, throwOnError = false) => {
    setWorking(true);
    try {
      // Connecting a portal login lives with the other case operations, so the
      // caller says which endpoint the action belongs to.
      const { endpoint, ...payload } = body as Record<string, unknown> & { endpoint?: string };
      const response = await fetch(
        endpoint === "operations" ? "/api/crm/operations" : "/api/crm/admin",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        if (result.existingAccount?.email) {
          setStaffStatus("all"); setStaffBranch(""); setStaffSearch(result.existingAccount.email);
          setSection(result.existingAccount.level === "student" ? "clients" : "staff");
          setAdding(false);
        }
        throw new Error(result.error || "That did not save.");
      }
      if (payload.action === "remove_staff" || payload.action === "remove_client_account") {
        setProfiles(current => current.filter(person => person.id !== payload.profileId));
        setHandover({ message: result.message });
      }
      if ((payload.action === "update_profile" || payload.action === "bulk_update_profiles") && payload.active === false) setStaffStatus("all");
      await reload();
      setError("");
      if (result.message && ["resend_account_email", "resend_invitation", "create_invitation"].includes(String(payload.action))) setHandover({ message: result.message });
      return result as { message?: string; setupLink?: string };
    } catch (reason) {
      const message =
        reason instanceof Error ? reason.message : "That did not save.";
      setError(message);
      if (throwOnError) throw reason;
      return null;
    } finally {
      setWorking(false);
    }
  };

  const branchName = (id: string | null) =>
    adminBranches.find((branch) => branch.id === id)?.name ?? "No branch";
  const actionableInvitations = invitations.filter(
    (row) => row.status !== "accepted",
  );
  const portalAccounts = profiles.filter((row) => row.level === "student");
  const visibleProfiles = profiles.filter((person) => {
    const needle = staffSearch.trim().toLowerCase();
    return (
      person.level !== "student" &&
      (!needle || `${person.display_name} ${person.email} ${person.department ?? ""}`.toLowerCase().includes(needle)) &&
      (staffStatus === "all" || (staffStatus === "active" ? person.active : !person.active)) &&
      (!staffBranch || person.branch_id === staffBranch)
    );
  });
  const selectableProfiles = visibleProfiles.filter(
    (person) => person.id !== currentProfileId,
  );
  const staffSelection = useBulkSelection(selectableProfiles);

  const bulkUpdateStaff = async (changes: Record<string, unknown>) => {
    const result = await send({
      action: "bulk_update_profiles",
      profileIds: staffSelection.selected.map((person) => person.id),
      ...changes,
    });
    if (result) staffSelection.clear();
  };

  return (
    <section className="adminStack">
      {accessStaff&&<StaffFunctionAccess person={accessStaff} close={()=>setAccessStaff(null)} save={async (access,details)=>Boolean(await send({action:"update_profile",profileId:accessStaff.id,functionAccess:access,...details}))}/>}
      <nav className="staffManagementTabs" aria-label="Staff management sections">
        <button type="button" aria-pressed={section === "staff"} onClick={() => setSection("staff")}>Team <span>{profiles.filter(person => person.level !== "student").length}</span></button>
        <button type="button" aria-pressed={section === "clients"} onClick={() => setSection("clients")}>Client logins <span>{portalAccounts.length}</span></button>
        <button type="button" aria-pressed={section === "invitations"} onClick={() => setSection("invitations")}>Invitations <span>{actionableInvitations.length}</span></button>
        <button type="button" aria-pressed={section === "branches"} onClick={() => setSection("branches")}>Branches</button>
        <button type="button" aria-pressed={section === "settings"} onClick={() => setSection("settings")}>Settings</button>
        {canUseAdminFunction("courseFinder") && <button type="button" aria-pressed={section === "courses"} onClick={() => setSection("courses")}>Universities &amp; courses</button>}
      </nav>
      {section === "courses" && <CourseMasters />}
      {section !== "staff" && error && <p role="alert" className="caseWorkError">{error}</p>}
      {section !== "staff" && handover && <p role="status" className="handoverPanel">{handover.message}</p>}
      {section === "staff" && <>
      <article className="panel listPanel">
        <div className="panelHead">
          <div>
            <span className="kicker">Your team</span>
            <h2>Staff accounts</h2>
          </div>
          <div className="panelHeadActions">
            <button
              className="primaryButton"
              onClick={() => {
                setAdding(!adding);
                setHandover(null);
              }}
            >
              <Plus size={16} />
              {adding ? "Close" : "Add staff member"}
            </button>
          </div>
        </div>
        {error && <p className="caseWorkError">{error}</p>}

        <div className="staffFilters" aria-label="Staff filters">
          <label>
            Search team
            <input
              type="search"
              value={staffSearch}
              onChange={(event) => setStaffSearch(event.target.value)}
              placeholder="Name, email or department"
            />
          </label>
          <label>
            Status
            <select value={staffStatus} onChange={(event) => setStaffStatus(event.target.value)}>
              <option value="all">All accounts</option>
              <option value="active">Active</option>
              <option value="inactive">Deactivated</option>
            </select>
          </label>
          <label>
            Branch
            <select value={staffBranch} onChange={(event) => setStaffBranch(event.target.value)}>
              <option value="">All branches</option>
              {adminBranches.map((branch) => (
                <option key={branch.id} value={branch.id}>{branch.name}</option>
              ))}
            </select>
          </label>
        </div>

        {handover && (
          <div className="handoverPanel">
            <strong>{handover.message}</strong>
            {handover.setupLink && (
              <>
                <code>{handover.setupLink}</code>
                <small>
                  Automatic email delivery is not configured. Share this
                  one-time setup link securely; no password is exposed.
                </small>
              </>
            )}
            <button className="ghostButton" onClick={() => setHandover(null)}>
              Done
            </button>
          </div>
        )}

        {adding && (
          <form
            className={accessStyles.accountForm}
            onSubmit={async (event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const result = await send({
                action: "create_staff",
                functionAccess: newStaffAccess,
                staffDetails:{mobile:data.get("mobile"),timezone:data.get("timezone")},
                displayName: data.get("displayName"),
                email: data.get("email"),
                level: data.get("level"),
                branchId: data.get("branchId") || null,
                department: data.get("department"),
              });
              if (result) {
                setAdding(false);
                setNewStaffAccess(null);
                setNewStaffLevel("staff");
                setHandover({
                  message: result.message ?? "Staff account created.",
                  setupLink: result.setupLink,
                });
              }
            }}
          >
            <div className={accessStyles.accountFields}><label>
              Full name *<input name="displayName" required />
            </label>
            <label>
              Work email *
              <input name="email" type="email" required />
              <small className="fieldHint">
                This is the address they sign in with.
              </small>
            </label>
            <label>
              Account level *
              <select name="level" value={newStaffLevel} onChange={event=>{setNewStaffLevel(event.target.value);setNewStaffAccess(null);}}>
                {STAFF_LEVELS.filter(
                  ([key]) => isOwner || key === "staff" || key === "partner",
                ).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              {!isOwner && (
                <small className="fieldHint">
                  Only a Super Admin can create an administrator account.
                </small>
              )}
            </label>
            <label>
              Branch
              <select name="branchId" defaultValue="">
                <option value="">Your own branch</option>
                {adminBranches
                  .filter((branch) => branch.active)
                  .map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name} ({branch.code})
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Team / department
              <input name="department" placeholder="e.g. Admissions" />
            </label>
            <label>Mobile<input name="mobile" type="tel" placeholder="Include country code" /></label>
            <label>Timezone<select name="timezone" defaultValue="Australia/Melbourne">{staffTimezones.map(zone=><option key={zone}>{zone}</option>)}</select></label>
            <label>Password setup<small>A secure setup link is emailed to the staff member so they can choose their password.</small></label>
            </div><section aria-label="Function access">{isOwner?<FunctionAccessFields level={newStaffLevel} value={newStaffAccess} onChange={setNewStaffAccess} disabled={working}/>:<p>The new account inherits your function restrictions. Super Admin can adjust its access later.</p>}</section>
            <div className={accessStyles.formActions}>
              <button className="primaryButton" disabled={working}>
                <Check size={15} />
                {working ? "Creating…" : "Create staff account"}
              </button>
              <button
                type="button"
                className="ghostButton"
                onClick={() => setAdding(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="skeletonRow">
            <span className="skeletonBar" />
            <span className="skeletonBar short" />
          </div>
        ) : visibleProfiles.length === 0 ? (
          <p className="boardEmpty">No staff match these filters.</p>
        ) : (
          <>
          <BulkActionBar count={staffSelection.selected.length} onClear={staffSelection.clear}>
            <select
              aria-label="Move selected staff to branch"
              defaultValue=""
              disabled={working}
              onChange={(event) => {
                if (!event.target.value) return;
                void bulkUpdateStaff({ branchId: event.target.value });
                event.target.value = "";
              }}
            >
              <option value="">Move to branch…</option>
              {adminBranches.filter((branch) => branch.active).map((branch) => (
                <option key={branch.id} value={branch.id}>{branch.name}</option>
              ))}
            </select>
            <button className="ghostButton" disabled={working} onClick={() => void bulkUpdateStaff({ active: true })}>Reactivate</button>
            <button className="ghostButton dangerAction" disabled={working} onClick={() => {
              if (confirm(`Deactivate ${staffSelection.selected.length} selected staff account${staffSelection.selected.length === 1 ? "" : "s"}? Their history will be retained.`)) void bulkUpdateStaff({ active: false });
            }}>Deactivate</button>
            <button className="ghostButton" onClick={() => downloadCsv("staff-selected.csv", staffSelection.selected.map((person) => ({
              name: person.display_name, email: person.email, level: person.level,
              branch: branchName(person.branch_id), department: person.department,
              status: person.active ? "Active" : "Deactivated",
            })))}><Download size={14} /> Export</button>
          </BulkActionBar>
          <div className="recordTableWrap">
            <table className="recordTable boardTable staffAccountTable">
              <thead>
                <tr>
                  <th scope="col" className="selectionColumn"><SelectAllControl checked={staffSelection.allSelected} onChange={staffSelection.toggleAll} label="Select all shown staff except yourself" /></th>
                  <th scope="col">Team member</th>
                  <th scope="col">Role</th>
                  <th scope="col">Branch</th>
                  <th scope="col">Status</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleProfiles.map((person) => (
                  <tr
                    key={person.id}
                    className={person.active ? "" : "archivedRow"}
                  >
                    <td className="selectionColumn">
                      {person.id === currentProfileId ? <span className="bulkSelectionSpacer" /> : (
                        <RowSelection checked={staffSelection.selectedIds.has(person.id)} onChange={() => staffSelection.toggle(person.id)} label={`Select ${person.display_name}`} />
                      )}
                    </td>
                    <td><strong>{person.display_name}</strong><span className="staffMemberEmail">{person.email}</span>{person.department && <small className="staffMemberDepartment">{person.department}</small>}</td>
                    <td data-label="Role">{levelLabel(person.level)}</td>
                    <td data-label="Branch">{branchName(person.branch_id)}</td>
                    <td data-label="Status"><span className={`staffAccountStatus ${person.active ? "active" : "inactive"}`}>{person.active ? "Active" : "Deactivated"}</span></td>
                    <td>
                      <details className="staffManage"><summary>Manage</summary><div className="staffManageBody">
                        {isOwner&&!['super_admin','platform_owner'].includes(person.level)&&<button className="ghostButton" onClick={()=>setAccessStaff(person)}>Function access</button>}
                        <label>Account role
                      {isOwner && person.level !== "student" ? (
                        <select
                          aria-label={`Account level for ${person.display_name}`}
                          value={person.level}
                          disabled={working}
                          onChange={(event) =>
                            void send({
                              action: "update_profile",
                              profileId: person.id,
                              level: event.target.value,
                            })
                          }
                        >
                          {!STAFF_LEVELS.some(([key]) => key === person.level) && person.level && (
                            <option value={person.level}>{levelLabel(person.level)}</option>
                          )}
                          {STAFF_LEVELS.map(([key]) => (
                            <option key={key} value={key}>
                              {levelLabel(key)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        levelLabel(person.level)
                      )}
                        </label>
                        <label>Branch
                      <select
                        aria-label={`Branch for ${person.display_name}`}
                        value={person.branch_id ?? ""}
                        disabled={working}
                        onChange={(event) =>
                          void send({
                            action: "update_profile",
                            profileId: person.id,
                            branchId: event.target.value || null,
                          })
                        }
                      >
                        <option value="">No branch</option>
                        {adminBranches.map((branch) => (
                          <option key={branch.id} value={branch.id}>
                            {branch.name}
                          </option>
                        ))}
                      </select>
                        </label>
                        {person.id === currentProfileId ? <span className="mutedCell">This is your account</span> : (
                        <div className="staffActions">
                          {person.active && <button className="linkButton" disabled={working} onClick={() => void send({ action: "resend_account_email", profileId: person.id })}>Resend account email</button>}
                          <button
                            className="linkButton"
                            disabled={working}
                            onClick={() => void send({ action: "update_profile", profileId: person.id, active: !person.active })}
                          >
                            {person.active ? "Deactivate" : "Reactivate"}
                          </button>
                          {isOwner && <button className="linkButton dangerLink" disabled={working} onClick={() => { setError(""); setDeletingStaff(person); }}>Delete account</button>}
                        </div>
                        )}
                      </div></details>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
        <p className="staffAccountHint">Manage an account to change its role or branch, resend access details, deactivate or delete it.</p>
      </article>

      </>}

      {deletingStaff && <StaffDeleteDialog person={deletingStaff} profiles={profiles} onClose={() => setDeletingStaff(null)} onDelete={async replacement => Boolean(await send({ action: deletingStaff.level === "student" ? "remove_client_account" : "remove_staff", profileId: deletingStaff.id, replacementProfileId: replacement }, true))} />}

      {section === "invitations" && (
        <article className="panel listPanel">
          <div className="panelHead">
            <div>
              <span className="kicker">Waiting to sign in</span>
              <h2>Invitations</h2>
            </div>
          </div>
          {actionableInvitations.length === 0 && <p className="boardEmpty">No outstanding invitations.</p>}
          {actionableInvitations.map((invitation) => (
            <div className="functionalRow" key={invitation.id}>
              <UserCog size={18} />
              <div>
                <strong>{invitation.display_name || invitation.email}</strong>
                <span>
                  {invitation.email} · {levelLabel(invitation.level ?? "staff")}{" "}
                  · {branchName(invitation.branch_id)} · expires{" "}
                  {invitation.expires_at.slice(0, 10)}
                </span>
              </div>
              <Status value={invitation.status} />
              {invitation.status === "pending" ? (
                <button
                  className="linkButton"
                  disabled={working}
                  onClick={() =>
                    void send({
                      action: "revoke_invitation",
                      invitationId: invitation.id,
                    })
                  }
                >
                  Revoke
                </button>
              ) : (
                <button
                  className="linkButton"
                  disabled={working}
                  onClick={() =>
                    void send({
                      action: "resend_invitation",
                      invitationId: invitation.id,
                    })
                  }
                >
                  Resend
                </button>
              )}
            </div>
          ))}
        </article>
      )}

      {section === "clients" && <article className="panel listPanel">
        <div className="panelHead"><h2>Client logins</h2></div>
        <p className="coverageIntro">Manage portal access here. Deleting a login keeps the client’s files and case history. Disconnecting a file does not deactivate the login.</p>
        <div className="staffFilters">
          <input aria-label="Search client logins" placeholder="Search name or email" value={staffSearch} onChange={event => setStaffSearch(event.target.value)} />
          <select aria-label="Client login status" value={staffStatus} onChange={event => setStaffStatus(event.target.value)}><option value="all">All accounts</option><option value="active">Active</option><option value="inactive">Deactivated</option></select>
        </div>
        {loading && <p>Loading client logins…</p>}
        {portalAccounts.filter(person => (!staffSearch.trim() || `${person.display_name} ${person.email}`.toLowerCase().includes(staffSearch.trim().toLowerCase())) && (staffStatus === "all" || (staffStatus === "active" ? person.active : !person.active))).map(person => {
          const linked = clientLinks.find(link => link.profile_id === person.id);
          return <div className="functionalRow" key={person.id}>
            <GraduationCap size={18} />
            <div><strong>{person.display_name}</strong><span>{person.email}</span><small>{person.active ? "Active" : "Deactivated"} · {linked ? "Connected to a client record" : "No client record connected"}</small></div>
            <details className="staffSettingsGroup"><summary>Manage {person.display_name}</summary>
              <label>Client record<select aria-label={`Client record for ${person.display_name}`} value={linked?.client_id ?? ""} disabled={working || !person.active} onChange={event => { if (event.target.value) void send({ action: "link_client_account", profileId: person.id, clientId: event.target.value, endpoint: "operations" }); }}>
                <option value="">Connect to a client…</option>{clients.map(client => <option key={client.id} value={client.id}>{client.name}</option>)}
              </select></label>
              <div className="staffActions">
                {linked && <button className="linkButton" disabled={working} onClick={() => { if (confirm(`Disconnect ${person.display_name} from their client record?`)) void send({ action: "unlink_client_account", profileId: person.id, endpoint: "operations" }); }}>Disconnect file</button>}
                <button className="linkButton" disabled={working} onClick={() => void send({ action: "update_profile", profileId: person.id, active: !person.active })}>{person.active ? "Deactivate" : "Reactivate"}</button>
                {isOwner && !person.active && <button className="linkButton dangerLink" disabled={working} onClick={() => { setError(""); setDeletingStaff(person); }}>Delete account</button>}
              </div>
            </details>
          </div>;
        })}
        {!loading && !portalAccounts.some(person => (!staffSearch.trim() || `${person.display_name} ${person.email}`.toLowerCase().includes(staffSearch.trim().toLowerCase())) && (staffStatus === "all" || (staffStatus === "active" ? person.active : !person.active))) && <p className="boardEmpty">No client logins match these filters.</p>}
      </article>}
      {section === "settings" && <div className="staffSettings">
        {isOwner && <>
          <details className="staffSettingsGroup"><summary>Organisation defaults</summary>
      {isOwner && settings ? (
        <article className="panel listPanel">
          <div className="panelHead"><div><span className="kicker">Master configuration</span><h2>Organisation defaults</h2></div></div>
          <p className="coverageIntro">These values control new invoices, receipts, reminders and appointments across every branch.</p>
          <form className="stackedForm" onSubmit={async (event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            await send({
              action: "update_settings",
              timezone: data.get("timezone"), defaultCurrency: data.get("defaultCurrency"),
              taxLabel: data.get("taxLabel"), taxRate: Number(data.get("taxRate")),
              invoicePrefix: data.get("invoicePrefix"), receiptPrefix: data.get("receiptPrefix"),
              creditNotePrefix: data.get("creditNotePrefix"), paymentTermsDays: Number(data.get("paymentTermsDays")),
              appointmentDurationMinutes: Number(data.get("appointmentDurationMinutes")),
              overdueRemindersEnabled: data.get("overdueRemindersEnabled") === "on",
            });
          }}>
            <label>Timezone<input name="timezone" required defaultValue={settings.timezone} /></label>
            <label>Currency<input name="defaultCurrency" required maxLength={3} defaultValue={settings.default_currency} /></label>
            <label>Tax label<input name="taxLabel" required defaultValue={settings.tax_label} /></label>
            <label>Tax rate<input name="taxRate" type="number" min="0" max="1" step="0.0001" required defaultValue={settings.tax_rate} /></label>
            <label>Invoice prefix<input name="invoicePrefix" required defaultValue={settings.invoice_prefix} /></label>
            <label>Receipt prefix<input name="receiptPrefix" required defaultValue={settings.receipt_prefix} /></label>
            <label>Credit-note prefix<input name="creditNotePrefix" required defaultValue={settings.credit_note_prefix} /></label>
            <label>Payment terms (days)<input name="paymentTermsDays" type="number" min="0" max="365" required defaultValue={settings.payment_terms_days} /></label>
            <label>Appointment duration (minutes)<input name="appointmentDurationMinutes" type="number" min="15" max="480" required defaultValue={settings.appointment_duration_minutes} /></label>
            <label className="checkboxLabel"><input name="overdueRemindersEnabled" type="checkbox" defaultChecked={settings.overdue_reminders_enabled} /> Automatic overdue reminders</label>
            <button className="primaryButton" disabled={working}><Check size={15} /> Save master configuration</button>
          </form>
        </article>
      ) : null}
          </details>
        </>}
          <details className="staffSettingsGroup"><summary>Import and duplicate records</summary>
            <LegacyImportPanel branches={adminBranches} />
            <MergeClientsPanel />
          </details>
      </div>}



      {section === "branches" && (
      <article className="panel listPanel">
        <div className="panelHead">
          <div>
            <span className="kicker">Masters</span>
            <h2>Branches</h2>
          </div>
          {isOwner && (
            <button
              className="primaryButton"
              onClick={() => setAddingBranch(!addingBranch)}
            >
              <Plus size={16} />
              {addingBranch ? "Close" : "Add branch"}
            </button>
          )}
        </div>
        {isOwner && addingBranch && (
          <form
            className="stackedForm"
            onSubmit={async (event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const result = await send({
                action: "create_branch",
                name: data.get("name"),
                code: data.get("code"),
                countryCode: data.get("countryCode"),
              });
              if (result) setAddingBranch(false);
            }}
          >
            <label>
              Branch name *<input name="name" required />
            </label>
            <label>
              Code *
              <input name="code" required maxLength={8} placeholder="MEL" />
            </label>
            <label>
              Country *
              <input
                name="countryCode"
                required
                maxLength={2}
                placeholder="AU"
              />
            </label>
            <div className="formActions">
              <button className="primaryButton" disabled={working}>
                <Check size={15} />
                Add branch
              </button>
              <button
                type="button"
                className="ghostButton"
                onClick={() => setAddingBranch(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
        {adminBranches.length === 0 ? (
          <p className="boardEmpty">No branches yet.</p>
        ) : (
          adminBranches.map((branch) => (
            <div className="functionalRow" key={branch.id}>
              <Building2 size={18} />
              <div>
                <strong>
                  {branch.name} ({branch.code})
                </strong>
                <span>
                  {branch.country_code} ·{" "}
                  {profiles.filter((p) => p.branch_id === branch.id).length}{" "}
                  staff
                </span>
              </div>
              <Status value={branch.active ? "Active" : "Closed"} />
              <button
                className="linkButton"
                disabled={working}
                onClick={() =>
                  void send({
                    action: "update_branch",
                    branchId: branch.id,
                    active: !branch.active,
                  })
                }
              >
                {branch.active ? "Close" : "Reopen"}
              </button>
            </div>
          ))
        )}
      </article>

      )}

      {section === "settings" && <details className="staffSettingsGroup"><summary>Account access guide</summary>
      <article className="panel permissionPanel">
        <div className="panelHead">
          <div>
            <span className="kicker">Permission map</span>
            <h2>What each account can access</h2>
          </div>
        </div>
        <div className="permissionTable">
          <div className="permissionHead">
            <span>Function</span>
            <b>Super Admin</b>
            <b>Admin</b>
            <b>Staff</b>
            <b>Client</b>
          </div>
          {permissionRows.map((row) => (
            <div className="permissionLine" key={row[0]}>
              <span>{row[0]}</span>
              {row.slice(1).map((value, i) => (
                <b key={i} className={value ? "allowed" : "denied"}>
                  {String(value) === "view" ? (
                    "View"
                  ) : value ? (
                    <Check size={15} />
                  ) : (
                    "—"
                  )}
                </b>
              ))}
            </div>
          ))}
        </div>
        {roles.length > 0 && (
          <div className="customRoles">
            <span className="kicker">Custom staff roles</span>
            {roles.map((r) => (
              <div className="functionalRow" key={r.id}>
                <UserCog size={18} />
                <div>
                  <strong>{r.name}</strong>
                  <span>{r.scope} · inherits Staff permissions</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </article>
      </details>}
    </section>
  );
}

function CaseDrawer({
  item,
  close,
  edit,
  remove,
  moveStage,
  refresh,
  canModify,
  canArchive,
  canTransferBranch,
  branches,
  onBranchTransferred,
  lifecycleReady,
  schemaWarning,
  storageConnected,
  onCaseAction,
  checklistTemplates,
  actionError,
  initialTab,
  preview,
  refreshToken,
  onExpand,
}: {
  checklistTemplates: ChecklistTemplateRecord[];
  actionError: string;
  initialTab: CaseTab;
  preview: boolean;
  refreshToken: string;
  onExpand: () => void;
  item: CaseRecord | null;
  close: () => void;
  edit: (x: CaseRecord) => void;
  remove: (id: string) => void;
  moveStage: (
    record: CaseRecord,
    stage: LifecycleStage,
    reason: string,
  ) => Promise<void>;
  refresh: () => Promise<void>;
  canModify: boolean;
  canArchive: boolean;
  canTransferBranch: boolean;
  branches: BranchRecord[];
  onBranchTransferred: (transfer: { branchId: string; branch: string }) => Promise<void>;
  lifecycleReady: boolean;
  schemaWarning: string;
  storageConnected: boolean;
  onCaseAction: (caseId: string, kind?: "document" | "visaChecklist" | "invoice" | "message") => void;
}) {
  return item ? (
    <CaseDrawerBody
      key={item.dbId ?? item.id}
      item={item}
      checklistTemplates={checklistTemplates}
      actionError={actionError}
      initialTab={initialTab}
      preview={preview}
      refreshToken={refreshToken}
      onExpand={onExpand}
      close={close}
      edit={edit}
      remove={remove}
      moveStage={moveStage}
      refresh={refresh}
      canModify={canModify}
      canArchive={canArchive}
      canTransferBranch={canTransferBranch}
      branches={branches}
      onBranchTransferred={onBranchTransferred}
      lifecycleReady={lifecycleReady}
      schemaWarning={schemaWarning}
      storageConnected={storageConnected}
      onCaseAction={onCaseAction}
    />
  ) : null;
}

type CaseTab =
  | "tasks"
  | "overview"
  | "client"
  | "family"
  | "history"
  | "applications"
  | "visa"
  | "documents"
  | "communication"
  | "timeline"
  | "finance"
  | "agreements"
  | "forms";

const caseTabs: [CaseTab, string][] = [
  ["overview", "Case home"],
  ["tasks", "Tasks"],
  ["applications", "Applications"],
  ["visa", "Visa matter"],
  ["documents", "Documents"],
  ["communication", "Messages"],
  ["client", "Client details"],
  ["family", "Family"],
  ["history", "Background"],
  ["finance", "Finance"],
  ["agreements", "Agreements"],
  ["forms", "Forms"],
  ["timeline", "Activity & notes"],
];

const caseTabDescriptions: Record<CaseTab, string> = {
  tasks: "Assignments, follow-ups, comments and completed work for this student file.",
  overview: "Priorities, branch-wide access, deadlines and the complete case workflow.",
  applications: "Institution applications, offers, enrolment and COE progress.",
  visa: "Visa preparation, lodgement, checks and decision details.",
  documents: "Outstanding requests, received files and the document checklist.",
  communication: "The shared client conversation, including imported Gmail messages.",
  client: "Personal, contact, passport, consent and study-preference details.",
  family: "Dependants and family members connected to this client.",
  history: "Education, employment, English tests and previous visa history.",
  finance: "Invoices and payments recorded against this case.",
  timeline: "File notes and a complete, time-ordered audit trail.",
  agreements: "Prepare agreements, track student review and record signatures.",
  forms: "Visa questionnaires sent to the client, their answers, and anything the officer added or corrected.",
};

type CaseFile = {
  case: Record<string, unknown>;
  client: Record<string, unknown> | null;
  applications: Record<string, unknown>[];
  visaMatter: Record<string, unknown> | null;
  dependants: Record<string, unknown>[];
  documents: Record<string, unknown>[];
  tasks: Record<string, unknown>[];
  notes: CaseNote[];
  invoices: Record<string, unknown>[];
  communications: { id: string; channel?: string; sender: string; recipients: string[]; direction: string; body: string; sentAt: string; status: string; subject: string }[];
  intake: {
    education: Record<string, unknown>[];
    employment: Record<string, unknown>[];
    tests: Record<string, unknown>[];
    preferences: Record<string, unknown> | null;
    visaHistory: Record<string, unknown>[];
    declarations: Record<string, unknown>[];
  };
  timeline: {
    id: string;
    at: string;
    kind: string;
    title: string;
    detail: string | null;
    actorId: string | null;
    actorName: string;
    dateLabel?: string;
  }[];
};

// What a client may be billed for. Anything else in the finance module -- a
// commission claim against a partner or an institution -- is internal.
const CLIENT_INVOICE_TYPES = [
  "professional_fee",
  "service_fee",
  "tuition",
  "application_fee",
  "visa_fee",
  "disbursement",
];

const APPLICATION_STATUS_OPTIONS = [
  "draft",
  "submitted",
  "offer_received",
  "offer_accepted",
  "coe_received",
  "deferred",
  "withdrawn",
  "rejected",
];
const CHECK_STATUS_OPTIONS = [
  "not_started",
  "requested",
  "in_progress",
  "completed",
  "not_required",
];
const humanise = (value: unknown) =>
  String(value ?? "")
    .replace(/_/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());
// Every value passed in here is either a plain `date` column (already the
// right calendar date, wherever it's read from) or a UTC timestamptz string,
// which orgDate converts to the organisation's timezone -- reading the two
// through the same call is safe because Melbourne is always ahead of UTC, so
// the conversion never rolls a date-only value back to the previous day.
const day = (value: unknown) => orgDate(value);
const text = (value: unknown) => (value == null ? "" : String(value));

function Field({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="factField">
      <small>{label}</small>
      <b>{text(value) || "—"}</b>
    </div>
  );
}

function FactList({
  title,
  rows,
  empty,
  className,
}: {
  title: string;
  rows: [string, unknown][];
  empty?: string;
  className?: string;
}) {
  const filled = rows.filter(([, value]) => text(value));
  return (
    <section className={`caseWorkPanel${className ? ` ${className}` : ""}`}>
      <span className="kicker">{title}</span>
      {filled.length === 0 ? (
        <p className="caseWorkEmpty">{empty ?? "Nothing recorded yet."}</p>
      ) : (
        <div className="factGrid">
          {filled.map(([label, value]) => (
            <Field key={label} label={label} value={value} />
          ))}
        </div>
      )}
    </section>
  );
}

function LegacyDataPanel({
  client,
  caseRecord,
}: {
  client: Record<string, unknown>;
  caseRecord: Record<string, unknown>;
}) {
  const clientFields = ((client.custom_fields as Record<string, unknown> | null)
    ?.legacy_data ?? {}) as Record<string, unknown>;
  const caseFields = ((caseRecord.custom_fields as Record<string, unknown> | null)
    ?.legacy_data ?? {}) as Record<string, unknown>;
  const protectedKey = /(password|secret|token|credential|card|cvv|passport|tfn|tax_file)/i;
  const combined = new Map<string, unknown>();
  for (const [key, value] of [...Object.entries(clientFields), ...Object.entries(caseFields)]) {
    if (!combined.has(key) && !protectedKey.test(key) && text(value)) combined.set(key, value);
  }
  const rows = Array.from(combined.entries()).map(([key, value]) => [
    key.replace(/[_-]+/g, " ").replace(/^\w/, (letter) => letter.toUpperCase()),
    Array.isArray(value) ? value.join(", ") : typeof value === "object" ? JSON.stringify(value) : value,
  ] as [string, unknown]);
  if (!rows.length) return null;
  return (
    <FactList
      title="Legacy CRM imported fields"
      rows={rows}
      className="legacyImportedFields"
    />
  );
}

function CaseDrawerBody({
  item: providedItem,
  close,
  edit,
  remove,
  moveStage,
  refresh,
  canModify: canModifyCase,
  canArchive,
  canTransferBranch,
  branches,
  onBranchTransferred,
  lifecycleReady,
  schemaWarning,
  storageConnected,
  onCaseAction,
  checklistTemplates,
  actionError,
  initialTab,
  preview,
  refreshToken,
  onExpand,
}: {
  checklistTemplates: ChecklistTemplateRecord[];
  actionError: string;
  initialTab: CaseTab;
  preview: boolean;
  refreshToken: string;
  onExpand: () => void;
  item: CaseRecord;
  close: () => void;
  edit: (x: CaseRecord) => void;
  remove: (id: string) => void;
  moveStage: (
    record: CaseRecord,
    stage: LifecycleStage,
    reason: string,
  ) => Promise<void>;
  refresh: () => Promise<void>;
  canModify: boolean;
  canArchive: boolean;
  canTransferBranch: boolean;
  branches: BranchRecord[];
  onBranchTransferred: (transfer: { branchId: string; branch: string }) => Promise<void>;
  lifecycleReady: boolean;
  schemaWarning: string;
  storageConnected: boolean;
  onCaseAction: (caseId: string, kind?: "document" | "visaChecklist" | "invoice" | "message") => void;
}) {
  const [file, setFile] = useState<CaseFile | null>(null);
  // The freshly fetched case is authoritative, not a cached directory row.
  const current = file && file.case.id === providedItem.dbId ? file.case : null;
  const item: CaseRecord = current ? {
    ...providedItem,
    lifecycleStage: (current.lifecycle_stage || providedItem.lifecycleStage) as LifecycleStage,
    stage: stageLabelFor((current.lifecycle_stage || providedItem.lifecycleStage) as LifecycleStage, providedItem.serviceType === "direct_visa"),
    visaExpiry: String(current.visa_expiry_on || "").slice(0, 10),
  } : providedItem;
  const allowed = useFunctionAccess();
  const editable = useFunctionEdit();
  const drawerRef = useRef<HTMLElement | null>(null);
  const copilot = useCopilot();
  const setCopilotContext = copilot.setContext;
  useOverlayFocus(preview && !copilot.isOpen, drawerRef, close);
  useEffect(() => {
    setCopilotContext({ key: `case:${item.dbId}`, caseId: item.dbId || undefined, label: item.name });
    return () => setCopilotContext({ key: "general", label: "General writing" });
  }, [item.dbId, item.name, setCopilotContext]);
  const [tab, setTab] = useState<CaseTab>(initialTab);
  // Switching straight from one case to another, without closing the drawer,
  // kept the previous case's active tab -- one that may not exist on the new
  // case, since a migration case has no Applications tab. Reset it during
  // render when the case itself changes, the pattern React recommends for
  // adjusting state from a prop rather than doing it in an effect.
  const [tabResetFor, setTabResetFor] = useState(item.dbId);
  if (item.dbId !== tabResetFor) {
    setTabResetFor(item.dbId);
    setTab("overview");
  }
  const [reason, setReason] = useState("");
  const [moving, setMoving] = useState<LifecycleStage | "">("");
  // The visa stage cannot be entered without an expiry date. It is asked for
  // beside the action that needs it rather than on another screen.
  const [expiry, setExpiry] = useState(item.visaExpiry || "");
  const [recordedExpiry, setRecordedExpiry] = useState(item.visaExpiry || "");
  const [savingExpiry, setSavingExpiry] = useState(false);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [newItem, setNewItem] = useState("");
  const [newNote, setNewNote] = useState("");
  const [transferOpen, setTransferOpen] = useState(false);
  const [activityFilter, setActivityFilter] = useState<"all" | "notes">("all");
  const [noteSearch, setNoteSearch] = useState("");
  const [working, setWorking] = useState(false);
  const [syncingMail, setSyncingMail] = useState(false);
  const [caseError, setCaseError] = useState("");
  const [caseNotice, setCaseNotice] = useState("");
  const [caseLoading, setCaseLoading] = useState(true);
  const [copilotRevision, setCopilotRevision] = useState(0);
  useEffect(() => {
    const saved = (event: Event) => { if ((event as CustomEvent<{ caseId: string }>).detail?.caseId === item.dbId) setCopilotRevision(n => n + 1); };
    window.addEventListener("maximus:copilot-saved", saved);
    return () => window.removeEventListener("maximus:copilot-saved", saved);
  }, [item.dbId]);
  const [sendingPortalAccess, setSendingPortalAccess] = useState(false);
  const [portalAccessResult, setPortalAccessResult] = useState<{
    message: string;
    setupLink?: string;
  } | null>(null);
  const caseId = item.dbId;
  const stage = item.lifecycleStage;
  // A view-only account can see where a case may go but cannot move it, and
  // every control that changes the case follows the same rule.
  const viewOnly = !editable(stageFunction(stage));
  const canModify = canModifyCase && !viewOnly;
  const moves = allowedStageMoves(stage).filter(next=>allowed(stageFunction(next)) && !viewOnly && editable(stageFunction(next)));
  const needsExpiry = !(item.visaExpiry || recordedExpiry);
  const direct = item.serviceType === "direct_visa";
  // A migration matter has no institution applications -- that tab describes
  // a Study Abroad case. Its own matter lives on the Visa matter tab. Finance
  // is scoped the same way row-level security scopes it: visible on a case
  // this account may actually change, not one it can merely see for cover.
  const availableTabs = (
    direct ? caseTabs.filter(([key]) => key !== "applications") : caseTabs
  ).filter(([key]) => (key !== "finance" || canModify) && ({tasks:allowed("work"),applications:allowed("view_applications"),visa:allowed("visas")||allowed("direct_visas"),documents:allowed("student_documents"),communication:allowed("communications"),finance:allowed("finance")} as Partial<Record<CaseTab,boolean>>)[key] !== false);
  if(!availableTabs.some(([key])=>key===tab))setTab("overview");
  // Nine tabs do not fit a phone. The four that carry the day's work stay in
  // view -- with the visa matter taking the place of applications on a
  // migration file -- and the rest move behind one control.
  const compact = useCompactScreen();
  const primaryTabs: CaseTab[] = direct
    ? ["overview", "tasks", "visa", "documents", "communication"]
    : ["overview", "tasks", "applications", "documents", "communication"];
  const shownTabs = compact
    ? availableTabs.filter(([key]) => primaryTabs.includes(key) || key === tab)
    : availableTabs;
  const moreTabs = compact
    ? availableTabs.filter(([key]) => !shownTabs.some(([shown]) => shown === key))
    : [];
  const needsExpiryFor = (next: LifecycleStage) =>
    needsExpiry && (next === "visa" || next === "completed");

  // Reads the whole case file. Kept free of state updates so the mount effect
  // can discard a response that arrives after the drawer has closed.
  const fetchCaseFile = async (id: string, signal?: AbortSignal) => {
    const [fileResponse, checklistResponse] = await Promise.all([
      fetch(`/api/crm/casefile?caseId=${id}`, { cache: "no-store", signal: signal ?? AbortSignal.timeout(20_000) }),
      fetch(`/api/crm/operations?view=checklist&caseId=${id}`, {
        cache: "no-store",
        signal: signal ?? AbortSignal.timeout(20_000),
      }),
    ]);
    const fileResult = await fileResponse.json();
    const checklistResult = await checklistResponse.json();
    if (!fileResponse.ok)
      throw new Error(fileResult.error || "The case file could not be loaded.");
    if (!checklistResponse.ok && checklistResponse.status !== 403)
      throw new Error(checklistResult.error || "The document checklist could not be loaded.");
    return {
      file: fileResult as CaseFile,
      checklist: checklistResponse.ok
        ? ((checklistResult.data ?? []) as ChecklistItem[])
        : [],
    };
  };

  useEffect(() => {
    if (!caseId) return;
    let cancelled = false;
    const controller = new AbortController();
    void (async () => {
      try {
        const loaded = await fetchCaseFile(caseId, AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]));
        if (cancelled) return;
        setFile(loaded.file);
        setChecklist(loaded.checklist);
        setCaseError("");
      } catch (reason_) {
        if (!cancelled)
          setCaseError(
            reason_ instanceof Error
              ? reason_.message
              : "The case file could not be loaded.",
          );
      } finally {
        if (!cancelled) setCaseLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [caseId, refreshToken, copilotRevision]);

  const reload = async () => {
    if (!caseId) return;
    setCaseLoading(true);
    try {
      const loaded = await fetchCaseFile(caseId);
      setFile(loaded.file);
      setChecklist(loaded.checklist);
      setCaseError("");
    } catch (reason_) {
      setCaseError(
        reason_ instanceof Error ? reason_.message : "That did not reload.",
      );
    } finally {
      setCaseLoading(false);
    }
  };

  const reloadCaseRef = useRef(reload);
  useEffect(() => {
    reloadCaseRef.current = reload;
  });
  useEffect(() => {
    const receive = (event: StorageEvent) => {
      if (event.key === "maximus.workspaceRefresh") void reloadCaseRef.current();
    };
    const focus = () => { void reloadCaseRef.current(); };
    window.addEventListener("storage", receive);
    window.addEventListener("focus", focus);
    return () => { window.removeEventListener("storage", receive); window.removeEventListener("focus", focus); };
  }, []);

  // Posts to an endpoint and refreshes the file, reporting the reason on failure.
  const send = async (url: string, body: Record<string, unknown>) => {
    setWorking(true);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "That did not save.");
      setCaseError("");
      await reload();
      // Status, deadlines and intake changes made inside a case must also be
      // visible on the dashboard and module lists immediately.
      void refresh().catch(() => setCaseNotice("Saved. The directory refresh failed; reopen the directory to retry."));
      notifyWorkspaceChanged();
      return true;
    } catch (reason_) {
      setCaseError(
        reason_ instanceof Error ? reason_.message : "That did not save.",
      );
      return false;
    } finally {
      setWorking(false);
    }
  };
  const operation = (body: Record<string, unknown>) =>
    send("/api/crm/operations", body);
  const casefile = (body: Record<string, unknown>) =>
    send("/api/crm/casefile", body);
  const intake = (body: Record<string, unknown>) =>
    send("/api/crm/intake", body);

  const syncCaseMail = async () => {
    if (!caseId) return;
    setSyncingMail(true);
    try {
      const response = await fetch("/api/crm/mailbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync_case", caseId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Gmail could not be synchronised.");
      setCaseNotice(result.imported ? `${result.imported} Gmail message${result.imported === 1 ? "" : "s"} added to this conversation.` : "Gmail is up to date for this person.");
      await reload();
    } catch (reason_) {
      setCaseError(reason_ instanceof Error ? reason_.message : "Gmail could not be synchronised.");
    } finally {
      setSyncingMail(false);
    }
  };

  const run = async (next: LifecycleStage) => {
    setMoving(next);
    try {
      await moveStage(item, next, reason);
    } finally {
      setMoving("");
    }
  };

  const saveExpiry = async () => {
    setSavingExpiry(true);
    try {
      const response = await fetch("/api/crm/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set_visa_expiry",
          caseId,
          visaExpiry: expiry,
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "The date could not be saved.");
      setRecordedExpiry(expiry);
      setCaseError("");
      await refresh();
    } catch (reason_) {
      setCaseError(
        reason_ instanceof Error
          ? reason_.message
          : "The date could not be saved.",
      );
    } finally {
      setSavingExpiry(false);
    }
  };

  const client = file?.client ?? {};
  const clientId = String(item.clientId ?? "");
  const visa = file?.visaMatter ?? null;
  const activeTabLabel =
    availableTabs.find(([key]) => key === tab)?.[1] ?? "Case home";
  const activeCaseDocuments = (file?.documents ?? []).filter(document => document.state !== "archived");
  const settledDocument = (document: Record<string, unknown>) => ["received", "uploaded", "verified", "completed"].includes(String(document.state));
  const outstandingDocuments = activeCaseDocuments.filter(document => !settledDocument(document)).length + checklist.filter(entry => entry.status !== "completed" && entry.status !== "waived").length;
  const nextWork =
    outstandingDocuments > 0
      ? `${outstandingDocuments} document${outstandingDocuments === 1 ? "" : "s"} still required`
      : stage === "enquiry"
        ? "Complete the client details and convert this enquiry"
        : stage === "student"
          ? direct
            ? "Prepare the visa matter and confirm the document plan"
            : "Create or update the first institution application"
          : stage === "application"
            ? "Review application progress and prepare the visa stage"
            : stage === "visa"
              ? needsExpiry
                ? "Record the visa expiry date before progressing"
                : "Monitor the visa decision and record every update"
              : stage === "deferred"
                ? "Review the deferment and resume the case when ready"
                : "Review the completed file and its final records";
  const tabCount = (key: CaseTab) => {
    if (key === "tasks") return file?.tasks.filter(task=>task.status!=="completed").length ?? 0;
    if (key === "applications") return file?.applications.length ?? 0;
    if (key === "family") return file?.dependants.length ?? 0;
    if (key === "documents") return outstandingDocuments;
    if (key === "communication") return file?.communications.length ?? 0;
    if (key === "finance") return file?.invoices.length ?? 0;
    return 0;
  };
  const navGroups: { label: string; tabs: CaseTab[] }[] = [
    {
      label: "Daily work",
      tabs: direct
        ? ["overview", "tasks", "visa", "documents", "communication"]
        : ["overview", "tasks", "applications", "visa", "documents", "communication"],
    },
    { label: "Client profile", tabs: ["client", "family", "history"] },
    { label: "Records", tabs: ["forms", "finance", "agreements", "timeline"] },
  ];
  const latestNote = file?.notes[0] ?? null;
  const openCaseTasks = (file?.tasks ?? [])
    .filter((task) => String(task.status ?? "open") !== "completed")
    .slice(0, 3);
  const recentActivity = (file?.timeline ?? []).slice(0, 5);
  const visibleActivity = (file?.timeline ?? []).filter(entry =>
    (activityFilter === "all" || ["note", "private_note"].includes(entry.kind)) &&
    (!noteSearch.trim() || `${entry.title} ${entry.detail || ""} ${entry.actorName}`.toLowerCase().includes(noteSearch.trim().toLowerCase())),
  );
  const overviewApplications = (file?.applications ?? []).slice(0, 2);
  const completedDocuments = activeCaseDocuments.filter(settledDocument).length;
  const latestCommunication = file?.communications[0] ?? null;
  const invoiceTotal = (file?.invoices ?? []).reduce(
    (sum, invoice) =>
      sum + Number(invoice.total ?? invoice.amount ?? invoice.total_amount ?? 0),
    0,
  );
  const invoicePaid = (file?.invoices ?? []).reduce(
    (sum, invoice) => sum + Number(invoice.paid ?? invoice.paid_amount ?? invoice.amount_paid ?? 0),
    0,
  );
  const invoiceOutstanding = Math.max(0, Math.round((invoiceTotal - invoicePaid) * 100) / 100);

  return (
    <div className={`drawerBackdrop${preview ? " recordPreviewBackdrop" : ""}`} onClick={close}>
      <aside ref={drawerRef} className={`caseDrawer wide${preview ? " recordPreview" : ""}`} role={preview ? "dialog" : undefined} aria-modal={preview && !copilot.isOpen ? true : undefined} aria-label={`${item.name} case preview`} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <div className="caseWindowTopbar">
          <Image src="/maximus-logo.svg" alt="Maximus Education and Migration" width={126} height={36} unoptimized />
          <span>
            {direct ? "Migration" : "Study abroad"}
          </span>
          <button type="button" onClick={close}>
            <ArrowLeft size={13} /> {preview ? "Close preview" : "Back to CRM"}
          </button>
          <b>{item.branch}</b>
          {caseId && <button className="ghostButton copilotTrigger" aria-expanded={copilot.isOpen} aria-controls="crm-copilot" onClick={copilot.toggle}><Sparkles size={16} />Copilot</button>}
          {preview && <button type="button" onClick={onExpand}>Open full case <ArrowRight size={14} /></button>}
        </div>
        <div className="drawerHead">
          <div>
            <span>{item.id}</span>
            {preview ? <h2>{item.name}</h2> : <h1>{item.name}</h1>}
            <div className="caseContactLine">
              {(text(client.email) || item.email) && <button type="button" onClick={() => onCaseAction(caseId ?? "", "message")}><Mail size={14} />{text(client.email) || item.email}</button>}
              {(text(client.mobile) || item.phone) && <a href={`tel:${text(client.mobile) || item.phone}`}>{text(client.mobile) || item.phone}</a>}
              {client.date_of_birth ? <span>Born {day(client.date_of_birth)}</span> : null}
            </div>
            <p className="caseIdentityMeta">
              <span className="caseStageBadge">{stageLabelFor(stage, direct)}</span>
              <span title={`Case shared with all staff in ${item.branch}`}><Building2 size={13} /> {item.branch} branch</span>
              {item.target && <span title={item.target}>{enquiryDestinationLabel({ destinationCountry: "", target: item.target })}</span>}
            </p>
          </div>
          <div className="drawerHeadActions">
            {viewOnly ? <span className="viewOnlyBadge" title="Your account can read this case but not change it">View only</span>
              : <button className="ghostButton" onClick={() => edit({ ...item, email: String(client.email ?? item.email), phone: String(client.mobile ?? item.phone), dob: String(client.date_of_birth ?? item.dob ?? ""), nationality: String(client.nationality ?? item.nationality ?? "") })} disabled={caseLoading || !canModify || !allowed(stageFunction(stage))}>
                <Pencil size={14} /> Edit case
              </button>}
            {canTransferBranch && caseId && <button className="ghostButton" onClick={() => setTransferOpen((value) => !value)} aria-expanded={transferOpen}><Building2 size={14} /> Transfer branch</button>}
            <button className="ghostButton dangerButton" onClick={() => remove(item.id)}><Trash2 size={14} /> {canArchive ? "Archive" : "Request archive"}</button>
          </div>
          <button
            className="iconButton"
            onClick={close}
            aria-label="Close case"
            title="Close case"
          >
            <X size={20} />
          </button>
        </div>

        {canTransferBranch && caseId && <CaseBranchTransfer
          caseId={caseId}
          branchId={item.branchId ?? null}
          branchName={item.branch}
          branches={branches}
          open={transferOpen}
          onClose={() => setTransferOpen(false)}
          onTransferred={async transfer => { await onBranchTransferred(transfer); await reload(); }}
        />}

        <div className="caseWorkspaceLayout">
          <aside className="caseLeftRail">
          <nav className="caseTabs" role="tablist" aria-label="Case sections">
            {compact ? (
              <>
                {shownTabs.map(([key, label]) => (
                  <button
                    key={key}
                    role="tab"
                    aria-selected={tab === key}
                    className={tab === key ? "active" : ""}
                    onClick={() => setTab(key)}
                  >
                    {label}
                    {tabCount(key) > 0 ? <b>{tabCount(key)}</b> : null}
                  </button>
                ))}
                {moreTabs.length > 0 && (
                  <select
                    className="caseTabsMore"
                    aria-label="More case sections"
                    title="More case sections"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) setTab(e.target.value as CaseTab);
                    }}
                  >
                    <option value="">More…</option>
                    {moreTabs.map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}{tabCount(key) > 0 ? ` (${tabCount(key)})` : ""}
                      </option>
                    ))}
                  </select>
                )}
              </>
            ) : (
              navGroups.map((group) => {
                const tabs = group.tabs
                  .map((key) => availableTabs.find(([candidate]) => candidate === key))
                  .filter(Boolean) as [CaseTab, string][];
                if (tabs.length === 0) return null;
                return (
                  <div className="caseNavGroup" key={group.label}>
                    <span>{group.label}</span>
                    {tabs.map(([key, label]) => (
                      <button
                        key={key}
                        role="tab"
                        aria-selected={tab === key}
                        className={tab === key ? "active" : ""}
                        onClick={() => setTab(key)}
                      >
                        <span>{label}</span>
                        {tabCount(key) > 0 ? <b>{tabCount(key)}</b> : null}
                      </button>
                    ))}
                  </div>
                );
              })
            )}
          </nav>
          </aside>

          <main className="caseWorkspaceContent">
            <header className="caseSectionHead">
              <div>
                <h2>{activeTabLabel}</h2>
                <p className="caseSectionDescription">{caseTabDescriptions[tab]}</p>
              </div>
            </header>

            {caseError && <div className="caseLoadState" role="alert"><span>{caseError}</span><button className="ghostButton" disabled={caseLoading} onClick={() => void reload()}>Retry loading case</button></div>}
            {caseNotice && <p className="caseRefreshState" role="status">{caseNotice}</p>}
            {actionError && <p className="caseWorkError" role="alert">{actionError}</p>}
            {!file && !caseError && <div className="caseLoadState" role="status">Loading this case’s records…</div>}
            {file && caseLoading && <p className="caseRefreshState" role="status">Updating this case… Your existing records remain visible.</p>}
            {file && <>

        {tab === "agreements" && caseId && <AgreementsPanel caseId={caseId} onChanged={refresh}/> }
        {tab === "forms" && caseId && <CaseFormsPanel caseId={caseId} onChanged={refresh}/> }
        {tab === "documents" && caseId && <AgreementsPanel caseId={caseId} noticesOnly/>}
        {tab === "tasks" && caseId && <TaskBoard caseId={caseId} branchId={String(file?.case.branch_id??"")||null} onChanged={async()=>{const loaded=await fetchCaseFile(caseId);setFile(loaded.file);setChecklist(loaded.checklist);await refresh();}}/>}
        {tab === "overview" && (
          <div className={`caseHome${direct ? " directCase" : ""}`}>
            <section className="lifecyclePanel">
              <div className="lifecycleHead"><span className="kicker">Case pipeline</span><strong>{stageLabelFor(stage, direct)}</strong><small>{stageFocusFor(stage, direct)}</small></div>
              <ol className="lifecycleTrack">
                {LIFECYCLE_STAGES.map((step) => (
                  <li
                    key={step}
                    className={`${stageChipState(step, stage)}${
                      step === "deferred" ? " parked" : ""
                    }`}
                  >
                    <span>{stageLabelFor(step, direct)}</span>
                  </li>
                ))}
              </ol>
              {needsExpiry && (
                <div className="lifecycleBlocker">
                  <p>
                    <AlertTriangle size={14} />
                    Record the current visa expiry before moving to Visa or Completed.
                  </p>
                  <div className="lifecycleBlockerRow">
                    <label htmlFor="lifecycleVisaExpiry">
                      Visa expiry date
                    </label>
                    <input
                      id="lifecycleVisaExpiry"
                      name="lifecycleVisaExpiry"
                      type="date"
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
                    />
                    <button
                      type="button"
                      className="ghostButton"
                      disabled={savingExpiry || !expiry}
                      onClick={() => void saveExpiry()}
                    >
                      {savingExpiry ? "Saving…" : "Record expiry"}
                    </button>
                  </div>
                </div>
              )}
              <details className="caseStageControls">
                <summary>Update stage or visa expiry <ChevronDown size={16} /></summary>
              {!lifecycleReady && (
                <p className="schemaNotice">
                  <AlertTriangle size={14} />
                  {schemaWarning}
                </p>
              )}
              <label className="lifecycleReason">
                Reason (optional)
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={
                    stage === "visa"
                      ? "e.g. Visa approved"
                      : stage === "deferred"
                        ? "e.g. Enrolled for the July intake"
                        : "e.g. Documents received"
                  }
                />
              </label>
              </details>
              <div className="lifecycleActions">
                {moves.map((next) => (
                  <button
                    key={next}
                    type="button"
                    className={
                      next === "completed" ? "primaryButton" : "ghostButton"
                    }
                    disabled={
                      moving !== "" ||
                      !lifecycleReady ||
                      needsExpiryFor(next) ||
                      !canModify
                    }
                    title={
                      !canModify
                        ? "You do not have access to modify this branch record."
                        : needsExpiryFor(next)
                          ? "Record the visa expiry date above first"
                          : undefined
                    }
                    onClick={() => void run(next)}
                  >
                    {next === "completed" ? (
                      <>
                        <Check size={15} />
                        Mark visa approved &amp; complete
                      </>
                    ) : next === "deferred" ? (
                      <>
                        <Clock3 size={15} />
                        Defer this case
                      </>
                    ) : stage === "completed" ? (
                      <>
                        <RefreshCw size={15} />
                        Reopen in {stageLabelFor(next, direct).toLowerCase()}
                      </>
                    ) : stage === "deferred" ? (
                      <>
                        <RefreshCw size={15} />
                        Resume in {stageLabelFor(next, direct).toLowerCase()}
                      </>
                    ) : (
                      <>
                        <ArrowRight size={15} />
                        Move to {stageLabelFor(next, direct).toLowerCase()}
                      </>
                    )}
                  </button>
                ))}
              </div>
            </section>
            <section className="caseWorkPanel agentClientPanel">
              <span className="kicker">Client profile</span>
              <h3>Client details</h3>
              <dl>
                <div><dt>Email</dt><dd>{text(client.email) || item.email || "Not recorded"}</dd></div>
                <div><dt>Mobile</dt><dd>{text(client.mobile) || item.phone || "Not recorded"}</dd></div>
                <div><dt>Date of birth</dt><dd>{day(client.date_of_birth) || "Not recorded"}</dd></div>
                <div><dt>Nationality</dt><dd>{text(client.nationality) || "Not recorded"}</dd></div>
                <div><dt>Current visa</dt><dd className={item.visaExpiry ? "" : "missingValue"}>{text(visa?.visa_type) || "Not recorded"}</dd></div>
              </dl>
              <button className="ghostButton" onClick={() => setTab("client")}>View full profile</button>
              {canModify && item.clientId && (
                <div className="handoverPanel">
                  <button
                    type="button"
                    className="ghostButton"
                    disabled={sendingPortalAccess}
                    onClick={async () => {
                      setSendingPortalAccess(true);
                      setPortalAccessResult(null);
                      try {
                        const response = await fetch("/api/crm/workspace", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            action: "send_portal_access",
                            clientId: item.clientId,
                          }),
                        });
                        const result = await response.json().catch(() => ({}));
                        setPortalAccessResult({
                          message: response.ok
                            ? result.message || "Portal access was sent."
                            : result.error || "Portal access could not be sent.",
                          setupLink: response.ok ? result.setupLink : undefined,
                        });
                      } catch {
                        setPortalAccessResult({
                          message: "Portal access could not be sent.",
                        });
                      } finally {
                        setSendingPortalAccess(false);
                      }
                    }}
                  >
                    <Send size={14} />
                    {sendingPortalAccess ? "Sending…" : "Send portal access"}
                  </button>
                  {portalAccessResult && (
                    <>
                      <strong>{portalAccessResult.message}</strong>
                      {portalAccessResult.setupLink && (
                        <>
                          <code>{portalAccessResult.setupLink}</code>
                          <small>
                            This link is shown once and is not stored anywhere
                            you can read it again.
                          </small>
                        </>
                      )}
                    </>
                  )}
                </div>
              )}
            </section>
            <div className="caseKeyTiles" data-stage={stage}>
            <section className="casePriorityBar">
              <div>
                <span className="kicker">Next action</span>
                <h3>{nextWork}</h3>
                <p>
                  {item.due ? `Due ${item.due}` : "No deadline set"}
                </p>
              </div>
              <button
                className="primaryButton"
                onClick={() =>
                  setTab(
                    outstandingDocuments > 0
                      ? "documents"
                      : direct
                        ? "visa"
                        : stage === "visa"
                          ? "visa"
                          : "applications",
                  )
                }
              >
                Open work area <ArrowRight size={15} />
              </button>
            </section>
            {allowed("documents")&&<section className="caseWorkPanel agentDocumentsPanel">
              <div className="caseWorkPanelHead">
                <div>
                  <span className="kicker">Documents</span>
                  <h3>{activeCaseDocuments.length ? `${completedDocuments} received · ${activeCaseDocuments.length - completedDocuments} requested` : "Documents & checklist"}</h3>
                </div>
                <button className={`${["student", "application"].includes(stage) || outstandingDocuments > 0 ? "primaryButton" : "ghostButton"} compactButton`} onClick={() => setTab("documents")}>
                  Request missing
                </button>
              </div>
              <div className="agentDocumentChips">
                {checklist.slice(0, 4).map((entry) => (
                  <span key={entry.id} className={entry.status === "completed" || entry.status === "waived" ? "done" : "missing"}>
                    {entry.title}
                  </span>
                ))}
                {activeCaseDocuments.slice(0, 4).map(document => <span key={String(document.id)} className={settledDocument(document) ? "done" : "missing"}>{text(document.display_name)}</span>)}
                {!checklist.length && !activeCaseDocuments.length ? <small>Add a request, upload a file or choose a checklist here.</small> : null}
              </div>
              <button className="ghostButton agentPanelFooter" onClick={() => setTab("documents")}>Open document workspace</button>
            </section>}
              {(allowed("visas")||allowed("direct_visas"))&&<section className="caseWorkPanel agentVisaPanel">
                <span className="kicker">Visa &amp; compliance</span>
                <h3>Visa details</h3>
                <div className={`agentAlert ${item.visaExpiry ? "ready" : ""}`}>
                  <strong>{item.visaExpiry ? `Visa expiry ${item.visaExpiry}` : "Visa type and expiry are not recorded."}</strong>
                  <small>{item.visaExpiry ? (stage === "visa" ? "Track the lodgement, any requests and the decision under Visa matter." : stage === "completed" ? "Granted. Keep the grant notice on the file." : "The case can progress to the visa stage.") : "This blocks movement to the visa stage."}</small>
                </div>
                <button className={`${stage === "visa" || (direct && stage !== "enquiry") || !item.visaExpiry ? "primaryButton" : "ghostButton"} compactButton`} onClick={() => setTab("visa")}>Record visa details</button>
              </section>}
              {(allowed("finance"))&&<section className="caseWorkPanel agentFinancePanel">
                <span className="kicker">Accounts</span>
                <h3>{invoiceOutstanding > 0 ? `$${invoiceOutstanding.toLocaleString()} outstanding` : file?.invoices.length ? "Paid in full" : "No invoices yet"}</h3>
                <div className="agentFinanceFacts">
                  <span><small>Invoices</small><strong>{file?.invoices.length ?? 0}</strong></span>
                  <span><small>Invoiced</small><strong>${invoiceTotal.toLocaleString()}</strong></span>
                  <span><small>Received</small><strong>${invoicePaid.toLocaleString()}</strong></span>
                </div>
                <button className={`${["application", "completed"].includes(stage) && invoiceOutstanding > 0 ? "primaryButton compactButton" : "ghostButton"}`} onClick={() => setTab("finance")}>Open finance</button>
              </section>}
            </div>

            <section className="caseWorkPanel caseAuditPanel">
              <div className="caseWorkPanelHead">
                <div>
                  <span className="kicker">Shared with your branch</span>
                  <h3>Notes & activity</h3>
                </div>
              </div>
              {canModify && <form
                className="caseQuickNote"
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (!newNote.trim()) return;
                  if (
                    await operation({
                      action: "case_note",
                      caseId,
                      body: newNote.trim(),
                    })
                  )
                    setNewNote("");
                }}
              >
                <input
                  value={newNote}
                  onChange={(event) => setNewNote(event.target.value)}
                  placeholder="Write a case note…"
                  aria-label="Add a shared case note"
                />
                <button className="primaryButton" disabled={working || !newNote.trim()}>
                  Save note
                </button>
              </form>}
              {latestNote && (
                <div className="caseLastNote">
                  <span>LAST NOTE</span>
                  <p>{latestNote.body}</p>
                  <small>{latestNote.sourceAuthorName} · {latestNote.sourceDateLabel || orgDateTime(latestNote.created_at)} · {item.branch}</small>
                </div>
              )}
              {openCaseTasks.length > 0 && (
                <div className="caseTaskSummary">
                  <strong>{openCaseTasks.length} open case task{openCaseTasks.length === 1 ? "" : "s"}</strong>
                  {openCaseTasks.map((task) => (
                    <div key={String(task.id)}>
                      <span>{String(task.title || "Case task")}</span>
                      <small>
                        {task.due_at ? `Due ${orgDate(task.due_at)}` : "No deadline"}
                        {task.priority ? ` · ${humanise(task.priority)} priority` : ""}
                      </small>
                    </div>
                  ))}
                </div>
              )}
              <ol className="caseAuditList">
                {recentActivity.map((entry) => (
                  <li key={entry.id}>
                    <span aria-hidden="true">
                      {entry.actorName
                        .split(" ")
                        .slice(0, 2)
                        .map((part) => part[0])
                        .join("")
                        .toUpperCase() || "S"}
                    </span>
                    <div>
                      <strong>{humanise(entry.title)}</strong>
                      <small>
                        {entry.actorName} · {entry.dateLabel || orgDateTime(entry.at)} · {item.branch}
                      </small>
                    </div>
                  </li>
                ))}
              </ol>
              <button className="ghostButton" onClick={() => setTab("timeline")}>
                View complete audit trail
              </button>
            </section>
            {!direct && allowed("applications") && (
              <section className="caseWorkPanel agentApplicationsPanel">
                <div className="caseWorkPanelHead">
                  <div>
                    <span className="kicker">Admissions</span>
                    <h3>Applications in progress</h3>
                  </div>
                  {canModify && <button className="primaryButton compactButton" onClick={() => setTab("applications")}>
                    <Plus size={13} /> Add application
                  </button>}
                </div>
                <div className="agentSummaryRows">
                  {overviewApplications.length ? overviewApplications.map((application) => (
                    <button key={String(application.id)} onClick={() => setTab("applications")}>
                      <span>
                        <strong>{text(application.course) || "Course application"}</strong>
                        <small>{text(application.institution) || "Institution not recorded"}</small>
                      </span>
                      <span>
                        <b>{humanise(application.status || "draft")}</b>
                        <small>{application.deadline_at ? `Due ${day(application.deadline_at)}` : "Open application"}</small>
                      </span>
                      <ArrowRight size={14} />
                    </button>
                  )) : (
                    <p className="caseWorkEmpty">No institution applications have been added yet.</p>
                  )}
                </div>
              </section>
            )}
            {allowed("communications")&&<section className="caseWorkPanel agentCommunicationPanel">
              <div className="caseWorkPanelHead">
                <div>
                  <span className="kicker">Communication</span>
                  <h3>Latest student conversation</h3>
                </div>
                <button className="ghostButton" onClick={() => setTab("communication")}>Open inbox</button>
              </div>
              {latestCommunication ? (
                <button className="agentMessagePreview" onClick={() => setTab("communication")}>
                  <span>{latestCommunication.sender.slice(0, 2).toUpperCase()}</span>
                  <div>
                    <strong>{latestCommunication.subject || "Student message"}</strong>
                    <p>{latestCommunication.body || "Open the conversation to read this message."}</p>
                    <small>{orgDateTime(latestCommunication.sentAt)}</small>
                  </div>
                  <b>Reply</b>
                </button>
              ) : (
                <p className="caseWorkEmpty">No messages have been recorded for this case.</p>
              )}
            </section>}
          </div>
        )}

        {tab === "client" && (
          <>
            {file?.client && <ClientProfileEditor key={String(client.id)} client={client} canModify={canModify&&allowed(stageFunction(stage))} onSave={intake} />}
            <FactList
              title="Case & enquiry"
              rows={[
                ["Matter type", item.matterType || "Not set"],
                [
                  "Service stream",
                  item.serviceType === "direct_visa"
                    ? "Migration"
                    : "Study abroad",
                ],
                ["Target", item.target],
                ["Enquiry status", item.enquiryStatus || item.stage],
                ["Detailed status", item.detailedStatus],
                ["Priority", humanise(item.priority)],
                ["Source", item.source],
                ["Campaign", item.campaign],
                ["Assigned staff", item.owner],
                ["Intake", item.intake],
                ["Partner / associate", item.partner],
                ["Latest follow-up", orgDateTime(item.nextFollowUpAt)],
                ["Updated", orgDateTime(item.updatedAt)],
                ["Highest qualification", item.highestQualification],
                ["Year passed", item.yearPassed],
                ["English test", item.testGiven],
                ["Spouse / dependant", item.spouseIncluded],
                ["Document summary", item.documentSummary],
                ["Deferral reason", item.deferReason],
                ["Lost reason", item.lostReason],
                ["Branch", item.branch],
                ["Visa expiry", item.visaExpiry],
                ["Opened", day(item.createdAt)],
                ["Completed", item.completedAt],
                ["Reopened", item.reopenedAt],
              ]}
            />
            <FactList
              title="Personal"
              rows={[
                ["Preferred name", client.preferred_name],
                ["Email", client.email],
                ["Mobile", client.mobile],
                ["Alternate mobile", (client.custom_fields as Record<string, unknown> | null)?.alternatePhone],
                ["Date of birth", day(client.date_of_birth)],
                ["Nationality", client.nationality],
                ["Country of birth", client.country_of_birth],
                ["Current country", client.current_country],
                ["Gender", client.gender],
                ["Marital status", humanise(client.marital_status)],
                ["Preferred language", client.preferred_language],
                ["CRM reference", client.crm_id],
                ["Source", client.source],
              ]}
            />
            <FactList
              title="Passport and consent"
              rows={[
                ["Passport country", client.passport_country],
                ["Passport number", client.passport_masked],
                ["Passport issue", (client.custom_fields as Record<string, unknown> | null)?.passportIssueDate ?? (client.custom_fields as Record<string, unknown> | null)?.passportIssue],
                ["Passport expiry", day(client.passport_expiry)],
                [
                  "Privacy consent",
                  client.privacy_consent_at ? orgDate(client.privacy_consent_at) : "",
                ],
                ["Marketing consent", client.marketing_consent ? "Yes" : "No"],
              ]}
            />
            <FactList
              title="Address and intake declarations"
              rows={[
                ["Street", (client.address as Record<string, unknown> | null)?.line1],
                ["City", (client.address as Record<string, unknown> | null)?.city],
                ["State / province", (client.address as Record<string, unknown> | null)?.state],
                ["Postcode", (client.address as Record<string, unknown> | null)?.postcode],
                ["Visited another country", (client.custom_fields as Record<string, unknown> | null)?.visitedOtherCountry],
                ["Travel country", (client.custom_fields as Record<string, unknown> | null)?.travelCountry],
                ["Travel date", (client.custom_fields as Record<string, unknown> | null)?.travelDate],
                ["Travel purpose", (client.custom_fields as Record<string, unknown> | null)?.travelPurpose],
                ["Visa refusal", (client.custom_fields as Record<string, unknown> | null)?.hasVisaRefusal],
                ["Refusal details", (client.custom_fields as Record<string, unknown> | null)?.refusalDetails],
                ["History gap", [(client.custom_fields as Record<string, unknown> | null)?.gapFrom, (client.custom_fields as Record<string, unknown> | null)?.gapTo].filter(Boolean).join(" to ")],
                ["Gap reason", (client.custom_fields as Record<string, unknown> | null)?.gapReason],
              ]}
              empty="No address, travel, refusal or gap information recorded."
            />
            {file?.intake.preferences && (
              <FactList
                title="Study preferences"
                rows={[
                  [
                    "Destinations",
                    (
                      file.intake.preferences.destination_countries as string[]
                    )?.join(", "),
                  ],
                  [
                    "Levels",
                    (file.intake.preferences.study_levels as string[])?.join(
                      ", ",
                    ),
                  ],
                  [
                    "Fields",
                    (file.intake.preferences.fields_of_study as string[])?.join(
                      ", ",
                    ),
                  ],
                  ["Budget", file.intake.preferences.annual_budget],
                  ["Funding", file.intake.preferences.funding_source],
                ]}
              />
            )}
            <LegacyDataPanel
              client={client}
              caseRecord={file?.case ?? {}}
            />
          </>
        )}

        {tab === "family" && (
          <FamilyTab
            dependants={file?.dependants ?? []}
            clientId={String(item.clientId ?? "")}
            working={working}
            onSave={casefile}
          />
        )}

        {tab === "history" && (
          <>
            <HistorySection
              title="Education"
              rows={file?.intake.education ?? []}
              columns={[
                ["Institution", "institution"],
                ["Qualification", "qualification"],
                ["From", "started_on"],
                ["To", "completed_on"],
                ["Result", "result"],
                ["Year passed", "details.yearOfPassing"],
                ["Backlogs", "details.backlogs"],
              ]}
              fields={[
                ["institution", "Institution", "text", true],
                ["qualification", "Qualification", "text", true],
                ["fieldOfStudy", "Field of study", "text", false],
                ["countryCode", "Country", "text", false],
                ["startedOn", "Started", "date", false],
                ["completedOn", "Completed", "date", false],
                ["result", "Result", "text", false],
                ["details.yearOfPassing", "Year of passing", "number", false],
                ["details.backlogs", "Backlogs / failed subjects", "number", false],
              ]}
              action="education"
              canModify={canModify}
              clientId={clientId}
              working={working}
              onSave={intake}
            />
            <HistorySection
              title="Employment"
              rows={file?.intake.employment ?? []}
              columns={[
                ["Employer", "employer"],
                ["Role", "job_title"],
                ["From", "started_on"],
                ["To", "ended_on"],
                ["Hours", "hours_per_week"],
                ["Experience", "details.totalExperience"],
              ]}
              fields={[
                ["employer", "Employer", "text", true],
                ["jobTitle", "Job title", "text", true],
                ["countryCode", "Country", "text", false],
                ["startedOn", "Started", "date", false],
                ["endedOn", "Ended", "date", false],
                ["hoursPerWeek", "Hours per week", "number", false],
                ["duties", "Duties", "text", false],
                ["details.totalExperience", "Total experience", "text", false],
              ]}
              action="employment"
              canModify={canModify}
              clientId={clientId}
              working={working}
              onSave={intake}
            />
            <HistorySection
              title="English tests"
              rows={file?.intake.tests ?? []}
              columns={[
                ["Test", "test_type"],
                ["Date", "test_date"],
                ["Overall", "overall"],
                ["Expires", "expires_on"],
              ]}
              fields={[
                ["testType", "Test type", "text", true],
                ["testDate", "Test date", "date", false],
                ["overall", "Overall", "number", false],
                ["listening", "Listening", "number", false],
                ["reading", "Reading", "number", false],
                ["writing", "Writing", "number", false],
                ["speaking", "Speaking", "number", false],
                ["referenceNumber", "Reference", "text", false],
                ["expiresOn", "Expires", "date", false],
              ]}
              action="english_test"
              canModify={canModify}
              clientId={clientId}
              working={working}
              onSave={intake}
            />
            <HistorySection
              title="Visa history"
              rows={file?.intake.visaHistory ?? []}
              columns={[
                ["Country", "country_code"],
                ["Visa", "visa_type"],
                ["Status", "status"],
                ["Granted", "granted_on"],
                ["Expires", "expires_on"],
              ]}
              fields={[
                ["countryCode", "Country", "text", true],
                ["visaType", "Visa type", "text", true],
                ["status", "Status", "text", true],
                ["appliedOn", "Applied", "date", false],
                ["grantedOn", "Granted", "date", false],
                ["expiresOn", "Expires", "date", false],
                ["refusalReason", "Refusal reason", "text", false],
              ]}
              action="visa_history"
              canModify={canModify}
              clientId={clientId}
              working={working}
              onSave={intake}
            />
          </>
        )}

        {tab === "applications" && (
          <ApplicationsTab
            applications={file?.applications ?? []}
            caseId={caseId ?? ""}
            working={working}
            onSave={casefile}
          />
        )}

        {tab === "visa" && (
          <VisaMatterTab
            matter={visa}
            caseId={caseId ?? ""}
            working={working}
            onSave={casefile}
          />
        )}

        {tab === "documents" && (
          <>
            <DocumentsPanel
              documents={file?.documents ?? []}
              caseId={caseId}
              clientId={text(client.id) || item.clientId}
              storageConnected={storageConnected}
              onChanged={reload}
            />
            <CaseDocumentRequests
              caseId={caseId || ""}
              clientId={text(client.id) || item.clientId || ""}
              templates={checklistTemplates}
              working={working}
              onSave={body => send("/api/crm/workspace", body)}
            />
            <section className="caseWorkPanel">
              <div className="caseWorkPanelHead">
                <span className="kicker">Case requirements</span>

              </div>
              {checklist.length === 0 ? (
                <p className="caseWorkEmpty">
                  Nothing on the checklist yet. Add the documents this case
                  needs.
                </p>
              ) : (
                <ul className="checklist">
                  {checklist.map((entry) => {
                    const settled =
                      entry.status === "completed" || entry.status === "waived";
                    return (
                      <li key={entry.id} className={settled ? "settled" : ""}>
                        <span className="checklistInfo">
                          <b>{entry.title}</b>
                          <small>
                            {entry.required ? "Required" : "Optional"}
                            {entry.due_at ? ` · due ${day(entry.due_at)}` : ""}
                            {settled ? ` · ${entry.status}` : ""}
                          </small>
                        </span>
                        {!settled && (
                          <span className="checklistActions">
                            <button
                              type="button"
                              className="ghostButton"
                              disabled={working}
                              onClick={() =>
                                void operation({
                                  action: "complete_checklist_item",
                                  id: entry.id,
                                })
                              }
                            >
                              <Check size={14} />
                              Received
                            </button>
                            <button
                              type="button"
                              className="ghostButton"
                              disabled={working}
                              onClick={() =>
                                void operation({
                                  action: "complete_checklist_item",
                                  id: entry.id,
                                  waived: true,
                                })
                              }
                            >
                              Waive
                            </button>
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              <form
                className="inlineAdd"
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (!newItem.trim()) return;
                  const values = new FormData(event.currentTarget);
                  if (
                    await operation({
                      action: "checklist_item",
                      caseId,
                      title: newItem.trim(),
                      itemType: "document",
                      required: values.get("required") === "on",
                      dueAt: values.get("dueAt"),
                    })
                  )
                    setNewItem("");
                }}
              >
                <input
                  value={newItem}
                  onChange={(event) => setNewItem(event.target.value)}
                  placeholder="Add a checklist requirement"
                  aria-label="Add a checklist item"
                />
                <input type="date" name="dueAt" aria-label="Checklist due date" />
                <label className="checklistRequired"><input type="checkbox" name="required" defaultChecked /> Required</label>
                <button
                  className="ghostButton"
                  disabled={working || !newItem.trim()}
                >
                  <Plus size={14} />
                  Add
                </button>
              </form>
            </section>

          </>
        )}

        {tab === "communication" && (
          <section className="caseWorkPanel">
            <div className="caseWorkPanelHead">
              <div>
                <span className="kicker">Shared client conversation</span>
                <h3>Email and messages</h3>
              </div>
              <div className="caseWorkPanelActions">
                <button className="ghostButton" disabled={syncingMail} onClick={() => void syncCaseMail()}>
                  <RefreshCw size={14} className={syncingMail ? "spin" : ""} />
                  {syncingMail ? "Checking Gmail…" : "Receive from Gmail"}
                </button>
                <button className="primaryButton" onClick={() => onCaseAction(caseId ?? "", "message")}>
                  <Plus size={14} /> New message
                </button>
              </div>
            </div>
            {(file?.communications ?? []).length === 0 ? (
              <p className="caseWorkEmpty">No communication is linked to this case yet.</p>
            ) : (
              <div className="communicationFeed">
                {(file?.communications ?? []).map((message) => (
                  <article key={message.id}>
                    <div><strong>{message.subject}</strong><Status value={message.status || message.direction} /></div>
                    <small>{message.sender} · {orgDateTime(message.sentAt)}</small>
                    <p>{message.body || "No preview available."}</p>
                    {message.direction === "outbound" && ["draft", "failed"].includes(message.status) && <button className="ghostButton" disabled={working} onClick={() => void send(message.channel === "whatsapp" ? "/api/crm/whatsapp" : message.channel === "sms" ? "/api/crm/sms" : "/api/crm/mailbox", { action: "send_message", messageId: message.id })}>Retry send</button>}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "timeline" && (
          <section className="caseWorkPanel">
            <div className="caseNotesHeading"><div><span className="kicker">Client history</span><h3>Notes & activity</h3><p>Keep the conversation, decisions and next steps together.</p></div><span className="caseNotesCount">{file?.notes.length ?? 0} notes</span></div>
            <form
              className="caseNoteComposer"
              onSubmit={async (event) => {
                event.preventDefault();
                if (!newNote.trim()) return;
                if (
                  await operation({
                    action: "case_note",
                    caseId,
                    body: newNote.trim(),
                  })
                )
                  setNewNote("");
              }}
            >
              <textarea
                value={newNote}
                onChange={(event) => setNewNote(event.target.value)}
                rows={4}
                placeholder="Record a call, advice given or an instruction received"
                aria-label="Add a file note"
              />
              <button
                className="primaryButton"
                disabled={working || !newNote.trim()}
              >
                <Plus size={14} />
                Record
              </button>
            </form>
            <CaseFollowUpForm caseId={caseId || ""} name={item.name} working={working} onSave={body => send("/api/crm/workspace", body)} />
            {(file?.tasks ?? []).filter(task => task.status !== "completed" && task.task_type === "follow_up").map(task => <article className="caseFollowUpEntry" key={String(task.id)}>
              <strong>{text(task.title)}</strong>
              <span>{orgDateTime(task.due_at) || "Date not recorded"}</span>
              {task.description ? <p>{text(task.description)}</p> : null}
            </article>)}
            <div className="caseNotesTools"><div role="group" aria-label="History type"><button type="button" aria-pressed={activityFilter === "all"} onClick={() => setActivityFilter("all")}>All activity</button><button type="button" aria-pressed={activityFilter === "notes"} onClick={() => setActivityFilter("notes")}>Notes only</button></div><input aria-label="Search notes and activity" placeholder="Search history or staff name" value={noteSearch} onChange={event => setNoteSearch(event.target.value)} /></div>
            {file && visibleActivity.length === 0 ? (
              <p className="caseWorkEmpty">{file.timeline.length ? "No history matches these filters." : "No notes or activity recorded yet."}</p>
            ) : (
              <ol className="timeline">
                {visibleActivity.map((entry) => (
                  <li key={entry.id} className={`kind-${entry.kind}`}>
                    <div>
                      <b>{humanise(entry.title)}</b>
                      {entry.detail && <p>{entry.detail}</p>}
                      <small>
                        {entry.actorName} · {entry.dateLabel ? `${entry.dateLabel} (old CRM)` : orgDateTime(entry.at)} · {item.branch}
                        {entry.kind === "private_note" ? " · private" : ""}
                      </small>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}

        {tab === "finance" && (
          <>
            {canModify && (
              <div className="caseWorkPanelHead">
                <span />
                <div className="caseWorkPanelActions">
                  <button
                    type="button"
                    className="ghostButton"
                    onClick={() => onCaseAction(caseId ?? "", "invoice")}
                  >
                    <Plus size={14} />
                    Create invoice
                  </button>
                </div>
              </div>
            )}
            <CaseInvoices
              invoices={file?.invoices ?? []}
              documents={file?.documents ?? []}
              caseId={caseId ?? ""}
              storageConnected={storageConnected}
              onChanged={reload}
            />
          </>
        )}

            </>}
          </main>
        </div>
      </aside>
    </div>
  );
}

/**
 * A history table with its own add form, so what the long intake form used to
 * ask for is captured here instead, as proper records.
 */
function HistorySection({
  title,
  rows,
  columns,
  fields,
  action,
  clientId,
  working,
  canModify = true,
  onSave,
}: {
  title: string;
  rows: Record<string, unknown>[];
  columns: [string, string][];
  fields: [string, string, string, boolean][];
  action: string;
  clientId: string;
  working: boolean;
  canModify?: boolean;
  onSave: (body: Record<string, unknown>) => Promise<boolean>;
}) {
  const [adding, setAdding] = useState(false);
  const [editingRow, setEditingRow] = useState<Record<string, unknown> | null>(null);
  const rowValue = (row: Record<string, unknown> | null, name: string) => {
    if (name.startsWith("details.")) {
      const details = row?.details as Record<string, unknown> | undefined;
      const field = name.slice(8);
      return details?.[field] ?? details?.[field.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`)] ?? "";
    }
    const key = name.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
    return row?.[key] ?? "";
  };
  return (
    <section className="caseWorkPanel">
      <span className="kicker">{title}</span>
      {rows.length === 0 ? (
        <p className="caseWorkEmpty">Nothing recorded yet.</p>
      ) : (
        <div className="recordTableWrap">
          <table className="recordTable">
            <thead>
              <tr>
                {columns.map(([label]) => (
                  <th key={label}>{label}</th>
                ))}
                {canModify && <th>Action</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={String(row.id ?? index)}>
                  {columns.map(([label, key]) => (
                    <td key={label}>{humanise(rowValue(row, key)) || "—"}</td>
                  ))}
                  {canModify && <td><button className="ghostButton" disabled={working} onClick={() => { setEditingRow(row); setAdding(true); }}>Edit</button></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {adding && canModify ? (
        <form
          key={String(editingRow?.id ?? "new")}
          className="stackedForm"
          onSubmit={async (event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const body: Record<string, unknown> = { action, clientId };
            if (editingRow?.id) body.rowId = editingRow.id;
            for (const [name, , kind] of fields) {
              const raw = data.get(name);
              if (raw === null) continue;
              const value = kind === "number" && raw !== "" ? Number(raw) : raw;
              if (name.startsWith("details.")) body.details = { ...(body.details as Record<string, unknown> ?? {}), [name.slice(8)]: value };
              else body[name] = value;
            }
            if (await onSave(body)) { setAdding(false); setEditingRow(null); }
          }}
        >
          {fields.map(([name, label, kind, requiredField]) => (
            <label key={name}>
              {label}
              {requiredField ? " *" : ""}
              {name === "countryCode" ? (
                <ComboBox name={name} required={requiredField} defaultValue={String(rowValue(editingRow, name))} options={COUNTRIES} placeholder="Select country" />
              ) : name === "testType" ? (
                <ComboBox name={name} required={requiredField} defaultValue={String(rowValue(editingRow, name))} options={["IELTS", "TOEFL", "PTE", "GRE", "GMAT", "SAT", "Duolingo", "CELPIP", "TOPIK", "JLPT", "Others"]} placeholder="Choose or type the test" />
              ) : (
              <input
                name={name}
                type={kind === "number" ? "number" : kind}
                step={kind === "number" ? "any" : undefined}
                required={requiredField}
                min={name === "details.backlogs" ? 0 : name === "details.yearOfPassing" ? 1900 : undefined}
                max={name === "details.yearOfPassing" ? 2200 : undefined}
                defaultValue={String(rowValue(editingRow, name))}
              />
              )}
            </label>
          ))}
          <div className="formActions">
            <button className="primaryButton" disabled={working}>
              <Plus size={15} />
              {editingRow ? "Save changes" : "Add"}
            </button>
            <button
              type="button"
              className="ghostButton"
              onClick={() => { setAdding(false); setEditingRow(null); }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : canModify ? (
        <button className="ghostButton" onClick={() => { setEditingRow(null); setAdding(true); }}>
          <Plus size={15} />
          Add {title.toLowerCase().replace(/s$/, "")}
        </button>
      ) : null}
    </section>
  );
}

function CaseInvoices({
  invoices,
  documents,
  caseId,
  storageConnected,
  onChanged,
}: {
  invoices: Record<string, unknown>[];
  documents: Record<string, unknown>[];
  caseId: string;
  storageConnected: boolean;
  onChanged: () => Promise<void>;
}) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const pdfFor = (invoiceId: string) =>
    documents.find((document) => {
      const metadata = (document.metadata as Record<string, unknown> | null) ?? {};
      return metadata.source === "invoice_pdf" && String(metadata.invoice_id) === invoiceId;
    });

  const storePdf = async (invoice: Record<string, unknown>, chosen: File) => {
    const invoiceId = String(invoice.id ?? "");
    if (chosen.type !== "application/pdf" && !chosen.name.toLowerCase().endsWith(".pdf")) {
      setError("Invoice attachments must be PDF files.");
      return;
    }
    setBusy(invoiceId);
    setError("");
    try {
      let documentId = String(pdfFor(invoiceId)?.id ?? "");
      if (!documentId) {
        const prepared = await fetch("/api/crm/casefile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "invoice_pdf_prepare", invoiceId, caseId }),
        });
        const preparedResult = await prepared.json().catch(() => ({}));
        if (!prepared.ok)
          throw new Error(preparedResult.error || "The invoice PDF slot could not be prepared.");
        documentId = String(preparedResult.documentId || "");
      }
      const upload = new FormData();
      upload.append("documentId", documentId);
      upload.append("file", chosen);
      const response = await fetch("/api/crm/documents", { method: "POST", body: upload });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The invoice PDF could not be stored.");
      await onChanged();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The invoice PDF could not be stored.");
    } finally {
      setBusy("");
    }
  };

  return (
    <section className="caseWorkPanel">
      <span className="kicker">Invoices</span>
      {invoices.length === 0 ? (
        <p className="caseWorkEmpty">No invoices raised for this case.</p>
      ) : (
        <div className="recordTableWrap">
          <table className="recordTable caseInvoiceTable">
            <thead>
              <tr>
                <th>Invoice</th><th>Type</th><th>Total</th><th>Paid</th><th>State</th><th>Due</th><th>PDF</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice) => {
                const invoiceId = String(invoice.id ?? "");
                const pdf = pdfFor(invoiceId);
                const stored = Boolean(pdf?.drive_file_id);
                return (
                  <tr key={invoiceId}>
                    <td>{humanise(invoice.invoice_number) || "—"}</td>
                    <td>{humanise(invoice.invoice_type)}</td>
                    <td>{String(invoice.currency || "AUD")} {Number(invoice.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td>{Number(invoice.paid || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td><Status value={String(invoice.state || "issued")} /></td>
                    <td>{day(invoice.due_on) || "Not set"}</td>
                    <td>
                      <div className="invoicePdfActions">
                        {stored ? (
                          <a className="ghostButton" href={`/api/crm/documents?documentId=${String(pdf?.id)}`}>
                            <Download size={13} /> View PDF
                          </a>
                        ) : null}
                        <label className={`ghostButton${!storageConnected ? " disabled" : ""}`}>
                          <Cloud size={13} />
                          {busy === invoiceId ? "Storing…" : stored ? "Replace" : "Add PDF"}
                          <input
                            type="file"
                            accept="application/pdf,.pdf"
                            disabled={!storageConnected || busy === invoiceId}
                            onChange={(event) => {
                              const chosen = event.target.files?.[0];
                              if (chosen) void storePdf(invoice, chosen);
                              event.currentTarget.value = "";
                            }}
                          />
                        </label>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {error ? <p className="caseWorkError">{error}</p> : null}
    </section>
  );
}

function DocumentsPanel({
  documents,
  caseId,
  clientId,
  storageConnected,
  onChanged,
}: {
  documents: Record<string, unknown>[];
  caseId?: string;
  clientId?: string;
  storageConnected: boolean;
  onChanged: () => Promise<void>;
}) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const store = async (documentId: string, chosen: File) => {
    setBusy(documentId);
    setError("");
    try {
      const body = new FormData();
      body.append("documentId", documentId);
      body.append("file", chosen);
      const response = await fetch("/api/crm/documents", {
        method: "POST",
        body,
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "The file was not stored.");
      await onChanged();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "The file was not stored.",
      );
    } finally {
      setBusy("");
    }
  };

  return (
    <section className="caseWorkPanel">
      <div className="caseWorkPanelHead">
        <div><span className="kicker">Documents</span><h3>Files & requests <span className="documentCount">{documents.length}</span></h3></div>
        {caseId && clientId && <label className={`ghostButton fileButton${storageConnected ? "" : " disabled"}`}>
          <Plus size={15} /> {busy === "new" ? "Preparing…" : "Upload document"}
          <input type="file" disabled={!storageConnected || Boolean(busy)} onChange={async event => {
            const chosen = event.target.files?.[0];
            event.target.value = "";
            if (!chosen) return;
            setBusy("new"); setError("");
            try {
              const prepared = await fetch("/api/crm/workspace", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "document", caseId, clientId, title: chosen.name, folder: "General", uploading: true }),
              });
              const result = await prepared.json();
              if (!prepared.ok || !result.documentId) throw new Error(result.error || "The document could not be prepared.");
              await onChanged();
              await store(String(result.documentId), chosen);
            } catch (reason) {
              setError(reason instanceof Error ? reason.message : "The document could not be uploaded.");
            } finally { setBusy(""); }
          }} />
        </label>}
      </div>
      {!storageConnected && (
        <p className="schemaNotice">
          <AlertTriangle size={14} />
          File storage is unavailable. Your document requests remain saved;
          an administrator can reconnect storage from Integrations.
        </p>
      )}
      {documents.length === 0 ? (
        <p className="caseWorkEmpty">
          No files or document requests yet. Upload a file or add a document request in this case.
        </p>
      ) : (
        <ul className="documentList">
          {documents.map((row) => {
            const id = String(row.id);
            const stored = Boolean(row.drive_file_id);
            const size = Number(row.size_bytes ?? 0);
            return (
              <li key={id}>
                <div className="docIcon">
                  <FileText size={17} />
                </div>
                <div className="documentMeta">
                  <b>{text(row.display_name)}</b>
                  <small>
                    {humanise(row.document_type)} · {humanise(row.state)}
                    {stored && size ? ` · ${(size / 1024).toFixed(0)} KB` : ""}
                    {row.version ? ` · Version ${text(row.version)}` : ""}
                  </small>
                  {(row.metadata as Record<string, unknown> | null)?.due_on ? <small>Due {orgDate((row.metadata as Record<string, unknown>).due_on)}</small> : null}
                  {(row.metadata as Record<string, unknown> | null)?.note ? <p>{text((row.metadata as Record<string, unknown>).note)}</p> : null}
                </div>
                {stored ? (
                  <DocumentActions id={id} name={text(row.display_name)} />
                ) : null}
                  <label
                    className={`ghostButton fileButton${
                      storageConnected ? "" : " disabled"
                    }`}
                  >
                    <Cloud size={14} />
                    {busy === id ? "Storing…" : stored ? "New version" : "Attach file"}
                    <input
                      type="file"
                      disabled={!storageConnected || busy === id}
                      onChange={(event) => {
                        const chosen = event.target.files?.[0];
                        event.target.value = "";
                        if (chosen) void store(id, chosen);
                      }}
                    />
                  </label>
              </li>
            );
          })}
        </ul>
      )}
      {error && <p className="caseWorkError">{error}</p>}
    </section>
  );
}

/** Records why a migration file record was withdrawn, rather than deleting it. */
function ArchiveForm({
  title,
  outcomes,
  working,
  onCancel,
  onConfirm,
}: {
  title: string;
  outcomes: string[];
  working: boolean;
  onCancel: () => void;
  onConfirm: (outcome: string, reason: string) => Promise<void>;
}) {
  return (
    <form
      className="stackedForm"
      onSubmit={async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        await onConfirm(
          String(data.get("outcome") ?? "withdrawn"),
          String(data.get("reason") ?? ""),
        );
      }}
    >
      <p className="caseWorkEmpty wideNote">
        {title}. Nothing is deleted: the record stays on the file with the
        reason, the date and who did it.
      </p>
      <label>
        Outcome
        <select name="outcome" defaultValue={outcomes[0]}>
          {outcomes.map((option) => (
            <option key={option} value={option}>
              {humanise(option)}
            </option>
          ))}
        </select>
      </label>
      <label className="wide">
        Reason *<input name="reason" required />
      </label>
      <div className="formActions">
        <button className="primaryButton" disabled={working}>
          <Check size={15} />
          Confirm
        </button>
        <button type="button" className="ghostButton" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function CourseApplicationFields() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CourseFinderCourse[]>([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const [institution, setInstitution] = useState("");
  const [course, setCourse] = useState("");
  const [campus, setCampus] = useState("");
  const [intake, setIntake] = useState("");
  const [selectedSource, setSelectedSource] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      if (query.trim().length < 2) {
        setResults([]);
        setSearching(false);
        return;
      }
      setSearching(true);
      try {
        const params = new URLSearchParams({ q: query.trim(), limit: "8", page: "1" });
        const response = await fetch(`/api/crm/course-finder?${params}`, { cache: "no-store", signal: controller.signal });
        const result = await response.json();
        if (response.ok) setResults(result.courses || []);
      } catch (reason) {
        if (!(reason instanceof DOMException && reason.name === "AbortError")) setResults([]);
      } finally {
        setSearching(false);
      }
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query]);

  const choose = (item: CourseFinderCourse) => {
    setInstitution(cleanCatalogueText(item.institution_name, ""));
    setCourse(cleanCatalogueText(item.name, ""));
    setCampus(cleanCatalogueText(item.campus || item.institution_city, ""));
    setIntake(cleanCatalogueText(item.intake_months, ""));
    setSelectedSource(item.catalogue_verified_at || item.source_updated_at || "");
    setQuery(`${cleanCatalogueText(item.institution_name, "")} · ${cleanCatalogueText(item.name, "")}`);
    setOpen(false);
  };

  return (
    <>
      <div className="courseApplicationPicker wide">
        <label htmlFor="application-course-search">Find a course in the catalogue</label>
        <div className="institutionPickerControl">
          <Search size={16} />
          <input id="application-course-search" value={query} onFocus={() => setOpen(true)} onChange={(event) => { setQuery(event.target.value); setOpen(true); }} placeholder="Search institution, course, campus or code…" autoComplete="off" />
          {searching && <RefreshCw className="spin" size={15} />}
        </div>
        {open && query.trim().length >= 2 && (
          <div className="courseApplicationOptions">
            {results.map((item) => (
              <button type="button" key={item.id} onClick={() => choose(item)}>
                <strong>{cleanCatalogueText(item.name)}</strong>
                <span>{cleanCatalogueText(item.institution_name)} · {cleanCatalogueText(item.country)} · {cleanCatalogueText(item.campus || item.institution_city, "Campus to confirm")}</span>
                <small>{[catalogueLevelLabel(item.level), item.intake_months, item.tuition_fee ? `${item.currency} ${Number(item.tuition_fee).toLocaleString()}` : null].filter(Boolean).join(" · ")}</small>
              </button>
            ))}
            {!searching && results.length === 0 && <p>No catalogue result. Broaden the search or enter the confirmed details below.</p>}
          </div>
        )}
        {selectedSource && <small className="catalogueSelectionSource"><Check size={13} /> Catalogue fields filled automatically · source checked {new Date(selectedSource).toLocaleDateString()}</small>}
      </div>
      <label>
        Institution *<input name="institution" required value={institution} onChange={(event) => setInstitution(event.target.value)} />
      </label>
      <label>
        Course *<input name="course" required value={course} onChange={(event) => setCourse(event.target.value)} />
      </label>
      <label>
        Campus<input name="campus" value={campus} onChange={(event) => setCampus(event.target.value)} />
      </label>
      <label>
        Intake<input name="intake" value={intake} onChange={(event) => setIntake(event.target.value)} placeholder="e.g. February 2027" />
      </label>
    </>
  );
}

function ApplicationsTab({
  applications,
  caseId,
  working,
  onSave,
}: {
  applications: Record<string, unknown>[];
  caseId: string;
  working: boolean;
  onSave: (body: Record<string, unknown>) => Promise<boolean>;
}) {
  const [adding, setAdding] = useState(false);
  const [archiving, setArchiving] = useState("");
  return (
    <section className="caseWorkPanel">
      <span className="kicker">Education applications</span>
      <p className="caseWorkEmpty">
        A student can hold several applications at once. Each carries its own
        institution, course, intake and status.
      </p>
      {applications.length > 0 && (
        <div className="recordTableWrap">
          <table className="recordTable">
            <thead>
              <tr>
                <th>Institution</th>
                <th>Course</th>
                <th>Intake</th>
                <th>Reference</th>
                <th>Partner / associate</th>
                <th>Status</th>
                <th>Deadline</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {applications.map((row) => (
                <tr key={String(row.id)}>
                  <td>{text(row.institution)}</td>
                  <td>{text(row.course)}</td>
                  <td>{text(row.intake) || "—"}</td>
                  <td>{text(row.application_reference) || "—"}</td>
                  <td>{[
                    text((row.details as Record<string, unknown> | null)?.partner),
                    text((row.details as Record<string, unknown> | null)?.associate),
                  ].filter(Boolean).join(" · ") || "—"}</td>
                  <td>
                    <select
                      value={text(row.status)}
                      disabled={working}
                      onChange={(event) =>
                        void onSave({
                          action: "application_update",
                          id: row.id,
                          status: event.target.value,
                        })
                      }
                    >
                      {!APPLICATION_STATUS_OPTIONS.includes(text(row.status)) && text(row.status) && (
                        <option value={text(row.status)}>{humanise(row.status)}</option>
                      )}
                      {APPLICATION_STATUS_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {humanise(option)}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>{day(row.deadline_at) || "—"}</td>
                  <td>
                    <button
                      className="ghostButton"
                      disabled={working}
                      onClick={() => setArchiving(String(row.id))}
                    >
                      Withdraw
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {archiving && (
        <ArchiveForm
          title="Withdraw this application"
          outcomes={["withdrawn", "rejected", "deferred", "removed_in_error"]}
          working={working}
          onCancel={() => setArchiving("")}
          onConfirm={async (outcome, reason) => {
            const ok = await onSave({
              action: "application_archive",
              id: archiving,
              outcome,
              reason,
            });
            if (ok) setArchiving("");
          }}
        />
      )}
      {adding ? (
        <form
          className="stackedForm"
          onSubmit={async (event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const ok = await onSave({
              action: "application_create",
              caseId,
              institution: data.get("institution"),
              course: data.get("course"),
              campus: data.get("campus"),
              intake: data.get("intake"),
              reference: data.get("reference"),
              status: data.get("status"),
              deadline: data.get("deadline"),
              submittedOn: data.get("submittedOn"),
              offerOn: data.get("offerOn"),
              coeOn: data.get("coeOn"),
              associate: data.get("associate"),
              partner: data.get("partner"),
              notes: data.get("notes"),
            });
            if (ok) setAdding(false);
          }}
        >
          <CourseApplicationFields />
          <label>
            Application reference
            <input name="reference" />
          </label>
          <label>
            Status
            <select name="status" defaultValue="draft">
              {APPLICATION_STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {humanise(option)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Deadline
            <input name="deadline" type="date" />
          </label>
          <label>
            Submitted date
            <input name="submittedOn" type="date" />
          </label>
          <label>
            Offer received date
            <input name="offerOn" type="date" />
          </label>
          <label>
            CoE received date
            <input name="coeOn" type="date" />
          </label>
          <label>
            Associate / sub-agent
            <input name="associate" />
          </label>
          <label>
            Institution partner
            <input name="partner" />
          </label>
          <label className="wide">
            Application notes
            <input name="notes" />
          </label>
          <div className="formActions">
            <button className="primaryButton" disabled={working}>
              <Plus size={15} />
              Add application
            </button>
            <button
              type="button"
              className="ghostButton"
              onClick={() => setAdding(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button className="ghostButton" onClick={() => setAdding(true)}>
          <Plus size={15} />
          Add application
        </button>
      )}
    </section>
  );
}

function VisaMatterTab({
  matter,
  caseId,
  working,
  onSave,
}: {
  matter: Record<string, unknown> | null;
  caseId: string;
  working: boolean;
  onSave: (body: Record<string, unknown>) => Promise<boolean>;
}) {
  const value = matter ?? {};
  return (
    <section className="caseWorkPanel">
      <span className="kicker">Visa matter</span>
      <form
        className="stackedForm"
        onSubmit={async (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          await onSave({
            action: "visa_matter_save",
            caseId,
            destinationCountry: data.get("destinationCountry"),
            subclass: data.get("subclass"),
            stream: data.get("stream"),
            status: data.get("status"),
            marn: data.get("marn"),
            lodgementReference: data.get("lodgementReference"),
            trn: data.get("trn"),
            bridgingVisa: data.get("bridgingVisa"),
            bridgingVisaGrantedOn: data.get("bridgingVisaGrantedOn"),
            currentVisaExpiry: data.get("currentVisaExpiry"),
            healthExamination: data.get("healthExamination"),
            biometrics: data.get("biometrics"),
            policeClearance: data.get("policeClearance"),
            skillsAssessment: data.get("skillsAssessment"),
            informationRequestedAt: data.get("informationRequestedAt"),
            informationDueAt: data.get("informationDueAt"),
            informationProvidedAt: data.get("informationProvidedAt"),
            lodgedAt: data.get("lodgedAt"),
            decisionAt: data.get("decisionAt"),
            outcome: data.get("outcome"),
            refusalReason: data.get("refusalReason"),
            conditions: String(data.get("conditions") ?? "")
              .split(",")
              .map((entry) => entry.trim())
              .filter(Boolean),
          });
        }}
      >
        <label>
          Destination country *
          <ComboBox
            name="destinationCountry"
            required
            defaultValue={text(value.destination_country) || "Australia"}
            options={COUNTRIES}
            placeholder="Select country"
          />
        </label>
        <label>
          Subclass
          <input
            name="subclass"
            placeholder="e.g. 500"
            defaultValue={text(value.visa_subclass)}
          />
        </label>
        <label>
          Stream
          <input name="stream" defaultValue={text(value.visa_stream)} />
        </label>
        <label>
          Status
          <input
            name="status"
            defaultValue={text(value.status) || "assessment"}
          />
        </label>
        <label>
          Responsible agent (MARN)
          <input
            name="marn"
            defaultValue={text(value.responsible_agent_marn)}
          />
        </label>
        <label>
          Lodgement reference
          <input
            name="lodgementReference"
            defaultValue={text(value.lodgement_reference)}
          />
        </label>
        <label>
          TRN
          <input name="trn" defaultValue={text(value.trn)} />
        </label>
        <label>
          Current visa expiry
          <input
            name="currentVisaExpiry"
            type="date"
            defaultValue={day(value.current_visa_expiry)}
          />
        </label>
        <label>
          Bridging visa
          <input name="bridgingVisa" defaultValue={text(value.bridging_visa)} />
        </label>
        <label>
          Bridging visa granted
          <input
            name="bridgingVisaGrantedOn"
            type="date"
            defaultValue={day(value.bridging_visa_granted_on)}
          />
        </label>
        {(
          [
            [
              "healthExamination",
              "Health examination",
              "health_examination_status",
            ],
            ["biometrics", "Biometrics", "biometrics_status"],
            ["policeClearance", "Police clearance", "police_clearance_status"],
            [
              "skillsAssessment",
              "Skills assessment",
              "skills_assessment_status",
            ],
          ] as [string, string, string][]
        ).map(([name, label, key]) => (
          <label key={name}>
            {label}
            {/* An imported answer that is not one of ours stays selectable. */}
            <select
              name={name}
              defaultValue={recordedChoice(CHECK_STATUS_OPTIONS, value[key], "not_started").value}
            >
              {recordedChoice(CHECK_STATUS_OPTIONS, value[key], "not_started").options.map((option) => (
                <option key={option} value={option}>
                  {humanise(option)}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Lodged
          <input
            name="lodgedAt"
            type="date"
            defaultValue={day(value.lodged_at)}
          />
        </label>
        <label>
          Further information requested (s56)
          <input
            name="informationRequestedAt"
            type="date"
            defaultValue={day(value.information_requested_at)}
          />
        </label>
        <label>
          Response due
          <input
            name="informationDueAt"
            type="date"
            defaultValue={day(value.information_due_at)}
          />
        </label>
        <label>
          Response provided
          <input
            name="informationProvidedAt"
            type="date"
            defaultValue={day(value.information_provided_at)}
          />
        </label>
        <label>
          Decision
          <input
            name="decisionAt"
            type="date"
            defaultValue={day(value.decision_at)}
          />
        </label>
        <label>
          Outcome
          <input name="outcome" defaultValue={text(value.outcome)} />
        </label>
        <label className="wide">
          Refusal reason
          <input
            name="refusalReason"
            defaultValue={text(value.refusal_reason)}
          />
        </label>
        <label className="wide">
          Visa conditions (comma separated)
          <input
            name="conditions"
            defaultValue={(value.visa_conditions as string[])?.join(", ") ?? ""}
            placeholder="e.g. 8105, 8202, 8501"
          />
        </label>
        <div className="formActions">
          <button className="primaryButton" disabled={working}>
            <Check size={15} />
            Save visa matter
          </button>
        </div>
      </form>
    </section>
  );
}

function FamilyTab({
  dependants,
  clientId,
  working,
  onSave,
}: {
  dependants: Record<string, unknown>[];
  clientId: string;
  working: boolean;
  onSave: (body: Record<string, unknown>) => Promise<boolean>;
}) {
  const [adding, setAdding] = useState(false);
  const [archiving, setArchiving] = useState("");
  return (
    <section className="caseWorkPanel">
      <span className="kicker">Family and dependants</span>
      <p className="caseWorkEmpty">
        Add a spouse, partner, children or other dependants. There is no limit,
        and each is a record of its own rather than a note on the client.
      </p>
      {dependants.length > 0 && (
        <div className="recordTableWrap">
          <table className="recordTable">
            <thead>
              <tr>
                <th>Relationship</th>
                <th>Name</th>
                <th>Date of birth</th>
                <th>Passport</th>
                <th>Included</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {dependants.map((row) => (
                <tr key={String(row.id)}>
                  <td>{humanise(row.relationship)}</td>
                  <td>{text(row.full_name)}</td>
                  <td>{day(row.date_of_birth) || "—"}</td>
                  {/* Only the masked form is ever sent to the browser. */}
                  <td>{text(row.passport_masked) || "—"}</td>
                  <td>{row.included_in_application ? "Yes" : "No"}</td>
                  <td>
                    <button
                      className="ghostButton"
                      disabled={working}
                      onClick={() => setArchiving(String(row.id))}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {archiving && (
        <ArchiveForm
          title="Remove this dependant from the file"
          outcomes={["withdrawn", "removed_in_error"]}
          working={working}
          onCancel={() => setArchiving("")}
          onConfirm={async (_outcome, reason) => {
            const ok = await onSave({
              action: "dependant_archive",
              id: archiving,
              reason,
            });
            if (ok) setArchiving("");
          }}
        />
      )}
      {adding ? (
        <form
          className="stackedForm"
          onSubmit={async (event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const ok = await onSave({
              action: "dependant_create",
              clientId,
              relationship: data.get("relationship"),
              fullName: data.get("fullName"),
              dateOfBirth: data.get("dateOfBirth"),
              passportNumber: data.get("passportNumber"),
              passportExpiry: data.get("passportExpiry"),
              nationality: data.get("nationality"),
              visaStatus: data.get("visaStatus"),
              included: data.get("included") === "on",
            });
            if (ok) setAdding(false);
          }}
        >
          <label>
            Relationship *
            <select name="relationship" defaultValue="spouse">
              {["spouse", "partner", "child", "parent", "sibling", "other"].map(
                (option) => (
                  <option key={option} value={option}>
                    {humanise(option)}
                  </option>
                ),
              )}
            </select>
          </label>
          <label>
            Full name *<input name="fullName" required />
          </label>
          <label>
            Date of birth
            <input name="dateOfBirth" type="date" />
          </label>
          <label>
            Nationality
            <ComboBox name="nationality" options={COUNTRIES} placeholder="Select country" />
          </label>
          <label>
            Passport number
            <input name="passportNumber" autoComplete="off" />
            <small className="fieldHint">
              Encrypted before it is stored. Only a masked form is displayed.
            </small>
          </label>
          <label>
            Passport expiry
            <input name="passportExpiry" type="date" />
          </label>
          <label>
            Current visa status
            <input name="visaStatus" />
          </label>
          <label className="checkboxLabel">
            <input name="included" type="checkbox" />
            Included in this application
          </label>
          <div className="formActions">
            <button className="primaryButton" disabled={working}>
              <Plus size={15} />
              Add dependant
            </button>
            <button
              type="button"
              className="ghostButton"
              onClick={() => setAdding(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button className="ghostButton" onClick={() => setAdding(true)}>
          <Plus size={15} />
          Add dependant
        </button>
      )}
    </section>
  );
}

function RecordModal({
  type,
  close,
  submit,
  cases,
  editing,
  branches,
  staff,
  saving,
  error,
  duplicates,
  onOpenExisting,
  onAddCase,
  onDifferentPerson,
  serviceMode,
  role,
  documents,
  checklistTemplates,
  presetCaseId,
}: {
  type: ModalType;
  close: () => void;
  submit: (e: FormEvent<HTMLFormElement>) => void;
  cases: CaseRecord[];
  editing: CaseRecord | null;
  branches: BranchRecord[];
  staff: StaffRecord[];
  saving: boolean;
  error: string;
  duplicates: DuplicateMatch[] | null;
  onOpenExisting: (clientId: string) => void;
  serviceMode: ServiceMode;
  onAddCase: (clientId: string) => void;
  onDifferentPerson: () => void;
  role: AppRole;
  documents: DocumentRecord[];
  checklistTemplates: ChecklistTemplateRecord[];
  presetCaseId?: string;
}) {
  const modalRef = useRef<HTMLDivElement | null>(null);
  useOverlayFocus(Boolean(type), modalRef, close);
  // Requesting a document from within the case it belongs to arrives with
  // the case already decided -- the case/client pickers below are only for
  // when a case was not already the thing on screen.
  const presetCase = presetCaseId
    ? cases.find((c) => (c.dbId || c.id) === presetCaseId)
    : undefined;
  const activeChecklistTemplates = checklistTemplates.filter((t) => t.active);
  // Uncontrolled radios left the Matter type select showing whatever it
  // defaulted to at mount: switching workspace here did nothing to it, so a
  // migration matter type stayed selected after switching to Study Abroad.
  // Controlled state keeps them in step; editing an existing case leaves the
  // matter type as recorded rather than resetting it on every stream toggle.
  // Declared ahead of the type guard below so hook order never depends on it.
  const [workspace, setWorkspace] = useState<"Study Abroad" | "Direct Visa">(
    editing
      ? editing.serviceType === "direct_visa" ? "Direct Visa" : "Study Abroad"
      : serviceMode === "direct_visa" ? "Direct Visa" : "Study Abroad",
  );
  const [matterType, setMatterType] = useState(
    editing?.matterType ||
      (workspace === "Direct Visa" ? "Migration enquiry" : "Education enquiry"),
  );
  // What the edit form's dropdowns open on: the status, source and matter type
  // already on file, including wording imported from the old CRM.
  const mainStatusChoice = recordedChoice(
    ENQUIRY_MAIN_STATUSES,
    editing?.enquiryStatus,
    "New Inquiry",
    { new: "New Inquiry", "no status": "New Inquiry" },
  );
  // The detailed status falls back to the main one when none was recorded.
  const detailStatusChoice = recordedChoice(
    ENQUIRY_DETAIL_STATUSES,
    editing && choiceKey(editing.detailedStatus) !== choiceKey(editing.enquiryStatus) &&
      choiceKey(editing.detailedStatus) !== choiceKey(mainStatusChoice.value)
      ? editing.detailedStatus
      : "",
    "No status",
  );
  const sourceChoice = recordedChoice(ENQUIRY_SOURCES, editing?.source);
  const matterTypeList: readonly string[] =
    workspace === "Direct Visa" ? DIRECT_VISA_MATTER_TYPES : STUDY_MATTER_TYPES;
  const matterTypeOptions =
    matterType && !matterTypeList.includes(matterType)
      ? [...matterTypeList, matterType]
      : matterTypeList;
  const [currentCountry, setCurrentCountry] = useState("");
  const [checklistCaseId, setChecklistCaseId] = useState("");
  const [checklistSelection, setChecklistSelection] = useState<Set<string>>(new Set());
  const [studyChoices, setStudyChoices] = useState<StudyChoiceDraft[]>([
    blankStudyChoice(),
  ]);
  const [educationRows, setEducationRows] = useState<EducationDraft[]>([
    blankEducation(),
  ]);
  const [employmentRows, setEmploymentRows] = useState<EmploymentDraft[]>([
    blankEmployment(),
  ]);
  const [intakeInstitutions, setIntakeInstitutions] = useState<CourseInstitution[]>([]);
  const [intakeCourses, setIntakeCourses] = useState<Record<string, CourseFinderCourse[]>>({});
  const [catalogueWarning, setCatalogueWarning] = useState("");
  const switchWorkspace = (next: "Study Abroad" | "Direct Visa") => {
    setWorkspace(next);
    if (!editing)
      setMatterType(next === "Direct Visa" ? "Migration enquiry" : "Education enquiry");
  };
  // The modal never unmounts between openings -- it just stops rendering --
  // so workspace/matterType state from the last time it was open would
  // otherwise leak into the next: editing one case after another, or
  // reopening "Create record" from a different workspace tab. Reset during
  // render when what the modal is open for changes, the pattern used
  // elsewhere in this file for the same shape of problem.
  const openKey = `${type ?? ""}:${editing?.id ?? ""}:${serviceMode}:${presetCaseId ?? ""}`;
  const [openFor, setOpenFor] = useState(openKey);
  if (openKey !== openFor) {
    setOpenFor(openKey);
    setCurrentCountry("");
    setChecklistCaseId(presetCaseId || "");
    setStudyChoices([blankStudyChoice()]);
    setEducationRows([blankEducation()]);
    setEmploymentRows([blankEmployment()]);
    setChecklistSelection(
      presetCaseId
        ? new Set(
            documents
              .filter(
                (document) =>
                  document.caseId === presetCaseId &&
                  document.checklistKey &&
                  document.status !== "archived",
              )
              .map((document) => String(document.checklistKey)),
          )
        : new Set(),
    );
    const nextWorkspace: "Study Abroad" | "Direct Visa" = editing
      ? editing.serviceType === "direct_visa" ? "Direct Visa" : "Study Abroad"
      : serviceMode === "direct_visa" ? "Direct Visa" : "Study Abroad";
    setWorkspace(nextWorkspace);
    setMatterType(
      editing?.matterType ||
        (nextWorkspace === "Direct Visa" ? "Migration enquiry" : "Education enquiry"),
    );
  }
  useEffect(() => {
    if (type !== "case" || editing || workspace !== "Study Abroad") return;
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch("/api/crm/course-finder?limit=100&page=1", {
          cache: "no-store",
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Course catalogue unavailable.");
        setIntakeInstitutions(result.institutions || []);
        const grouped: Record<string, CourseFinderCourse[]> = {};
        for (const course of (result.courses || []) as CourseFinderCourse[]) {
          grouped[course.institution_id] = [...(grouped[course.institution_id] || []), course];
        }
        setIntakeCourses(grouped);
        setCatalogueWarning("");
      } catch (reason) {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setCatalogueWarning("Course Finder could not be loaded. You can still type the institution and course manually.");
      }
    })();
    return () => controller.abort();
  }, [type, editing, workspace]);
  const loadInstitutionCourses = async (institutionId: string) => {
    if (!institutionId || intakeCourses[institutionId]) return;
    try {
      const response = await fetch(`/api/crm/course-finder?institution=${institutionId}&limit=100&page=1`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error();
      setIntakeCourses((current) => ({ ...current, [institutionId]: result.courses || [] }));
    } catch {
      setCatalogueWarning("Courses for that institution could not be loaded. You can still type the course manually.");
    }
  };
  if (!type) return null;
  const isClientAppointment = role === "client" && type === "appointment";
  const isClientMessage = role === "client" && type === "message";
  const clientCase = cases[0];
  const titles: Record<Exclude<ModalType, null>, string> = {
    case: editing ? "Edit record" : "Create record",
    task: "Create task",
    appointment: isClientAppointment
      ? "Request an appointment"
      : "Schedule appointment",
    document: "Request document",
    visaChecklist: "Document checklist",
    message: isClientMessage ? "Message your case team" : "Send case message",
    invoice: "Create invoice",
    template: "Create template",
    workflow: "Status configuration",
  };
  return (
    <div ref={modalRef} className="modalBackdrop" role="dialog" aria-modal="true" aria-label="Create or edit record" tabIndex={-1} onClick={close}>
      <form
        className={`recordModal ${type === "case" ? "intakeModal" : ""}`}
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
      >
        <header>
          <div>
            <span>
              {type === "case"
                ? "MAXIMUS COMPLETE INFORMATION CAPTURE"
                : isClientAppointment || isClientMessage
                  ? "MY MAXIMUS PORTAL"
                : "SECURE CRM RECORD"}
            </span>
            <h2>{titles[type]}</h2>
          </div>
          <button
            type="button"
            className="iconButton"
            onClick={close}
            aria-label="Close form"
            title="Close form"
          >
            <X size={20} />
          </button>
        </header>
        {duplicates && duplicates.length > 0 && (
          <section className="duplicateGate">
            <h3>
              <AlertTriangle size={16} />
              This looks like somebody you already have
            </h3>
            <p>
              Nothing has been created yet. Two files for one person split their
              documents, invoices and history, so choose what this is.
            </p>
            {duplicates.map((match) => (
              <div className="duplicateMatch" key={match.id}>
                <div>
                  <strong>{match.name || "Unnamed client"}</strong>
                  <small>
                    {[
                      match.reference,
                      match.email,
                      match.phone,
                      match.passport ? `Passport ${match.passport}` : "",
                      match.dateOfBirth ? `Born ${match.dateOfBirth}` : "",
                      `${match.caseCount} case${match.caseCount === 1 ? "" : "s"}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                  <small className="duplicateReason">
                    Matched on {match.reasons.join(", ")}
                  </small>
                </div>
                <div className="duplicateActions">
                  <button
                    type="button"
                    className="ghostButton"
                    onClick={() => onOpenExisting(match.id)}
                  >
                    Open existing client
                  </button>
                  <button
                    type="button"
                    className="primaryButton"
                    disabled={saving}
                    onClick={() => onAddCase(match.id)}
                  >
                    Add another case to this client
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              className="ghostButton duplicateContinue"
              disabled={saving}
              onClick={onDifferentPerson}
            >
              This is a genuinely different person — create the record
            </button>
          </section>
        )}
        <div className="formGrid">
          {type === "case" && (
            <div className="legacyIntake full">
              <section className="intakeMode">
                <span className="intakeModeLabel">Service stream</span>
                <label>
                  <input
                    type="radio"
                    name="workspace"
                    value="Study Abroad"
                    checked={workspace === "Study Abroad"}
                    onChange={() => switchWorkspace("Study Abroad")}
                  />
                  Study Abroad
                </label>
                <label>
                  <input
                    type="radio"
                    name="workspace"
                    value="Direct Visa"
                    checked={workspace === "Direct Visa"}
                    onChange={() => switchWorkspace("Direct Visa")}
                  />
                  Direct Visa
                </label>
              </section>
              <p className="modalNotice">
                <Check size={14} />
                {editing
                  ? "Update the case contact and workflow information here. Structured history remains available in the case workspace."
                  : "Capture the complete applicant picture now. Optional sections can be skipped and completed later without losing the case."}
              </p>
              <div className="intakeFields">
                <label>
                  Full name *
                  <input name="name" required defaultValue={editing?.name} />
                </label>
                <label>
                  Email *
                  <input
                    name="email"
                    type="email"
                    required
                    defaultValue={editing?.email}
                  />
                  {editing ? (
                    <small>All future messages for this case use this address automatically.</small>
                  ) : null}
                </label>
                <label>
                  Mobile *
                  <span className="phoneFieldPair">
                    <ComboBox key={`code-${openKey}`} name="phoneCountryCode" ariaLabel="Mobile country code" options={CALLING_CODES} defaultValue="+61" />
                    <input
                      name="phone"
                      required
                      defaultValue={editing?.phone}
                      placeholder="412 345 678"
                    />
                  </span>
                </label>
                <label>
                  Date of birth
                  <input name="dob" type="date" defaultValue={editing?.dob} />
                </label>
                <label>
                  Nationality
                  <ComboBox key={`nationality-${openKey}`} name="nationality" defaultValue={editing?.nationality || ""} options={COUNTRIES} placeholder="Select or type a country" />
                </label>
                <label>
                  Matter type *
                  <select
                    name="matterType"
                    required
                    value={matterType}
                    onChange={(e) => setMatterType(e.target.value)}
                  >
                    {matterTypeOptions.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Current visa expiry date
                  <input
                    name="visaExpiry"
                    type="date"
                    defaultValue={editing?.visaExpiry}
                  />
                  <small>Optional at enquiry. Required before moving the case to Visa.</small>
                </label>
                {/* Saving an edit never moved a case between branches; that is
                    the branch transfer on the case itself. */}
                {!editing && (
                  <label>
                    Branch
                    <select
                      name="branchId"
                      defaultValue=""
                    >
                      <option value="">Your own branch</option>
                      {branches.map((branch) => (
                        <option key={branch.id} value={branch.id}>
                          {branch.name}
                          {branch.code ? ` (${branch.code})` : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {editing?.ownerId ? (
                  <input type="hidden" name="ownerId" value={editing.ownerId} />
                ) : null}
                <label>
                  Course or visa target
                  <input
                    name="target"
                    defaultValue={editing?.target}
                    placeholder="e.g. Master of IT, Monash"
                  />
                </label>
                <label>
                  Main enquiry status
                  <select
                    name="stage"
                    defaultValue={mainStatusChoice.value}
                  >
                    {mainStatusChoice.options.map((status) => <option key={status} value={status}>{choiceLabel(status)}</option>)}
                  </select>
                </label>
                <label>
                  Detailed status
                  <select name="subStatus" defaultValue={detailStatusChoice.value}>
                    {detailStatusChoice.options.map((status) => <option key={status} value={status}>{choiceLabel(status)}</option>)}
                  </select>
                </label>
                <label>
                  Visa type
                  <ComboBox key={openKey} name="visaType" defaultValue={editing?.visaType || ""} options={COMMON_VISA_TYPES} placeholder="Select or type the visa type" />
                </label>
                <label>
                  Next follow-up
                  <input name="due" type="date" defaultValue={editing?.due} />
                </label>
                {!editing && <label>Follow-up time<input name="followUpTime" type="time" /></label>}
                {!editing && <label className="wide">Follow-up remarks<input name="followUpRemarks" placeholder="What must happen at the next contact" /></label>}
                {!editing && <label>First appointment date<input name="appointmentDate" type="date" /></label>}
                {!editing && <label>First appointment time<input name="appointmentTime" type="time" /></label>}
                {!editing && <label className="wide">Appointment remarks<input name="appointmentRemarks" placeholder="Purpose, preparation or location" /></label>}
                <label>
                  Source
                  <select name="source" defaultValue={sourceChoice.value}>
                    <option value="">Select source</option>
                    {sourceChoice.options.map((option) => <option key={option} value={option}>{choiceLabel(option)}</option>)}
                  </select>
                </label>
                <label>
                  Campaign / referral source
                  <input name="campaign" defaultValue={editing?.campaign} placeholder="e.g. August seminar or partner name" />
                </label>
                <label>
                  Lead score
                  <input name="leadScore" type="number" min="0" max="100" defaultValue={editing?.leadScore || ""} placeholder="Calculated automatically if blank" />
                </label>
                <label className="wide">
                  Lost / cancelled reason
                  <input name="lostReason" defaultValue={editing?.lostReason} placeholder="Required operational context when an enquiry is lost" />
                </label>
                <label className="wide">
                  Remarks
                  <input
                    name="remarks"
                    placeholder="Anything worth noting now"
                  />
                </label>
              </div>
              {!editing && (
                <div className="completeIntakeSections">
                  <details open>
                    <summary>Personal, contact and passport details</summary>
                    <div className="intakeFields">
                      <label>Alternate mobile<span className="phoneFieldPair"><ComboBox name="alternatePhoneCountryCode" ariaLabel="Alternate mobile country code" options={CALLING_CODES} defaultValue="+61" /><input name="alternatePhone" placeholder="412 345 678" /></span></label>
                      <label>Gender<select name="gender" defaultValue=""><option value="">Select gender</option><option>Male</option><option>Female</option><option>Other</option><option>Prefer not to say</option></select></label>
                      <label>Marital status<select name="maritalStatus" defaultValue=""><option value="">Select status</option><option>Single</option><option>Married</option><option>Divorced</option><option>Widowed</option><option>Separated</option></select></label>
                      <label>Country of birth<ComboBox name="countryOfBirth" options={COUNTRIES} placeholder="Select country" /></label>
                      <label>Current country<ComboBox name="currentCountry" value={currentCountry} onChange={setCurrentCountry} options={COUNTRIES} placeholder="Select country" /></label>
                      <label>Preferred language<ComboBox name="preferredLanguage" options={LANGUAGES} placeholder="Select language" /></label>
                      <label className="wide">Residential address<input name="addressLine" placeholder="Street address" /></label>
                      <label>City<input name="city" /></label>
                      <label>State / province<ComboBox name="state" options={stateOptions(currentCountry)} placeholder={currentCountry ? "Select or type" : "Select state or province"} /></label>
                      <label>Postcode<input name="postcode" /></label>
                      <label>Passport number<input name="passportNumber" autoComplete="off" /></label>
                      <label>Passport country<ComboBox name="passportCountry" options={COUNTRIES} placeholder="Select country" /></label>
                      <label>Passport issue date<input name="passportIssue" type="date" /></label>
                      <label>Passport expiry date<input name="passportExpiry" type="date" /></label>
                    </div>
                  </details>

                  <details open>
                    <summary>{workspace === "Direct Visa" ? "Migration history and declarations" : "Study preferences and proposed application"}</summary>
                    {workspace === "Study Abroad" ? (
                      <div className="intakeFields">
                        <label>Destination country<select name="destinationCountry" defaultValue=""><option value="">Select country</option>{DESTINATION_COUNTRIES.map((country) => <option key={country}>{country}</option>)}</select></label>
                        <label>Study level<select name="studyLevel" defaultValue=""><option value="">Select level</option><option>Certificate III</option><option>Certificate IV</option><option>Diploma</option><option>Advanced Diploma</option><option>Bachelor Degree</option><option>Graduate Certificate</option><option>Graduate Diploma</option><option>Master Degree</option><option>Master by Research</option><option>PhD</option></select></label>
                        <label>Second destination choice<select name="secondaryDestination" defaultValue=""><option value="">No second choice</option>{DESTINATION_COUNTRIES.map((country) => <option key={country}>{country}</option>)}</select></label>
                        <label>Annual budget<input name="annualBudget" type="number" min="0" step="0.01" /></label>
                        <label>Funding source<input name="fundingSource" /></label>
                        <label className="checkboxLabel"><input name="accommodationRequired" type="checkbox" />Accommodation required</label>
                        <label className="checkboxLabel"><input name="scholarshipRequired" type="checkbox" />Scholarship required</label>
                        <input type="hidden" name="studyChoicesJson" value={JSON.stringify(studyChoices)} />
                        <input type="hidden" name="preferredInstitution" value={studyChoices[0]?.institution || ""} />
                        <input type="hidden" name="preferredCourse" value={studyChoices[0]?.course || ""} />
                        <input type="hidden" name="applicationInstitution" value={studyChoices[0]?.institution || ""} />
                        <input type="hidden" name="applicationCourse" value={studyChoices[0]?.course || ""} />
                        <input type="hidden" name="intake" value={studyChoices[0]?.intake || ""} />
                        <input type="hidden" name="proposedCourseStart" value={studyChoices[0]?.start || ""} />
                        <input type="hidden" name="proposedCourseEnd" value={studyChoices[0]?.end || ""} />
                        <div className="repeatableIntakeList wide">
                          <div className="repeatableSectionHead">
                            <div><strong>Suggested universities and courses</strong><small>Add every option discussed with the client.</small></div>
                            <button type="button" className="ghostButton" onClick={() => setStudyChoices((rows) => [...rows, blankStudyChoice()])}><Plus size={14} /> Add another</button>
                          </div>
                          {catalogueWarning ? <p className="fieldHint">{catalogueWarning}</p> : null}
                          {studyChoices.map((choice, index) => {
                            const update = (changes: Partial<StudyChoiceDraft>) => setStudyChoices((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, ...changes } : row));
                            const courses = choice.institutionId ? intakeCourses[choice.institutionId] || [] : [];
                            return (
                              <fieldset className="repeatableIntakeRow" key={`study-choice-${index}`}>
                                <legend>Choice {index + 1}</legend>
                                <label>University / institution<ComboBox value={choice.institution} ariaLabel="University / institution" options={intakeInstitutions.map((institution) => ({ value: institution.name, hint: [institution.country, institution.city].filter(Boolean).join(" · ") }))} onChange={(next) => { const institution = intakeInstitutions.find((item) => item.name === next); update({ institution: next, institutionId: institution?.id || "", course: institution?.id === choice.institutionId ? choice.course : "" }); if (institution) void loadInstitutionCourses(institution.id); }} /></label>
                                <label>Course<ComboBox value={choice.course} ariaLabel="Course" options={courses.map((course) => ({ value: course.name, hint: [course.level, course.campus].filter(Boolean).join(" · ") }))} onChange={(next) => update({ course: next })} /></label>
                                <label>Campus<input value={choice.campus} onChange={(event) => update({ campus: event.target.value })} /></label>
                                <label>Intake<input value={choice.intake} onChange={(event) => update({ intake: event.target.value })} placeholder="e.g. February 2027" /></label>
                                <label>Proposed course start<input type="date" value={choice.start} onChange={(event) => update({ start: event.target.value })} /></label>
                                <label>Course end<input type="date" value={choice.end} onChange={(event) => update({ end: event.target.value })} /></label>
                                <label>Application reference<input value={choice.reference} onChange={(event) => update({ reference: event.target.value })} /></label>
                                <label>Application status<select value={choice.status} onChange={(event) => update({ status: event.target.value })}>{APPLICATION_STATUS_OPTIONS.map((option) => <option key={option} value={option}>{humanise(option)}</option>)}</select></label>
                                <label>Application deadline<input type="date" value={choice.deadline} onChange={(event) => update({ deadline: event.target.value })} /></label>
                                <label>Associate / sub-agent<input value={choice.associate} onChange={(event) => update({ associate: event.target.value })} /></label>
                                <label>Institution partner<input value={choice.partner} onChange={(event) => update({ partner: event.target.value })} /></label>
                                {studyChoices.length > 1 ? <button type="button" className="removeRepeatable" onClick={() => setStudyChoices((rows) => rows.filter((_, rowIndex) => rowIndex !== index))}>Remove choice</button> : null}
                              </fieldset>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="intakeFields">
                        <label>Destination country<select name="migrationDestination" defaultValue="Australia"><option>Australia</option>{DESTINATION_COUNTRIES.filter((country) => country !== "Australia").map((country) => <option key={country}>{country}</option>)}</select></label>
                        <label>Current visa status<input name="currentVisaStatus" /></label>
                        <label>Visited another country?<select name="visitedOtherCountry" defaultValue=""><option value="">Select</option><option value="yes">Yes</option><option value="no">No</option></select></label>
                        <label>Country visited<ComboBox name="travelCountry" options={COUNTRIES} placeholder="Select country" /></label>
                        <label>Date visited<input name="travelDate" type="date" /></label>
                        <label>Purpose of travel<input name="travelPurpose" /></label>
                        <label>Previous visa country<ComboBox name="previousVisaCountry" options={COUNTRIES} placeholder="Select country" /></label>
                        <label>Previous visa type<input name="previousVisaType" /></label>
                        <label>Previous visa outcome<select name="previousVisaOutcome" defaultValue=""><option value="">Select outcome</option><option>Approved</option><option>Rejected</option><option>Withdrawn</option><option>Pending</option></select></label>
                        <label>Previous application date<input name="previousVisaApplied" type="date" /></label>
                        <label>Any visa refusal?<select name="hasVisaRefusal" defaultValue=""><option value="">Select</option><option value="yes">Yes</option><option value="no">No</option></select></label>
                        <label className="wide">Refusal details<input name="refusalDetails" /></label>
                        <label>Gap from<input name="gapFrom" type="date" /></label>
                        <label>Gap to<input name="gapTo" type="date" /></label>
                        <label className="wide">Study / work gap reason<input name="gapReason" /></label>
                      </div>
                    )}
                  </details>

                  <details>
                    <summary>Education, English test and employment</summary>
                    <div className="intakeFields">
                      <input type="hidden" name="educationRowsJson" value={JSON.stringify(educationRows)} />
                      <input type="hidden" name="educationInstitution" value={educationRows[0]?.institution || ""} />
                      <input type="hidden" name="qualification" value={educationRows[0]?.qualification || ""} />
                      <div className="repeatableIntakeList wide">
                        <div className="repeatableSectionHead"><div><strong>Academic history</strong><small>Add every qualification from the legacy record.</small></div><button type="button" className="ghostButton" onClick={() => setEducationRows((rows) => [...rows, blankEducation()])}><Plus size={14} /> Add qualification</button></div>
                        {educationRows.map((education, index) => {
                          const update = (changes: Partial<EducationDraft>) => setEducationRows((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, ...changes } : row));
                          return <fieldset className="repeatableIntakeRow" key={`education-${index}`}><legend>Qualification {index + 1}</legend>
                            <label>Qualification<input value={education.qualification} onChange={(event) => update({ qualification: event.target.value })} /></label>
                            <label>Institution / board<input value={education.institution} onChange={(event) => update({ institution: event.target.value })} /></label>
                            <label>Subjects / stream<input value={education.field} onChange={(event) => update({ field: event.target.value })} /></label>
                            <label>Country<ComboBox value={education.country} onChange={(next) => update({ country: next })} options={COUNTRIES} ariaLabel="Country" placeholder="Select country" /></label>
                            <label>Started<input type="date" value={education.start} onChange={(event) => update({ start: event.target.value })} /></label>
                            <label>Year passed / completed<input type="date" value={education.end} onChange={(event) => update({ end: event.target.value })} /></label>
                            <label>Percentage / grade<input value={education.result} onChange={(event) => update({ result: event.target.value })} /></label>
                            <label>Backlogs / failed subjects<input type="number" min="0" value={education.backlogs} onChange={(event) => update({ backlogs: event.target.value })} /></label>
                            {educationRows.length > 1 ? <button type="button" className="removeRepeatable" onClick={() => setEducationRows((rows) => rows.filter((_, rowIndex) => rowIndex !== index))}>Remove qualification</button> : null}
                          </fieldset>;
                        })}
                      </div>
                      <label>English test<select name="testType" defaultValue=""><option value="">No test recorded</option><option>IELTS</option><option>PTE</option><option>TOEFL</option><option>Duolingo</option><option>CELPIP</option><option>OET</option></select></label>
                      <label>Test date<input name="testDate" type="date" /></label>
                      <label>Overall<input name="testOverall" type="number" step="0.01" /></label>
                      <label>Listening<input name="testListening" type="number" step="0.01" /></label>
                      <label>Reading<input name="testReading" type="number" step="0.01" /></label>
                      <label>Writing<input name="testWriting" type="number" step="0.01" /></label>
                      <label>Speaking<input name="testSpeaking" type="number" step="0.01" /></label>
                      <label>Aptitude test<select name="aptitudeTestType" defaultValue=""><option value="">No aptitude test</option><option>GRE</option><option>GMAT</option><option>SAT</option><option>Other</option></select></label>
                      <label>Test date<input name="aptitudeTestDate" type="date" /></label>
                      <label>Overall score<input name="aptitudeOverall" type="number" step="0.01" /></label>
                      <label>Quantitative<input name="aptitudeQuantitative" type="number" step="0.01" /></label>
                      <label>Analytical<input name="aptitudeAnalytical" type="number" step="0.01" /></label>
                      <label>Verbal<input name="aptitudeVerbal" type="number" step="0.01" /></label>
                      <input type="hidden" name="employmentRowsJson" value={JSON.stringify(employmentRows)} />
                      <input type="hidden" name="employer" value={employmentRows[0]?.employer || ""} />
                      <input type="hidden" name="jobTitle" value={employmentRows[0]?.position || ""} />
                      <div className="repeatableIntakeList wide">
                        <div className="repeatableSectionHead"><div><strong>Work experience</strong><small>Total experience is calculated from the dates supplied.</small></div><button type="button" className="ghostButton" onClick={() => setEmploymentRows((rows) => [...rows, blankEmployment()])}><Plus size={14} /> Add employer</button></div>
                        {employmentRows.map((employment, index) => {
                          const update = (changes: Partial<EmploymentDraft>) => setEmploymentRows((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, ...changes } : row));
                          const start = employment.start ? new Date(employment.start) : null;
                          const end = employment.end ? new Date(employment.end) : new Date();
                          const months = start && !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) ? Math.max(0, (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth()) : 0;
                          return <fieldset className="repeatableIntakeRow" key={`employment-${index}`}><legend>Employment {index + 1}</legend>
                            <label>Company name<input value={employment.employer} onChange={(event) => update({ employer: event.target.value })} /></label>
                            <label>Position<input value={employment.position} onChange={(event) => update({ position: event.target.value })} /></label>
                            <label>Country<ComboBox value={employment.country} onChange={(next) => update({ country: next })} options={COUNTRIES} ariaLabel="Country" placeholder="Select country" /></label>
                            <label>Start date<input type="date" value={employment.start} onChange={(event) => update({ start: event.target.value })} /></label>
                            <label>End date<input type="date" value={employment.end} onChange={(event) => update({ end: event.target.value })} /></label>
                            <label>Total experience<input value={months ? `${Math.floor(months / 12)}y ${months % 12}m` : ""} readOnly /></label>
                            <label>Hours per week<input type="number" step="0.5" min="0" value={employment.hours} onChange={(event) => update({ hours: event.target.value })} /></label>
                            <label className="wide">Main duties<input value={employment.duties} onChange={(event) => update({ duties: event.target.value })} /></label>
                            {employmentRows.length > 1 ? <button type="button" className="removeRepeatable" onClick={() => setEmploymentRows((rows) => rows.filter((_, rowIndex) => rowIndex !== index))}>Remove employment</button> : null}
                          </fieldset>;
                        })}
                      </div>
                    </div>
                  </details>

                  <details>
                    <summary>Spouse, partner and child</summary>
                    <div className="intakeFields">
                      <label>Spouse / partner full name<input name="spouseFullName" /></label>
                      <label>Date of birth<input name="spouseDob" type="date" /></label>
                      <label>Email<input name="spouseEmail" type="email" /></label>
                      <label>Mobile<input name="spousePhone" /></label>
                      <label>Nationality<ComboBox name="spouseNationality" options={COUNTRIES} placeholder="Select country" /></label>
                      <label>Passport number<input name="spousePassport" autoComplete="off" /></label>
                      <label>Passport issue date<input name="spousePassportIssue" type="date" /></label>
                      <label>Passport expiry<input name="spousePassportExpiry" type="date" /></label>
                      <label>Visa status<input name="spouseVisaStatus" /></label>
                      <label>Visa expiry<input name="spouseVisaExpiry" type="date" /></label>
                      <label>Marriage date<input name="marriageDate" type="date" /></label>
                      <label>Marriage type<input name="marriageType" placeholder="Arranged, civil or other" /></label>
                      <label>Marriage registration<select name="marriageRegistered" defaultValue=""><option value="">Select</option><option value="yes">Registered</option><option value="no">Not registered</option></select></label>
                      <label className="checkboxLabel"><input name="spouseIncluded" type="checkbox" />Included in this application</label>
                      <label>Child full name<input name="childFullName" /></label>
                      <label>Child date of birth<input name="childDob" type="date" /></label>
                      <label>Child nationality<ComboBox name="childNationality" options={COUNTRIES} placeholder="Select country" /></label>
                      <label className="checkboxLabel"><input name="childIncluded" type="checkbox" />Child included in this application</label>
                    </div>
                    <small>Additional family members can be added as individual records in the case workspace.</small>
                  </details>
                </div>
              )}
            </div>
          )}
          {type === "task" && (
            <>
              <label className="full">
                Task title
                <input name="title" required />
              </label>
              <label className="full">
                Description
                <textarea name="description" placeholder="What needs to be done and what a colleague needs to know" />
              </label>
              <label>
                Case
                <CasePicker cases={cases} emptyLabel="General" />
              </label>
              <label>
                Due date
                <input name="due" type="date" />
              </label>
              <label>
                Priority
                <select name="priority" defaultValue="medium">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </label>
              <label>
                Task type
                <select name="taskType" defaultValue="case_work">
                  <option value="case_work">Case work</option>
                  <option value="follow_up">Follow-up</option>
                  <option value="documents">Documents</option>
                  <option value="application">Application</option>
                  <option value="visa">Visa</option>
                  <option value="finance">Finance</option>
                  <option value="internal">Internal</option>
                </select>
              </label>
              <label>
                Responsible staff
                <select name="assignedTo" defaultValue="">
                  <option value="">Me</option>
                  {staff.map((person) => (
                    <option key={person.id} value={person.id}>{person.display_name}</option>
                  ))}
                </select>
                <small>The whole branch can still see case-linked work.</small>
              </label>
            </>
          )}
          {type === "appointment" && (
            <>
              <label className="full">
                {isClientAppointment
                  ? "What would you like to discuss?"
                  : "Title"}
                <input name="title" required />
              </label>
              {isClientAppointment && cases.length === 1 ? (
                <label>
                  Case
                  <input value={`${clientCase.name} · ${clientCase.id}`} disabled />
                  <input
                    type="hidden"
                    name="caseId"
                    value={clientCase.dbId || clientCase.id}
                  />
                </label>
              ) : (
                <label>
                  {isClientAppointment ? "Case" : "Linked case"}
                  {isClientAppointment ? (
                    <select name="caseId" required>
                      <option value="">Select your case</option>
                      {cases.map((c) => (
                        <option key={c.id} value={c.dbId || c.id}>
                          {`${c.name} · ${c.id}`}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <CasePicker cases={cases} emptyLabel="Internal appointment" />
                  )}
                </label>
              )}
              <label>
                {isClientAppointment ? "Preferred date" : "Date"}
                <input name="date" type="date" required />
              </label>
              <label>
                {isClientAppointment ? "Preferred time" : "Time"}
                <input name="time" type="time" required />
              </label>
              <label>
                {isClientAppointment ? "Appointment reason" : "Type"}
                <select name="appointmentType">
                  <option>Counselling</option>
                  <option>Document review</option>
                  <option>Visa consultation</option>
                  {isClientAppointment ? (
                    <>
                      <option>Application update</option>
                      <option>Other</option>
                    </>
                  ) : (
                    <option>Internal meeting</option>
                  )}
                </select>
              </label>
              {isClientAppointment && !clientCase ? (
                <p className="formError full" role="alert">
                  Your login is not linked to a case yet. Please contact your
                  Maximus case team before requesting an appointment.
                </p>
              ) : null}
            </>
          )}
          {type === "document" && (
            <>
              <label>
                Document title
                <input name="title" required />
              </label>
              {presetCase ? (
                <label>
                  Client
                  <input value={presetCase.name} disabled />
                  <input type="hidden" name="clientId" value={presetCase.clientId || ""} />
                  <input type="hidden" name="caseId" value={presetCase.dbId || presetCase.id} />
                </label>
              ) : (
                <label>
                  Client
                  <select name="clientId" required>
                    <option value="">Select client</option>
                    {cases.map((c) => (
                      <option key={c.id} value={c.clientId}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Folder
                <input name="folder" placeholder="e.g. Identity documents" />
              </label>
              <label className="wide">
                Note for the client
                <input
                  name="documentNote"
                  placeholder="e.g. Certified colour copy of the passport bio page"
                />
              </label>
              <p className="modalNotice">
                <AlertTriangle size={14} />
                The request stays on the selected case. Attach the file from its
                Documents section when it arrives.
              </p>
            </>
          )}
          {type === "visaChecklist" && (
            <>
              {presetCase ? (
                <label className="full">
                  Case
                  <input value={`${presetCase.name} · ${presetCase.id}`} disabled />
                  <input type="hidden" name="caseId" value={checklistCaseId} />
                </label>
              ) : (
                <label className="full">
                  Case
                  <select
                    name="caseId"
                    required
                    value={checklistCaseId}
                    onChange={(event) => {
                      const caseId = event.target.value;
                      setChecklistCaseId(caseId);
                      setChecklistSelection(
                        new Set(
                          documents
                            .filter(
                              (document) =>
                                document.caseId === caseId &&
                                document.checklistKey &&
                                document.status !== "archived",
                            )
                            .map((document) => String(document.checklistKey)),
                        ),
                      );
                    }}
                  >
                    <option value="">Select a case</option>
                    {cases.map((c) => (
                      <option key={c.id} value={c.dbId || c.id}>
                        {c.name} · {c.id}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Due date for requested items
                <input name="due" type="date" />
              </label>
              <label className="full">
                Instructions for the client
                <textarea name="documentNote" placeholder="Add certification, translation or file-quality instructions that apply to this request." />
              </label>
              <p className="modalNotice full">
                <FileCheck2 size={14} />
                Tick only documents relevant to this matter. Ticked items appear in the client portal; unticked, unfulfilled checklist requests are withdrawn. Uploaded and verified records are never deleted.
              </p>
              {activeChecklistTemplates.length === 0 && (
                <p className="caseWorkEmpty full">
                  No checklist items are set up yet. Add some on the Statuses
                  &amp; document checklists screen first.
                </p>
              )}
              <div className="visaChecklist full">
                {[...new Set(activeChecklistTemplates.map((item) => item.category))].map((category) => (
                  <fieldset key={category}>
                    <legend>{category}</legend>
                    {activeChecklistTemplates.filter((item) => item.category === category).map((item) => (
                      <label className="checklistChoice" key={item.key}>
                        <input
                          name={`visaDoc_${item.key}`}
                          type="checkbox"
                          checked={checklistSelection.has(item.key)}
                          onChange={(event) => {
                            const next = new Set(checklistSelection);
                            if (event.target.checked) next.add(item.key);
                            else next.delete(item.key);
                            setChecklistSelection(next);
                          }}
                        />
                        <span><strong>{item.title}</strong><small>{item.guidance}</small></span>
                      </label>
                    ))}
                  </fieldset>
                ))}
              </div>
            </>
          )}
          {type === "message" && (
            <>
              {!isClientMessage ? (
                <label>
                  Channel
                  <select name="channel" defaultValue="email">
                    <option value="email">Email</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="sms">SMS</option>
                  </select>
                </label>
              ) : null}
              {isClientMessage ? (
                <label>
                  To
                  <input value="Your Maximus case team" disabled />
                </label>
              ) : presetCase ? (
                <label>
                  Client
                  <input value={presetCase.name} disabled />
                  <input type="hidden" name="caseId" value={presetCase.dbId || presetCase.id} />
                </label>
              ) : null}
              {!isClientMessage && !presetCase ? (
                <label>
                  Case
                  <CasePicker cases={cases} required />
                </label>
              ) : null}
              {!isClientMessage ? (
                <p className="modalNotice full">
                  <Mail size={14} />
                  The recipient is taken automatically from this client&apos;s case profile—email for Email and mobile for WhatsApp. Edit the case profile if either changes.
                </p>
              ) : null}
              {isClientMessage && cases.length === 1 ? (
                <label>
                  Case
                  <input value={`${clientCase.name} · ${clientCase.id}`} disabled />
                  <input
                    type="hidden"
                    name="caseId"
                    value={clientCase.dbId || clientCase.id}
                  />
                </label>
              ) : isClientMessage ? (
                <label>
                  {isClientMessage ? "Case" : "Linked case"}
                  <select
                    name="caseId"
                    required={isClientMessage}
                    defaultValue={presetCase?.dbId || presetCase?.id || ""}
                  >
                    <option value="">
                      {isClientMessage ? "Select your case" : "None"}
                    </option>
                    {cases.map((c) => (
                      <option key={c.id} value={c.dbId || c.id}>
                        {isClientMessage ? `${c.name} · ${c.id}` : c.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              <label className="full">
                Subject
                <input name="subject" required />
              </label>
              <label className="full">
                Message
                <textarea name="body" required />
              </label>
              {isClientMessage && !clientCase ? (
                <p className="formError full" role="alert">
                  Your login is not linked to a case yet. Please contact Maximus
                  directly so the case team can connect your portal.
                </p>
              ) : null}
            </>
          )}
          {type === "invoice" && (
            <>
              {presetCase ? (
                <label>
                  Case
                  <input value={`${presetCase.name} · ${presetCase.id}`} disabled />
                  <input type="hidden" name="caseId" value={presetCase.dbId || presetCase.id} />
                </label>
              ) : (
                <label>
                  Case
                  <CasePicker cases={cases} required />
                </label>
              )}
              <label>
                Invoice type
                <select name="invoiceType" defaultValue="professional_fee">
                  <option value="professional_fee">Professional fee</option>
                  <option value="service_fee">Service fee</option>
                  <option value="tuition">Tuition</option>
                  <option value="application_fee">Application fee</option>
                  <option value="visa_fee">Visa fee</option>
                  <option value="disbursement">Disbursement</option>
                </select>
              </label>
              <label>
                Currency
                <select name="currency" defaultValue="AUD">
                  {['AUD', 'USD', 'NZD', 'GBP', 'EUR', 'CAD', 'INR', 'LKR'].map((currency) => (
                    <option key={currency}>{currency}</option>
                  ))}
                </select>
              </label>
              <label>
                Invoice date
                <input name="issuedOn" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required />
              </label>
              <label>
                Subtotal
                <input
                  name="subtotal"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                />
              </label>
              <label>
                Discount
                <input name="discount" type="number" min="0" step="0.01" defaultValue="0" />
              </label>
              <label>
                Tax / GST
                <input name="tax" type="number" min="0" step="0.01" defaultValue="0" required />
              </label>
              <label>
                Initial payment received
                <input name="initialPaid" type="number" min="0" step="0.01" defaultValue="0" />
              </label>
              <label>
                Payment mode
                <select name="paymentMethod" defaultValue="">
                  <option value="">Not paid yet</option>
                  <option value="bank_transfer">Bank transfer</option>
                  <option value="card">Card</option>
                  <option value="cash">Cash</option>
                  <option value="eftpos">EFTPOS</option>
                  <option value="online">Online payment</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <label>
                Payment reference
                <input name="paymentReference" placeholder="Receipt or transaction reference" />
              </label>
              <label>
                Due date
                <input name="due" type="date" />
              </label>
              <label className="full">
                Description
                <textarea name="description" placeholder="Services, instalment or other information shown with this invoice" />
              </label>
              <label className="full">
                Invoice PDF
                <input name="invoicePdf" type="file" accept="application/pdf,.pdf" />
                <small>The PDF is stored in this client&apos;s Google Drive Accounts and Receipts folder.</small>
              </label>
            </>
          )}
          {type === "template" && (
            <>
              <label>
                Name
                <input name="name" required />
              </label>
              <label>
                Type
                <select name="templateType">
                  <option>Email</option>
                  <option>Internal note</option>
                  <option>Document request</option>
                  <option>Checklist</option>
                </select>
              </label>
              <label className="full">
                Content
                <textarea name="content" required />
              </label>
            </>
          )}
          {type === "workflow" && (
            <>
              <label>
                Name
                <input name="name" required />
              </label>
              <label className="full">
                Stages
                <input name="stages" required />
              </label>
            </>
          )}
        </div>
        {error ? (
          <p className="formError" role="alert">
            {error}
          </p>
        ) : null}
        <footer>
          <button type="button" className="ghostButton" onClick={close}>
            Cancel
          </button>
          <button
            type="submit"
            className="primaryButton"
            disabled={
              saving ||
              ((isClientAppointment || isClientMessage) && !clientCase)
            }
          >
            <Check size={15} />
            {saving
              ? isClientAppointment
                ? "Sending request…"
                : isClientMessage
                  ? "Sending message…"
                  : type === "message"
                    ? "Sending message…"
                    : type === "invoice"
                      ? "Saving invoice…"
                      : "Saving securely…"
              : isClientAppointment
                ? "Send appointment request"
                : isClientMessage
                  ? "Send message"
                  : type === "message"
                    ? "Send message"
                    : type === "invoice"
                      ? "Create invoice"
                      : "Save complete record"}
          </button>
        </footer>
      </form>
    </div>
  );
}

export default function Home() {
  return <CopilotProvider><HomeWorkspace /></CopilotProvider>;
}

function HomeWorkspace() {
  const quickTaskId=useRef<string|null>(null);
  const copilot = useCopilot();
  const { open: openCopilot, reset: resetCopilot, toggle: toggleCopilot } = copilot;
  const casePreviewRequest = useRef(0);
  const financeRequests = useRef(new Map<string, { id: string; busy: boolean }>());
  const beginFinanceRequest = (key: string) => {
    const request = financeRequests.current.get(key) ?? { id: crypto.randomUUID(), busy: false };
    if (request.busy) return null;
    request.busy = true;
    financeRequests.current.set(key, request);
    return request;
  };
  const searchRef = useRef<HTMLInputElement | null>(null);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const [active, setActiveModule] = useState<ModuleKey>("dashboard"),
    [menuOpen, setMenuOpen] = useState(false),
    [wideScreen, setWideScreen] = useState(false),
    [query, setQuery] = useState(""),
    [globalSearchOpen, setGlobalSearchOpen] = useState(false),
    [globalSearchState, setGlobalSearchState] = useState<{ key: string; results: GlobalSearchResult[]; error: string }>({ key: "", results: [], error: "" }),
    [globalSearchIndex, setGlobalSearchIndex] = useState(0),
    [modal, setModal] = useState<ModalType>(null),
    [presetCaseId, setPresetCaseId] = useState(""),
    [selected, setSelected] = useState<CaseRecord | null>(null),
    [previewTab, setPreviewTab] = useState<CaseTab>("overview"),
    [caseWindowId, setCaseWindowId] = useState(""),
    [editing, setEditing] = useState<CaseRecord | null>(null),
    [toast, setToast] = useState(""),
    [connectionNotice, setConnectionNotice] = useState<{ ok: boolean; text: string } | null>(null),
    [formError, setFormError] = useState(""),
    [saving, setSaving] = useState(false),
    [quickOpen, setQuickOpen] = useState(false),
    // Set when an intake looks like somebody already on file. The record is
    // held back until the person entering it says which of the three cases
    // this is.
    [duplicates, setDuplicates] = useState<DuplicateMatch[] | null>(null),
    [pendingIntake, setPendingIntake] = useState<Record<
      string,
      unknown
    > | null>(null),
    [notifications, setNotifications] = useState(false),
    [alerts, setAlerts] = useState<
      {
        id: string;
        title: string;
        body: string | null;
        read_at: string | null;
        action_url?: string | null;
      }[]
    >([]);
  const [workspaceLoaded, setWorkspaceLoaded] = useState(false);
  const [workspaceLoadError, setWorkspaceLoadError] = useState("");
  const [cases, setCases] = useState<CaseRecord[]>([]),
    [enquiryPageRecords, setEnquiryPageRecords] = useState<CaseRecord[]>([]),
    [enquiryPage, setEnquiryPage] = useState(1),
    [enquiryFilters, setEnquiryFilters] = useState<EnquiryDirectoryFilters>({
      branchId: "",
      destination: "",
      service: "",
      priority: "",
      documents: "",
      followUp: "",
      ownerId: "",
      status: "",
      source: "",
      intake: "",
      qualification: "",
      testGiven: "",
      spouse: "",
      createdFrom: "",
      createdTo: "",
      updatedFrom: "",
      updatedTo: "",
    }),
    [enquiriesLoading, setEnquiriesLoading] = useState(false),
    [enquiriesSyncing, setEnquiriesSyncing] = useState(false),
    [enquiriesLoaded, setEnquiriesLoaded] = useState(false),
    [enquiriesTotal, setEnquiriesTotal] = useState(0),
    [enquiriesError, setEnquiriesError] = useState(""),
    [tasks, setTasks] = useState<TaskRecord[]>([]),
    [appointments, setAppointments] = useState<AppointmentRecord[]>([]),
    [documents, setDocuments] = useState<DocumentRecord[]>([]),
    [messages, setMessages] = useState<MessageRecord[]>([]),
    [campaigns, setCampaigns] = useState<CampaignRecord[]>([]),
    [invoices, setInvoices] = useState<InvoiceRecord[]>([]),
    [commissionClaims, setCommissionClaims] = useState<CommissionClaimRecord[]>([]),
    [journeyHistory, setJourneyHistory] = useState<JourneyMilestone[]>([]),
    [declarations, setDeclarations] = useState<ClientDeclaration[]>([]),
    [templates, setTemplates] = useState<TemplateRecord[]>([]),
    [workflows, setWorkflows] = useState<WorkflowRecord[]>([]),
    [checklistTemplates, setChecklistTemplates] = useState<ChecklistTemplateRecord[]>([]),
    [emailTemplates, setEmailTemplates] = useState<EmailTemplateRecord[]>([]),
    [audits, setAudits] = useState<AuditRecord[]>([]),
    [applicationRows, setApplicationRows] = useState<ApplicationRow[]>([]),
    [visaMatterRows, setVisaMatterRows] = useState<VisaMatterRow[]>([]),
    [roles, setRoles] = useState<{ id: string; name: string; scope: string }[]>(
      [],
    ),
    [staff, setStaff] = useState<StaffRecord[]>([]),
    [branches, setBranches] = useState<BranchRecord[]>([]),
    [schemaWarning, setSchemaWarning] = useState<string>(""),
    [schemaUpdate, setSchemaUpdate] = useState<string>(""),
    [storageConnected, setStorageConnected] = useState(false);
  // The module a role lands on is chosen once per sign-in. The workspace loads
  // in two steps -- the session first, then the records -- and the navigation is
  // already usable between them, so re-applying the default on the second step
  // would throw away a screen the person had already opened.
  const landedAs = useRef<AppRole | null>(null);
  const landOn = (nextRole: AppRole, nextIdentity?:LiveIdentity) => {
    if (landedAs.current === nextRole) return;
    landedAs.current = nextRole;
    const next = nextIdentity ?? identity;
    const mode = canUse(next,"study_access") ? serviceMode === "direct_visa" && canUse(next,"direct_visa_access") ? "direct_visa" : "study" : "direct_visa";
    setServiceMode(mode);
    const portalScreen = new URLSearchParams(window.location.search).get("portal");
    if(nextRole === "client" && (portalScreen === "documents" || portalScreen === "forms")) { setActiveModule(portalScreen); return; }
    // A deep link (/?module=reports) opens that section when the account may use it.
    const requested = new URLSearchParams(window.location.search).get("module");
    if (requested && (roleConfig[nextRole].modules as readonly string[]).includes(requested) && canUse(next, requested, mode)) { setActiveModule(requested as ModuleKey); return; }
    setActiveModule(roleConfig[nextRole].modules.find(key=>canUse(next,key,mode))??roleConfig[nextRole].modules[0]);
  };
  const [identity, setIdentity] = useState<LiveIdentity | null>(null),
    [sessionReady, setSessionReady] = useState(false),
    [serviceMode, setServiceMode] = useStored<ServiceMode>(
      "maximus.serviceMode",
      "study",
    );
  // On a wide screen the staff sidebar is docked beside the content; narrower screens fold it behind the menu button.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1200px)");
    const sync = () => setWideScreen(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  const accessIdentity = identity ? {...identity, serviceMode} : null;
  const role = identity?.role || "staff",
    signedIn = Boolean(identity),
    // Every internal case-team member can complete finance work for a case
    // they are allowed to work on. Branch-wide commissions, masters and staff
    // redistribution remain management functions.
    canManageBranch = role === "super_admin" || role === "admin",
    canManageCaseFinance = role !== "client" && canUse(accessIdentity,"finance");
  const workspaceRefreshRef = useRef<Promise<void> | null>(null);
  const enquiryPageCacheRef = useRef(new Map<string, { records: CaseRecord[]; count: number | null; storedAt: number }>());
  const enquiryRequestRef = useRef<AbortController | null>(null);
  const enquiryRequestSequenceRef = useRef(0);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);
  const say = (text: string) => setToast(text);
  // Real notifications, including the ones raised when a case is reassigned.
  const loadAlerts = async (nextRole: AppRole) => {
    if (nextRole === "client") return;
    try {
      const response = await fetch("/api/crm/operations?view=notifications", {
        cache: "no-store",
      });
      const result = await response.json();
      setAlerts(response.ok ? (result.data ?? []) : []);
    } catch {
      setAlerts([]);
    }
  };
  const markAlertRead = async (id: string) => {
    setAlerts((current) =>
      current.map((alert) =>
        alert.id === id
          ? { ...alert, read_at: new Date().toISOString() }
          : alert,
      ),
    );
    await fetch("/api/crm/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "read_notification", id }),
    }).catch(() => undefined);
  };
  // The document-request checklist is masters data now (editable on the
  // Statuses & document checklists screen), not a fixed list in the code.
  // Loaded once alongside the workspace and re-loaded after any edit so the
  // request modal never offers something that was just retired.
  const loadChecklistTemplates = async () => {
    try {
      const response = await fetch("/api/crm/document-checklist-templates", {
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok) return;
      setChecklistTemplates(
        ((result.templates || []) as Record<string, unknown>[]).map((row) => ({
          key: String(row.id),
          category: String(row.category),
          title: String(row.title),
          guidance: row.guidance ? String(row.guidance) : "",
          active: row.active !== false,
        })),
      );
    } catch {
      // A checklist that fails to load leaves the request modal showing
      // nothing rather than the workspace itself failing to load.
    }
  };
  // The wording behind the three emails the CRM sends a client on its own,
  // editable on the Templates screen. Loaded once alongside the workspace,
  // same shape as the document checklist.
  const loadEmailTemplates = async () => {
    try {
      const response = await fetch("/api/crm/email-templates", {
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok) return;
      setEmailTemplates(
        ((result.templates || []) as Record<string, unknown>[]).map((row) => ({
          id: String(row.id),
          kind: String(row.kind),
          subject: String(row.subject),
          body: String(row.body),
        })),
      );
    } catch {
      // Editable wording that fails to load leaves the Templates screen
      // showing nothing rather than the workspace itself failing to load.
    }
  };
  const loadEnquirySummary = async () => {
    try {
      const response = await fetch("/api/crm/enquiries?offset=0&limit=1", {
        cache: "no-store",
      });
      const result = await response.json();
      if (response.ok && Number.isFinite(Number(result.count)))
        setEnquiriesTotal(Number(result.count));
    } catch {
      // Dashboard counts enhance the workspace but must never delay entry.
    }
  };
  const enquiryUrl = (
    page: number,
    filters: EnquiryDirectoryFilters,
    search: string,
  ) => {
    const params = new URLSearchParams({
      offset: String((page - 1) * 50),
      limit: "50",
    });
    if (search.trim()) params.set("q", search.trim());
    for (const [key, value] of Object.entries(filters))
      if (value) params.set(key, value);
    return `/api/crm/enquiries?${params.toString()}`;
  };
  const enquiryCacheKey = (
    page: number,
    filters: EnquiryDirectoryFilters,
    search: string,
  ) => JSON.stringify([identity?.profileId ?? "", page, search.trim().toLowerCase(), filters]);
  const fetchEnquiryPage = async (
    page: number,
    filters: EnquiryDirectoryFilters,
    search: string,
    signal?: AbortSignal,
  ) => {
    const response = await fetch(enquiryUrl(page, filters, search), { signal });
    const result = await response.json();
    if (!response.ok)
      throw new Error(result.error || "The enquiry directory could not be loaded.");
    const pageResult = {
      records: (result.records || []) as CaseRecord[],
      count: result.count !== null && Number.isFinite(Number(result.count))
        ? Number(result.count)
        : null,
      storedAt: Date.now(),
    };
    enquiryPageCacheRef.current.set(enquiryCacheKey(page, filters, search), pageResult);
    return pageResult;
  };
  const prefetchEnquiryPage = (
    page: number,
    filters: EnquiryDirectoryFilters,
    search: string,
  ) => {
    if (page < 1 || (enquiriesTotal && (page - 1) * 50 >= enquiriesTotal)) return;
    const key = enquiryCacheKey(page, filters, search);
    const cached = enquiryPageCacheRef.current.get(key);
    if (cached && Date.now() - cached.storedAt < 120_000) return;
    void fetchEnquiryPage(page, filters, search).catch(() => undefined);
  };
  const loadEnquiryDirectory = async (force = false) => {
    const page = enquiryPage;
    const filters = enquiryFilters;
    const search = query;
    const key = enquiryCacheKey(page, filters, search);
    const cached = enquiryPageCacheRef.current.get(key);
    const fresh = cached && Date.now() - cached.storedAt < 120_000;
    const requestSequence = ++enquiryRequestSequenceRef.current;
    enquiryRequestRef.current?.abort();
    const controller = new AbortController();
    enquiryRequestRef.current = controller;

    if (cached) {
      setEnquiryPageRecords(cached.records);
      if (cached.count !== null) setEnquiriesTotal(cached.count);
      setEnquiriesLoading(false);
      setEnquiriesError("");
      setEnquiriesLoaded(true);
      if (fresh && !force) {
        setEnquiriesSyncing(false);
        prefetchEnquiryPage(page + 1, filters, search);
        return;
      }
    } else {
      setEnquiriesLoading(true);
    }
    setEnquiriesSyncing(Boolean(cached));
    setEnquiriesError("");
    try {
      const result = await fetchEnquiryPage(page, filters, search, controller.signal);
      if (requestSequence !== enquiryRequestSequenceRef.current) return;
      setEnquiryPageRecords(result.records);
      if (result.count !== null) setEnquiriesTotal(result.count);
      setEnquiriesLoaded(true);
      prefetchEnquiryPage(page + 1, filters, search);
      prefetchEnquiryPage(page - 1, filters, search);
    } catch (reason) {
      if ((reason as { name?: string }).name === "AbortError") return;
      if (!cached) {
        setEnquiryPageRecords([]);
        setEnquiriesError(
          reason instanceof Error
            ? reason.message
            : "The enquiry directory could not be loaded.",
        );
      }
      setEnquiriesLoaded(true);
    } finally {
      if (requestSequence === enquiryRequestSequenceRef.current) {
        setEnquiriesLoading(false);
        setEnquiriesSyncing(false);
      }
    }
  };
  const refreshWorkspace = async () => {
    if (workspaceRefreshRef.current) return workspaceRefreshRef.current;
    const request = (async () => {
      const response = await fetch("/api/crm/workspace", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error || "Your workspace data could not be loaded.",
        );
      setWorkspaceLoaded(true);
      setWorkspaceLoadError("");
      setIdentity(result.identity);
      setCases((result.cases || []) as CaseRecord[]);
      setTasks(result.tasks || []);
      setAppointments(result.appointments || []);
      setDocuments(result.documents || []);
      setMessages(result.messages || []);
      setCampaigns(result.campaigns || []);
      setInvoices(result.invoices || []);
      setCommissionClaims(result.commissionClaims || []);
      setJourneyHistory(result.journeyHistory || []);
      setDeclarations(result.declarations || []);
      setTemplates(result.templates || []);
      setWorkflows(result.workflows || []);
      setAudits(result.audits || []);
      setApplicationRows((result.applications || []) as ApplicationRow[]);
      setVisaMatterRows((result.visaMatters || []) as VisaMatterRow[]);
      setRoles(result.roles || []);
      setStaff(
        ((result.profiles || []) as StaffRecord[]).filter(
          (person) => person.active && person.level !== "student",
        ),
      );
      setSchemaWarning(
        typeof result.schemaWarning === "string" ? result.schemaWarning : "",
      );
      setSchemaUpdate(
        typeof result.schemaUpdate === "string" ? result.schemaUpdate : "",
      );
      setStorageConnected(result.capabilities?.documentStorage === true);
      setBranches((result.branches || []) as BranchRecord[]);
      landOn(result.identity.role as AppRole, result.identity);
      if (result.identity.role !== "client") {
        void loadChecklistTemplates();
        void loadEmailTemplates();
      }
    })();
    workspaceRefreshRef.current = request;
    try {
      await request;
    } catch (error) {
      setWorkspaceLoadError(error instanceof Error ? error.message : "Your workspace could not be loaded.");
      throw error;
    } finally {
      if (workspaceRefreshRef.current === request) workspaceRefreshRef.current = null;
    }
  };
  const refreshCaseRecord = async (caseId: string) => {
    try {
      const response = await fetch(`/api/crm/enquiries?caseId=${encodeURIComponent(caseId)}&limit=1`, { cache: "no-store" });
      if (!response.ok) return;
      const exact = ((await response.json()).records?.[0] ?? null) as CaseRecord | null;
      if (!exact) return;
      const merge = (item: CaseRecord) => item.dbId === caseId ? { ...item, ...exact } : item;
      setSelected((current) => current ? merge(current) : current);
      setEnquiryPageRecords((current) => current.map(merge));
      setCases((current) => current.map(merge));
    } catch {
      // The full refresh that follows a save still brings the lists up to date.
    }
  };
  const queueWorkspaceRefresh = (invalidateEnquiries = false, broadcast = true) => {
    if (broadcast) notifyWorkspaceChanged();
    if (invalidateEnquiries) {
      enquiryPageCacheRef.current.clear();
      setEnquiriesLoaded(false);
    }
    window.setTimeout(() => {
      void refreshWorkspace().catch((reason) =>
        say(
          reason instanceof Error
            ? reason.message
            : "Your workspace data could not be refreshed.",
        ),
      );
    }, 0);
  };
  const loadWorkspace = async () => {
    let authenticatedIdentity: LiveIdentity | null = null;
    try {
      const sessionResponse = await fetch("/api/auth/session", {
        cache: "no-store",
      });
      const sessionResult = await sessionResponse.json();
      if (!sessionResponse.ok || !sessionResult.authenticated)
        throw new Error(sessionResult.error || "Sign in is required.");
      authenticatedIdentity = sessionResult.identity as LiveIdentity;
      setIdentity(authenticatedIdentity);
      landOn(authenticatedIdentity.role, authenticatedIdentity);
      // Authentication is enough to open the CRM shell. The complete
      // workspace refresh is deliberately detached from the opening screen.
      setSessionReady(true);
      void loadAlerts(authenticatedIdentity.role);
      if (authenticatedIdentity.role !== "client") void loadEnquirySummary();
      queueWorkspaceRefresh(false, false);
    } catch {
      if (!authenticatedIdentity) setIdentity(null);
      setSessionReady(true);
    }
  };
  useEffect(()=>{
    if(!identity)return;
    let live=true;
    const check=async()=>{try{const response=await fetch("/api/auth/session",{cache:"no-store"});const result=await response.json();if(!live)return;
      if(!response.ok||!result.authenticated){window.location.reload();return;}
      const next=result.identity as LiveIdentity;
      if(next.profileId!==identity.profileId||next.branchId!==identity.branchId||next.role!==identity.role||JSON.stringify(next.functionAccess)!==JSON.stringify(identity.functionAccess)){window.location.reload();return;}
      await loadAlerts(next.role);
    }catch{}};
    const timer=window.setInterval(()=>void check(),30000);const focus=()=>void check();window.addEventListener("focus",focus);
    return()=>{live=false;window.clearInterval(timer);window.removeEventListener("focus",focus);};
  // Identity changes restart the check after a fresh workspace load.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[identity?.profileId,identity?.branchId,identity?.role,JSON.stringify(identity?.functionAccess)]);
  const loadWorkspaceRef = useRef(loadWorkspace);
  loadWorkspaceRef.current = loadWorkspace;
  useEffect(() => {
    const pendingWorkspace = browserWorkspaceReturn();
    if (pendingWorkspace && new URLSearchParams(window.location.search).has("gmail")) {
      window.location.replace(pendingWorkspace + window.location.search);
      return;
    }
    const refresh = () => void loadWorkspaceRef.current();
    const timer = window.setTimeout(refresh, 0);
    window.addEventListener("maximus:resume", refresh);
    return () => { window.clearTimeout(timer); window.removeEventListener("maximus:resume", refresh); };
  }, []);
  const loadEnquiryDirectoryRef = useRef(loadEnquiryDirectory);
  loadEnquiryDirectoryRef.current = loadEnquiryDirectory;
  useEffect(() => {
    if (
      !sessionReady ||
      !signedIn ||
      role === "client" ||
      active !== "enquiries" ||
      enquiriesLoaded
    ) return;
    const timer = window.setTimeout(
      () => void loadEnquiryDirectoryRef.current(),
      query.trim() ? 220 : 0,
    );
    return () => window.clearTimeout(timer);
  }, [active, enquiriesLoaded, enquiryFilters, enquiryPage, query, role, sessionReady, signedIn]);
  const changeEnquiryPage = useCallback((page: number) => {
    setEnquiryPage(Math.max(1, page));
    setEnquiriesLoaded(false);
  }, []);
  const changeEnquiryFilters = useCallback((filters: EnquiryDirectoryFilters) => {
    setEnquiryFilters(filters);
    setEnquiryPage(1);
    setEnquiriesLoaded(false);
  }, []);
  // Every enquiry matching the current filters and dates, not only the page
  // on screen: the directory is server-paged, so the export asks the server
  // for the whole result under the same filters.
  const exportEnquiries = async () => {
    const params = new URLSearchParams({ offset: "0", limit: "5000", export: "true" });
    if (query.trim()) params.set("q", query.trim());
    for (const [key, value] of Object.entries(enquiryFilters)) if (value) params.set(key, value);
    try {
      const response = await fetch(`/api/crm/enquiries?${params.toString()}`, { cache: "no-store", signal: AbortSignal.timeout(60_000) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "The enquiries could not be exported.");
      const records = (body.records ?? []) as CaseRecord[];
      const labels: Record<string, string> = { branchId: "Office", destination: "Destination", service: "Service", priority: "Priority", documents: "Documents", followUp: "Follow-up", ownerId: "Assigned staff", status: "Status", source: "Source", intake: "Intake", qualification: "Qualification", testGiven: "English test", spouse: "Spouse / dependant", createdFrom: "Created from", createdTo: "Created to", updatedFrom: "Updated from", updatedTo: "Updated to" };
      const filters: [string, string][] = Object.entries(enquiryFilters).filter(([, value]) => value).map(([key, value]) => [labels[key] ?? key,
        key === "branchId" ? branches.find((b) => b.id === value)?.name ?? value : key === "ownerId" ? staff.find((p) => p.id === value)?.display_name ?? value : value]);
      if (query.trim()) filters.unshift(["Search", query.trim()]);
      filters.push(["Service stream", serviceMode === "direct_visa" ? "Direct Visa" : "Study Abroad"]);
      const done = await downloadWorkbook("Enquiries", [{ name: "Enquiries", columns: caseExportColumns, rows: caseExportRows(records) }], filters);
      if (done) say(`Exported ${records.length} enquiries to Excel. The export is on the audit trail.`);
    } catch (reason) {
      say(reason instanceof Error ? reason.message : "The enquiries could not be exported.");
    }
  };
  const changeEnquiryQuery = useCallback((value: string) => {
    setQuery(value);
    setEnquiryPage(1);
    setEnquiriesLoaded(false);
  }, []);
  const receiveWorkspaceUpdateRef = useRef(async () => {});
  receiveWorkspaceUpdateRef.current = async () => {
    if (!identity) return;
    enquiryPageCacheRef.current.clear();
    setEnquiriesLoaded(false);
    // A write can finish while an older read is in flight. Fetch again after it.
    await workspaceRefreshRef.current?.catch(() => {});
    await refreshWorkspace();
  };
  useEffect(() => {
    const refresh = () => { void receiveWorkspaceUpdateRef.current().catch(() => {}); };
    const receive = (event: StorageEvent) => {
      if (event.key === "maximus.workspaceRefresh") refresh();
    };
    window.addEventListener("storage", receive);
    window.addEventListener("focus", refresh);
    return () => { window.removeEventListener("storage", receive); window.removeEventListener("focus", refresh); };
  }, []);
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (active === "enquiries")
          document.querySelector<HTMLInputElement>(".enquiryDirectorySearch input")?.focus();
        else {
          searchRef.current?.focus();
          setGlobalSearchOpen(true);
        }
      }
      if (event.key === "Escape" && !event.defaultPrevented && !selected && !menuOpen && !modal) {
        setGlobalSearchOpen(false);
        setQuickOpen(false);
        setNotifications(false);
        searchRef.current?.blur();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [active, query, selected, menuOpen, modal]);
  // A header popover (quick create, notifications) closes when the pointer
  // goes anywhere else, the way the global search already does.
  useEffect(() => {
    if (!quickOpen && !notifications) return;
    const closePopovers = (event: PointerEvent) => {
      if ((event.target as Element | null)?.closest?.(".popoverWrap")) return;
      setQuickOpen(false);
      setNotifications(false);
    };
    window.addEventListener("pointerdown", closePopovers);
    return () => window.removeEventListener("pointerdown", closePopovers);
  }, [quickOpen, notifications]);
  useEffect(() => {
    const closeSearch = (event: PointerEvent) => {
      if (!searchWrapRef.current?.contains(event.target as Node)) setGlobalSearchOpen(false);
    };
    window.addEventListener("pointerdown", closeSearch);
    return () => window.removeEventListener("pointerdown", closeSearch);
  }, []);
  const searchKey = signedIn && role !== "client" && query.trim().length >= 2 ? `${role}:${active}:${query.trim()}` : "";
  const globalSearchResults = searchKey && globalSearchState.key === searchKey ? globalSearchState.results : [];
  const globalSearchError = searchKey && globalSearchState.key === searchKey ? globalSearchState.error : "";
  const globalSearchLoading = Boolean(searchKey && globalSearchState.key !== searchKey);
  useEffect(() => {
    if (!searchKey) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const response = await fetch(`/api/crm/search?q=${encodeURIComponent(query.trim())}`, { cache: "no-store", signal: controller.signal });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || "Search is unavailable.");
          if (controller.signal.aborted) return;
          setGlobalSearchState({ key: searchKey, results: result.results ?? [], error: "" });
          setGlobalSearchIndex(0);
          if (active !== "enquiries") setGlobalSearchOpen(true);
        } catch (reason) {
          if (!controller.signal.aborted) setGlobalSearchState({ key: searchKey, results: [], error: reason instanceof Error ? reason.message : "Search could not be completed. Please try again." });
        }
      })();
    }, 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [active, query, searchKey]);
  useEffect(() => {
    const timer = window.setTimeout(
      () => {
        const address=new URL(window.location.href),params=address.searchParams;setCaseWindowId(params.get("case")??"");if(params.get("tab")==="tasks")setPreviewTab("tasks");if(params.get("module")==="work")setActiveModule("work");
        // Coming back from Google: say plainly whether the mailbox was
        // connected and, when it was not, why. The reason used to be dropped,
        // so a failed connection looked like nothing had happened.
        const outcome=params.get("gmail");
        if(outcome){
          const connectedAs=params.get("connected_as");
          setConnectionNotice(outcome==="error"?{ok:false,text:params.get("workspace_error")||"Your Google connection could not be completed. Please try again."}:{ok:true,text:connectedAs?`Gmail is connected as ${connectedAs}, which differs from your CRM sign-in address. Email from the CRM is now sent from that mailbox.`:"Gmail is connected. Email from the CRM is now sent from your own mailbox."});
          params.delete("gmail");params.delete("workspace_error");params.delete("connected_as");window.history.replaceState(window.history.state,"",address.toString());
        }
      },
      0,
    );
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!caseWindowId) return;
    const record = [...cases, ...enquiryPageRecords].find(
      (entry) => entry.dbId === caseWindowId,
    );
    // Keeps a case window showing the freshest record rather than only ever
    // selecting once: without this, a stage move (which clears the selection
    // so the drawer can rebuild against reloaded data) never picks the new
    // record back up, and the pipeline is left showing the stage it just left.
    if (record) {
      if (record === selected) return;
      const timer = window.setTimeout(() => setSelected(record), 0);
      return () => window.clearTimeout(timer);
    }
    // A search result can open any permitted enquiry, not only one of the 50
    // rows currently displayed. Fetch that one record directly rather than
    // restoring the old multi-thousand-row workspace download.
    if (selected?.dbId === caseWindowId) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch(
          `/api/crm/enquiries?caseId=${encodeURIComponent(caseWindowId)}&limit=1`,
          { signal: controller.signal },
        );
        const result = await response.json();
        if (!response.ok)
          throw new Error(result.error || "This enquiry could not be opened.");
        const exact = (result.records?.[0] ?? null) as CaseRecord | null;
        if (!controller.signal.aborted && exact) setSelected(exact);
      } catch (reason) {
        if ((reason as { name?: string }).name !== "AbortError") {
          say(
            reason instanceof Error
              ? reason.message
              : "This enquiry could not be opened.",
          );
        }
      }
    })();
    return () => controller.abort();
  }, [caseWindowId, cases, enquiryPageRecords, selected]);
  const setActive = useCallback((module: ModuleKey) => {
    if(!canUse(identity,module,serviceMode)){setToast("This function is not enabled for your account.");return;}
    if (module === "ai") { toggleCopilot(); setMenuOpen(false); return; }
    setActiveModule(module);
  }, [toggleCopilot,identity,serviceMode]);
  const openCasePreview = useCallback((record: CaseRecord, tab: CaseTab = "overview") => {
    casePreviewRequest.current += 1;
    setFormError("");
    setPreviewTab(tab);
    setSelected(record);
  }, []);
  const openCaseWorkspace = useCallback((record: CaseRecord) => {
    if (!record.dbId) return;
    if (isNativeApp()) {
      setSelected(record);
      setCaseWindowId(record.dbId);
      setPreviewTab("overview");
      return;
    }
    const target = new URL(window.location.href);
    target.search = "";
    target.searchParams.set("case", record.dbId);
    window.open(target.toString(), `maximus-case-${record.dbId}`, "noopener,noreferrer");
  }, []);
  useEffect(() => {
    const back = (event: Event) => {
      if (copilot.isOpen) { event.preventDefault(); copilot.toggle(); return; }
      if (modal) { event.preventDefault(); setModal(null); return; }
      if (selected) { event.preventDefault(); setSelected(null); setCaseWindowId(""); return; }
      if (menuOpen) { event.preventDefault(); setMenuOpen(false); return; }
      if (active !== (role === "client" ? "portal" : "dashboard")) {
        event.preventDefault(); setActiveModule(role === "client" ? "portal" : "dashboard");
      }
    };
    window.addEventListener("maximus:back", back);
    return () => window.removeEventListener("maximus:back", back);
  }, [active, copilot, menuOpen, modal, role, selected]);
  const openGlobalSearchResult = useCallback(async (result: GlobalSearchResult) => {
    setGlobalSearchOpen(false);
    if (result.caseId) {
      const existing = cases.find(record => record.dbId === result.caseId && record.lifecycleStage === result.stage);
      if (existing) { openCasePreview(existing); return; }
      const requestId = ++casePreviewRequest.current;
      try {
        const response = await fetch(`/api/crm/enquiries?caseId=${encodeURIComponent(result.caseId)}&limit=1`, { signal: AbortSignal.timeout(20_000) });
        const body = await response.json();
        if (!response.ok || !body.records?.[0]) throw new Error(body.error || "This case could not be opened.");
        if (requestId === casePreviewRequest.current) openCasePreview(body.records[0] as CaseRecord);
      } catch (reason) {
        if (requestId === casePreviewRequest.current) setToast(reason instanceof Error ? reason.message : "This case could not be opened.");
      }
      return;
    }
    setActive(result.stage === "enquiry" ? "enquiries" : "students");
    setQuery(result.title);
  }, [cases, openCasePreview, setActive]);
  useEffect(() => {
    if (!signedIn || role === "client") { resetCopilot(); return; }
    if (new URL(window.location.href).searchParams.get("copilot") === "1") openCopilot();
  }, [signedIn, role, openCopilot, resetCopilot]);
  useEffect(() => {
    const chooseCase = (event: Event) => {
      const match = (event as CustomEvent<{ caseId: string; title: string; reference: string }>).detail;
      if (match?.caseId && caseWindowId) {
        setCaseWindowId(match.caseId);
        const url = new URL(window.location.href); url.searchParams.set("case", match.caseId); window.history.replaceState(null, "", url);
      }
      if (match?.caseId) void openGlobalSearchResult({ ...match, id: match.caseId, clientId: "", type: "case", subtitle: "", service: "", stage: "", target: "", branchId: "" });
    };
    window.addEventListener("maximus:copilot-case", chooseCase);
    return () => window.removeEventListener("maximus:copilot-case", chooseCase);
  }, [openGlobalSearchResult, caseWindowId]);
  const open = (x: ModalType) => {
    const required=({task:"work",case:"enquiries",appointment:"calendar",message:"communications",document:"documents",visaChecklist:"documents",invoice:"finance",template:"templates",workflow:"workflows",role:"administration"} as Record<string,string>)[x??""];
    if(required&&!canUse(accessIdentity,required)){setToast("This function is not enabled for your account.");return;}
    if(x==="task")quickTaskId.current=crypto.randomUUID();
    setEditing(null);
    setFormError("");
    setModal(x);
    setQuickOpen(false);
  };
  const generateIntakeLink = async () => {
    setQuickOpen(false);
    try {
      const response = await fetch("/api/crm/intake-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceType: serviceMode === "study" ? "study_abroad" : "direct_visa" }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The secure intake link could not be created.");
      window.prompt("Secure enquiry link (valid for 30 days). Copy and send it to the prospective client:", result.url);
      say("Secure enquiry link created and recorded");
    } catch (reason) {
      say(reason instanceof Error ? reason.message : "The secure intake link could not be created.");
    }
  };
  // Opening a document request or an invoice from within the case it
  // belongs to, rather than picking that same case back out of every case
  // in the organisation from a separate screen.
  const openForCase = (caseId: string, kind: "document" | "visaChecklist" | "invoice" | "message" = "document") => {
    setPresetCaseId(caseId);
    open(kind);
  };
  // Sends a completed form to the workspace and refreshes what is on screen.
  const submitRecord = async (
    kind: Exclude<ModalType, null>,
    payload: Record<string, unknown>,
    attachment?: File,
  ) => {
    const financeKey = kind === "invoice" ? JSON.stringify(payload) : "";
    const transaction = financeKey ? beginFinanceRequest(financeKey) : null;
    if (financeKey && !transaction) return false;
    setSaving(true);
    try {
      const response = await fetch("/api/crm/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(transaction ? { ...payload, requestId: transaction.id } : payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(result.error || "The record could not be saved.");
      if (transaction) financeRequests.current.delete(financeKey);

      if (kind === "message" && role !== "client") {
        const channel = String(payload.channel || "email");
        const endpoint = channel === "whatsapp" ? "/api/crm/whatsapp" : channel === "sms" ? "/api/crm/sms" : "/api/crm/mailbox";
        const sent = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "send_message", messageId: result.messageId }),
        });
        const sentResult = await sent.json().catch(() => ({}));
        if (!sent.ok) {
          setModal(null);
          setPresetCaseId("");
          queueWorkspaceRefresh();
          throw new Error(sentResult.error || "The draft was saved, but the delivery service could not send it.");
        }
      }

      if (kind === "invoice" && attachment) {
        if (!result.documentId) {
          setModal(null);
          setPresetCaseId("");
          queueWorkspaceRefresh();
          throw new Error("The invoice was created but its PDF storage record is unavailable.");
        }
        const upload = new FormData();
        upload.append("documentId", String(result.documentId));
        upload.append("file", attachment);
        const stored = await fetch("/api/crm/documents", { method: "POST", body: upload });
        const storedResult = await stored.json().catch(() => ({}));
        if (!stored.ok) {
          setModal(null);
          setPresetCaseId("");
          queueWorkspaceRefresh();
          throw new Error(storedResult.error || "The invoice was created but its PDF could not be stored.");
        }
      }

      // New clients enter the CRM as enquiry-stage cases. Editing an existing
      // enquiry also changes the dedicated directory, while saving records in
      // later lifecycle stages does not need to reload all enquiry pages.
      const invalidatesEnquiries =
        kind === "case" && (!editing || editing.lifecycleStage === "enquiry");
      // The open case is a copy taken when it was opened. Re-read the one
      // record that was edited so the case page, the lists and the next Edit
      // all show what was just saved rather than the copy from before.
      if (kind === "case" && editing?.dbId) void refreshCaseRecord(editing.dbId);
      setModal(null);
      setEditing(null);
      setDuplicates(null);
      setPendingIntake(null);
      setPresetCaseId("");
      say(
        role === "client" && kind === "appointment"
          ? "Appointment request sent to your case team"
          : role === "client" && kind === "message"
            ? "Message sent to your case team"
            : kind === "message"
              ? "Message sent and added to the shared case conversation"
              : kind === "invoice"
                ? attachment
                  ? "Invoice created and PDF stored in the client Drive folder"
                  : "Invoice created with a Drive PDF slot ready"
                : `${kind[0].toUpperCase() + kind.slice(1)} saved`,
      );
      queueWorkspaceRefresh(invalidatesEnquiries);
      return true;
    } catch (reason) {
      const message =
        reason instanceof Error
          ? reason.message
          : "The record could not be saved.";
      setFormError(message);
      say(message);
      return false;
    } finally {
      if (transaction) transaction.busy = false;
      setSaving(false);
    }
  };

  // Asks the database whether this person is already on file. A check that
  // cannot run does not silently pass: that is the answer that creates the
  // duplicate.
  const findDuplicates = async (payload: Record<string, unknown>) => {
    const response = await fetch("/api/crm/duplicates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        dateOfBirth: payload.dob,
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok)
      throw new Error(result.error || "The duplicate check could not be run.");
    return (result.matches ?? []) as DuplicateMatch[];
  };

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!modal || saving) return;
    setSaving(true);
    setFormError("");
    const f = new FormData(e.currentTarget),
      payload = Object.fromEntries(
        Array.from(f.entries()).filter(
          ([, value]) => typeof value === "string",
        ),
      ) as Record<string, unknown>;
    const invoicePdfValue = modal === "invoice" ? f.get("invoicePdf") : null;
    const invoicePdf =
      invoicePdfValue instanceof File && invoicePdfValue.size > 0
        ? invoicePdfValue
        : undefined;
    const joinCallingCode = (code: unknown, value: unknown) => {
      const phone = String(value ?? "").trim();
      if (!phone || phone.startsWith("+")) return phone;
      return `${String(code ?? "").trim()}${phone.replace(/^0+/, "")}`;
    };
    if (modal === "case") {
      payload.phone = joinCallingCode(payload.phoneCountryCode, payload.phone);
      payload.alternatePhone = joinCallingCode(
        payload.alternatePhoneCountryCode,
        payload.alternatePhone,
      );
    }
    if (
      invoicePdf &&
      invoicePdf.type !== "application/pdf" &&
      !invoicePdf.name.toLowerCase().endsWith(".pdf")
    ) {
      setFormError("Invoice attachments must be PDF files.");
      setSaving(false);
      return;
    }
    payload.action = modal;
    if(modal==="task")payload.requestId=quickTaskId.current??(quickTaskId.current=crypto.randomUUID());
    // The portal asks; staff confirm. The workspace accepts only the actions
    // built for a client account.
    if (role === "client" && modal === "appointment")
      payload.action = "appointment_request";
    if (modal === "case" && editing?.dbId && editing.clientId) {
      payload.action = "update_case";
      payload.caseId = editing.dbId;
      payload.clientId = editing.clientId;
    }
    if (modal === "message") {
      const linked = [selected, ...cases].find((c) => c && (c.dbId || c.id) === payload.caseId);
      payload.clientId = linked?.clientId || null;
    }
    // A new client, not an edit and not a portal account: look for them first.
    if (modal === "case" && !editing && role !== "client") {
      try {
        const found = await findDuplicates(payload);
        if (found.length) {
          setPendingIntake(payload);
          setDuplicates(found);
          setSaving(false);
          return;
        }
      } catch (reason) {
        const message =
          reason instanceof Error
            ? reason.message
            : "The duplicate check could not be run.";
        setFormError(message);
        setSaving(false);
        return;
      }
    }
    await submitRecord(modal, payload, invoicePdf);
  };

  // The three honest answers to "this looks like somebody you already have".
  const openExistingClient = (clientId: string) => {
    const existing = cases.find((c) => c.clientId === clientId);
    setModal(null);
    setEditing(null);
    setDuplicates(null);
    setPendingIntake(null);
    if (existing) openCaseWorkspace(existing);
    else say("That client has no case on file yet.");
  };
  const addCaseToExistingClient = async (clientId: string) => {
    if (!pendingIntake) return;
    await submitRecord("case", {
      ...pendingIntake,
      existingClientId: clientId,
    });
  };
  const createAsNewPerson = async () => {
    if (!pendingIntake) return;
    await submitRecord("case", pendingIntake);
  };
  const editCase = (c: CaseRecord) => {
      setEditing(c);
      setModal("case");
    },
    removeCase = (id: string) => {
      const record = cases.find((item) => item.id === id);
      if (!record?.dbId)
        return say("The selected case could not be identified.");
      // A case officer asks; a manager decides. The prompt says which of the
      // two is about to happen.
      const asking = role === "staff";
      const prompt = asking
        ? "Ask a manager to archive this case? They will be notified and the request goes on the case history."
        : "Archive this case? Its history will be preserved.";
      if (confirm(prompt)) {
        setSelected(null);
        void mutateRemote("case", "archive", record.dbId);
      }
    },
    exportData = () => {
      if(!canUse(accessIdentity,"action_export")){say("Export is not enabled for your account.");return;}
      // Case work is shared throughout the branch. Exports therefore follow
      // the same visible branch boundary and remain fully auditable.
      const mine = cases;
      const ids = new Set(mine.map((c) => c.dbId || c.id));
      const all: SheetSpec[] = [
        { name: "Cases", columns: caseExportColumns, rows: caseExportRows(mine) },
        { name: "Tasks", columns: columnsFromRows(tasks as unknown as Record<string, unknown>[]), rows: tasks.filter((t) => !t.caseId || ids.has(t.caseId)) as unknown as Record<string, unknown>[] },
        { name: "Appointments", columns: columnsFromRows(appointments as unknown as Record<string, unknown>[]), rows: appointments as unknown as Record<string, unknown>[] },
        { name: "Documents", columns: columnsFromRows(documents as unknown as Record<string, unknown>[]), rows: documents as unknown as Record<string, unknown>[] },
        { name: "Messages", columns: columnsFromRows(messages as unknown as Record<string, unknown>[]), rows: messages.filter((m) => !m.caseId || ids.has(m.caseId)) as unknown as Record<string, unknown>[] },
        // Commission claims and partner invoices are management finance; a
        // case officer's export carries neither.
        { name: "Invoices", columns: columnsFromRows(invoices as unknown as Record<string, unknown>[]), rows: (role === "staff" ? invoices.filter((i) => mine.some((c) => c.name === i.client)) : invoices) as unknown as Record<string, unknown>[] },
        { name: "Audit trail", columns: [{ key: "at", header: "When", type: "date" }, { key: "text", header: "Recorded action" }], rows: role === "staff" ? [] : (audits as unknown as Record<string, unknown>[]) },
      ];
      const chosen = active === "finance" ? all.filter((s) => s.name === "Invoices")
        : active === "documents" ? all.filter((s) => s.name === "Documents")
        : active === "compliance" ? all.filter((s) => s.name === "Audit trail")
        : all;
      const label = active === "finance" ? "Accounts" : active === "documents" ? "File manager" : active === "compliance" ? "Activity and compliance" : "Maximus CRM export";
      void downloadWorkbook(label, chosen, [["Scope", role === "super_admin" ? "Organisation" : "Branch"]]).then((done) => {
        if (done) say(role === "staff" ? `Exported ${mine.length} branch cases to Excel. The export is on the audit trail.` : "Live data exported to Excel. The export is on the audit trail.");
      });
    };
  const moveCaseStage = async (
    record: CaseRecord,
    stage: LifecycleStage,
    reason: string,
  ) => {
    if (!record.dbId) {
      say("This case could not be identified.");
      return;
    }
    try {
      const response = await fetch("/api/crm/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "lifecycle",
          caseId: record.dbId,
          stage,
          reason: reason.trim() || null,
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "The case could not be moved.");
      setSelected(null);
      enquiryPageCacheRef.current.clear();
      setEnquiryPageRecords(current => current.filter(item => item.dbId !== record.dbId));
      setEnquiriesLoaded(false);
      // The enquiry count is only re-read when the enquiry list is opened, so
      // keep it in step here: the dashboard total drops as soon as one leaves.
      if (record.lifecycleStage === "enquiry" && stage !== "enquiry")
        setEnquiriesTotal((total) => Math.max(0, total - 1));
      else if (record.lifecycleStage !== "enquiry" && stage === "enquiry")
        setEnquiriesTotal((total) => total + 1);
      const movedDirect = record.serviceType === "direct_visa";
      const moved = {
        lifecycleStage: stage,
        stageEnteredAt: new Date().toISOString(),
        lastActivityAt: new Date().toISOString(),
        stage: stageLabelFor(stage, movedDirect),
        status: (stage === "completed" ? "completed" : stage === "deferred" ? "waiting" : "active") as CaseRecord["status"],
      };
      // An enquiry is loaded with the enquiry list, not with the other cases,
      // so add it here: it must be on its new list as soon as it is moved.
      setCases((current) =>
        current.some((item) => item.dbId === record.dbId)
          ? current.map((item) => item.dbId === record.dbId ? { ...item, ...moved } : item)
          : [{ ...record, ...moved }, ...current],
      );
      // Direct Visa's nav has no screen of its own for the student or
      // application stages: "Clients" is where the student stage lives, and
      // "Visa Applications" covers both the application and visa stages, so a
      // migration case moved into either lands there rather than on a Study
      // Abroad screen it has no way to reach.
      setActive(
        !movedDirect
          ? stageModule[stage]
          : stage === "student"
            ? "direct_visas"
            : stage === "application"
              ? "visas"
              : stageModule[stage],
      );
      say(
        stage === "completed"
          ? `${record.name} marked as completed`
          : stage === "deferred"
            ? `${record.name} deferred`
            : record.lifecycleStage === "completed"
              ? `${record.name} reopened in ${stageLabelFor(stage, movedDirect).toLowerCase()}`
              : record.lifecycleStage === "deferred"
                ? `${record.name} resumed in ${stageLabelFor(stage, movedDirect).toLowerCase()}`
                : `${record.name} moved to ${stageLabelFor(stage, movedDirect).toLowerCase()}`,
      );
      queueWorkspaceRefresh();
    } catch (reason_) {
      say(
        reason_ instanceof Error
          ? reason_.message
          : "The case could not be moved.",
      );
    }
  };
  async function mutateRemote(
    resource: string,
    operation: string,
    id: string,
    extra: Record<string, unknown> = {},
  ) {
    const financeKey = resource === "invoice" ? JSON.stringify({ resource, operation, id, ...extra }) : "";
    const transaction = financeKey ? beginFinanceRequest(financeKey) : null;
    if (financeKey && !transaction) return;
    try {
      const response = await fetch("/api/crm/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "mutate",
          resource,
          operation,
          id,
          ...extra,
          ...(transaction ? { requestId: transaction.id } : {}),
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "The update was rejected.");
      if (transaction) financeRequests.current.delete(financeKey);
      if (resource === "case" && operation === "archive")
        setCases((current) => current.filter((record) => record.dbId !== id));
      // Some actions are a request rather than the thing itself, and the
      // person needs to know which happened.
      say(
        typeof result.message === "string"
          ? result.message
          : "Live record updated",
      );
      queueWorkspaceRefresh();
    } catch (reason) {
      queueWorkspaceRefresh();
      say(
        reason instanceof Error
          ? reason.message
          : "The update could not be saved.",
      );
    } finally {
      if (transaction) transaction.busy = false;
    }
  }
  async function bulkMutateRemote(
    resource: string,
    operation: string,
    ids: string[],
    extra: Record<string, unknown> = {},
  ) {
    if (!ids.length) return;
    try {
      const response = await fetch("/api/crm/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bulk_mutate",
          resource,
          operation,
          ids,
          ...extra,
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "The bulk update was rejected.");
      if (resource === "case" && operation === "archive") {
        const removed = new Set(ids);
        setCases((current) => current.filter((record) => !record.dbId || !removed.has(record.dbId)));
      }
      const succeeded = Number(result.succeeded ?? ids.length);
      const failed = Number(result.failed ?? 0);
      const requested = Number(result.requested ?? 0);
      say(
        (requested > 0
          ? `${requested} archive request${requested === 1 ? "" : "s"} sent to management`
          : `${succeeded} record${succeeded === 1 ? "" : "s"} updated`) +
          (failed ? `; ${failed} could not be changed.` : "."),
      );
      queueWorkspaceRefresh();
    } catch (reason) {
      queueWorkspaceRefresh();
      say(reason instanceof Error ? reason.message : "The bulk update could not be saved.");
    }
  }
  async function postOperation(
    action: string,
    extra: Record<string, unknown> = {},
  ) {
    const financeKey = ["record_payment", "record_refund"].includes(action) ? JSON.stringify({ action, ...extra }) : "";
    const transaction = financeKey ? beginFinanceRequest(financeKey) : null;
    if (financeKey && !transaction) return;
    try {
      const response = await fetch("/api/crm/operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra, ...(transaction ? { requestId: transaction.id } : {}) }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "The update was rejected.");
      if (transaction) financeRequests.current.delete(financeKey);
      say("Live record updated");
      queueWorkspaceRefresh();
    } catch (reason) {
      queueWorkspaceRefresh();
      say(
        reason instanceof Error
          ? reason.message
          : "The update could not be saved.",
      );
    } finally {
      if (transaction) transaction.busy = false;
    }
  }
  const syncAppointments = (next: AppointmentRecord[]) => {
    const removed = appointments.find(
      (item) => !next.some((candidate) => candidate.id === item.id),
    );
    setAppointments(next);
    if (removed) void mutateRemote("appointment", "delete", removed.id);
  };
  const syncDocuments = (next: DocumentRecord[]) => {
    const removed = documents.find(
      (item) => !next.some((candidate) => candidate.id === item.id),
    );
    setDocuments(next);
    if (removed) void mutateRemote("document", "delete", removed.id);
  };
  const syncMessages = (next: MessageRecord[]) => {
    const removed = messages.find(
      (item) => !next.some((candidate) => candidate.id === item.id),
    );
    const changed = next.find(
      (item) =>
        messages.find((previous) => previous.id === item.id)?.status !==
        item.status,
    );
    setMessages(next);
    if (removed) void mutateRemote("message", "delete", removed.id);
    else if (changed)
      void mutateRemote("message", "toggle", changed.id, {
        completed: changed.status !== "Draft",
      });
  };
  const syncWorkflows = (next: WorkflowRecord[]) => {
    const changed = next.find(
      (item) =>
        workflows.find((previous) => previous.id === item.id)?.active !==
        item.active,
    );
    setWorkflows(next);
    if (changed)
      void mutateRemote("workflow", "toggle", changed.id, {
        active: changed.active,
      });
  };
  const syncTemplates = (next: TemplateRecord[]) => {
    const removed = templates.find(
      (item) => !next.some((candidate) => candidate.id === item.id),
    );
    setTemplates(next);
    if (removed) void mutateRemote("template", "delete", removed.id);
  };
  const signOut = async () => {
    const logoutResponse = await fetch("/api/auth/logout", { method: "POST" });
    if (!logoutResponse.ok) { say("Sign-out could not be completed. Please try again."); return; }
    setIdentity(null);
    // The next person to sign in gets their own landing screen.
    landedAs.current = null;
    setWorkspaceLoaded(false);
    setWorkspaceLoadError("");
    setCases([]);
    setTasks([]);
    setAppointments([]);
    setDocuments([]);
    setMessages([]);
    setInvoices([]);
    setTemplates([]);
    setWorkflows([]);
    setApplicationRows([]);
    setVisaMatterRows([]);
    setAudits([]);
    setStaff([]);
    setBranches([]);
    enquiryRequestRef.current?.abort();
    enquiryPageCacheRef.current.clear();
    setEnquiryPageRecords([]);
    setEnquiryPage(1);
    setEnquiriesLoading(false);
    setEnquiriesSyncing(false);
    setEnquiriesLoaded(false);
    setEnquiriesTotal(0);
    setEnquiriesError("");
    setSchemaWarning("");
    setAlerts([]);
    setStorageConnected(false);
  };
  const changePassword = async () => {
    const password = window.prompt("Enter a new password (at least 12 characters with a letter and number):");
    if (!password) return;
    const confirmation = window.prompt("Enter the new password again:");
    if (password !== confirmation) {
      window.alert("The passwords do not match.");
      return;
    }
    const response = await fetch("/api/auth/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const result = await response.json().catch(() => ({}));
    window.alert(response.ok ? "Your password has been changed." : result.error || "The password could not be changed.");
  };
  if (!sessionReady)
    return (
      <main className="sessionLoading">
        <div className="brandMark">M</div>
        <strong>Opening Maximus CRM…</strong>
        <span>Checking your secure account and workspace</span>
      </main>
    );
  if (!signedIn) return <LiveLogin onLogin={loadWorkspace} />;
  // The service stream is a recorded field. Matching on the matter label put a
  // "Student visa 500" case into the migration list.
  const education = cases.filter((c) => c.serviceType !== "direct_visa"),
    visa = cases.filter((c) => c.serviceType === "direct_visa");
  const unreadAlerts = alerts.filter((alert) => !alert.read_at);
  const unreadMessages = messages.filter((message) =>
    ["unread", "received", "inbound"].includes(message.status.toLowerCase()),
  );
  // The portal is titled from its own labels: the staff ones name commissions,
  // partner claims and internal drafts, none of which is a client's business.
  // Every client on file once, for connecting a portal login to their record.
  const clientDirectory = Array.from(
    new Map(
      cases
        .filter((c) => c.clientId)
        .map((c) => [
          String(c.clientId),
          { id: String(c.clientId), name: c.name },
        ]),
    ).values(),
  ).sort((a, b) => a.name.localeCompare(b.name));

  // Every staff member can work on branch client finance. Commission claims
  // remain management-only because they are organisation counterparties, not
  // student case operations.
  const visibleInvoices =
    role === "staff"
      ? invoices.filter(
          (invoice) =>
            CLIENT_INVOICE_TYPES.includes(invoice.type) &&
            cases.some((c) => c.name === invoice.client),
        )
      : invoices;
  const screenMeta =
    (role === "client" ? clientMeta[active] : undefined) ?? meta[active];
  let content: React.ReactNode;
  if (role === "client")
    content =
      !workspaceLoaded ? (
        <article className="panel clientEmpty" role={workspaceLoadError ? "alert" : "status"}>
          <h2>{workspaceLoadError ? "Your journey could not be loaded" : "Loading your journey…"}</h2>
          <p>{workspaceLoadError || "We are loading your case, documents and account details."}</p>
          {workspaceLoadError && <button className="ghostButton" onClick={() => { setWorkspaceLoadError(""); void refreshWorkspace().catch(() => {}); }}>Try again</button>}
        </article>
      ) : active === "portal" ? (
        <PortalView cases={cases} journeyHistory={journeyHistory} declarations={declarations} invoices={invoices} documents={documents} />
      ) : active === "courseFinder" ? (
        <CourseFinderView canManage={false} />
      ) : (
        <ClientModuleView
          module={active}
          client={cases[0]}
          appointments={appointments}
          documents={documents}
          messages={messages}
          invoices={invoices}
          openModal={open}
          storageConnected={storageConnected}
        />
      );
  else if (active === "dashboard")
    content = (
      <WorkspaceDashboard
        cases={cases}
        tasks={tasks}
        appointments={appointments}
        documents={documents}
        openModal={open}
        setActive={setActive}
        onOpenCase={openCasePreview}
        serviceMode={serviceMode}
        role={role}
        enquiriesTotal={enquiriesTotal}
      />
    );
  else if (active === "work") content = <TaskBoard pageTitle onChanged={async()=>{notifyWorkspaceChanged();await refreshWorkspace();}}/>;
  else if (active === "calendar")
    content = (
      <CalendarView
        items={appointments}
        openModal={open}
        setItems={syncAppointments}
        setActive={setActive}
        onBulkAction={bulkMutateRemote}
        onRespond={(appointment, status) => {
          const note = window.prompt(
            status === "scheduled"
              ? "Confirmation note for the client (optional)"
              : "Reason or alternative time for the client",
            appointment.responseNote || "",
          );
          if (note === null) return;
          void postOperation("appointment_response", {
            appointmentId: appointment.id,
            status,
            date: appointment.date,
            time: appointment.time,
            note,
          });
        }}
      />
    );
  else if (active === "documents")
    content = (
      <DocumentsView
        items={documents}
        setItems={syncDocuments}
        storageConnected={storageConnected}
        onBulkAction={bulkMutateRemote}
        checklistTemplates={checklistTemplates}
      />
    );
  else if (active === "communications")
    content = (
      <MessagesView
        items={messages}
        campaigns={campaigns}
        emailTemplates={emailTemplates}
        cases={cases}
        openModal={open}
        setItems={syncMessages}
        // This screen is only ever reached by staff -- the client portal has
        // its own communications screen elsewhere in this render.
        canSend={true}
        onBulkAction={bulkMutateRemote}
        onCampaignChange={loadWorkspace}
        onClose={() => setActive("dashboard")}
      />
    );
  else if (active === "courseFinder")
    content = <CourseFinderView canManage={role !== "staff"} />;
  else if (active === "finance")
    content = (
      <>
        <FinanceView
          items={visibleInvoices}
          openModal={open}
          canManage={canManageCaseFinance}
          onRefund={(invoice) => {
            if (
              confirm(
                `Refund $${invoice.paid.toLocaleString()} to ${invoice.client}? This is recorded against the invoice and cannot be undone here.`,
              )
            )
              void postOperation("record_refund", {
                invoiceId: invoice.id,
                amount: invoice.paid,
              });
          }}
          onPayment={(invoice) => {
            const amount = window.prompt(
              `Payment received for ${invoice.invoiceNumber}. Outstanding ${invoice.currency} ${invoice.balance.toFixed(2)}`,
              invoice.balance.toFixed(2),
            );
            if (amount === null) return;
            const parsed = Number(amount);
            if (!Number.isFinite(parsed) || parsed <= 0 || parsed > invoice.balance) {
              say("Enter a payment no greater than the outstanding balance.");
              return;
            }
            const reference = window.prompt("Payment reference (bank reference, receipt ID or transaction ID)", "") ?? "";
            void postOperation("record_payment", { invoiceId: invoice.id, amount: parsed, currency: invoice.currency, reference });
          }}
          onReminder={(invoice) => {
            if (confirm(`Queue an overdue reminder for ${invoice.invoiceNumber}? It will use the current email in the case profile.`))
              void postOperation("queue_overdue_reminder", { invoiceId: invoice.id, reminderType: "manual" });
          }}
          onCreditNote={(invoice) => {
            const remaining = invoice.balance;
            const amount = window.prompt(
              `How much of ${invoice.client}'s $${remaining.toLocaleString()} balance should be forgiven?`,
              String(remaining),
            );
            if (amount === null) return;
            const parsed = Number(amount);
            if (!Number.isFinite(parsed) || parsed <= 0) {
              say("Enter an amount greater than zero.");
              return;
            }
            const reason = window.prompt("Reason for the credit note (optional)?") ?? "";
            void mutateRemote("invoice", "credit", invoice.id, {
              amount: parsed,
              reason: reason || undefined,
            });
          }}
          onBulkAction={bulkMutateRemote}
        />
        <CommissionClaimsPanel
          items={commissionClaims}
          cases={cases}
          canManage={canManageBranch}
          onCreate={(data) =>
            void postOperation("create_commission_claim", {
              counterpartyType: data.counterpartyType,
              partnerName: data.partnerName,
              institution: data.institution,
              counterpartyEmail: data.counterpartyEmail,
              netAmount: data.netAmount,
              taxRate: data.taxRate,
              currency: data.currency,
              dueOn: data.dueOn,
              caseIds: data.caseIds,
            })
          }
          onMarkReceived={(claim) => {
            const receivedAmount = window.prompt(
              `Amount received from ${claim.partnerName}? Pending ${claim.currency} ${claim.pendingAmount.toFixed(2)}`,
              String(claim.pendingAmount),
            );
            if (receivedAmount === null) return;
            const parsed = Number(receivedAmount);
            if (!Number.isFinite(parsed) || parsed <= 0 || parsed > claim.pendingAmount) {
              say("Enter an amount no greater than the pending commission.");
              return;
            }
            const reference = window.prompt("Payment reference (optional)", "") ?? "";
            void postOperation("record_commission_received", {
              claimId: claim.id,
              receivedAmount: parsed,
              reference,
            });
          }}
          onSendInvoice={(claim) => {
            const recipient = window.prompt("Send commission invoice to", claim.counterpartyEmail);
            if (recipient) void postOperation("send_commission_invoice", { claimId: claim.id, recipient });
          }}
          onSendReceipt={(claim) => {
            const recipient = window.prompt("Send latest commission receipt to", claim.counterpartyEmail);
            if (recipient) void postOperation("send_commission_receipt", { claimId: claim.id, recipient });
          }}
        />
      </>
    );
  else if (active === "templates")
    content = (
      <TemplatesWorkspace items={templates} checklistTemplates={checklistTemplates}
        emailTemplates={emailTemplates} openModal={open} setItems={syncTemplates}
        canManage={canManageBranch} reloadChecklist={loadChecklistTemplates}
        reloadEmails={loadEmailTemplates} onBulkAction={bulkMutateRemote} />
    );
  else if (active === "workflows")
    content = (
      <WorkflowView
        items={workflows}
        openModal={open}
        setItems={syncWorkflows}
        canManage={canManageBranch}
        onBulkAction={bulkMutateRemote}
        checklistTemplates={checklistTemplates}
        onOpenTemplates={() => setActive("templates")}
      />
    );
  else if (active === "reports")
    content = (
      <ReportsView
        exportedBy={identity?.email ?? ""}
        canSeeFinance={canManageCaseFinance}
        serviceMode={serviceMode}
      />
    );
  else if (active === "compliance")
    content = (
      <div className="complianceColumns">
      <article className="panel listPanel">
        <div className="panelHead">
          <div>
            <span className="kicker">Secure audit trail</span>
            <h2>Recorded actions</h2>
          </div>
          <button className="ghostButton" onClick={exportData}>
            <Download size={15} />
            Export
          </button>
        </div>
        {audits.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No audit activity"
            copy="Create or update a record and the protected audit trail will appear here."
            action="Create case"
            onAction={() => open("case")}
          />
        ) : (
          audits.map((a) => (
            <div className="functionalRow" key={a.id}>
              <div className="docIcon">
                <ShieldCheck size={16} />
              </div>
              <div>
                <strong>{a.text}</strong>
                <span>{orgDateTime(a.at)}</span>
              </div>
            </div>
          ))
        )}
        <div className="auditScope">
          <div><strong>Record changes</strong><span>Every create, edit, stage move and archive on a client, case, application, visa matter or invoice.</span></div>
          <div><strong>Exports and downloads</strong><span>Each Excel export and document download, with who ran it and the filters that were applied.</span></div>
          <div><strong>Access changes</strong><span>Role, office and function-access changes to any staff account, and every sign-in.</span></div>
        </div>
      </article>
      <ComplianceControls />
      </div>
    );
  else if (active === "administration")
    content = (
      <>
        <AdminView
          roles={roles}
          isOwner={role === "super_admin"}
          currentProfileId={identity?.profileId ?? ""}
          clients={clientDirectory}
        />

      </>
    );
  else if (active === "integrations") content = <><GoogleWorkspaceView /><details className="staffSettingsGroup"><summary>System diagnostics</summary><ReadinessPanel /><FeatureCoverage /></details></>;
  else {
    // Opens the case an application or visa matter belongs to.
    const openCase = (id: string) => {
      const found = cases.find((c) => c.dbId === id);
      if (found) openCaseWorkspace(found);
      else say("That case is not in your workspace.");
    };
    // The pipeline stage a case sits at is shared by both service streams, but
    // the screens that show it are not: the Study Abroad "Applications" list
    // and the Direct Visa "Clients" list must never show each other's cases,
    // whatever stage each happens to share. Every stage-based list here is
    // filtered by the workspace currently open, not only by stage.
    const direct = serviceMode === "direct_visa";
    const inStream = (c: CaseRecord) =>
      (c.serviceType === "direct_visa") === direct;
    // Most recently worked first: a case that was just moved here, reopened
    // or noted on comes to the top instead of staying where its opening date
    // put it, which left a reopened old case at the bottom of the list.
    const lastActivity = (c: CaseRecord) =>
      [c.lastActivityAt, c.stageEnteredAt, c.latestNoteAt, c.createdAt].reduce<number>((latest, value) => {
        const time = value ? Date.parse(value) : NaN;
        return Number.isNaN(time) ? latest : Math.max(latest, time);
      }, 0);
    const recentFirst = (rows: CaseRecord[]) => [...rows].sort((a, b) => lastActivity(b) - lastActivity(a));
    const atStage = (stage: LifecycleStage) =>
      recentFirst(cases.filter((c) => c.lifecycleStage === stage && inStream(c)));
    // The enquiry directory is server-paged independently from the large
    // workspace payload. RLS supplies the office boundary: Super Admin gets
    // every office, while branch roles receive only their permitted office.
    // Both Study Abroad and Direct Visa enquiries stay visible unless the
    // person deliberately chooses a service filter.
    const enquiryList = enquiryPageRecords;
    const list =
      active === "enquiries"
        ? enquiryList
        : active === "students"
          ? // A case is listed on one screen only: the one for the stage it
            // is at. Once a student moves to application they leave this
            // list and appear under Applications; search still finds them.
            atStage("student")
          : active === "applications"
            ? atStage("application")
            : active === "visas"
              ? // Study Abroad splits "application" and "visa" into two
                // screens because its own nav has both. The migration
                // journey has no separate applications screen -- "Visa
                // Applications" is where a case lands the moment it leaves
                // Clients, and the visa stage represents it once lodged, so
                // both stages belong on this one list for Direct Visa.
                direct
                ? recentFirst(cases.filter(
                    (c) =>
                      inStream(c) &&
                      (c.lifecycleStage === "application" ||
                        c.lifecycleStage === "visa"),
                  ))
                : atStage("visa")
              : active === "direct_visas"
                ? // The same rule for Direct Visa: Clients holds the cases at
                  // the client stage, and a case that moves on is listed
                  // under Visa Applications instead.
                  atStage("student")
                : active === "case_complete"
                  ? atStage("completed")
                  : active === "defer"
                    ? // Two things an agency calls a deferral: the case itself
                      // parked at the deferred stage, and a case still being
                      // worked whose application moved to a later intake.
                      recentFirst(cases.filter(
                        (c) =>
                          inStream(c) &&
                          (c.lifecycleStage === "deferred" ||
                            c.deferredApplications > 0),
                      ))
                    : direct
                      ? visa
                      : education;
    const caseList = (
      <CaseWorkspace
        key={`${identity?.profileId}:${serviceMode}:${active}`}
        title={
          active === "applications"
            ? "Cases at the application stage"
            : active === "visas"
              ? direct
                ? "Cases at the application or visa stage"
                : "Cases at the visa stage"
              : active === "direct_visas"
                ? "Cases at the client stage"
                : active === "students"
                  ? "Cases at the student stage"
                : meta[active][0]
        }
        module={active}
        cases={list}
        scopeLabel={role === "super_admin" ? "All offices and countries" : `${branches.find((branch) => branch.id === identity?.branchId)?.name || "Your office"} clients only`}
        query={query}
        onQueryChange={active === "enquiries" ? changeEnquiryQuery : setQuery}
        searchResults={globalSearchResults}
        searchLoading={globalSearchLoading}
        searchError={globalSearchError}
        onOpenSearchResult={openGlobalSearchResult}
        serverPaged={active === "enquiries"}
        serverPage={enquiryPage}
        onServerPageChange={changeEnquiryPage}
        filterBranches={branches}
        filterStaff={staff}
        onDirectoryFiltersChange={active === "enquiries" ? changeEnquiryFilters : undefined}
        loading={active === "enquiries" && enquiriesLoading}
        syncing={active === "enquiries" && enquiriesSyncing}
        totalRecords={active === "enquiries" ? enquiriesTotal : undefined}
        error={active === "enquiries" ? enquiriesError : ""}
        onRetry={() => void loadEnquiryDirectory(true)}
        onExport={active === "enquiries" ? exportEnquiries : undefined}
        openModal={open}
        onSelect={openCasePreview}
        onQuickAction={openCasePreview}
        onOpenFull={openCaseWorkspace}
        onMoveStage={moveCaseStage}
      />
    );
    // Application and visa records already contain their full operational
    // detail. Do not append a second generic case table beneath them.
    content =
      active === "applications" ? (
        <ApplicationsBoard
          key={`${identity?.profileId}:${serviceMode}:applications`}
          query={query} onQuery={setQuery}
          cases={cases.filter(inStream)}
          rows={applicationRows.filter((row) =>
            cases.some((c) => c.dbId === row.caseId && inStream(c)),
          )}
          onOpen={openCase}
          onPreview={(id, tab) => { const record = cases.find(c => c.dbId === id); if (record) openCasePreview(record, tab); }}
        />
      ) : active === "visas" ? (
        <VisaMattersBoard
          key={`${identity?.profileId}:${serviceMode}:visas`}
          query={query} onQuery={setQuery}
          cases={cases.filter(inStream)}
          rows={visaMatterRows.filter((row) =>
            cases.some((c) => c.dbId === row.caseId && inStream(c)),
          )}
          onOpen={openCase}
          onPreview={(id, tab) => { const record = cases.find(c => c.dbId === id); if (record) openCasePreview(record, tab); }}
        />
      ) : (
        caseList
      );
  }
  const sidebarDocked = role !== "client" && wideScreen && active !== "communications" && !caseWindowId;
  return (
    <FunctionAccessContext.Provider value={accessIdentity}><div className={`appShell mode-${serviceMode}${caseWindowId ? " caseWindow" : ""}${active === "dashboard" && role !== "client" ? " dashboardMode" : ""}${active === "communications" && role !== "client" ? " gmailMode" : ""}${role !== "client" ? " staffFullMode" : ""}${active === "enquiries" && role !== "client" ? " enquiryFullMode" : ""}${sidebarDocked ? " sidebarDocked" : ""}`}>
      {schemaWarning && (
        <div className="schemaBanner" role="status">
          <AlertTriangle size={15} />
          <span>{schemaWarning}</span>
        </div>
      )}
      {schemaUpdate && !schemaWarning && (
        <div className="schemaBanner" role="status">
          <AlertTriangle size={15} />
          <span>{schemaUpdate}</span>
        </div>
      )}
      <Sidebar
        active={active}
        setActive={setActive}
        open={menuOpen}
        setOpen={setMenuOpen}
        docked={sidebarDocked}
        role={role}
        serviceMode={serviceMode}
        mobileAccount={isNativeApp() ? <div className="mobileMenuAccount">
          <strong>{identity?.displayName}</strong><span>{identity?.email}</span>
          <button onClick={() => void changePassword().catch(reportMobileError)}><LockKeyhole size={18} />Change password</button>
          <button onClick={() => void signOut().then(() => setMenuOpen(false)).catch(reportMobileError)}><LogOut size={18} />Sign out</button>
        </div> : undefined}
      />
      {role !== "client" && menuOpen && !sidebarDocked ? (
        <button className="sidebarBackdrop" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />
      ) : null}
      <main className="mainArea" inert={role !== "client" && ((menuOpen && !sidebarDocked) || Boolean(selected && !caseWindowId))} aria-hidden={role !== "client" && ((menuOpen && !sidebarDocked) || Boolean(selected && !caseWindowId))}>
        <header className={`topbar ${role === "client" ? "clientOnly" : ""} ${role !== "client" && active !== "dashboard" ? "moduleFocused" : ""}`}>
          <div className="topbarPrimary">
            <button
              className="menuButton"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-label="Open case navigation"
              title="Open case navigation"
            >
              <Menu size={21} />
            </button>
            {role !== "client" && active !== "enquiries" ? (
              <div className={`searchWrap globalSearch ${globalSearchOpen ? "open" : ""}`} ref={searchWrapRef}>
                <Search size={18} />
                <input
                  ref={searchRef}
                  value={query}
                  onFocus={() => setGlobalSearchOpen(true)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setGlobalSearchOpen(true);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowDown" && globalSearchResults.length) {
                      event.preventDefault();
                      setGlobalSearchIndex((index) => Math.min(index + 1, globalSearchResults.length - 1));
                    } else if (event.key === "ArrowUp" && globalSearchResults.length) {
                      event.preventDefault();
                      setGlobalSearchIndex((index) => Math.max(index - 1, 0));
                    } else if (event.key === "Enter" && query.trim().length >= 2 && globalSearchResults[globalSearchIndex]) {
                      event.preventDefault();
                      openGlobalSearchResult(globalSearchResults[globalSearchIndex]);
                    } else if (event.key === "Escape") {
                      setGlobalSearchOpen(false);
                    }
                  }}
                  placeholder="Search clients, references, email or mobile…"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={globalSearchOpen}
                  aria-controls="global-crm-search-results"
                />
                <kbd>
                  <Command size={12} />K
                </kbd>
                {globalSearchOpen ? (
                  <div className="globalSearchPanel" id="global-crm-search-results" role="listbox">
                    {query.trim().length < 2 ? (
                      <>
                        <div className="globalSearchHeading"><span>Quick access</span><small>Search starts after 2 characters</small></div>
                        <div className="globalSearchShortcuts">
                          <button type="button" onClick={() => { setActive("enquiries"); setGlobalSearchOpen(false); }}><Users size={17} /><span><b>Enquiries</b><small>Find and manage new clients</small></span></button>
                          <button type="button" onClick={() => { setActive("students"); setGlobalSearchOpen(false); }}><GraduationCap size={17} /><span><b>Students</b><small>Open the student directory</small></span></button>
                          <button type="button" onClick={() => { setActive("applications"); setGlobalSearchOpen(false); }}><BookOpen size={17} /><span><b>Applications</b><small>Review application progress</small></span></button>
                          <button type="button" onClick={() => { setActive("communications"); setGlobalSearchOpen(false); }}><Mail size={17} /><span><b>Messages</b><small>Open shared communications</small></span></button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="globalSearchHeading"><span>Matching clients and cases</span><small>{globalSearchLoading ? "Searching securely…" : `${globalSearchResults.length} found`}</small></div>
                        <div className="globalSearchList">
                          {globalSearchError ? (
                            <div className="globalSearchEmpty" role="alert"><AlertTriangle size={20} /><b>Search unavailable</b><small>{globalSearchError}</small></div>
                          ) : globalSearchLoading && !globalSearchResults.length ? (
                            <div className="globalSearchLoading" aria-live="polite"><RefreshCw size={17} /> Searching permitted records…</div>
                          ) : globalSearchResults.length ? (
                            globalSearchResults.map((result, index) => {
                              const office = branches.find((branch) => branch.id === result.branchId)?.name || "Permitted office";
                              return (
                                <button
                                  type="button"
                                  role="option"
                                  aria-selected={index === globalSearchIndex}
                                  className={index === globalSearchIndex ? "active" : ""}
                                  key={`${result.type}-${result.id}`}
                                  onMouseEnter={() => setGlobalSearchIndex(index)}
                                  onClick={() => openGlobalSearchResult(result)}
                                >
                                  <div className="globalSearchAvatar">{result.title.slice(0, 2).toUpperCase()}</div>
                                  <span className="globalSearchIdentity">
                                    <b>{result.title}</b>
                                    <small>{[result.reference, result.subtitle].filter(Boolean).join(" · ") || "Client profile"}</small>
                                  </span>
                                  <span className="globalSearchContext">
                                    <b><Building2 size={13} /> {office}</b>
                                    <small>{[result.stage && humanise(result.stage), result.target].filter(Boolean).join(" · ") || humanise(result.service || "Open case")}</small>
                                  </span>
                                  <ArrowRight size={16} />
                                </button>
                              );
                            })
                          ) : (
                            <div className="globalSearchEmpty">
                              <Search size={20} />
                              <b>No matching client found</b>
                              <small>Try a full name, CRM reference, email address or mobile number.</small>
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          className="globalSearchAll"
                          onClick={() => {
                            setActive("enquiries");
                            setGlobalSearchOpen(false);
                          }}
                        >
                          <span><Search size={15} /> Search the full enquiry directory for “{query.trim()}”</span>
                          <ArrowRight size={15} />
                        </button>
                        <div className="globalSearchFooter"><span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span><span><kbd>Enter</kbd> Open</span><span><kbd>Esc</kbd> Close</span></div>
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            ) : role === "client" ? (
              <div className="clientTopLabel">
                <ShieldCheck size={17} />
                <span>Private client account</span>
              </div>
            ) : null}
            {role !== "client" ? (
              <div className="serviceAndFinder">
                <ProfileServiceSwitch
                  serviceMode={serviceMode}
                  setServiceMode={setServiceMode}
                  setActive={setActive}
                />
                {serviceMode === "study" && canUse(accessIdentity,"courseFinder") ? (
                  <button
                    className={`courseFinderSwitchButton ${active === "courseFinder" ? "active" : ""}`}
                    onClick={() => setActive("courseFinder")}
                    aria-label="Open Course Finder"
                    title="Open Course Finder"
                  >
                    <School size={17} />
                    <span>Course Finder</span>
                  </button>
                ) : null}
              </div>
            ) : null}
            <div className="topActions">
              {role !== "client" && canUse(accessIdentity,"ai") && !selected && active !== "communications" && <button className="messageShortcut copilotTrigger" aria-label="Copilot" aria-expanded={copilot.isOpen} aria-controls="crm-copilot" onClick={copilot.toggle}><Sparkles size={17} /><span>Copilot</span></button>}
              {role !== "client" ? (
                <button
                  className={`messageShortcut ${active === "communications" ? "active" : ""}`}
                  onClick={() => setActive("communications")}
                  aria-label="Open Messages"
                  title="Open Messages"
                >
                  <Mail size={17} />
                  <span>Messages</span>
                  {unreadMessages.length > 0 ? <b>{unreadMessages.length}</b> : null}
                </button>
              ) : null}
              <div className="signedAccount">
                <div className="avatar small">{roleConfig[role].initials}</div>
                <span>
                  <b>{identity?.displayName || roleConfig[role].label}</b>
                  <small>{identity?.email}</small>
                </span>
                <button
                  className="iconButton"
                  onClick={() => void changePassword()}
                  aria-label="Change password"
                  title="Change password"
                >
                  <LockKeyhole size={17} />
                </button>
                <button
                  className="iconButton"
                  onClick={() => void signOut()}
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut size={17} />
                </button>
              </div>
              <div className="popoverWrap">
                <button
                  className="iconButton alert"
                  onClick={() => setNotifications(!notifications)}
                  aria-label="Notifications"
                  title="Notifications"
                >
                  <Bell size={19} />
                  {(unreadAlerts.length > 0 ||
                    tasks.some((t) => !t.completed)) && <i />}
                </button>
                {notifications && (
                  <div className="smallPopover notificationPopover">
                    <strong>Notifications</strong>
                    {role === "client" ? (
                      <span>Only your linked updates are shown</span>
                    ) : unreadAlerts.length === 0 ? (
                      <span>
                        Nothing new · {tasks.filter((t) => !t.completed).length}{" "}
                        open tasks
                      </span>
                    ) : (
                      <ul className="alertList">
                        {unreadAlerts.slice(0, 6).map((alert) => (
                          <li key={alert.id}>
                            <button
                              onClick={()=>{void markAlertRead(alert.id);setNotifications(false);if(alert.action_url?.startsWith("/?")){const url=new URL(alert.action_url,window.location.origin);if(url.searchParams.get("case")){setCaseWindowId(url.searchParams.get("case")!);setPreviewTab(url.searchParams.get("tab")==="tasks"?"tasks":"overview");}else if(url.searchParams.get("module")==="work")setActive("work");else if(url.searchParams.get("portal")==="forms"||url.searchParams.get("portal")==="documents")setActive(url.searchParams.get("portal") as ModuleKey);}}}
                            >
                              <span>
                                <b>{alert.title}</b>
                                {alert.body ? (
                                  <small>{alert.body}</small>
                                ) : null}
                              </span>
                              <Check size={14} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    {role !== "client" ? (
                      <button
                        onClick={() => {
                          setActive("work");
                          setNotifications(false);
                        }}
                      >
                        View tasks
                      </button>
                    ) : null}
                  </div>
                )}
              </div>
              {role !== "client" ? (
                <div className="popoverWrap">
                  <button
                    className="quickButton"
                    onClick={() => setQuickOpen(!quickOpen)}
                    aria-label="Quick create"
                    title="Quick create"
                  >
                    <Plus size={17} />
                    <span>Quick create</span>
                    <ChevronDown size={15} />
                  </button>
                  {quickOpen && (
                    <div className="quickMenu">
                      {[
                        [
                          "case",
                          serviceMode === "study"
                            ? "Enquiry / Student"
                            : "Enquiry / Client",
                          BriefcaseBusiness,
                        ],
                        ["task", "Task", Check],
                        ["appointment", "Appointment", CalendarDays],
                        ["message", "Message draft", Mail],
                      ].filter(([k])=>canUse(accessIdentity,({case:"enquiries",task:"work",appointment:"calendar",message:"communications"} as Record<string,string>)[String(k)])).map(([k, l, Icon]) => (
                        <button
                          key={String(k)}
                          onClick={() => open(k as ModalType)}
                        >
                          <Icon size={16} />
                          {String(l)}
                        </button>
                      ))}
                      {canUse(accessIdentity,"enquiries")&&<button onClick={() => void generateIntakeLink()}>
                        <Link2 size={16} /> Generate enquiry link
                      </button>}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
          {role !== "client" ? (
            <div className="topbarSecondary">
              <DailyTopNav active={active} setActive={setActive} />
            </div>
          ) : null}
        </header>
        <div className="content">
          {connectionNotice && (
            <div className={`connectionNotice${connectionNotice.ok ? " ok" : ""}`} role={connectionNotice.ok ? "status" : "alert"}>
              <div><strong>{connectionNotice.ok ? "Gmail connected" : "Gmail was not connected"}</strong><p>{connectionNotice.text}</p></div>
              <button type="button" className="ghostButton" onClick={() => setConnectionNotice(null)}>Dismiss</button>
            </div>
          )}
          {/* The task screen is worked in all day: it carries its own one-line
              title in place of the banner. */}
{!(active === "work" && role !== "client") && (
          <div className="pageTitle">
            <div>
              <span>
                {role !== "client"
                  ? serviceMode === "study"
                    ? "Study Abroad"
                    : "Direct Visa"
                  : screenMeta[1]}
              </span>
              {/* While a case window is open the case's own name is the screen's h1; the hidden page title steps down. */}
              {caseWindowId || (active === "communications" && role !== "client") ? (
                <h2 className="pageTitleHeading">{screenMeta[0]}</h2>
              ) : (
                <h1>
                  {active === "dashboard"
                    ? `${orgGreeting()}, ${(identity?.displayName || roleConfig[role].label).split(" ")[0]}`
                    : screenMeta[0]}
                </h1>
              )}
              <p>{active === "dashboard" ? "Here is the work that needs your attention today." : screenMeta[2]}</p>
            </div>
            {role !== "client" && (["enquiries", "students", "applications", "visas", "direct_visas", "defer", "case_complete", "compliance", "documents", "finance"] as ModuleKey[]).includes(active) ? (
              <div className="titleActions">
                {!canEdit(accessIdentity, active) && <span className="viewOnlyBadge" title="Your account can read this section but not change it. Ask your Super Admin for edit access.">View only</span>}
                {(["compliance", "documents", "finance"] as ModuleKey[]).includes(active) && <button className="ghostButton" onClick={exportData}><Download size={16} />Export to Excel</button>}
                {(["enquiries", "students", "direct_visas", "defer", "case_complete"] as ModuleKey[]).includes(active) && canEdit(accessIdentity, active) && <button className="primaryButton" onClick={() => open("case")}><Plus size={16} />{serviceMode === "study" ? "New enquiry" : "New client"}</button>}
              </div>
            ) : null}
          </div>
          )}
          {active === "dashboard" && role !== "client" && <WorkspaceConnection />}
          {canUse(accessIdentity,active)?content:<article className="panel listPanel"><h2>Choose an available function</h2><p>Your account has access to the functions shown in the menu.</p></article>}
        </div>
      </main>
      {role !== "client" ? (
        <CaseDrawer
          key={selected ? `${selected.dbId || selected.id}:${previewTab}` : "closed"}
          checklistTemplates={checklistTemplates}
          actionError={formError}
          initialTab={previewTab}
          preview={!caseWindowId}
          onExpand={() => selected && openCaseWorkspace(selected)}
          refreshToken={selected ? [...documents.filter(d => d.caseId === selected.dbId).map(d => `${d.id}:${d.status}`), ...messages.filter(m => m.caseId === selected.dbId).map(m => `${m.id}:${m.status}`)].sort().join("|") : ""}
          moveStage={moveCaseStage}
          refresh={async () => { notifyWorkspaceChanged(); enquiryPageCacheRef.current.clear(); setEnquiriesLoaded(false); await loadWorkspace(); }}
          lifecycleReady={!schemaWarning}
          schemaWarning={schemaWarning}
          storageConnected={storageConnected}
          canModify={true}
          canArchive={role !== "staff"}
          canTransferBranch={canUse(accessIdentity, "action_transfer_branch")}
          branches={branches}
          onBranchTransferred={async transfer => {
            if (!selected) return;
            const transferredId = selected.dbId;
            if (role !== "super_admin" && transfer.branchId !== identity?.branchId) {
              setSelected(null);
              setCaseWindowId("");
              const target = new URL(window.location.href);
              target.searchParams.delete("case");
              window.history.replaceState(null, "", target);
              setCases(previous => previous.filter(record => record.dbId !== transferredId));
              setToast(`Case transferred to ${transfer.branch}. It is now managed by that branch.`);
              enquiryPageCacheRef.current.clear();
              setEnquiriesLoaded(false);
              await loadWorkspace();
              return;
            }
            setSelected(previous => previous && previous.dbId === transferredId ? { ...previous, ...transfer } : previous);
            setCases(previous => previous.map(record => record.dbId === transferredId ? { ...record, ...transfer } : record));
            enquiryPageCacheRef.current.clear();
            setEnquiriesLoaded(false);
            await loadWorkspace();
          }}
          item={selected}
          close={() => {
            if (caseWindowId) {
              const target = new URL(window.location.href);
              target.searchParams.delete("case");
              window.history.replaceState(null, "", target);
              setCaseWindowId("");
            }
            setSelected(null);
          }}
          edit={editCase}
          remove={removeCase}
          onCaseAction={openForCase}
        />
      ) : null}
      {!selected && !modal && !copilot.isOpen && <MobileNavigation active={active} client={role === "client"}
        navigate={module => { setActive(module); setMenuOpen(false); }} menu={() => setMenuOpen(value => !value)} />}
      <RecordModal
        type={modal}
        close={() => {
          setModal(null);
          setEditing(null);
          setFormError("");
          setDuplicates(null);
          setPendingIntake(null);
          setPresetCaseId("");
        }}
        submit={save}
        duplicates={duplicates}
        onOpenExisting={openExistingClient}
        onAddCase={(id) => void addCaseToExistingClient(id)}
        onDifferentPerson={() => void createAsNewPerson()}
        serviceMode={serviceMode}
        presetCaseId={presetCaseId}
        cases={selected && !cases.some(c => c.dbId === selected.dbId) ? [selected, ...cases] : cases}
        editing={editing}
        branches={branches}
        staff={modal==="task"?staff.filter(person=>person.function_access?.work!==false||["super_admin","platform_owner"].includes(person.level)):staff}
        role={role}
        documents={documents}
        checklistTemplates={checklistTemplates}
        saving={saving}
        error={formError}
      />
      {toast && (
        <div className="toast">
          <Check size={16} />
          {toast}
        </div>
      )}
    </div></FunctionAccessContext.Provider>
  );
}
