// import "../styles/catalog-variants.css";
// import {
//   type ChangeEvent,
//   type FormEvent,
//   useEffect,
//   useMemo,
//   useState,
// } from "react";
// import {
//   Link,
//   useLocation,
//   useNavigate,
//   useParams,
// } from "react-router-dom";

// import {
//   createAdminCategory,
//   isCoreAuthenticationError,
//   isCoreCsrfError,
//   loadAdminCatalog,
//   loadAdminCategory,
//   updateAdminCategory,
//   type CatalogCategory,
// } from "../services/coreCommerceApi";
// import "../styles/core-admin.css";

// interface CategoryFormState {
//   variant_attributes: string[];
//   delivery_size: string;
//   delivery_fee_override: string;
//   name: string;
//   slug: string;
//   description: string;
//   product_type: string;
//   delivery_time_slot: "morning" | "evening" | "both";
//   parent_id: string;
//   serial_number: string;
//   sort_order: string;
//   is_active: boolean;
//   remove_image: boolean;
// }

// const emptyForm: CategoryFormState = {
//   variant_attributes: [],
//   delivery_size: "small",
//   delivery_fee_override: "",
//   name: "",
//   slug: "",
//   description: "",
//   product_type: "",
//   delivery_time_slot: "both",
//   parent_id: "",
//   serial_number: "1",
//   sort_order: "0",
//   is_active: true,
//   remove_image: false,
// };

// function nextCategorySerial(
//   categories: CatalogCategory[] = [],
// ): number {
//   const serials = categories
//     .map((category) => Number(category.serial_number || 0))
//     .filter((value) => Number.isFinite(value) && value > 0);

//   return serials.length ? Math.max(...serials) + 1 : 1;
// }

// export function AdminCategoryFormPage() {
//   const { categoryId } = useParams();
//   const isEdit = Boolean(categoryId);
//   const navigate = useNavigate();
//   const location = useLocation();

//   const [category, setCategory] =
//     useState<CatalogCategory | null>(null);
//   const [parentOptions, setParentOptions] = useState<CatalogCategory[]>([]);
//   const [form, setForm] =
//     useState<CategoryFormState>(emptyForm);
//   const [csrfToken, setCsrfToken] =
//     useState("");
//   const [productTypeOptions, setProductTypeOptions] =
//     useState<string[]>([]);
//   const [categoryImageMaxMb, setCategoryImageMaxMb] =
//     useState(5);
//   const [imageFile, setImageFile] =
//     useState<File | null>(null);
//   const [objectUrl, setObjectUrl] =
//     useState("");
//   const [fileInputKey, setFileInputKey] =
//     useState(0);
//   const [loading, setLoading] =
//     useState(true);
//   const [submitting, setSubmitting] =
//     useState(false);
//   const [error, setError] = useState("");

//   useEffect(() => {
//     let cancelled = false;

//     async function load() {
//       setLoading(true);
//       setError("");

//       try {
//         if (categoryId) {
//           const response =
//             await loadAdminCategory(categoryId);

//           if (cancelled) return;

//           const loadedCategory =
//             response.category as CatalogCategory;

//           setCategory(loadedCategory);
//           const all = await loadAdminCatalog();
//           if (cancelled) return;
//           setParentOptions((all.categories || []) as CatalogCategory[]);
//           setCsrfToken(
//             String(response.csrf_token || ""),
//           );
//           setProductTypeOptions(
//             Array.isArray(response.product_type_options)
//               ? response.product_type_options
//                   .map((value: unknown) =>
//                     String(value || "").trim(),
//                   )
//                   .filter(Boolean)
//               : [],
//           );
//           setCategoryImageMaxMb(
//             Math.max(
//               1,
//               Number(
//                 response.category_image_max_mb ||
//                   response.item_image_max_mb ||
//                   5,
//               ) || 5,
//             ),
//           );

