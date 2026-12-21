import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const AUTOMATIC = "__latest__";

// Per-user settings. New assessments always start with the newest built-in
// model; an older (or imported) model can only be chosen here.
export function DmaSettings({
  language = "nl",
  collapsed = false,
  models,
  latestId,
  value,
  onChange,
}: {
  language?: string;
  collapsed?: boolean;
  models: Array<{ id: string; name: string }>;
  latestId: string | null;
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const nl = language === "nl";
  const [open, setOpen] = useState(false);
  const latestName = models.find((m) => m.id === latestId)?.name ?? latestId ?? "";
  const title = nl ? "Instellingen" : "Settings";
  return (
    <>
      <Button
        variant="ghost"
        className="dma-sidebar-link"
        title={title}
        onClick={() => setOpen(true)}
      >
        <SlidersHorizontal className="h-5 w-5" />
        {!collapsed && <span>{title}</span>}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              {nl
                ? "Nieuwe beoordelingen gebruiken standaard het nieuwste model. Kies hier alleen een ander model als je bewust met een ouder model wilt werken, bijvoorbeeld voor een vervolgmeting. Lopende beoordelingen houden altijd hun eigen model."
                : "New assessments use the newest model by default. Only choose another model here if you deliberately want to work with an older one, for example for a follow-up measurement. Assessments in progress always keep their own model."}
            </DialogDescription>
          </DialogHeader>
          <label htmlFor="dma-settings-model" className="text-sm font-medium">
            {nl ? "Model voor nieuwe beoordelingen" : "Model for new assessments"}
          </label>
          <Select
            value={value ?? AUTOMATIC}
            onValueChange={(id) => onChange(id === AUTOMATIC ? null : id)}
          >
            <SelectTrigger id="dma-settings-model" className="w-full bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={AUTOMATIC}>
                {nl ? `Nieuwste model (${latestName})` : `Newest model (${latestName})`}
              </SelectItem>
              {models.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {value && value !== latestId && (
            <p role="status" className="text-sm text-amber-700">
              {nl
                ? "Let op: nieuwe beoordelingen starten nu niet met het nieuwste model."
                : "Note: new assessments now do not start with the newest model."}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
