import { LucideIcon } from 'lucide-react';

export interface Auth {
    user: User;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    url: string;
    icon?: LucideIcon | null;
    isActive?: boolean;
}

export interface Flash {
    success: string | null;
    error: string | null;
    info?: string | null;
}

export interface SharedData {
    name: string;
    auth: Auth;
    flash: Flash;
    workspace: WorkspaceSummary | null;
    workspaces: WorkspaceSummary[];
    [key: string]: unknown;
}

export interface User {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown; // This allows for additional properties...
}

export type WorkspaceRole = 'admin' | 'member' | 'client';

export interface WorkspaceSummary {
    id: number;
    name: string;
    role: WorkspaceRole;
}

export interface ClientOption {
    id: number;
    name: string;
}

export interface ProjectMember {
    id: number;
    name: string;
    email: string;
    role: WorkspaceRole | null;
}

export interface Project {
    id: number;
    name: string;
    description: string | null;
    status: 'planning' | 'in_progress' | 'review' | 'done';
    due_date: string | null;
    /** Only sent to agency staff. */
    budget_cents?: number;
    client?: ClientOption;
    members?: ProjectMember[];
    members_count?: number;
    can: { update: boolean; delete: boolean };
}

export type DeliverableStatus = 'pending' | 'approved' | 'changes_requested';

export interface DeliverableVersion {
    id: number;
    number: number;
    original_name: string;
    mime_type: string;
    is_image: boolean;
    size_bytes: number;
    width: number | null;
    height: number | null;
    note: string | null;
    uploader: { id: number; name: string } | null;
    created_at: string;
    url: string;
    download_url: string;
    thumb_url: string | null;
}

export interface DeliverableSummary {
    id: number;
    title: string;
    status: DeliverableStatus;
    versions_count: number;
    updated_at: string;
    latest: DeliverableVersion | null;
}

export interface FeedItem {
    id: number;
    action: string;
    meta: Record<string, string | number | null>;
    user: { id: number; name: string } | null;
    project_id: number | null;
    subject_id: number | null;
    created_at: string;
}

export interface CommentReply {
    id: number;
    body: string;
    author: { id: number; name: string } | null;
    created_at: string;
}

export interface CommentThread {
    id: number;
    version_id: number;
    body: string;
    pin: { x: number; y: number; number: number } | null;
    author: { id: number; name: string } | null;
    created_at: string;
    resolved_at: string | null;
    resolver: { id: number; name: string } | null;
    replies: CommentReply[];
    can: { resolve: boolean; delete: boolean };
}

export interface Viewer {
    id: number;
    name: string;
    role: WorkspaceRole | null;
}

export type InvoiceDisplayStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'void';

export interface InvoiceSummary {
    id: number;
    number: string | null;
    status: InvoiceDisplayStatus;
    issue_date: string;
    due_date: string;
    total_cents: number;
    currency: string;
    paid_at: string | null;
    project: { id: number; name: string; client: string | null } | null;
}

export interface InvoiceLine {
    id?: number;
    description: string;
    quantity: number;
    unit_cents: number;
    amount_cents?: number;
}

export interface InvoiceDetail extends InvoiceSummary {
    subtotal_cents: number;
    tax_cents: number;
    tax_rate_bp: number;
    notes: string | null;
    sent_at: string | null;
    paid_via: 'card' | 'bank_transfer' | null;
    payer: { id: number; name: string } | null;
    voided_at: string | null;
    items: InvoiceLine[];
    client_contact: { contact_name: string | null; contact_email: string | null } | null;
}

export interface ProjectOption {
    id: number;
    name: string;
    client: string | null;
}
