const ringgit = new Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR', maximumFractionDigits: 0 });
const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** Amounts are stored in sen (integer) and shown in ringgit. */
export const formatMoney = (cents: number) => ringgit.format(cents / 100);

/** Parse a YYYY-MM-DD date as a local calendar date (no timezone shift). */
export const parseDate = (value: string) => {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
};

export const formatDate = (value: string | null) => (value ? shortDate.format(parseDate(value)) : '—');

/** "Due in 3 days", "Due today", "4 days overdue" */
export function dueLabel(value: string | null, done = false): { text: string; tone: 'muted' | 'soon' | 'late' } | null {
    if (!value || done) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Math.round((parseDate(value).getTime() - today.getTime()) / 86_400_000);

    if (days < 0) return { text: `${Math.abs(days)} day${days === -1 ? '' : 's'} overdue`, tone: 'late' };
    if (days === 0) return { text: 'Due today', tone: 'soon' };
    if (days <= 7) return { text: `Due in ${days} day${days === 1 ? '' : 's'}`, tone: 'soon' };
    return { text: `Due in ${days} days`, tone: 'muted' };
}

export const roleLabel = (role: string | null) =>
    role === 'admin' ? 'Admin' : role === 'member' ? 'Team member' : role === 'client' ? 'Client' : '';