//           const serialNumber =
//             Number(loadedCategory.serial_number || 0) > 0
//               ? Number(loadedCategory.serial_number)
//               : Math.max(
//                   1,
//                   Number(loadedCategory.sort_order || 0) + 1,
//                 );

//           setForm({
//             variant_attributes: loadedCategory.variant_attributes || [],
//             delivery_size: loadedCategory.delivery_size || "small",
//             delivery_fee_override: loadedCategory.delivery_fee_override == null ? "" : String(loadedCategory.delivery_fee_override),
//             name: loadedCategory.name || "",
//             slug: loadedCategory.slug || "",
//             description:
//               loadedCategory.description || "",
//             product_type:
//               loadedCategory.product_type || "",
//             delivery_time_slot:
//               (loadedCategory.delivery_time_slot as
//                 | "morning"
//                 | "evening"
//                 | "both") || "both",
//             parent_id: loadedCategory.parent_id || "",
//             serial_number: String(serialNumber),
//             sort_order: String(
//               loadedCategory.sort_order || 0,
//             ),
//             is_active:
//               loadedCategory.is_active !== false,
//             remove_image: false,
//           });
//         } else {
//           const response =
//             await loadAdminCatalog();

//           if (cancelled) return;

//           const categories =
//             (response.categories || []) as CatalogCategory[];
//           setParentOptions(categories);

//           setCsrfToken(
//             String(response.csrf_token || ""),
//           );
//           setProductTypeOptions(
//             Array.isArray(response.product_type_options)
//               ? response.product_type_options
//                   .map((value: unknown) =>
//                     String(value || "").trim(),
//                   )
//                   .filter(Boolean)
//               : [],
//           );
//           setCategoryImageMaxMb(
//             Math.max(
//               1,
//               Number(
//                 response.category_image_max_mb ||
//                   response.item_image_max_mb ||
//                   5,
//               ) || 5,
//             ),
//           );
//           setForm((current) => ({
//             ...current,
//             serial_number: String(
//               nextCategorySerial(categories),
//             ),
//           }));
//         }
//       } catch (requestError) {
//         if (
//           isCoreAuthenticationError(
//             requestError,
//           )
//         ) {
//           navigate(
//             `/react/login?next=${encodeURIComponent(
//               location.pathname,
//             )}`,
//             { replace: true },
//           );
//           return;
//         }

//         if (!cancelled) {
//           setError(
//             requestError instanceof Error
//               ? requestError.message
//               : "Unable to load the category form.",
//           );
//         }
//       } finally {
//         if (!cancelled) {
//           setLoading(false);
//         }
//       }
//     }

//     void load();

//     return () => {
//       cancelled = true;
//     };
//   }, [
//     categoryId,
//     location.pathname,
//     navigate,
//   ]);

//   useEffect(() => {
//     return () => {
//       if (objectUrl) {
//         URL.revokeObjectURL(objectUrl);
//       }
//     };
//   }, [objectUrl]);

//   function selectFile(
//     event: ChangeEvent<HTMLInputElement>,
//   ) {
//     const file =
//       event.target.files?.[0] || null;

//     if (objectUrl) {
//       URL.revokeObjectURL(objectUrl);
//       setObjectUrl("");
//     }

//     setImageFile(file);

//     if (file) {
//       setObjectUrl(
//         URL.createObjectURL(file),
//       );
//       setForm((current) => ({
//         ...current,
//         remove_image: false,
//       }));
//     }
//   }

//   function setRemoveImage(checked: boolean) {
//     if (checked) {
//       if (objectUrl) {
//         URL.revokeObjectURL(objectUrl);
//       }

//       setObjectUrl("");
//       setImageFile(null);
//       setFileInputKey((value) => value + 1);
//     }

//     setForm((current) => ({
//       ...current,
//       remove_image: checked,
//     }));
//   }

//   const previewUrl = useMemo(() => {
//     if (objectUrl) return objectUrl;
//     if (form.remove_image) return "";
//     return category?.image_url || "";
//   }, [
//     category?.image_url,
//     form.remove_image,
//     objectUrl,
//   ]);

