import { useMemo, useRef, useState } from "react";
import { FileStack, FileText, Trash2, Upload } from "lucide-react";
import { api } from "@/shared/api/api";
import { keys, useApiMutation, useFiles, useLookups } from "@/shared/api/queries";
import type { FileUpload } from "@/shared/api/types";
import { useAuth } from "@/shared/auth/useAuth";
import { formatBytes, formatDateTime, timeAgo } from "@/shared/lib/format";
import { Button, Card, ConfirmDialog, DataTable, EmptyState, ErrorState, IconButton, PageHeader, SearchInput, SkeletonRows, type Column } from "@/shared/ui";

export default function DocumentsPage() {
    const { user, isAdmin } = useAuth();
    const query = useFiles();
    const { userName } = useLookups();
    const input = useRef<HTMLInputElement>(null);
    const [search, setSearch] = useState("");
    const [target, setTarget] = useState<FileUpload | null>(null);

    const register = useApiMutation({
        fn: (file: File) => {
            const stored = `${crypto.randomUUID()}-${file.name}`;
            return api.files.create({
                fileName: file.name,
                storedFileName: stored,
                filePath: `uploads/${stored}`,
                contentType: file.type || "application/octet-stream",
                fileSize: file.size,
            });
        },
        invalidate: [keys.files, ["reports"]],
        success: (_, f) => `${f.name} registered`,
    });
    const remove = useApiMutation({
        fn: (id: string) => api.files.remove(id),
        invalidate: [keys.files, ["reports"]],
        success: "Document removed",
        onSuccess: () => setTarget(null),
    });

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();
        return (query.data ?? []).filter((f) => !q || f.fileName.toLowerCase().includes(q)).sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
    }, [query.data, search]);

    const columns: Column<FileUpload>[] = [
        {
            key: "name",
            header: "File",
            cell: (f) => (
                <span className="flex items-center gap-3">
                    <span className="rounded-lg bg-slate-100 p-2 text-slate-500">
                        <FileText className="size-4" />
                    </span>
                    <span className="min-w-0">
                        <span className="block truncate font-medium text-slate-900">{f.fileName}</span>
                        <span className="block text-xs text-slate-500">{f.contentType}</span>
                    </span>
                </span>
            ),
        },
        { key: "size", header: "Size", hideBelow: "sm", className: "tabular-nums", cell: (f) => formatBytes(f.fileSize) },
        { key: "by", header: "Uploaded by", hideBelow: "md", cell: (f) => userName(f.uploadedBy) },
        {
            key: "when",
            header: "When",
            hideBelow: "sm",
            cell: (f) => (
                <span title={formatDateTime(f.uploadedAt)} className="text-slate-500">
                    {timeAgo(f.uploadedAt)}
                </span>
            ),
        },
        {
            key: "actions",
            header: "",
            className: "w-12 text-right",
            cell: (f) =>
                (isAdmin || f.uploadedBy === user?.id) && (
                    <IconButton label="Remove" className="hover:text-rose-600" onClick={() => setTarget(f)}>
                        <Trash2 className="size-4" />
                    </IconButton>
                ),
        },
    ];

    return (
        <>
            <PageHeader
                title="Documents"
                description="A register of supporting documents. The API stores file metadata. Binary storage is configured separately."
                actions={
                    <>
                        <input
                            ref={input}
                            type="file"
                            className="hidden"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) register.mutate(file);
                                e.target.value = "";
                            }}
                        />
                        <Button icon={<Upload className="size-4" />} loading={register.isPending} onClick={() => input.current?.click()}>
                            Register document
                        </Button>
                    </>
                }
            />
            <Card>
                <div className="flex justify-end border-b border-slate-100 p-4">
                    <SearchInput value={search} onChange={setSearch} placeholder="Search files…" className="w-64" />
                </div>
                {query.isLoading ? (
                    <SkeletonRows />
                ) : query.isError ? (
                    <ErrorState error={query.error} onRetry={() => query.refetch()} />
                ) : (
                    <DataTable
                        columns={columns}
                        rows={rows}
                        rowKey={(f) => f.id}
                        empty={<EmptyState icon={<FileStack />} title="No documents yet" description="Register quotations, receipts and other supporting files here." />}
                    />
                )}
            </Card>
            <ConfirmDialog
                open={!!target}
                onClose={() => setTarget(null)}
                onConfirm={() => target && remove.mutate(target.id)}
                loading={remove.isPending}
                title="Remove document?"
                confirmLabel="Remove"
                message={`“${target?.fileName}” will be removed from the register.`}
            />
        </>
    );
}
