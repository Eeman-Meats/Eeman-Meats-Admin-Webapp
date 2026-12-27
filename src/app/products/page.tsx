"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Pencil, Plus, RotateCcw, Search, X } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AdminShell } from "@/components/admin-shell";
import { ProductImageField } from "@/components/product-image-field";
import {
  Badge,
  Button,
  Card,
  Dialog,
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
} from "@/components/ui";
import { useFeedback } from '@/components/feedback';
import {
  AdminProduct,
  adminProducts,
  createProduct,
  deactivateProduct,
  updateProduct,
} from "@/lib/api";
const categories = ["ALL", "CHICKEN", "MUTTON", "LAMB", "OFFAL"] as const;
const schema = z.object({
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().max(5000),
  category: z.enum(["CHICKEN", "MUTTON", "LAMB", "OFFAL"]),
  breedSource: z.enum(["NONE", "VELLADU", "SEMBARI_AADU"]),
  unit: z.enum(["PIECE", "PACK"]),
  unitLabel: z.string().trim().min(1).max(50),
  price: z.preprocess(Number, z.number().min(0)),
  customizationOptions: z.string().max(300),
  customizationRequired: z.boolean(),
  specialRequestEnabled: z.boolean(),
  active: z.boolean(),
});
type Values = z.infer<typeof schema>;
function imageUrl(url: string | null) {
  return url ? `https://api.hextorq.tech/eeman-meats${url}` : undefined;
}
function ProductForm({
  product,
  onSaved,
  onCancel,
}: {
  product?: AdminProduct;
  onSaved: (message: string) => void;
  onCancel: () => void;
}) {
  const client = useQueryClient();
  const { confirm } = useFeedback();
  const form = useForm<Values>({
    resolver: zodResolver(schema) as never,
    defaultValues: {
      name: product?.name ?? "",
      description: product?.description ?? "",
      category: product?.category ?? "CHICKEN",
      breedSource: product?.breedSource ?? "NONE",
      unit: product?.unit ?? "PACK",
      unitLabel: product?.unitLabel ?? "",
      price: product ? product.pricePaise / 100 : 0,
      customizationOptions: product?.customizationOptions.join(", ") ?? "",
      customizationRequired: product?.customizationRequired ?? true,
      specialRequestEnabled: product?.specialRequestEnabled ?? true,
      active: product?.active ?? true,
    },
  });
  const [productImage, setProductImage] = useState<string | null>(
    product?.imageUrl ?? null,
  );
  const category = form.watch("category");
  const mutation = useMutation({
    mutationFn: async (values: Values) => {
      const input = {
        name: values.name.trim(),
        description: values.description.trim(),
        category: values.category,
        breedSource: values.breedSource === "NONE" ? null : values.breedSource,
        unit: values.unit,
        unitLabel: values.unitLabel.trim(),
        pricePaise: Math.round(values.price * 100),
        customizationOptions: values.customizationOptions
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        customizationRequired: values.customizationRequired,
        specialRequestEnabled: values.specialRequestEnabled,
        active: values.active,
      };
      const saved = product
        ? await updateProduct(product.id, input)
        : await createProduct(input);
      return productImage !== (product?.imageUrl ?? null)
        ? updateProduct(saved.id, { imageUrl: productImage })
        : saved;
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["admin-products"] });
      onSaved(product ? "Product updated" : "Product created");
    },
    onError: (error) =>
      form.setError("root", {
        message:
          error instanceof Error ? error.message : "Unable to save product",
      }),
  });
  return (
    <form
      onSubmit={form.handleSubmit(async (values) => { if (product?.active && !values.active && !(await confirm({ title: 'Deactivate product?', message: `${product.name} will disappear from the mobile catalogue.`, confirmLabel: 'Deactivate', destructive: true }))) return; mutation.mutate(values); })}
      className="space-y-4"
    >
      <div className="grid gap-5 lg:grid-cols-2 lg:gap-8">
      <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Product name"
          {...form.register("name")}
          error={form.formState.errors.name?.message}
        />
        <label className="block text-sm font-bold text-slate-700">
          Category
          <select
            {...form.register("category")}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5"
          >
            {categories
              .filter((item) => item !== "ALL")
              .map((item) => (
                <option key={item}>{item}</option>
              ))}
          </select>
        </label>
        <Field
          label="Price (₹)"
          type="number"
          step="0.01"
          min="0"
          {...form.register("price")}
          error={form.formState.errors.price?.message}
        />
        <label className="block text-sm font-bold text-slate-700">
          Unit
          <select
            {...form.register("unit")}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5"
          >
            <option value="PACK">PACK</option>
            <option value="PIECE">PIECE</option>
          </select>
        </label>
        <Field
          label="Unit label"
          {...form.register("unitLabel")}
          error={form.formState.errors.unitLabel?.message}
        />
        <label className="block text-sm font-bold text-slate-700">
          Breed/source
          <select
            {...form.register("breedSource")}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5"
          >
            <option value="NONE">Not applicable</option>
            <option value="VELLADU">Velladu (Goat)</option>
            <option value="SEMBARI_AADU">Sembari Aadu (Lamb)</option>
          </select>
        </label>
      </div>
      <label className="block text-sm font-bold text-slate-700">
        Description
        <textarea
          rows={3}
          {...form.register("description")}
          className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-normal"
        />
      </label>
      </div>
      <div className="space-y-4">
      <ProductImageField value={productImage} onChange={setProductImage} />
      <Field
        label="Options in display order (comma separated)"
        placeholder="Small, Medium, Large, Extra Large"
        {...form.register("customizationOptions")}
      />
      <p className="text-xs text-slate-400">
        {category === "OFFAL"
          ? "Offal products must use PIECE units."
          : "Use Cut/Uncut or Roasted/Not Roasted for product-specific choices."}
      </p>
      <div className="grid gap-2 rounded-2xl bg-slate-50 p-4">
        <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
          <input
            type="checkbox"
            {...form.register("customizationRequired")}
            className="h-4 w-4 accent-cyan-600"
          />
          Require a customization choice
        </label>
        <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
          <input
            type="checkbox"
            {...form.register("specialRequestEnabled")}
            className="h-4 w-4 accent-cyan-600"
          />
          Allow special requests
        </label>
        <p className="text-xs text-slate-400">
          The mobile dropdown follows the option order above.
        </p>
      </div>
      <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
        <input
          type="checkbox"
          {...form.register("active")}
          className="h-4 w-4 accent-cyan-600"
        />
        Active in mobile catalogue
      </label>
      </div>
      </div>
      {form.formState.errors.root && (
        <ErrorState
          message={
            form.formState.errors.root.message ?? "Unable to save product"
          }
        />
      )}
      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending
            ? "Saving…"
            : product
              ? "Save changes"
              : "Create product"}
        </Button>
      </div>
    </form>
  );
}
export default function ProductsPage() {
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [active, setActive] = useState(true);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [creating, setCreating] = useState(false);
  const [preview, setPreview] = useState<AdminProduct | null>(null);
  const { confirm, notify } = useFeedback();
  const products = useQuery({
    queryKey: ["admin-products", active, category, search],
    queryFn: () => adminProducts({ active, category, search }),
    staleTime: 10_000,
  });
  const statusMutation = useMutation({
    mutationFn: (item: AdminProduct) =>
      item.active
        ? deactivateProduct(item.id)
        : updateProduct(item.id, { active: true }),
    onSuccess: async (_, item) => {
      await client.invalidateQueries({ queryKey: ["admin-products"] });
      notify(item.active ? "Product deactivated" : "Product restored");
    },
    onError: (error) => notify(error instanceof Error ? error.message : 'Unable to change product status', 'error'),
  });
  return (
    <AdminShell>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-black uppercase tracking-[.22em] text-cyan-600">
            Catalogue
          </p>
          <h1 className="text-3xl font-black">Products</h1>
          <p className="mt-2 text-sm text-slate-500">
            Manage products, customization rules, and mobile dropdowns.
          </p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus size={17} className="mr-2 inline" />
          Add product
        </Button>
      </header>
      <Card>
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="relative w-full xl:max-w-sm">
            <Search
              size={17}
              className="absolute left-3 top-3 text-slate-400"
            />
            <input
              aria-label="Search products"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products…"
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={`rounded-full px-3 py-2 text-xs font-black ${category === item ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500"}`}
              >
                {item}
              </button>
            ))}
            <button
              onClick={() => setActive((value) => !value)}
              className="rounded-full bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-700"
            >
              {active ? "Active" : "Inactive"}
            </button>
          </div>
        </div>
        <div className="mt-6">
          {products.isLoading ? (
            <LoadingState label="Loading products…" />
          ) : products.isError ? (
            <ErrorState
              message="Unable to load products."
              onRetry={() => products.refetch()}
            />
          ) : !products.data?.length ? (
            <EmptyState
              title="No products found"
              detail="Try another filter or create a product."
            />
          ) : (
            <div role="region" aria-label="Products table, scroll horizontally" tabIndex={0} className="overflow-x-auto">
              <table className="w-full min-w-[940px] text-left text-sm">
                <thead className="text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="pb-3">Product</th>
                    <th className="pb-3">Category</th>
                    <th className="pb-3">Price</th>
                    <th className="pb-3">Unit</th>
                    <th className="pb-3">Rules</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.data.map((item) => (
                    <tr key={item.id}>
                      <td className="py-4">
                        <div className="flex items-center gap-3">
                          {item.imageUrl ? (
                            <img
                              src={imageUrl(item.imageUrl)}
                              alt=""
                              className="h-11 w-11 rounded-xl object-cover"
                            />
                          ) : (
                            <div className="h-11 w-11 rounded-xl bg-slate-100" />
                          )}
                          <div>
                            <p className="font-bold">{item.name}</p>
                            <p className="mt-1 max-w-xs truncate text-xs text-slate-400">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4">
                        <Badge
                          tone={item.category === "OFFAL" ? "orange" : "cyan"}
                        >
                          {item.category}
                        </Badge>
                      </td>
                      <td className="py-4 font-bold">
                        ₹{(item.pricePaise / 100).toLocaleString("en-IN")}
                      </td>
                      <td className="py-4 text-slate-500">{item.unitLabel}</td>
                      <td className="py-4">
                        <div className="flex flex-wrap gap-1">
                          {item.customizationOptions.length ? (
                            <Badge tone="orange">
                              {item.customizationOptions.length} options
                            </Badge>
                          ) : (
                            <span className="text-xs text-slate-400">
                              No options
                            </span>
                          )}
                          {item.customizationRequired &&
                            item.customizationOptions.length > 0 && (
                              <Badge tone="red">Required</Badge>
                            )}
                          {item.specialRequestEnabled && (
                            <Badge tone="green">Notes</Badge>
                          )}
                        </div>
                      </td>
                      <td className="py-4">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => setPreview(item)}
                            title="Preview"
                            aria-label={`Preview ${item.name}`}
                            className="rounded-lg p-2 text-slate-400"
                          >
                            <Eye size={17} />
                          </button>
                          <button
                            onClick={() => setEditing(item)}
                            title="Edit"
                            aria-label={`Edit ${item.name}`}
                            className="rounded-lg p-2 text-slate-400"
                          >
                            <Pencil size={17} />
                          </button>
                          <button
                            onClick={async () => { if (!item.active || await confirm({ title: 'Deactivate product?', message: `${item.name} will disappear from the mobile catalogue.`, confirmLabel: 'Deactivate', destructive: true })) statusMutation.mutate(item); }}
                            disabled={statusMutation.isPending}
                            aria-label={`${item.active ? 'Deactivate' : 'Restore'} ${item.name}`}
                            title={item.active ? "Deactivate" : "Restore"}
                            className="rounded-lg p-2 text-slate-400"
                          >
                            {item.active ? (
                              <X size={17} />
                            ) : (
                              <RotateCcw size={17} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>
      {(creating || editing) && (
        <Dialog
          open
          wide
          title={creating ? "Create product" : "Edit product"}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
        >
          <ProductForm
            product={editing ?? undefined}
            onCancel={() => {
              setCreating(false);
              setEditing(null);
            }}
            onSaved={(message) => {
              setCreating(false);
              setEditing(null);
              notify(message);
            }}
          />
        </Dialog>
      )}
      {preview && (
        <Dialog
          open
          title="Mobile product preview"
          onClose={() => setPreview(null)}
        >
          <div className="space-y-4">
            {preview.imageUrl && (
              <img
                src={imageUrl(preview.imageUrl)}
                alt={preview.name}
                className="h-48 w-full rounded-2xl object-cover"
              />
            )}
            <Badge tone={preview.category === "OFFAL" ? "orange" : "cyan"}>
              {preview.category}
            </Badge>
            <h2 className="text-2xl font-black">{preview.name}</h2>
            <p className="text-sm leading-6 text-slate-500">
              {preview.description || "No description provided."}
            </p>
            {preview.customizationOptions.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-bold">Dropdown options</p>
                <div className="flex flex-wrap gap-2">
                  {preview.customizationOptions.map((option) => (
                    <Badge key={option} tone="orange">
                      {option}
                    </Badge>
                  ))}
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  {preview.customizationRequired
                    ? "Required before checkout"
                    : "Optional selection"}
                </p>
              </div>
            )}
            <p className="text-xs text-slate-500">
              {preview.specialRequestEnabled
                ? "Special requests enabled"
                : "Special requests disabled"}
            </p>
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => setPreview(null)}
            >
              Close preview
            </Button>
          </div>
        </Dialog>
      )}
    </AdminShell>
  );
}