//   async function submit(
//     event: FormEvent,
//   ) {
//     event.preventDefault();

//     const serialNumber =
//       Number(form.serial_number);

//     if (
//       !csrfToken ||
//       !form.name.trim() ||
//       !form.product_type.trim() ||
//       !Number.isInteger(serialNumber) ||
//       serialNumber < 1
//     ) {
//       setError(
//         "Enter a category name, product type, and serial number of 1 or greater.",
//       );
//       return;
//     }

//     setSubmitting(true);
//     setError("");

//     const payload = new FormData();

//     payload.set("variant_attributes", JSON.stringify(form.variant_attributes));
//     payload.set("delivery_size", form.delivery_size);
//     payload.set("delivery_fee_override", form.delivery_fee_override);
//     payload.set("name", form.name.trim());
//     payload.set("slug", form.slug.trim());
//     payload.set(
//       "description",
//       form.description.trim(),
//     );
//     payload.set(
//       "product_type",
//       form.product_type.trim(),
//     );
//     payload.set(
//       "delivery_time_slot",
//       form.delivery_time_slot,
//     );
//     payload.set("parent_id", form.parent_id);
//     payload.set(
//       "serial_number",
//       String(serialNumber),
//     );
//     // Retain the legacy fallback order without using it as the primary order.
//     payload.set(
//       "sort_order",
//       form.sort_order || "0",
//     );
//     payload.set(
//       "is_active",
//       String(form.is_active),
//     );
//     payload.set(
//       "remove_image",
//       String(form.remove_image),
//     );

//     // image_url is intentionally omitted when editing. A blank replacement
//     // must never clear the currently stored category image.
//     if (imageFile) {
//       payload.set("image_file", imageFile);
//     }

//     try {
//       if (categoryId) {
//         await updateAdminCategory(
//           categoryId,
//           csrfToken,
//           payload,
//         );
//       } else {
//         await createAdminCategory(
//           csrfToken,
//           payload,
//         );
//       }

//       window.dispatchEvent(
//         new Event("admin-dashboard-updated"),
//       );
//       navigate("/admin/catalog", {
//         state: {
//           message: isEdit
//             ? "Category updated successfully."
//             : "Category created successfully.",
//         },
//       });
//     } catch (requestError) {
//       if (isCoreCsrfError(requestError)) {
//         window.location.reload();
//         return;
//       }

//       setError(
//         requestError instanceof Error
//           ? requestError.message
//           : "Unable to save the category.",
//       );
//     } finally {
//       setSubmitting(false);
//     }
//   }

//   if (loading) {
//     return (
//       <main className="ca-page">
//         <div className="ca-page-container">
//           <div className="ca-loading">
//             Loading category form…
//           </div>
//         </div>
//       </main>
//     );
//   }

//   return (
//     <main className="ca-page">
//       <div className="ca-page-container">
//         <section className="ca-form-shell">
//           <form
//             className="ca-form-card"
//             onSubmit={submit}
//             encType="multipart/form-data"
//           >
//             <div className="ca-section-heading">
//               <div>
//                 <span className="ca-eyebrow">
//                   Dynamic catalogue
//                 </span>
//                 <h1>
//                   {isEdit
//                     ? "Edit Category"
//                     : "Create Category"}
//                 </h1>
//                 <p>
//                   Group products, upload the category
//                   image and control storefront order
//                   using the serial number.
//                 </p>
//               </div>

//               <Link
//                 className="ca-button secondary small"
//                 to="/admin/catalog"
//               >
//                 Cancel
//               </Link>
//             </div>

//             {error && (
//               <div className="ca-alert danger">
//                 {error}
//               </div>
//             )}

