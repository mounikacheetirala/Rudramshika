import "../styles/catalog-variants.css";
import {
  type ChangeEvent,
  type FormEvent,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  createAdminItem,
  isCoreAuthenticationError,
  isCoreCsrfError,
  loadAdminCategory,
  loadAdminItem,
  updateAdminItem,
  type CatalogCategory,
  type CatalogItem,
  type ProductVariant,
} from "../services/coreCommerceApi";
import "../styles/core-admin.css";

interface ItemFormState {
  name: string;
  slug: string;
  group_name: string;
  description: string;
  image_url: string;
  price: string;
  compare_price: string;
  stock_quantity: string;
  delivery_days: string;
  delivery_extra_fee: string;
  delivery_size: string;
  delivery_fee_mode: string;
  brand: string;
  highlights: string;
  specifications: string;
  warranty: string;
  return_days: string;
  sale_type: string;
  sale_value: string;
  sale_start: string;
  sale_end: string;
  sku: string;
  size: string;
  unit_label: string;
  sort_order: string;
  is_active: boolean;
  is_featured: boolean;
  remove_image: boolean;
}

const emptyForm: ItemFormState = {
  name: "",
  slug: "",
  group_name: "",
  description: "",
  image_url: "",
  price: "",
  compare_price: "",
  stock_quantity: "0",
  delivery_days: "2",
  delivery_extra_fee: "0",
  delivery_size: "small",
  delivery_fee_mode: "inherit",
  brand: "",
  highlights: "",
  specifications: "",
  warranty: "",
  return_days: "0",
  sale_type: "none",
  sale_value: "0",
  sale_start: "",
  sale_end: "",
  sku: "",
  size: "",
  unit_label: "unit",
  sort_order: "0",
  is_active: true,
  is_featured: false,
  remove_image: false,
};

const units = [
  "unit",
  "piece",
  "pair",
  "set",
  "pack",
  "box",
  "kg",
  "g",
  "litre",
  "ml",
  // Keep legacy choices available when editing previously saved products.
  "bottle",
  "glass",
  "cup",
  "shot",
  "add-on",
];

