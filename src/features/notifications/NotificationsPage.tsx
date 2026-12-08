import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Bell, CheckCheck, Megaphone, Trash2 } from "lucide-react";
import { api } from "@/shared/api/api";
import { getErrorMessage } from "@/shared/api/http";
import { keys, useApiMutation, useNotifications, useUsers } from "@/shared/api/queries";
import { useAuth } from "@/shared/auth/useAuth";
import { cn } from "@/shared/lib/cn";
import { formatDateTime, timeAgo } from "@/shared/lib/format";
import { Button, Card, EmptyState, ErrorState, Field, IconButton, Input, Modal, PageHeader, Select, SkeletonRows, Tabs, Textarea } from "@/shared/ui";

const NOTIF = [["notifications"]];

function SendModal({ open, onClose }: { open: boolean; onClose: () => void }) {
    const users = useUsers();
    const [form, setForm] = useState({ userId: "", title: "", message: "" });
    const mutation = useApiMutation({
        fn: () => api.notifications.create(form),
        invalidate: NOTIF,
        success: "Notification sent",
        onSuccess: () => {
            setForm({ userId: "", title: "", message: "" });
            onClose();
        },
    });
    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Send a notification"
            description="Send a manual in-app message to one person."
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button disabled={!form.userId || !form.title.trim() || !form.message.trim()} loading={mutation.isPending} onClick={() => mutation.mutate(undefined)}>
                        Send
                    </Button>
                </>
            }
        >
            <div className="space-y-4">
                <Field label="Recipient" required>
                    <Select value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })}>
                        <option value="">Select a person</option>
                        {(users.data ?? [])
                            .filter((u) => u.isActive)
                            .sort((a, b) => a.firstName.localeCompare(b.firstName))
                            .map((u) => (
                                <option key={u.id} value={u.id}>
                                    {u.firstName} {u.lastName} · {u.email}
                                </option>
                            ))}
                    </Select>
                </Field>
                <Field label="Title" required>
                    <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </Field>
                <Field label="Message" required>
                    <Textarea rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
                </Field>
            </div>
        </Modal>
    );
}

export default function NotificationsPage() {
    const { isAdmin } = useAuth();
    const qc = useQueryClient();
    const query = useNotifications();
    const [tab, setTab] = useState<"all" | "unread">("all");
    const [sending, setSending] = useState(false);
    const [markingAll, setMarkingAll] = useState(false);

    const list = useMemo(
        () => [...(query.data ?? [])].filter((n) => tab === "all" || !n.isRead).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        [query.data, tab],
    );
    const unread = (query.data ?? []).filter((n) => !n.isRead);

    const markRead = useApiMutation({ fn: (id: string) => api.notifications.markRead(id), invalidate: NOTIF });
    const remove = useApiMutation({ fn: (id: string) => api.notifications.remove(id), invalidate: NOTIF, success: "Notification deleted" });

    const markAll = async () => {
        setMarkingAll(true);
        try {
            await Promise.all(unread.map((n) => api.notifications.markRead(n.id)));
            toast.success("All caught up");
        } catch (e) {
            toast.error(getErrorMessage(e));
        } finally {
            setMarkingAll(false);
            qc.invalidateQueries({ queryKey: ["notifications"] });
            qc.invalidateQueries({ queryKey: keys.unread });
        }
    };

    return (
        <>
            <PageHeader
                title="Notifications"
                description="Assignments, decisions and updates on your requests."
                actions={
                    <>
                        <Button variant="secondary" icon={<CheckCheck className="size-4" />} disabled={!unread.length} loading={markingAll} onClick={markAll}>
                            Mark all as read
                        </Button>
                        {isAdmin && (
                            <Button icon={<Megaphone className="size-4" />} onClick={() => setSending(true)}>
                                Send notification
                            </Button>
                        )}
                    </>
                }
            />
            <Card>
                <div className="border-b border-slate-100 p-4">
                    <Tabs
                        value={tab}
                        onChange={setTab}
                        tabs={[
                            { value: "all", label: "All", count: query.data?.length },
                            { value: "unread", label: "Unread", count: unread.length },
                        ]}
                    />
                </div>
                {query.isLoading ? (
                    <SkeletonRows />
                ) : query.isError ? (
                    <ErrorState error={query.error} onRetry={() => query.refetch()} />
                ) : list.length === 0 ? (
                    <EmptyState icon={<Bell />} title={tab === "unread" ? "No unread notifications" : "No notifications yet"} description="You'll be notified here when something needs your attention." />
                ) : (
                    <ul className="divide-y divide-slate-100">
                        {list.map((n) => (
                            <li
                                key={n.id}
                                className={cn("group flex gap-4 px-5 py-4 transition", !n.isRead && "cursor-pointer bg-brand-50/40 hover:bg-brand-50/70")}
                                onClick={() => !n.isRead && markRead.mutate(n.id)}
                            >
                                <span className={cn("mt-1 rounded-full p-1.5", n.isRead ? "bg-slate-100 text-slate-400" : "bg-brand-100 text-brand-600")}>
                                    <Bell className="size-3.5" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                        <p className={cn("text-sm", n.isRead ? "font-medium text-slate-700" : "font-semibold text-slate-900")}>{n.title}</p>
                                        {!n.isRead && <span className="size-1.5 rounded-full bg-brand-500" aria-label="Unread" />}
                                    </div>
                                    <p className="mt-0.5 text-sm text-slate-600">{n.message}</p>
                                    <p className="mt-1 text-xs text-slate-400" title={formatDateTime(n.createdAt)}>
                                        {timeAgo(n.createdAt)}
                                        {!n.isRead && " · click to mark as read"}
                                    </p>
                                </div>
                                <IconButton
                                    label="Delete notification"
                                    className="opacity-0 group-hover:opacity-100 focus:opacity-100"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        remove.mutate(n.id);
                                    }}
                                >
                                    <Trash2 className="size-4" />
                                </IconButton>
                            </li>
                        ))}
                    </ul>
                )}
            </Card>
            {isAdmin && <SendModal open={sending} onClose={() => setSending(false)} />}
        </>
    );
}