//             <fieldset className="rv-category-options"><legend>Product options for this category (check all that apply)</legend>
//               <p>Example: Clothing → Size + Color. Electronics → Color + Capacity + Model. Every product can use these fields for its priced stock variations.</p>
//               <div className="rv-option-checklist">{(['color','size','material','capacity','style','weight','model'] as const).map(attr =>
//                 <label key={attr}><input type="checkbox" checked={form.variant_attributes.includes(attr)} onChange={e => setForm(f => ({...f,variant_attributes:e.target.checked?[...f.variant_attributes,attr]:f.variant_attributes.filter(x=>x!==attr)}))}/>{attr[0].toUpperCase()+attr.slice(1)}</label>
//               )}</div>
//               <div className="ca-two-column"><label>Default delivery parcel size<select value={form.delivery_size} onChange={e=>setForm(f=>({...f,delivery_size:e.target.value}))}><option value="small">Small parcel</option><option value="medium">Medium parcel</option><option value="large">Large / bulky parcel</option></select></label>
//               <label>Category-specific delivery fee (₹, optional)<input type="number" min="0" step="0.01" value={form.delivery_fee_override} placeholder="Inherit store-wide parcel fee" onChange={e=>setForm(f=>({...f,delivery_fee_override:e.target.value}))}/><small>Blank = inherit the parcel-size fee. 0 = free category handling.</small></label></div>
//             </fieldset>
//             <div className="ca-two-column">
//               <label>
//                 Category name
//                 <input
//                   type="text"
//                   maxLength={100}
//                   value={form.name}
//                   onChange={(event) =>
//                     setForm((current) => ({
//                       ...current,
//                       name: event.target.value,
//                     }))
//                   }
//                   placeholder="Enter a category name"
//                   required
//                 />
//                 <small>Examples: Clothing, Electronics, Home &amp; Kitchen, Books, or any custom category.</small>
//               </label>

//               <label>
//                 Serial number
//                 <input
//                   type="number"
//                   min={1}
//                   step={1}
//                   value={form.serial_number}
//                   onChange={(event) =>
//                     setForm((current) => ({
//                       ...current,
//                       serial_number:
//                         event.target.value,
//                     }))
//                   }
//                   required
//                 />
//                 <small>
//                   Public order: 1 appears before 2,
//                   2 before 3, and so on.
//                 </small>
//               </label>
//             </div>

//             <div className="ca-two-column">
//               <label>
//                 URL slug
//                 <input
//                   type="text"
//                   maxLength={120}
//                   value={form.slug}
//                   onChange={(event) =>
//                     setForm((current) => ({
//                       ...current,
//                       slug: event.target.value,
//                     }))
//                   }
//                   placeholder="e.g., clothing"
//                 />
//                 <small>
//                   Leave blank to generate it
//                   automatically from the name.
//                 </small>
//               </label>

//               <label>
//                 Product type
//                 <input
//                   type="text"
//                   list="catalog-product-type-options"
//                   maxLength={100}
//                   value={form.product_type}
//                   onChange={(event) =>
//                     setForm((current) => ({
//                       ...current,
//                       product_type:
//                         event.target.value,
//                     }))
//                   }
//                   placeholder="Select or enter product type"
//                   required
//                 />
//                 <datalist id="catalog-product-type-options">
//                   {productTypeOptions.map((value) => (
//                     <option
//                       value={value}
//                       key={value}
//                     />
//                   ))}
//                 </datalist>
//                 <small>
//                   Examples: Apparel, Electronics, Home Goods.
//                   Select a suggestion or enter your own.
//                 </small>
//               </label>
//             </div>

//             <div className="ca-two-column">
//               <label>
//                 Parent category (optional)
//                 <select
//                   value={form.parent_id}
//                   onChange={(event) => setForm((current) => ({ ...current, parent_id: event.target.value }))}
//                 >
//                   <option value="">Main category</option>
//                   {parentOptions.filter((cat) => cat.id !== categoryId).map((cat) => (
//                     <option key={cat.id} value={cat.id}>{cat.name}</option>
//                   ))}
//                 </select>
//                 <small>Examples: Clothing → Men's Shirts, or Electronics → Headphones. You can also create a main category.</small>
//               </label>
//             </div>