export function AdminItemFormPage() {
  const { categoryId = "", itemId } =
    useParams();
  const isEdit = Boolean(itemId);
  const navigate = useNavigate();
  const location = useLocation();

  const [category, setCategory] =
    useState<CatalogCategory | null>(null);
  const [item, setItem] =
    useState<CatalogItem | null>(null);
  const [form, setForm] =
    useState<ItemFormState>(emptyForm);
  const [csrfToken, setCsrfToken] =
    useState("");
  const [imageFile, setImageFile] =
    useState<File | null>(null);
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [keptMedia, setKeptMedia] = useState<string[]>([]);
  const [galleryCover, setGalleryCover] = useState("");
  const [objectUrl, setObjectUrl] =
    useState("");
  const [fileInputKey, setFileInputKey] =
    useState(0);
  const [loading, setLoading] =
    useState(true);
  const [submitting, setSubmitting] =
    useState(false);
  const [error, setError] = useState("");
  const [variants, setVariants] = useState<Partial<ProductVariant>[]>([]);
  const [variantImages, setVariantImages] = useState<Record<number,File>>({});

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");

      try {
        if (itemId) {
          const response =
            await loadAdminItem(
              categoryId,
              itemId,
            );

          if (cancelled) return;

          const loadedCategory =
            response.category as CatalogCategory;
          const loadedItem =
            response.item as CatalogItem;

          setCategory(loadedCategory);
          setItem(loadedItem);
          setVariants((loadedItem.variants || []).map(v=>({...v})));
          setVariantImages({});
          setKeptMedia((loadedItem.media || []).map((file) => file.url));
          setCsrfToken(
            String(response.csrf_token || ""),
          );
          setForm({
            name: loadedItem.name || "",
            slug: loadedItem.slug || "",
            group_name:
              loadedItem.group_name || "",
            description:
              loadedItem.description || "",
            // Replacement URL only. The saved image stays on loadedItem
            // so leaving this blank never clears the current image.
            image_url: "",
            price: String(
              loadedItem.price ?? "",
            ),
            compare_price:
              loadedItem.compare_price == null
                ? ""
                : String(
                  loadedItem.compare_price,
                ),
            stock_quantity: String(
              loadedItem.stock_quantity || 0,
            ),
            delivery_days: String(loadedItem.delivery_days || 1),
            delivery_extra_fee: String(loadedItem.delivery_extra_fee || 0),
            delivery_size:loadedItem.delivery_size || loadedCategory.delivery_size || "small",
            delivery_fee_mode:(loadedItem as CatalogItem & {delivery_fee_mode?:string}).delivery_fee_mode || "inherit",
            brand: loadedItem.brand || "",
            highlights: loadedItem.highlights || "",
            specifications: loadedItem.specifications || "",
            warranty: loadedItem.warranty || "",
            return_days: String(loadedItem.return_days || 0),
            sale_type: loadedItem.sale_type || "none",
            sale_value: String(loadedItem.sale_value || 0),
            sale_start: (loadedItem.sale_start || "").slice(0,16),
            sale_end: (loadedItem.sale_end || "").slice(0,16),
            sku: loadedItem.sku || "",
            size: loadedItem.size || "",
            unit_label:
              loadedItem.unit_label ||
              "unit",
            sort_order: String(
              loadedItem.sort_order || 0,
            ),
            is_active:
              loadedItem.is_active !== false,
            is_featured: Boolean(
              loadedItem.is_featured,
            ),
            remove_image: false,
          });
        } else {
          const response =
            await loadAdminCategory(
              categoryId,
            );

          if (cancelled) return;

          setCategory(
            response.category as CatalogCategory,
          );
          setForm(f=>({...f,delivery_size:(response.category as CatalogCategory).delivery_size || "small"}));
          setCsrfToken(
            String(response.csrf_token || ""),
          );
        }
      } catch (requestError) {
        if (
          isCoreAuthenticationError(
            requestError,
          )
        ) {
          navigate(
            `/react/login?next=${encodeURIComponent(
              location.pathname,
            )}`,
            { replace: true },
          );
          return;
        }

        if (!cancelled) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Unable to load the item form.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [
    categoryId,
    itemId,
    location.pathname,
    navigate,
  ]);

  useEffect(() => {
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [objectUrl]);

  function selectFile(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file =
      event.target.files?.[0] || null;

    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      setObjectUrl("");
    }

    setImageFile(file);

    if (file) {
      setObjectUrl(
        URL.createObjectURL(file),
      );
      setForm((current) => ({
        ...current,
        remove_image: false,
      }));
    }
  }

  function setRemoveImage(checked: boolean) {
    if (checked) {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }

      setObjectUrl("");
      setImageFile(null);
      setFileInputKey((value) => value + 1);
    }

    setForm((current) => ({
      ...current,
      remove_image: checked,
    }));
  }

  const previewUrl = useMemo(() => {
    if (objectUrl) return objectUrl;
    if (form.remove_image) return "";
    if (form.image_url.trim()) {
      return form.image_url.trim();
    }
    return item?.image_url || "";
  }, [
    form.image_url,
    form.remove_image,
    item?.image_url,
    objectUrl,
  ]);

  async function submit(
    event: FormEvent,
  ) {
    event.preventDefault();

    if (
      !csrfToken ||
      !form.name.trim() ||
      !form.price.trim() || !Number.isInteger(Number(form.delivery_days)) || Number(form.delivery_days) < 1 || Number(form.delivery_days) > 3650
    ) {
      return;
    }

    setSubmitting(true);
    setError("");

    const payload = new FormData();

    payload.set("variants_json",JSON.stringify(variants));
    payload.set("delivery_size",form.delivery_size);
    payload.set("delivery_fee_mode",form.delivery_fee_mode);
    Object.entries(variantImages).forEach(([index,file])=>payload.set(`variant_image_${index}`,file));
    payload.set("name", form.name.trim());
    payload.set("slug", form.slug.trim());
    payload.set(
      "group_name",
      form.group_name.trim(),
    );
    payload.set(
      "description",
      form.description.trim(),
    );
    payload.set(
      "image_url",
      form.image_url.trim(),
    );
    payload.set("price", form.price);
    payload.set(
      "compare_price",
      form.compare_price,
    );
    payload.set(
      "stock_quantity",
      form.stock_quantity,
    );
    payload.set("delivery_days", form.delivery_days);
    payload.set("delivery_extra_fee", form.delivery_extra_fee);
    payload.set("brand", form.brand.trim());
    payload.set("highlights", form.highlights.trim());
    payload.set("specifications", form.specifications.trim());
    payload.set("warranty", form.warranty.trim());
    payload.set("return_days", form.return_days);
    payload.set("sale_type", form.sale_type);
    payload.set("sale_value", form.sale_value);
    payload.set("sale_start", form.sale_start);
    payload.set("sale_end", form.sale_end);
    // An explicit selection flag distinguishes keeping no media from an unchanged form.
    payload.set("media_selection_present", "1");
    if (keptMedia.includes(galleryCover)) payload.set("media_cover_url", galleryCover);
    keptMedia.forEach((url) => payload.append("keep_media", url));
    mediaFiles.forEach((file) => payload.append("media_files", file));
    payload.set("sku", form.sku.trim());
    payload.set("size", form.size.trim());
    payload.set(
      "unit_label",
      form.unit_label,
    );
    payload.set(
      "sort_order",
      form.sort_order,
    );
    payload.set(
      "is_active",
      String(form.is_active),
    );
    payload.set(
      "is_featured",
      String(form.is_featured),
    );
    payload.set(
      "remove_image",
      String(form.remove_image),
    );

    if (imageFile) {
      payload.set("image_file", imageFile);
    }

    try {
      if (itemId) {
        await updateAdminItem(
          categoryId,
          itemId,
          csrfToken,
          payload,
        );
      } else {
        await createAdminItem(
          categoryId,
          csrfToken,
          payload,
        );
      }

      window.dispatchEvent(
        new Event("admin-dashboard-updated"),
      );
      navigate("/admin/catalog", {
        state: {
          message: isEdit
            ? "Product updated successfully."
            : "Product created successfully.",
        },
      });
    } catch (requestError) {
      if (isCoreCsrfError(requestError)) {
        window.location.reload();
        return;
      }

      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to save the product.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="ca-page">
        <div className="ca-loading">
          Loading product form…
        </div>
      </main>
    );
  }

  if (!category) {
    return (
      <main className="ca-page">
        <section className="ca-empty">
          <h1>Category unavailable</h1>
          <p>
            {error ||
              "The selected category was not found."}
          </p>
          <Link
            className="ca-button secondary"
            to="/admin/catalog"
          >
            Back to Catalogue
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="ca-page">
      <div className="ca-page-container">
        <section className="ca-form-shell">
          <form
            className="ca-form-card"
            onSubmit={submit}
            encType="multipart/form-data"
          >
            <div className="ca-section-heading">
              <div>
                <span className="ca-eyebrow">
                  {category.name}
                </span>
                <h1>
                  {isEdit
                    ? "Edit Product"
                    : "Add Product"}
                </h1>
                <p>
                  Add pricing, stock, size, product
                  imagery and storefront visibility.
                </p>
              </div>
              <Link
                className="ca-button secondary small"
                to="/admin/catalog"
              >
                Cancel
              </Link>
            </div>

            {error && (
              <div className="ca-alert danger">
                {error}
              </div>
            )}

            <div className="ca-two-column">
              <label>
                Product name
                <input
                  type="text"
                  maxLength={120}
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  placeholder="e.g., Cotton Shirt, Headphones, Table Lamp"
                  required
                />
              </label>

              <label>
                URL slug
                <input
                  type="text"
                  maxLength={140}
                  value={form.slug}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      slug: event.target.value,
                    }))
                  }
                  placeholder="e.g., cotton-shirt"
                />
                <small>
                  Leave blank for automatic generation.
                </small>
              </label>
            </div>

            <label>
              Product group (optional)
              <input
                type="text"
                maxLength={120}
                value={form.group_name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    group_name:
                      event.target.value,
                  }))
                }
                placeholder="e.g., Men’s Shirts, Wireless Earbuds, Home Decor"
              />
            </label>

            <label>
              Description
              <textarea
                rows={4}
                maxLength={1500}
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description:
                      event.target.value,
                  }))
                }
                placeholder="Key features, specifications, materials, and product details..."
              />
            </label>

            <section className="ca-marketplace-detail-fields ca-image-editor">
              <h2>Product details & specifications</h2>
              <p>Displayed on the public product details page. Enter only verified product information; recommendations use this product’s category and group.</p>
              <div className="ca-two-column">
                <label>Brand / manufacturer
                  <input type="text" maxLength={120} value={form.brand} onChange={e=>setForm(v=>({...v,brand:e.target.value}))} placeholder="Actual product brand" />
                </label>
                <label>Return window (days, 0 = not offered)
                  <input type="number" min="0" max="365" value={form.return_days} onChange={e=>setForm(v=>({...v,return_days:e.target.value}))}/>
                </label>
              </div>
              <label>About this item — one feature per line
                <textarea rows={6} maxLength={4500} value={form.highlights} onChange={e=>setForm(v=>({...v,highlights:e.target.value}))} placeholder="Product feature 1&#10;Product feature 2" />
              </label>
              <label>Technical specifications — Key: Value per line
                <textarea rows={6} maxLength={4500} value={form.specifications} onChange={e=>setForm(v=>({...v,specifications:e.target.value}))} placeholder={"Material: Cotton\nColour: Navy\nModel: X100"}/>
              </label>
              <label>Warranty / support information (optional)
                <input maxLength={300} value={form.warranty} onChange={e=>setForm(v=>({...v,warranty:e.target.value}))} placeholder="Actual warranty terms, if available" />
              </label>
            </section>

            <section className="ca-image-editor">
              <div>
                <h2>Product image</h2>
                <p>
                  Upload an image to OneDrive or
                  provide an external image URL.
                </p>
              </div>

              <div className="ca-image-grid">
                <div className="ca-image-preview">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Product preview"
                    />
                  ) : (
                    <div>
                      <strong>
                        No image selected
                      </strong>
                      <span>
                        PNG, JPG, JPEG or WEBP
                      </span>
                    </div>
                  )}
                </div>

                <div className="ca-image-inputs">
                  <label>
                    Upload product image
                    <input
                      key={fileInputKey}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
                      onChange={selectFile}
                    />
                    <small>
                      Maximum file size follows the
                      backend item image setting. A new
                      upload takes priority over the URL.
                    </small>
                  </label>

                  <label>
                    Or use a replacement image URL/path
                    <input
                      type="text"
                      value={form.image_url}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          image_url:
                            event.target.value,
                          remove_image: false,
                        }))
                      }
                      placeholder="https://example.com/image.jpg (or upload to OneDrive)"
                    />
                    <small>
                      Optional replacement only. Leave blank
                      while editing to keep the currently
                      saved image.
                    </small>
                  </label>

                  {isEdit &&
                    Boolean(item?.image_url) && (
                      <label className="ca-checkbox-card">
                        <input
                          type="checkbox"
                          checked={
                            form.remove_image
                          }
                          onChange={(event) =>
                            setRemoveImage(
                              event.target.checked,
                            )
                          }
                        />
                        <span>
                          <strong>
                            Remove current image
                          </strong>
                          <small>
                            Clears the saved image when
                            no replacement is uploaded.
                          </small>
                        </span>
                      </label>
                    )}
                </div>
              </div>
            </section>

            <label className="ca-delivery-days">
              Delivery timeline (days after order)
              <input type="number" min="1" max="3650" step="1" required
                value={form.delivery_days}
                onChange={(event) => setForm((current) => ({ ...current, delivery_days: event.target.value }))} />
              <small>Set 2 for 2 days, 7 for 7 days, or any whole number. This promise is saved per product.</small>
            </label>
            <label className="ca-delivery-days">Extra delivery fee for this product (₹ per unit)
              <input type="number" min="0" max="1000000" step="0.01" value={form.delivery_extra_fee}
                onChange={(event) => setForm((current) => ({ ...current, delivery_extra_fee: event.target.value }))} />
              <small>Optional handling fee for heavy or bulky items. Admin delivery settings decide whether to waive it on free-delivery orders.</small>
            </label>
            <section className="ca-image-editor ca-media-editor">
              <h2>Product gallery, videos and documents</h2>
              <p>Upload multiple photos, videos and files to OneDrive. Supports PDF, Word, Excel, PowerPoint and text.</p>
              <input className="ca-multifile-input" type="file" multiple
                accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv"
                onChange={(event) => setMediaFiles(Array.from(event.target.files || []))} />
              {mediaFiles.length > 0 && <div className="ca-selected-files"><strong>{mediaFiles.length} file(s) selected</strong>{mediaFiles.map((file) => <span key={`${file.name}-${file.size}`}>{file.name}</span>)}</div>}
              {(item?.media || []).length > 0 && (
                <div className="ca-saved-media">
                  <strong>Saved files (uncheck to remove)</strong>
                  {(item?.media || []).map((file) => (
                    <div key={file.url} className="ca-gallery-edit-row">
                      {file.type === "image" ? <img className="ca-gallery-thumb" src={file.url} alt={file.name || "Product photo"} loading="lazy"/> : file.type === "video" ? <video className="ca-gallery-thumb" src={file.url} controls preload="metadata" /> : <div className="ca-gallery-thumb ca-file-icon">📄</div>}
                      <div className="ca-gallery-edit-actions">
                        <a href={file.url} target="_blank" rel="noreferrer">{file.name || file.type}</a>
                        <label><input type="checkbox" checked={keptMedia.includes(file.url)} onChange={e=>{
                          if (!e.target.checked && galleryCover === file.url) setGalleryCover("");
                          setKeptMedia(current => e.target.checked ? [...current, file.url] : current.filter(url => url !== file.url));
                        }}/> Keep this file</label>
                        {file.type === "image" && keptMedia.includes(file.url) && <label><input type="radio" name="gallery-cover" checked={galleryCover === file.url} onChange={() => setGalleryCover(file.url)}/> Use as main cover</label>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
            <div className="ca-three-column">
              <label>
                Selling price (₹)
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.price}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      price: event.target.value,
                    }))
                  }
                  placeholder="99.00"
                  required
                />
              </label>

              <label>
                Original price (₹)
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.compare_price}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      compare_price:
                        event.target.value,
                    }))
                  }
                  placeholder="120.00"
                />
              </label>

              <label>
                Stock quantity
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={form.stock_quantity}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      stock_quantity:
                        event.target.value,
                    }))
                  }
                  required
                />
              </label>
            </div>

            <section className="ca-sale-editor" aria-label="Product sale discount">
              <h3>Special sale — this product only</h3>
              <p>Choose a percentage or flat discount. Set optional dates to start or end the offer automatically. The backend uses the sale price at checkout.</p>
              <div className="ca-three-column">
                <label>Sale type
                  <select value={form.sale_type} onChange={e=>setForm(v=>({...v,sale_type:e.target.value}))}>
                    <option value="none">No sale</option><option value="percentage">Percentage (%)</option><option value="fixed">Flat discount (₹)</option>
                  </select>
                </label>
                <label>Discount amount
                  <input type="number" min="0" step="0.01" value={form.sale_value} onChange={e=>setForm(v=>({...v,sale_value:e.target.value}))} disabled={form.sale_type==="none"}/>
                </label>
                <label>Starts (optional)
                  <input type="datetime-local" value={form.sale_start} onChange={e=>setForm(v=>({...v,sale_start:e.target.value}))}/>
                </label>
                <label>Ends (optional)
                  <input type="datetime-local" value={form.sale_end} onChange={e=>setForm(v=>({...v,sale_end:e.target.value}))}/>
                </label>
              </div>
            </section>
            <div className="ca-three-column">
              <label>
                SKU
                <input
                  type="text"
                  maxLength={60}
                  value={form.sku}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      sku: event.target.value,
                    }))
                  }
                  placeholder="e.g., SHIRT-BLU-M-001"
                />
                <small>
                  Leave blank to generate automatically.
                </small>
              </label>

              <label>
                Size / variant
                <input
                  type="text"
                  maxLength={50}
                  value={form.size}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      size: event.target.value,
                    }))
                  }
                  placeholder="e.g., Medium, 128 GB, 1 piece"
                />
              </label>

              <label>
                Unit label
                <select
                  value={form.unit_label}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      unit_label:
                        event.target.value,
                    }))
                  }
                  required
                >
                  {units.map((unit) => (
                    <option
                      key={unit}
                      value={unit}
                    >
                      {unit
                        .replace(/-/g, " ")
                        .replace(
                          /\b\w/g,
                          (character) =>
                            character.toUpperCase(),
                        )}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="ca-three-column ca-align-checkboxes">
              <label>
                Sort order
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={form.sort_order}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      sort_order:
                        event.target.value,
                    }))
                  }
                  required
                />
                <small>
                  Lower numbers appear first.
                </small>
              </label>

              <label className="ca-checkbox-card">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      is_active:
                        event.target.checked,
                    }))
                  }
                />
                <span>
                  <strong>Active item</strong>
                  <small>
                    Show this product in the
                    storefront catalogue.
                  </small>
                </span>
              </label>

              <label className="ca-checkbox-card">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      is_featured:
                        event.target.checked,
                    }))
                  }
                />
                <span>
                  <strong>Featured item</strong>
                  <small>
                    Show this product in featured
                    sections.
                  </small>
                </span>
              </label>
            </div>

            <fieldset className="rv-category-options"><legend>Delivery package and product-specific charge</legend><div className="ca-two-column">
              <label>Product parcel size<select value={form.delivery_size} onChange={e=>setForm(f=>({...f,delivery_size:e.target.value}))}><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large / bulky</option></select></label>
              <label>Fee precedence<select value={form.delivery_fee_mode} onChange={e=>setForm(f=>({...f,delivery_fee_mode:e.target.value}))}><option value="inherit">Inherit category or package fee</option><option value="override">Override with this product's charge, including ₹0</option></select></label>
            </div><p>A positive product handling fee always takes priority. Select override if this item should have zero extra fee regardless of category rules.</p></fieldset>
            <section className="rv-variant-editor"><h2>Color, size &amp; variant prices</h2>
              <p>Every combination is a separate stocked SKU. Assign different color photos and selling prices.</p>
              <p>Category options: {(category?.variant_attributes || []).join(', ') || 'Set options in Edit Category first.'}</p>
              <div className="rv-variant-table">{variants.map((variant,index)=><div className="rv-variant-row" key={index}>
                <div className="rv-variant-fields">
                  {(category?.variant_attributes?.length ? category.variant_attributes : ['color','size']).map(attr=><label key={attr}>{attr[0].toUpperCase()+attr.slice(1)}<input value={String((variant as Record<string,unknown>)[attr] || '')} onChange={e=>setVariants(rows=>rows.map((v,i)=>i===index?{...v,[attr]:e.target.value}:v))}/></label>)}
                  <label>Selling price (₹)<input type="number" min="0" step="0.01" value={variant.price ?? form.price} onChange={e=>setVariants(rows=>rows.map((v,i)=>i===index?{...v,price:Number(e.target.value)}:v))}/></label>
                  <label>Units in stock<input type="number" min="0" step="1" value={variant.stock_quantity ?? 0} onChange={e=>setVariants(rows=>rows.map((v,i)=>i===index?{...v,stock_quantity:Number(e.target.value)}:v))}/></label>
                  <label>Additional delivery fee (₹)<input type="number" min="0" step="0.01" value={variant.delivery_extra_fee ?? 0} onChange={e=>setVariants(rows=>rows.map((v,i)=>i===index?{...v,delivery_extra_fee:Number(e.target.value)}:v))}/></label>
                  <label>Image URL<input placeholder="Choose an existing media URL or paste HTTPS" value={variant.image_url || ''} onChange={e=>setVariants(rows=>rows.map((v,i)=>i===index?{...v,image_url:e.target.value}:v))}/></label>
                  <label>Upload this variant's image<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const file=e.target.files?.[0];setVariantImages(cur=>{const next={...cur};if(file)next[index]=file;else delete next[index];return next;});}}/></label>
                </div>
                {variant.image_url && <img className="rv-variant-preview" src={variant.image_url} alt={`Variant ${index+1}`} />}
                <button type="button" className="ca-button secondary small" onClick={()=>{setVariants(v=>v.filter((_,i)=>i!==index));setVariantImages({});}}>Remove variant</button>
              </div>)}</div>
              <button type="button" className="ca-button secondary" onClick={()=>setVariants(v=>[...v,{price:Number(form.price)||0,stock_quantity:0,delivery_extra_fee:0,color:'',size:'',image_url:''}])}>+ Add variant</button>
              <small>Leave empty for a standard single-SKU product. Variants are orderable independently.</small>
            </section>
            <div className="ca-actions end">
              <Link
                className="ca-button secondary"
                to="/admin/catalog"
              >
                Cancel
              </Link>
              <button
                className="ca-button primary"
                type="submit"
                disabled={
                  submitting ||
                  !csrfToken ||
                  !form.name.trim() ||
                  !form.price.trim()
                }
              >
                {submitting
                  ? "Saving…"
                  : isEdit
                    ? "Save Item Changes"
                    : "Add Product"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
