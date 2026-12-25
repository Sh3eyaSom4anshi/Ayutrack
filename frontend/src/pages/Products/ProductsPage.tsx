import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Pill, Plus, Sliders, Sparkles, Syringe, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { productService } from "@/services/productService";
import { trialService } from "@/services/trialService";
import { participantService } from "@/services/participantService";
import { usePermissions } from "@/hooks/usePermissions";
import {
  EXPOSURE_STATUSES,
  PRODUCT_CATEGORIES,
  PRODUCT_STATUSES,
} from "@/utils/constants";
import { formatDate } from "@/utils/format";
import type {
  FormulationIngredient,
  InvestigationalProduct,
  TreatmentArm,
  TreatmentExposure,
} from "@/types/ctms";
import { AppShell } from "@/components/trialguard/AppShell";
import {
  Disclaimer,
  KpiCard,
  PageHeader,
  Section,
  StatusBadge,
} from "@/components/trialguard/primitives";
import { DataTable, FilterSelect, type Column } from "@/components/trialguard/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type TreatmentView = "products" | "formulations" | "arms" | "exposures";

const VIEW_META: Record<TreatmentView, { eyebrow: string; title: string; subtitle: string }> = {
  products: {
    eyebrow: "Treatment management",
    title: "Investigational products",
    subtitle: "Ayurvedic formulations, comparators, batch records and active compositions.",
  },
  formulations: {
    eyebrow: "Treatment management",
    title: "Formulations & ingredients",
    subtitle: "Multi-ingredient herbal and herbo-mineral constituents linked to each product.",
  },
  arms: {
    eyebrow: "Treatment management",
    title: "Treatment arms",
    subtitle: "Study-level dosing regimens, comparator flags and planned durations.",
  },
  exposures: {
    eyebrow: "Treatment management",
    title: "Medication exposure",
    subtitle: "Participant dosing timelines, modifications, interruptions and adherence.",
  },
};