//             <label>
//               Description
//               <textarea
//                 rows={4}
//                 maxLength={1000}
//                 value={form.description}
//                 onChange={(event) =>
//                   setForm((current) => ({
//                     ...current,
//                     description:
//                       event.target.value,
//                   }))
//                 }
//                 placeholder="Describe the products, audience, and key features..."
//               />
//             </label>

//             <section className="ca-image-editor">
//               <div>
//                 <h2>Category image</h2>
//                 <p>
//                   Upload PNG, JPG, JPEG or WEBP.
//                   Existing images remain unchanged
//                   unless you upload a replacement or
//                   explicitly remove them.
//                 </p>
//               </div>

//               <div className="ca-image-grid">
//                 <div className="ca-image-preview">
//                   {previewUrl ? (
//                     <img
//                       src={previewUrl}
//                       alt="Category preview"
//                     />
//                   ) : (
//                     <div>
//                       <strong>
//                         No category image selected
//                       </strong>
//                       <span>
//                         PNG, JPG, JPEG or WEBP
//                       </span>
//                     </div>
//                   )}
//                 </div>

//                 <div className="ca-image-inputs">
//                   <label>
//                     Upload category image
//                     <input
//                       key={fileInputKey}
//                       type="file"
//                       accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
//                       onChange={selectFile}
//                     />
//                     <small>
//                       Maximum {categoryImageMaxMb} MB.
//                       A new upload replaces the saved
//                       category image.
//                     </small>
//                   </label>

//                   {isEdit &&
//                     Boolean(category?.image_url) && (
//                       <label className="ca-checkbox-card">
//                         <input
//                           type="checkbox"
//                           checked={form.remove_image}
//                           onChange={(event) =>
//                             setRemoveImage(
//                               event.target.checked,
//                             )
//                           }
//                         />
//                         <span>
//                           <strong>
//                             Remove current image
//                           </strong>
//                           <small>
//                             Enable only when you
//                             intentionally want no
//                             category image.
//                           </small>
//                         </span>
//                       </label>
//                     )}
//                 </div>
//               </div>
//             </section>

//             <label className="ca-checkbox-card">
//               <input
//                 type="checkbox"
//                 checked={form.is_active}
//                 onChange={(event) =>
//                   setForm((current) => ({
//                     ...current,
//                     is_active:
//                       event.target.checked,
//                   }))
//                 }
//               />
//               <span>
//                 <strong>Active category</strong>
//                 <small>
//                   Inactive categories are hidden from
//                   the public catalogue.
//                 </small>
//               </span>
//             </label>

//             <div className="ca-actions end">
//               <Link
//                 className="ca-button secondary"
//                 to="/admin/catalog"
//               >
//                 Cancel
//               </Link>
//               <button
//                 className="ca-button primary"
//                 type="submit"
//                 disabled={
//                   submitting ||
//                   !csrfToken ||
//                   !form.name.trim() ||
//                   !form.product_type.trim()
//                 }
//               >
//                 {submitting
//                   ? "Saving…"
//                   : isEdit
//                     ? "Save Changes"
//                     : "Create Category"}
//               </button>
//             </div>
//           </form>
//         </section>
//       </div>
//     </main>
//   );
// }

// export default AdminCategoryFormPage;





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
  createAdminCategory,
  isCoreAuthenticationError,
  isCoreCsrfError,
  loadAdminCatalog,
  loadAdminCategory,
  updateAdminCategory,
  type CatalogCategory,
} from "../services/coreCommerceApi";
import "../styles/core-admin.css";

interface CategoryFormState {
  variant_attributes: string[];
  delivery_size: string;
  delivery_fee_override: string;
  name: string;
  slug: string;
  description: string;
  product_type: string;
  delivery_time_slot: "morning" | "evening" | "both";
  parent_id: string;
  serial_number: string;
  sort_order: string;
  is_active: boolean;
  remove_image: boolean;
}

