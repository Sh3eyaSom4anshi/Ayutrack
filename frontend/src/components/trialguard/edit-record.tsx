import { useState, type ReactNode } from "react";
import { Lock, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type FieldSpec = {
  key: string;
  label: string;
  type?: "text" | "select" | "textarea" | "number";
  options?: readonly string[];
  hint?: string;
};

/**
 * Role-gated inline record editor. Authorised users get a form dialog; everyone
 * else sees a read-only lock affordance. All edits are captured in the change log.
 */
export function EditRecordButton<T extends Record<string, unknown>>({
  record,
  fields,
  title,
  description,
  allowed,
  onSave,
  label = "Edit",
  trigger,
}: {
  record: T;
  fields: FieldSpec[];
  title: string;
  description?: string;
  allowed: boolean;
  onSave: (patch: Record<string, string | number>) => void;
  label?: string;
  trigger?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});

  const start = () => {
    const seed: Record<string, string> = {};
    fields.forEach((f) => {
      seed[f.key] = String(record[f.key] ?? "");
    });
    setDraft(seed);
    setOpen(true);
  };

  if (!allowed) {
    return (
      <span
        title="Your role has read-only access to this record"
        className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] text-muted-foreground"
      >
        <Lock className="size-3" /> Read only
      </span>
    );
  }

  const submit = () => {
    const patch: Record<string, string | number> = {};
    fields.forEach((f) => {
      const v = draft[f.key] ?? "";
      patch[f.key] = f.type === "number" ? Number(v) : v;
    });
    onSave(patch);
    setOpen(false);
    toast.success(`${title.replace(/^Edit\s*/i, "")} updated`, {
      description: "Change recorded in the audit trail with your user, role and timestamp.",
    });
  };

  return (
    <>
      {trigger ? (
        <span
          onClick={(e) => {
            e.stopPropagation();
            start();
          }}
        >
          {trigger}
        </span>
      ) : (
        <Button
          size="sm"
          variant="outline"
          className="h-7 gap-1 px-2 text-[11px]"
          onClick={(e) => {
            e.stopPropagation();
            start();
          }}
        >
          <Pencil className="size-3" /> {label}
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>

          <div className="grid gap-4 py-2">
            {fields.map((f) => (
              <div key={f.key} className="grid gap-1.5">
                <Label htmlFor={f.key} className="text-xs">
                  {f.label}
                </Label>
                {f.type === "select" ? (
                  <Select
                    value={draft[f.key] ?? ""}
                    onValueChange={(v) => setDraft((d) => ({ ...d, [f.key]: v }))}
                  >
                    <SelectTrigger id={f.key} className="h-9 text-sm">
                      <SelectValue placeholder="Select…" />
                    </SelectTrigger>
                    <SelectContent>
                      {(f.options ?? []).map((o) => (
                        <SelectItem key={o} value={o}>
                          {o}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : f.type === "textarea" ? (
                  <Textarea
                    id={f.key}
                    rows={3}
                    value={draft[f.key] ?? ""}
                    onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))}
                  />
                ) : (
                  <Input
                    id={f.key}
                    type={f.type === "number" ? "number" : "text"}
                    value={draft[f.key] ?? ""}
                    onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))}
                  />
                )}
                {f.hint && <p className="text-[11px] text-muted-foreground">{f.hint}</p>}
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit}>Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