export default function ProductsPage({ view = "products" }: { view?: TreatmentView }) {
  const perms = usePermissions();
  const qc = useQueryClient();
  const meta = VIEW_META[view];

  const [categoryFilter, setCategoryFilter] = useState("");
  const [exposureStatusFilter, setExposureStatusFilter] = useState("");
  const [selectedTrialId, setSelectedTrialId] = useState<string>("");
  const [selectedProduct, setSelectedProduct] = useState<InvestigationalProduct | null>(null);

  const [productOpen, setProductOpen] = useState(false);
  const [ingredientOpen, setIngredientOpen] = useState(false);
  const [exposureOpen, setExposureOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<InvestigationalProduct | null>(null);
  const [editingIngredient, setEditingIngredient] = useState<(FormulationIngredient & { productCode: string; productName: string }) | null>(null);
  const [editingExposure, setEditingExposure] = useState<TreatmentExposure | null>(null);

  const [prodForm, setProdForm] = useState({
    productCode: "",
    productName: "",
    formulation: "",
    formulationType: "Churna",
    productType: "Investigational",
    productCategory: "Classical_Ayurvedic",
    manufacturer: "",
    batchNumber: "",
    productStatus: "ACTIVE",
  });

  const [ingForm, setIngForm] = useState({
    productId: "",
    ingredientCode: "",
    ingredientName: "",
    botanicalOrChemicalName: "",
    partUsed: "",
    ingredientQuantity: "",
    quantityUnit: "mg",
    activeConstituent: true,
  });

  const [expForm, setExpForm] = useState({
    exposureCode: "",
    participantId: "",
    productId: "",
    dose: "",
    doseUnit: "mg",
    route: "Oral",
    frequency: "Twice daily",
    startDate: new Date().toISOString().slice(0, 10),
    exposureStatus: "ONGOING",
  });

  const productsQ = useQuery({
    queryKey: ["products-all"],
    queryFn: ({ signal }) => productService.list({ page: 0, size: 500 }, signal),
  });

  const exposuresQ = useQuery({
    queryKey: ["exposures-all"],
    queryFn: ({ signal }) => productService.listExposures({ page: 0, size: 500 }, signal),
    enabled: view === "exposures" || view === "products",
  });

  const trialsQ = useQuery({
    queryKey: ["treatment-trials-ref"],
    queryFn: ({ signal }) => trialService.list({ page: 0, size: 500 }, signal),
    enabled: view === "arms",
  });

  const firstTrialId = selectedTrialId || String(trialsQ.data?.items?.[0]?.id || "");
  const armsQ = useQuery({
    queryKey: ["treatment-arms", firstTrialId],
    queryFn: ({ signal }) => productService.listTreatmentArms(firstTrialId, signal),
    enabled: view === "arms" && Boolean(firstTrialId),
  });

  const partsQ = useQuery({
    queryKey: ["treatment-parts-ref"],
    queryFn: ({ signal }) => participantService.list({ page: 0, size: 500 }, signal),
    enabled: exposureOpen,
  });

  const saveProductMutation = useMutation({
    mutationFn: () =>
      editingProduct
        ? productService.update(editingProduct.id, prodForm)
        : productService.create(prodForm),
    onSuccess: () => {
      toast.success(editingProduct ? "Investigational product updated" : "Investigational product created");
      qc.invalidateQueries({ queryKey: ["products-all"] });
      setProductOpen(false);
      setEditingProduct(null);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to save product"),
  });

  const deleteProductMutation = useMutation({
    mutationFn: (id: number) => productService.delete(id),
    onSuccess: () => {
      toast.success("Investigational product deleted");
      qc.invalidateQueries({ queryKey: ["products-all"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete product"),
  });

  const saveIngredientMutation = useMutation({
    mutationFn: () => {
      const payload = {
        ingredientCode: ingForm.ingredientCode.trim(),
        ingredientName: ingForm.ingredientName.trim(),
        botanicalOrChemicalName: ingForm.botanicalOrChemicalName.trim() || null,
        partUsed: ingForm.partUsed.trim() || null,
        ingredientQuantity: ingForm.ingredientQuantity ? Number(ingForm.ingredientQuantity) : null,
        quantityUnit: ingForm.quantityUnit || null,
        activeConstituent: ingForm.activeConstituent,
      };
      return editingIngredient
        ? productService.updateIngredient(editingIngredient.productId, editingIngredient.id, payload)
        : productService.addIngredient(ingForm.productId, payload);
    },
    onSuccess: () => {
      toast.success(editingIngredient ? "Formulation ingredient updated" : "Formulation ingredient added");
      qc.invalidateQueries({ queryKey: ["products-all"] });
      setIngredientOpen(false);
      setEditingIngredient(null);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to save ingredient"),
  });

  const deleteIngredientMutation = useMutation({
    mutationFn: ({ productId, ingredientId }: { productId: number; ingredientId: number }) =>
      productService.deleteIngredient(productId, ingredientId),
    onSuccess: () => {
      toast.success("Formulation ingredient deleted");
      qc.invalidateQueries({ queryKey: ["products-all"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete ingredient"),
  });

  const saveExposureMutation = useMutation({
    mutationFn: () => {
      const part = (partsQ.data?.items || []).find((p) => String(p.id) === expForm.participantId);
      const payload = {
        exposureCode: expForm.exposureCode.trim(),
        participantId: Number(expForm.participantId),
        trialId: part?.trialId,
        productId: Number(expForm.productId),
        dose: expForm.dose ? Number(expForm.dose) : null,
        doseUnit: expForm.doseUnit || null,
        route: expForm.route || null,
        frequency: expForm.frequency || null,
        startDate: expForm.startDate,
        exposureStatus: expForm.exposureStatus,
      };
      return editingExposure
        ? productService.updateExposure(editingExposure.id, payload)
        : productService.createExposure(payload);
    },
    onSuccess: () => {
      toast.success(editingExposure ? "Treatment exposure updated" : "Treatment exposure recorded");
      qc.invalidateQueries({ queryKey: ["exposures-all"] });
      setExposureOpen(false);
      setEditingExposure(null);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to save exposure"),
  });

  const deleteExposureMutation = useMutation({
    mutationFn: (id: number) => productService.deleteExposure(id),
    onSuccess: () => {
      toast.success("Treatment exposure deleted");
      qc.invalidateQueries({ queryKey: ["exposures-all"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete exposure"),
  });

  const products = productsQ.data?.items || [];
  const exposures = exposuresQ.data?.items || [];
  const arms = armsQ.data || [];

  const filteredProducts = useMemo(
    () => products.filter((p) => !categoryFilter || p.productCategory === categoryFilter),
    [products, categoryFilter],
  );

  const ingredientRows = useMemo(() => {
    const flat: (FormulationIngredient & { productCode: string; productName: string })[] = [];
    products.forEach((p) => {
      (p.ingredients || []).forEach((ing) => {
        flat.push({ ...ing, productCode: p.productCode, productName: p.productName });
      });
    });
    return flat;
  }, [products]);

  const filteredExposures = useMemo(
    () => exposures.filter((e) => !exposureStatusFilter || e.exposureStatus === exposureStatusFilter),
    [exposures, exposureStatusFilter],
  );

  const productCols: Column<InvestigationalProduct>[] = [
    {
      key: "code",
      header: "Product",
      sortValue: (r) => r.productCode,
      render: (r) => (
        <div>
          <p className="font-medium">{r.productCode} · {r.productName}</p>
          <p className="text-[11px] text-muted-foreground">{r.formulation || r.formulationType || "Standard"}</p>
        </div>
      ),
    },
    { key: "cat", header: "Category", sortValue: (r) => r.productCategory, render: (r) => <span className="text-xs">{r.productCategory.replace(/_/g, " ")}</span> },
    { key: "ing", header: "Ingredients", sortValue: (r) => r.ingredients?.length || 0, render: (r) => <span className="text-xs tabular-nums">{r.ingredients?.length || 0}</span> },
    { key: "batch", header: "Batch", render: (r) => <span className="text-xs">{r.batchNumber || "—"}</span> },
    { key: "status", header: "Status", sortValue: (r) => r.productStatus, render: (r) => <StatusBadge value={r.productStatus} /> },
    {
      key: "actions",
      header: "Actions",
      render: (r) =>
        perms.canManageProducts || perms.isAdmin ? (
          <div className="flex gap-1.5">
            {perms.canManageProducts && (
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingProduct(r);
                  setProdForm({
                    productCode: r.productCode,
                    productName: r.productName,
                    formulation: r.formulation || "",
                    formulationType: r.formulationType || "Churna",
                    productType: r.productType || "Investigational",
                    productCategory: r.productCategory || "Classical_Ayurvedic",
                    manufacturer: r.manufacturer || "",
                    batchNumber: r.batchNumber || "",
                    productStatus: r.productStatus,
                  });
                  setProductOpen(true);
                }}
              >
                <Pencil className="size-3.5" /> Edit
              </Button>
            )}
            {perms.isAdmin && (
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteProductMutation.mutate(r.id);
                }}
              >
                <Trash2 className="size-3.5" />
              </Button>
            )}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">View</span>
        ),
    },
  ];

  const ingCols: Column<FormulationIngredient & { productCode: string; productName: string }>[] = [
    { key: "prod", header: "Product", sortValue: (r) => r.productCode, render: (r) => <span className="font-medium">{r.productCode} · {r.productName}</span> },
    { key: "name", header: "Ingredient", sortValue: (r) => r.ingredientName, render: (r) => <span className="text-xs font-medium">{r.ingredientName}</span> },
    { key: "botanical", header: "Botanical / Chemical", render: (r) => <span className="text-xs italic">{r.botanicalOrChemicalName || "—"}</span> },
    { key: "part", header: "Part used", render: (r) => <span className="text-xs">{r.partUsed || "—"}</span> },
    {
      key: "qty",
      header: "Quantity",
      render: (r) => (
        <span className="text-xs tabular-nums">
          {r.ingredientQuantity != null
            ? `${r.ingredientQuantity} ${r.quantityUnit && r.quantityUnit !== "Unknown" ? r.quantityUnit : ""}`.trim()
            : "Not quantified"}
        </span>
      ),
    },
    { key: "active", header: "Constituent", render: (r) => <StatusBadge value={r.activeConstituent ? "Active" : "Excipient"} tone={r.activeConstituent ? "teal" : "neutral"} dot={false} /> },
    {
      key: "actions",
      header: "Actions",
      render: (r) =>
        perms.canManageProducts ? (
          <div className="flex gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingIngredient(r);
                setIngForm({
                  productId: String(r.productId),
                  ingredientCode: r.ingredientCode,
                  ingredientName: r.ingredientName,
                  botanicalOrChemicalName: r.botanicalOrChemicalName || "",
                  partUsed: r.partUsed || "",
                  ingredientQuantity: r.ingredientQuantity != null ? String(r.ingredientQuantity) : "",
                  quantityUnit: r.quantityUnit || "mg",
                  activeConstituent: r.activeConstituent,
                });
                setIngredientOpen(true);
              }}
            >
              <Pencil className="size-3.5" /> Edit
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={() => deleteIngredientMutation.mutate({ productId: r.productId, ingredientId: r.id })}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">View</span>
        ),
    },
  ];

  const armCols: Column<TreatmentArm>[] = [
    { key: "code", header: "Arm", sortValue: (r) => r.armCode, render: (r) => <span className="font-medium">{r.armCode} · {r.armName}</span> },
    { key: "prod", header: "Product", render: (r) => <span className="text-xs">{r.productName} ({r.productCode})</span> },
    { key: "dose", header: "Planned dose", render: (r) => <span className="text-xs">{r.plannedDose ?? "—"} {r.doseUnit || ""}</span> },
    { key: "route", header: "Route & Frequency", render: (r) => <span className="text-xs">{r.administrationRoute || "—"} · {r.frequency || "—"}</span> },
    { key: "dur", header: "Duration", render: (r) => <span className="text-xs tabular-nums">{r.plannedDurationDays ?? "—"}d</span> },
    { key: "ctrl", header: "Type", render: (r) => <StatusBadge value={r.controlOrComparator ? "Comparator" : "Investigational"} tone={r.controlOrComparator ? "neutral" : "teal"} dot={false} /> },
  ];

  const expCols: Column<TreatmentExposure>[] = [
    { key: "code", header: "Exposure", sortValue: (r) => r.exposureCode, render: (r) => <span className="font-medium">{r.exposureCode}</span> },
    { key: "part", header: "Participant", sortValue: (r) => r.participantCode, render: (r) => <span className="text-xs">{r.participantCode}</span> },
    { key: "prod", header: "Product", render: (r) => <span className="text-xs">{r.productName}</span> },
    { key: "dose", header: "Dose & Route", render: (r) => <span className="text-xs">{r.dose ?? "—"} {r.doseUnit || ""} · {r.route || "—"}</span> },
    { key: "dates", header: "Start → End", render: (r) => <span className="text-xs">{formatDate(r.startDate)} → {formatDate(r.endDate)}</span> },
    { key: "mod", header: "Modification", render: (r) => <span className="text-xs">{r.doseModification || (r.priorDoseModification ? "Modified" : "None")}</span> },
    { key: "status", header: "Status", sortValue: (r) => r.exposureStatus, render: (r) => <StatusBadge value={r.exposureStatus} /> },
    {
      key: "actions",
      header: "Actions",
      render: (r) =>
        perms.canManageExposures || perms.isAdmin ? (
          <div className="flex gap-1.5">
            {perms.canManageExposures && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingExposure(r);
                  setExpForm({
                    exposureCode: r.exposureCode,
                    participantId: String(r.participantId),
                    productId: String(r.productId),
                    dose: r.dose != null ? String(r.dose) : "",
                    doseUnit: r.doseUnit || "mg",
                    route: r.route || "Oral",
                    frequency: r.frequency || "Twice daily",
                    startDate: r.startDate,
                    exposureStatus: r.exposureStatus,
                  });
                  setExposureOpen(true);
                }}
              >
                <Pencil className="size-3.5" /> Edit
              </Button>
            )}
            {perms.isAdmin && (
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => deleteExposureMutation.mutate(r.id)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            )}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">View</span>
        ),
    },
  ];

  const submitProd = (e: FormEvent) => {
    e.preventDefault();
    saveProductMutation.mutate();
  };
  const submitIng = (e: FormEvent) => {
    e.preventDefault();
    saveIngredientMutation.mutate();
  };
  const submitExp = (e: FormEvent) => {
    e.preventDefault();
    saveExposureMutation.mutate();
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow={meta.eyebrow}
        title={meta.title}
        subtitle={meta.subtitle}
        actions={
          <>
            {view === "products" && perms.canManageProducts && (
              <Button
                onClick={() => {
                  setEditingProduct(null);
                  setProdForm({
                    productCode: "",
                    productName: "",
                    formulation: "",
                    formulationType: "Churna",
                    productType: "Investigational",
                    productCategory: "Classical_Ayurvedic",
                    manufacturer: "",
                    batchNumber: "",
                    productStatus: "ACTIVE",
                  });
                  setProductOpen(true);
                }}
              >
                <Plus className="size-4" /> New product
              </Button>
            )}
            {view === "formulations" && perms.canManageProducts && (
              <Button
                onClick={() => {
                  setEditingIngredient(null);
                  setIngForm({
                    productId: "",
                    ingredientCode: "",
                    ingredientName: "",
                    botanicalOrChemicalName: "",
                    partUsed: "",
                    ingredientQuantity: "",
                    quantityUnit: "mg",
                    activeConstituent: true,
                  });
                  setIngredientOpen(true);
                }}
              >
                <Plus className="size-4" /> Add ingredient
              </Button>
            )}
            {view === "exposures" && perms.canManageExposures && (
              <Button
                onClick={() => {
                  setEditingExposure(null);
                  setExpForm({
                    exposureCode: "",
                    participantId: "",
                    productId: "",
                    dose: "",
                    doseUnit: "mg",
                    route: "Oral",
                    frequency: "Twice daily",
                    startDate: new Date().toISOString().slice(0, 10),
                    exposureStatus: "ONGOING",
                  });
                  setExposureOpen(true);
                }}
              >
                <Plus className="size-4" /> Record exposure
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Registered products" value={productsQ.data?.totalElements ?? products.length} icon={<Pill className="size-4" />} accent="primary" />
        <KpiCard label="Formulation ingredients" value={ingredientRows.length} icon={<Sparkles className="size-4" />} accent="teal" />
        <KpiCard label="Recorded exposures" value={exposuresQ.data?.totalElements ?? exposures.length} icon={<Syringe className="size-4" />} accent="success" />
        <KpiCard label="Active arms (selected)" value={arms.length} icon={<Sliders className="size-4" />} accent="warning" />
      </div>

      {view === "products" && (
        <Section title="Product registry" description="Click any product to inspect linked formulation ingredients" bodyClassName="p-0">
          <DataTable
            rows={filteredProducts}
            columns={productCols}
            pageSize={12}
            onRowClick={(r) => setSelectedProduct(r)}
            searchPlaceholder="Search product code, name or formulation…"
            searchKeys={(r) => `${r.productCode} ${r.productName} ${r.formulation || ""}`}
            filters={<FilterSelect label="Category" value={categoryFilter} onChange={setCategoryFilter} options={[...PRODUCT_CATEGORIES]} />}
          />
        </Section>
      )}

      {view === "formulations" && (
        <Section title="Formulation constituents" bodyClassName="p-0">
          <DataTable
            rows={ingredientRows}
            columns={ingCols}
            pageSize={12}
            searchPlaceholder="Search product or botanical ingredient…"
            searchKeys={(r) => `${r.productCode} ${r.productName} ${r.ingredientName} ${r.botanicalOrChemicalName || ""}`}
          />
        </Section>
      )}

      {view === "arms" && (
        <Section
          title="Study treatment arms"
          actions={
            <select
              aria-label="Select trial"
              value={firstTrialId}
              onChange={(e) => setSelectedTrialId(e.target.value)}
              className="h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium"
            >
              {(trialsQ.data?.items || []).map((t) => (
                <option key={t.id} value={t.id}>{t.trialCode} · {t.trialTitle}</option>
              ))}
            </select>
          }
          bodyClassName="p-0"
        >
          <DataTable
            rows={arms}
            columns={armCols}
            pageSize={12}
            searchPlaceholder="Search arm code, name or product…"
            searchKeys={(r) => `${r.armCode} ${r.armName} ${r.productName}`}
          />
        </Section>
      )}

      {view === "exposures" && (
        <Section title="Participant exposure ledger" bodyClassName="p-0">
          <DataTable
            rows={filteredExposures}
            columns={expCols}
            pageSize={12}
            searchPlaceholder="Search exposure code, participant or product…"
            searchKeys={(r) => `${r.exposureCode} ${r.participantCode} ${r.productName}`}
            filters={<FilterSelect label="Status" value={exposureStatusFilter} onChange={setExposureStatusFilter} options={[...EXPOSURE_STATUSES]} />}
          />
        </Section>
      )}

      <Disclaimer>
        Formulation compositions distinguish investigational product metadata from administered participant exposure.
      </Disclaimer>

      <Sheet open={Boolean(selectedProduct)} onOpenChange={(o) => !o && setSelectedProduct(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {selectedProduct && (
            <>
              <SheetHeader>
                <SheetTitle>{selectedProduct.productCode} · {selectedProduct.productName}</SheetTitle>
                <SheetDescription>{selectedProduct.productCategory.replace(/_/g, " ")} · {selectedProduct.formulationType || "Standard"}</SheetDescription>
              </SheetHeader>
              <div className="mt-5 space-y-3 text-xs">
                <p><strong className="text-foreground">Composition summary:</strong> {selectedProduct.compositionSummary || "Not recorded"}</p>
                <p><strong className="text-foreground">Manufacturer / Batch:</strong> {selectedProduct.manufacturer || "—"} · {selectedProduct.batchNumber || "—"}</p>
                <h3 className="pt-2 text-sm font-semibold">Ingredients ({selectedProduct.ingredients?.length || 0})</h3>
                <div className="space-y-2">
                  {(selectedProduct.ingredients || []).map((ing) => (
                    <div key={ing.id} className="rounded-lg border border-border p-3">
                      <p className="font-medium">{ing.ingredientName}</p>
                      <p className="text-muted-foreground">
                        {ing.botanicalOrChemicalName || "—"} · {ing.ingredientQuantity ?? "Unknown"} {ing.quantityUnit || ""}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={productOpen} onOpenChange={(o) => { setProductOpen(o); if (!o) setEditingProduct(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editingProduct ? `Edit ${editingProduct.productCode}` : "Register investigational product"}</DialogTitle></DialogHeader>
          <form onSubmit={submitProd} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label>Product code</Label><Input required disabled={Boolean(editingProduct)} value={prodForm.productCode} onChange={(e) => setProdForm({ ...prodForm, productCode: e.target.value })} /></div>
              <div className="space-y-1"><Label>Status</Label><select value={prodForm.productStatus} onChange={(e) => setProdForm({ ...prodForm, productStatus: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">{PRODUCT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="space-y-1"><Label>Product name</Label><Input required value={prodForm.productName} onChange={(e) => setProdForm({ ...prodForm, productName: e.target.value })} /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label>Category</Label><select value={prodForm.productCategory} onChange={(e) => setProdForm({ ...prodForm, productCategory: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">{PRODUCT_CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, " ")}</option>)}</select></div>
              <div className="space-y-1"><Label>Formulation type</Label><Input value={prodForm.formulationType} onChange={(e) => setProdForm({ ...prodForm, formulationType: e.target.value })} /></div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label>Manufacturer</Label><Input value={prodForm.manufacturer} onChange={(e) => setProdForm({ ...prodForm, manufacturer: e.target.value })} /></div>
              <div className="space-y-1"><Label>Batch number</Label><Input value={prodForm.batchNumber} onChange={(e) => setProdForm({ ...prodForm, batchNumber: e.target.value })} /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setProductOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saveProductMutation.isPending}>{editingProduct ? "Save changes" : "Save"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={ingredientOpen} onOpenChange={(o) => { setIngredientOpen(o); if (!o) setEditingIngredient(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editingIngredient ? `Edit ${editingIngredient.ingredientCode}` : "Add formulation ingredient"}</DialogTitle></DialogHeader>
          <form onSubmit={submitIng} className="space-y-3">
            <div className="space-y-1">
              <Label>Product</Label>
              <select required disabled={Boolean(editingIngredient)} value={ingForm.productId} onChange={(e) => setIngForm({ ...ingForm, productId: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">
                <option value="">Select product…</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.productCode} · {p.productName}</option>)}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label>Ingredient code</Label><Input required disabled={Boolean(editingIngredient)} value={ingForm.ingredientCode} onChange={(e) => setIngForm({ ...ingForm, ingredientCode: e.target.value })} /></div>
              <div className="space-y-1"><Label>Ingredient name</Label><Input required value={ingForm.ingredientName} onChange={(e) => setIngForm({ ...ingForm, ingredientName: e.target.value })} /></div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label>Botanical / Chemical name</Label><Input value={ingForm.botanicalOrChemicalName} onChange={(e) => setIngForm({ ...ingForm, botanicalOrChemicalName: e.target.value })} /></div>
              <div className="space-y-1"><Label>Part used</Label><Input value={ingForm.partUsed} onChange={(e) => setIngForm({ ...ingForm, partUsed: e.target.value })} /></div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label>Quantity</Label><Input type="number" step="any" value={ingForm.ingredientQuantity} onChange={(e) => setIngForm({ ...ingForm, ingredientQuantity: e.target.value })} /></div>
              <div className="space-y-1"><Label>Unit</Label><Input value={ingForm.quantityUnit} onChange={(e) => setIngForm({ ...ingForm, quantityUnit: e.target.value })} /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIngredientOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saveIngredientMutation.isPending}>{editingIngredient ? "Save changes" : "Add"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={exposureOpen} onOpenChange={(o) => { setExposureOpen(o); if (!o) setEditingExposure(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editingExposure ? `Edit ${editingExposure.exposureCode}` : "Record treatment exposure"}</DialogTitle></DialogHeader>
          <form onSubmit={submitExp} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label>Exposure code</Label><Input required disabled={Boolean(editingExposure)} value={expForm.exposureCode} onChange={(e) => setExpForm({ ...expForm, exposureCode: e.target.value })} /></div>
              <div className="space-y-1"><Label>Status</Label><select value={expForm.exposureStatus} onChange={(e) => setExpForm({ ...expForm, exposureStatus: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">{EXPOSURE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="space-y-1">
              <Label>Participant</Label>
              <select required value={expForm.participantId} onChange={(e) => setExpForm({ ...expForm, participantId: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">
                <option value="">Select participant…</option>
                {(partsQ.data?.items || []).map((p) => <option key={p.id} value={p.id}>{p.participantCode} · {p.trialCode}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Product</Label>
              <select required value={expForm.productId} onChange={(e) => setExpForm({ ...expForm, productId: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">
                <option value="">Select product…</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.productCode} · {p.productName}</option>)}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1"><Label>Dose</Label><Input type="number" step="any" value={expForm.dose} onChange={(e) => setExpForm({ ...expForm, dose: e.target.value })} /></div>
              <div className="space-y-1"><Label>Unit</Label><Input value={expForm.doseUnit} onChange={(e) => setExpForm({ ...expForm, doseUnit: e.target.value })} /></div>
              <div className="space-y-1"><Label>Start date</Label><Input type="date" required value={expForm.startDate} onChange={(e) => setExpForm({ ...expForm, startDate: e.target.value })} /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setExposureOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saveExposureMutation.isPending}>{editingExposure ? "Save changes" : "Save"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