const emptyForm: CategoryFormState = {
  variant_attributes: [],
  delivery_size: "small",
  delivery_fee_override: "",
  name: "",
  slug: "",
  description: "",
  product_type: "",
  delivery_time_slot: "both",
  parent_id: "",
  serial_number: "1",
  sort_order: "0",
  is_active: true,
  remove_image: false,
};

function nextCategorySerial(
  categories: CatalogCategory[] = [],
): number {
  const serials = categories
    .map((category) => Number(category.serial_number || 0))
    .filter((value) => Number.isFinite(value) && value > 0);

  return serials.length ? Math.max(...serials) + 1 : 1;
}

export function AdminCategoryFormPage() {
  const { categoryId } = useParams();
  const isEdit = Boolean(categoryId);
  const navigate = useNavigate();
  const location = useLocation();

  const [category, setCategory] =
    useState<CatalogCategory | null>(null);
  const [parentOptions, setParentOptions] = useState<CatalogCategory[]>([]);
  const [form, setForm] =
    useState<CategoryFormState>(emptyForm);
  const [csrfToken, setCsrfToken] =
    useState("");
  const [productTypeOptions, setProductTypeOptions] =
    useState<string[]>([]);
  const [categoryImageMaxMb, setCategoryImageMaxMb] =
    useState(5);
  const [imageFile, setImageFile] =
    useState<File | null>(null);
  const [objectUrl, setObjectUrl] =
    useState("");
  const [fileInputKey, setFileInputKey] =
    useState(0);
  const [loading, setLoading] =
    useState(true);
  const [submitting, setSubmitting] =
    useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");

      try {
        if (categoryId) {
          const response =
            await loadAdminCategory(categoryId);

          if (cancelled) return;

          const loadedCategory =
            response.category as CatalogCategory;

          setCategory(loadedCategory);
          const all = await loadAdminCatalog();
          if (cancelled) return;
          setParentOptions((all.categories || []) as CatalogCategory[]);
          setCsrfToken(
            String(response.csrf_token || ""),
          );
          setProductTypeOptions(
            Array.isArray(response.product_type_options)
              ? response.product_type_options
                  .map((value: unknown) =>
                    String(value || "").trim(),
                  )
                  .filter(Boolean)
              : [],
          );
          setCategoryImageMaxMb(
            Math.max(
              1,
              Number(
                response.category_image_max_mb ||
                  response.item_image_max_mb ||
                  5,
              ) || 5,
            ),
          );

          const serialNumber =
            Number(loadedCategory.serial_number || 0) > 0
              ? Number(loadedCategory.serial_number)
              : Math.max(
                  1,
                  Number(loadedCategory.sort_order || 0) + 1,
                );

          setForm({
            variant_attributes: loadedCategory.variant_attributes || [],
            delivery_size: loadedCategory.delivery_size || "small",
            delivery_fee_override: loadedCategory.delivery_fee_override == null ? "" : String(loadedCategory.delivery_fee_override),
            name: loadedCategory.name || "",
            slug: loadedCategory.slug || "",
            description:
              loadedCategory.description || "",
            product_type:
              loadedCategory.product_type || "",
            delivery_time_slot:
              (loadedCategory.delivery_time_slot as
                | "morning"
                | "evening"
                | "both") || "both",
            parent_id: loadedCategory.parent_id || "",
            serial_number: String(serialNumber),
            sort_order: String(
              loadedCategory.sort_order || 0,
            ),
            is_active:
              loadedCategory.is_active !== false,
            remove_image: false,
          });
        } else {
          const response =
            await loadAdminCatalog();

          if (cancelled) return;

          const categories =
            (response.categories || []) as CatalogCategory[];
          setParentOptions(categories);

          setCsrfToken(
            String(response.csrf_token || ""),
          );
          setProductTypeOptions(
            Array.isArray(response.product_type_options)
              ? response.product_type_options
                  .map((value: unknown) =>
                    String(value || "").trim(),
                  )
                  .filter(Boolean)
              : [],
          );
          setCategoryImageMaxMb(
            Math.max(
              1,
              Number(
                response.category_image_max_mb ||
                  response.item_image_max_mb ||
                  5,
              ) || 5,
            ),
          );
          setForm((current) => ({
            ...current,
            serial_number: String(
              nextCategorySerial(categories),
            ),
          }));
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
              : "Unable to load the category form.",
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
    return category?.image_url || "";
  }, [
    category?.image_url,
    form.remove_image,
    objectUrl,
  ]);

  async function submit(
    event: FormEvent,
  ) {
    event.preventDefault();

    const serialNumber =
      Number(form.serial_number);

    if (
      !csrfToken ||
      !form.name.trim() ||
      !form.product_type.trim() ||
      !Number.isInteger(serialNumber) ||
      serialNumber < 1
    ) {
      setError(
        "Enter a category name, product type, and serial number of 1 or greater.",
      );
      return;
    }

    setSubmitting(true);
    setError("");

    const payload = new FormData();

    payload.set("variant_attributes", JSON.stringify(form.variant_attributes));
    payload.set("delivery_size", form.delivery_size);
    payload.set("delivery_fee_override", form.delivery_fee_override);
    payload.set("name", form.name.trim());
    payload.set("slug", form.slug.trim());
    payload.set(
      "description",
      form.description.trim(),
    );
    payload.set(
      "product_type",
      form.product_type.trim(),
    );
    payload.set(
      "delivery_time_slot",
      form.delivery_time_slot,
    );
    payload.set("parent_id", form.parent_id);
    payload.set(
      "serial_number",
      String(serialNumber),
    );
    // Retain the legacy fallback order without using it as the primary order.
    payload.set(
      "sort_order",
      form.sort_order || "0",
    );
    payload.set(
      "is_active",
      String(form.is_active),
    );
    payload.set(
      "remove_image",
      String(form.remove_image),
    );

    // image_url is intentionally omitted when editing. A blank replacement
    // must never clear the currently stored category image.
    if (imageFile) {
      payload.set("image_file", imageFile);
    }

    try {
      if (categoryId) {
        await updateAdminCategory(
          categoryId,
          csrfToken,
          payload,
        );
      } else {
        await createAdminCategory(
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
            ? "Category updated successfully."
            : "Category created successfully.",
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
          : "Unable to save the category.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="ca-page">
        <div className="ca-page-container">
          <div className="ca-loading">
            Loading category form…
          </div>
        </div>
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
                  Dynamic catalogue
                </span>
                <h1>
                  {isEdit
                    ? "Edit Category"
                    : "Create Category"}
                </h1>
                <p>
                  Group products, upload the category
                  image and control storefront order
                  using the serial number.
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

            <fieldset className="rv-category-options"><legend>Product options for this category (check all that apply)</legend>
              <p>Example: Agarbatti → Weight. Diyas → Size + Material. Every product can use these fields for its priced stock variations.</p>
              <div className="rv-option-checklist">{(['color','size','material','capacity','style','weight','model'] as const).map(attr =>
                <label key={attr}><input type="checkbox" checked={form.variant_attributes.includes(attr)} onChange={e => setForm(f => ({...f,variant_attributes:e.target.checked?[...f.variant_attributes,attr]:f.variant_attributes.filter(x=>x!==attr)}))}/>{attr[0].toUpperCase()+attr.slice(1)}</label>
              )}</div>
              <div className="ca-two-column"><label>Default delivery parcel size<select value={form.delivery_size} onChange={e=>setForm(f=>({...f,delivery_size:e.target.value}))}><option value="small">Small parcel</option><option value="medium">Medium parcel</option><option value="large">Large / bulky parcel</option></select></label>
              <label>Category-specific delivery fee (₹, optional)<input type="number" min="0" step="0.01" value={form.delivery_fee_override} placeholder="Inherit store-wide parcel fee" onChange={e=>setForm(f=>({...f,delivery_fee_override:e.target.value}))}/><small>Blank = inherit the parcel-size fee. 0 = free category handling.</small></label></div>
            </fieldset>
            <div className="ca-two-column">
              <label>
                Category name
                <input
                  type="text"
                  maxLength={100}
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  placeholder="Enter a category name"
                  required
                />
                <small>Examples: Pooja Samagri, Agarbatti, Dhoop, Diyas, or any custom category.</small>
              </label>

              <label>
                Serial number
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={form.serial_number}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      serial_number:
                        event.target.value,
                    }))
                  }
                  required
                />
                <small>
                  Public order: 1 appears before 2,
                  2 before 3, and so on.
                </small>
              </label>
            </div>

            <div className="ca-two-column">
              <label>
                URL slug
                <input
                  type="text"
                  maxLength={120}
                  value={form.slug}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      slug: event.target.value,
                    }))
                  }
                  placeholder="e.g., pooja-samagri"
                />
                <small>
                  Leave blank to generate it
                  automatically from the name.
                </small>
              </label>

              <label>
                Product type
                <input
                  type="text"
                  list="catalog-product-type-options"
                  maxLength={100}
                  value={form.product_type}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      product_type:
                        event.target.value,
                    }))
                  }
                  placeholder="Select or enter product type"
                  required
                />
                <datalist id="catalog-product-type-options">
                  {productTypeOptions.map((value) => (
                    <option
                      value={value}
                      key={value}
                    />
                  ))}
                </datalist>
                <small>
                  Examples: Pooja Essentials, Incense, Lamps and Diyas.
                  Select a suggestion or enter your own.
                </small>
              </label>
            </div>

            <div className="ca-two-column">
              <label>
                Parent category (optional)
                <select
                  value={form.parent_id}
                  onChange={(event) => setForm((current) => ({ ...current, parent_id: event.target.value }))}
                >
                  <option value="">Main category</option>
                  {parentOptions.filter((cat) => cat.id !== categoryId).map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
                <small>Examples: Pooja Samagri → Kumkum and Haldi, or Incense → Agarbatti. You can also create a main category.</small>
              </label>
            </div>

            <label>
              Description
              <textarea
                rows={4}
                maxLength={1000}
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description:
                      event.target.value,
                  }))
                }
                placeholder="Describe the products, audience, and key features..."
              />
            </label>

            <section className="ca-image-editor">
              <div>
                <h2>Category image</h2>
                <p>
                  Upload PNG, JPG, JPEG or WEBP.
                  Existing images remain unchanged
                  unless you upload a replacement or
                  explicitly remove them.
                </p>
              </div>

              <div className="ca-image-grid">
                <div className="ca-image-preview">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Category preview"
                    />
                  ) : (
                    <div>
                      <strong>
                        No category image selected
                      </strong>
                      <span>
                        PNG, JPG, JPEG or WEBP
                      </span>
                    </div>
                  )}
                </div>

                <div className="ca-image-inputs">
                  <label>
                    Upload category image
                    <input
                      key={fileInputKey}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
                      onChange={selectFile}
                    />
                    <small>
                      Maximum {categoryImageMaxMb} MB.
                      A new upload replaces the saved
                      category image.
                    </small>
                  </label>

                  {isEdit &&
                    Boolean(category?.image_url) && (
                      <label className="ca-checkbox-card">
                        <input
                          type="checkbox"
                          checked={form.remove_image}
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
                            Enable only when you
                            intentionally want no
                            category image.
                          </small>
                        </span>
                      </label>
                    )}
                </div>
              </div>
            </section>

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
                <strong>Active category</strong>
                <small>
                  Inactive categories are hidden from
                  the public catalogue.
                </small>
              </span>
            </label>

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
                  !form.product_type.trim()
                }
              >
                {submitting
                  ? "Saving…"
                  : isEdit
                    ? "Save Changes"
                    : "Create Category"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}

export default AdminCategoryFormPage;
