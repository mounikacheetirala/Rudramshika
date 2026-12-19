import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  deleteAdminCategory,
  deleteAdminItem,
  isCoreAuthenticationError,
  isCoreCsrfError,
  loadAdminCatalog,
  type CatalogCategory,
  type CoreApiResponse,
} from "../services/coreCommerceApi";
import "../styles/core-admin.css";

function money(value: unknown): string {
  return `₹${Number(value || 0).toFixed(2)}`;
}

export function AdminCatalogPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [data, setData] =
    useState<CoreApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchScope, setSearchScope] = useState<
    "all" | "categories" | "items"
  >("all");
  const [serialStart, setSerialStart] = useState("");
  const [serialEnd, setSerialEnd] = useState("");
  const [notice, setNotice] = useState<{
    type: "success" | "warning" | "danger";
    text: string;
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const response = await loadAdminCatalog();
      setData(response);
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

      setNotice({
        type: "danger",
        text:
          requestError instanceof Error
            ? requestError.message
            : "Unable to load the catalogue.",
      });
    } finally {
      setLoading(false);
    }
  }, [location.pathname, navigate]);

  useEffect(() => {
    void load();
  }, [load]);

  async function removeCategory(
    category: CatalogCategory,
  ) {
    if (!data?.csrf_token) return;

    if (
      !window.confirm(
        `Delete "${category.name}" and every item inside it?`,
      )
    ) {
      return;
    }

    setWorking(`category-${category.id}`);
    setNotice(null);

    try {
      const response =
        await deleteAdminCategory(
          category.id,
          data.csrf_token,
        );

      setNotice({
        type: "success",
        text:
          response.message ||
          "Category deleted.",
      });
      window.dispatchEvent(
        new Event("admin-dashboard-updated"),
      );
      await load();
    } catch (requestError) {
      if (isCoreCsrfError(requestError)) {
        window.location.reload();
        return;
      }

      setNotice({
        type: "danger",
        text:
          requestError instanceof Error
            ? requestError.message
            : "Unable to delete the category.",
      });
    } finally {
      setWorking("");
    }
  }

  async function removeItem(
    category: CatalogCategory,
    itemId: string,
    itemName: string,
  ) {
    if (!data?.csrf_token) return;

    if (
      !window.confirm(
        `Delete the product "${itemName}"?`,
      )
    ) {
      return;
    }

    setWorking(`item-${itemId}`);
    setNotice(null);

    try {
      const response = await deleteAdminItem(
        category.id,
        itemId,
        data.csrf_token,
      );

      setNotice({
        type: "success",
        text:
          response.message ||
          "Catalogue item deleted.",
      });
      window.dispatchEvent(
        new Event("admin-dashboard-updated"),
      );
      await load();
    } catch (requestError) {
      if (isCoreCsrfError(requestError)) {
        window.location.reload();
        return;
      }

      setNotice({
        type: "danger",
        text:
          requestError instanceof Error
            ? requestError.message
            : "Unable to delete the item.",
      });
    } finally {
      setWorking("");
    }
  }

  const categories = useMemo(
    () =>
      [
        ...((data?.categories || []) as CatalogCategory[]),
      ].sort((left, right) => {
        const leftSerial =
          Number(left.serial_number || 0) > 0
            ? Number(left.serial_number)
            : Number.MAX_SAFE_INTEGER;
        const rightSerial =
          Number(right.serial_number || 0) > 0
            ? Number(right.serial_number)
            : Number.MAX_SAFE_INTEGER;

        if (leftSerial !== rightSerial) {
          return leftSerial - rightSerial;
        }

        const leftFallback =
          Number(left.sort_order || 0);
        const rightFallback =
          Number(right.sort_order || 0);

        if (leftFallback !== rightFallback) {
          return leftFallback - rightFallback;
        }

        return String(left.name || "").localeCompare(
          String(right.name || ""),
        );
      }),
    [data?.categories],
  );
  const filteredCategories = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const startValue = serialStart.trim()
      ? Number(serialStart)
      : null;
    const endValue = serialEnd.trim()
      ? Number(serialEnd)
      : null;

    const hasStart =
      startValue !== null && Number.isFinite(startValue);
    const hasEnd =
      endValue !== null && Number.isFinite(endValue);

    return categories.flatMap((category) => {
      const categorySerial = Number(
        category.serial_number || 0,
      );

      if (hasStart && categorySerial < startValue!) {
        return [];
      }

      if (hasEnd && categorySerial > endValue!) {
        return [];
      }

      const categorySearchText = [
        category.name,
        category.slug,
        category.description,
        category.serial_number,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const categoryMatches =
        !query || categorySearchText.includes(query);

      const items = (category.items || []).filter(item=>!item.parent_product_id);
      const matchingItems = items.filter((item) => {
        if (!query) return true;

        const itemSearchText = [
          item.name,
          item.sku,
          item.slug,
          item.group_name,
          item.size,
          item.unit_label,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return itemSearchText.includes(query);
      });

      if (!query) {
        return [category];
      }

      if (searchScope === "categories") {
        return categoryMatches ? [category] : [];
      }

      if (searchScope === "items") {
        return matchingItems.length
          ? [{ ...category, items: matchingItems }]
          : [];
      }

      if (categoryMatches) {
        return [category];
      }

      return matchingItems.length
        ? [{ ...category, items: matchingItems }]
        : [];
    });
  }, [
    categories,
    searchTerm,
    searchScope,
    serialStart,
    serialEnd,
  ]);

  const serialRangeInvalid = useMemo(() => {
    if (!serialStart.trim() || !serialEnd.trim()) {
      return false;
    }

    const start = Number(serialStart);
    const end = Number(serialEnd);

    return (
      Number.isFinite(start) &&
      Number.isFinite(end) &&
      start > end
    );
  }, [serialStart, serialEnd]);

  const visibleItemCount = useMemo(
    () =>
      filteredCategories.reduce(
        (total, category) =>
          total + (category.items?.filter(item=>!item.parent_product_id).length || 0),
        0,
      ),
    [filteredCategories],
  );

  const hasActiveFilters = Boolean(
    searchTerm.trim() ||
      serialStart.trim() ||
      serialEnd.trim() ||
      searchScope !== "all",
  );

  function clearFilters() {
    setSearchTerm("");
    setSearchScope("all");
    setSerialStart("");
    setSerialEnd("");
  }

  const summary =
    (data?.summary || {}) as Record<
      string,
      any
    >;

  if (loading && !data) {
    return (
      <main className="ca-page">
      <div className="ca-coupon-bar"><a href="/admin/catalog/sales">Bulk Product Sales →</a> · <a href="/admin/coupons">Product Coupons →</a></div>
      <div style={{padding:"12px 24px"}}><Link className="ca-button secondary" to="/admin/service-areas">Manage delivery area / pincode rules</Link> <Link className="ca-button secondary" to="/admin/delivery-pricing">Manage delivery charges</Link></div>
        <div className="ca-page-container">
          <div className="ca-loading">
            Loading product catalogue…
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="ca-page">
      <div className="ca-page-container">
        <section className="ca-heading">
          <div>
            <span className="ca-eyebrow">
              Dynamic catalogue
            </span>
            <h1>Product Categories &amp; Items</h1>
            <p>
              Create, edit, activate, deactivate and
              delete product categories and products.
            </p>
          </div>

          <div className="ca-actions">
            <Link
              className="ca-button secondary"
              to="/admin"
            >
              Back to Admin
            </Link>

            <Link
              className="ca-button primary"
              to="/admin/catalog/categories/new"
            >
              Create Category
            </Link>
          </div>
        </section>

        {notice && (
          <div
            className={`ca-alert ${notice.type}`}
          >
            {notice.text}
          </div>
        )}

        <section
          className="ca-catalog-card"
          style={{ marginBottom: "20px" }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: "16px",
              flexWrap: "wrap",
              marginBottom: "16px",
            }}
          >
            <div>
              <span className="ca-eyebrow">
                Advanced filters
              </span>
              <h2 style={{ margin: "4px 0 6px" }}>
                Search &amp; Serial Range
              </h2>
              <p style={{ margin: 0 }}>
                Search categories or items and limit the
                category list to an inclusive serial-number
                range.
              </p>
            </div>

            {hasActiveFilters && (
              <button
                className="ca-button secondary small"
                type="button"
                onClick={clearFilters}
              >
                Clear Filters
              </button>
            )}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "12px",
              alignItems: "end",
            }}
          >
            <label
              style={{
                display: "grid",
                gap: "6px",
                minWidth: 0,
              }}
            >
              <strong>Search</strong>
              <input
                type="search"
                value={searchTerm}
                onChange={(event) =>
                  setSearchTerm(event.target.value)
                }
                placeholder="Category, item, SKU, slug, group..."
                style={{
                  width: "100%",
                  minHeight: "42px",
                  padding: "9px 12px",
                  border: "1px solid #d8dde5",
                  borderRadius: "10px",
                  font: "inherit",
                  background: "#fff",
                }}
              />
            </label>

            <label
              style={{
                display: "grid",
                gap: "6px",
              }}
            >
              <strong>Search in</strong>
              <select
                value={searchScope}
                onChange={(event) =>
                  setSearchScope(
                    event.target.value as
                      | "all"
                      | "categories"
                      | "items",
                  )
                }
                style={{
                  minHeight: "42px",
                  padding: "9px 12px",
                  border: "1px solid #d8dde5",
                  borderRadius: "10px",
                  font: "inherit",
                  background: "#fff",
                }}
              >
                <option value="all">
                  Categories + Items
                </option>
                <option value="categories">
                  Categories only
                </option>
                <option value="items">
                  Items only
                </option>
              </select>
            </label>

            <label
              style={{
                display: "grid",
                gap: "6px",
              }}
            >
              <strong>Start serial</strong>
              <input
                type="number"
                min="0"
                inputMode="numeric"
                value={serialStart}
                onChange={(event) =>
                  setSerialStart(event.target.value)
                }
                placeholder="e.g. 10"
                style={{
                  minHeight: "42px",
                  padding: "9px 12px",
                  border: "1px solid #d8dde5",
                  borderRadius: "10px",
                  font: "inherit",
                  background: "#fff",
                }}
              />
            </label>

            <label
              style={{
                display: "grid",
                gap: "6px",
              }}
            >
              <strong>End serial</strong>
              <input
                type="number"
                min="0"
                inputMode="numeric"
                value={serialEnd}
                onChange={(event) =>
                  setSerialEnd(event.target.value)
                }
                placeholder="e.g. 25"
                style={{
                  minHeight: "42px",
                  padding: "9px 12px",
                  border: "1px solid #d8dde5",
                  borderRadius: "10px",
                  font: "inherit",
                  background: "#fff",
                }}
              />
            </label>
          </div>

          {serialRangeInvalid && (
            <div
              className="ca-alert warning"
              style={{ marginTop: "12px", marginBottom: 0 }}
            >
              Start serial must be less than or equal to end
              serial.
            </div>
          )}

          <div
            className="ca-meta-row"
            style={{ marginTop: "14px" }}
          >
            <span>
              Showing {filteredCategories.length} of {" "}
              {categories.length} categories
            </span>
            <span>{visibleItemCount} visible item(s)</span>
            {(serialStart.trim() || serialEnd.trim()) && (
              <span>
                Serial range: {serialStart || "first"} →{" "}
                {serialEnd || "last"}
              </span>
            )}
          </div>
        </section>

        <section className="ca-stat-grid five">
          <article>
            <strong>
              {Number(
                summary.category_count || 0,
              )}
            </strong>
            <span>Total categories</span>
          </article>
          <article>
            <strong>
              {Number(
                summary.active_category_count ||
                0,
              )}
            </strong>
            <span>Active categories</span>
          </article>
          <article>
            <strong>
              {Number(
                summary.item_count || 0,
              )}
            </strong>
            <span>Total items</span>
          </article>
          <article>
            <strong>
              {Number(
                summary.active_item_count || 0,
              )}
            </strong>
            <span>Active items</span>
          </article>
          <article>
            <strong>
              {Number(
                summary.low_stock_count || 0,
              )}
            </strong>
            <span>Low-stock items</span>
          </article>
        </section>

        {categories.length > 0 ? (
          filteredCategories.length > 0 && !serialRangeInvalid ? (
            <section className="ca-catalog-list">
              {filteredCategories.map((category) => (
              <article
                className="ca-catalog-card"
                key={category.id}
              >
                <div className="ca-catalog-header">
                  <div className="ca-catalog-title">
                    {category.image_url ? (
                      <img
                        className="ca-category-thumb"
                        src={category.image_url}
                        alt={category.name}
                      />
                    ) : (
                      <div className="ca-category-thumb placeholder">
                        {category.name
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                    )}

                    <div>
                      <div className="ca-title-line">
                        <h2>{category.name}</h2>
                        <span
                          className={`ca-status ${category.is_active
                              ? "success"
                              : "danger"
                            }`}
                        >
                          {category.is_active
                            ? "Active"
                            : "Inactive"}
                        </span>
                      </div>

                      <p>
                        {category.description ||
                          "No category description added."}
                      </p>

                      <div className="ca-meta-row">
                        <span>
                          Slug: {category.slug}
                        </span>
                        <span>
                          Serial:{" "}
                          <strong>
                            #{Number(
                              category.serial_number ||
                                0,
                            ) || "—"}
                          </strong>
                        </span>
                        <span>
                          {category.items?.filter(item=>!item.parent_product_id).length ||
                            0}{" "}
                          item(s)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="ca-actions">
                    <Link
                      className="ca-button success small"
                      to={`/admin/catalog/categories/${category.id}/items/new`}
                    >
                      Add Item
                    </Link>
                    <Link
                      className="ca-button secondary small"
                      to={`/admin/catalog/categories/${category.id}/edit`}
                    >
                      Edit Category
                    </Link>
                    <button
                      className="ca-button danger small"
                      type="button"
                      onClick={() =>
                        void removeCategory(
                          category,
                        )
                      }
                      disabled={
                        working ===
                        `category-${category.id}`
                      }
                    >
                      Delete Category
                    </button>
                  </div>
                </div>

                {category.items?.some(item=>!item.parent_product_id) ? (
                  <div className="ca-table-wrap">
                    <table className="ca-table">
                      <thead>
                        <tr>
                          <th>Item</th>
                          <th>SKU</th>
                          <th>Size</th>
                          <th>Price</th>
                          <th>Stock</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>

                      <tbody>
                        {category.items.filter(item=>!item.parent_product_id).map(
                          (item) => (
                            <tr key={item.id}>
                              <td>
                                <div className="ca-item-cell">
                                  {item.image_url ? (
                                    <img
                                      className="ca-item-thumb"
                                      src={
                                        item.image_url
                                      }
                                      alt={item.name}
                                    />
                                  ) : (
                                    <div className="ca-item-thumb placeholder">
                                      {item.name
                                        .charAt(0)
                                        .toUpperCase()}
                                    </div>
                                  )}

                                  <div>
                                    <strong>
                                      {item.name}
                                    </strong>
                                    {item.is_featured && (
                                      <span className="ca-mini-tag">
                                        Featured
                                      </span>
                                    )}
                                    <small>
                                      {item.group_name
                                        ? `${item.group_name} · `
                                        : ""}
                                      /{item.slug}
                                    </small>
                                  </div>
                                </div>
                              </td>
                              <td>
                                {item.sku || "—"}
                              </td>
                              <td>
                                {item.size || "—"}
                                {item.unit_label
                                  ? ` / ${item.unit_label}`
                                  : ""}
                              </td>
                              <td>
                                <strong>
                                  {money(item.price)}
                                </strong>
                                {item.compare_price ? (
                                  <small>
                                    <s>
                                      {money(
                                        item.compare_price,
                                      )}
                                    </s>
                                  </small>
                                ) : null}
                              </td>
                              <td>
                                <span
                                  className={
                                    Number(
                                      (item.variants?.length ? item.variants.reduce((sum,v)=>sum+Number(v.stock_quantity||0),0) : item.stock_quantity) ||
                                      0,
                                    ) <= 5
                                      ? "ca-low-stock"
                                      : ""
                                  }
                                >
                                  {Number(
                                    (item.variants?.length ? item.variants.reduce((sum,v)=>sum+Number(v.stock_quantity||0),0) : item.stock_quantity) ||
                                    0,
                                  )}
                                </span>
                              </td>
                              <td>
                                <span
                                  className={`ca-status ${item.is_active
                                      ? "success"
                                      : "danger"
                                    }`}
                                >
                                  {item.is_active
                                    ? "Active"
                                    : "Inactive"}
                                </span>
                              </td>
                              <td>
                                <div className="ca-actions">
                                  <Link
                                    className="ca-button secondary small"
                                    to={`/admin/catalog/categories/${category.id}/items/${item.id}/edit`}
                                  >
                                    Edit
                                  </Link>
                                  <button
                                    className="ca-button danger small"
                                    type="button"
                                    onClick={() =>
                                      void removeItem(
                                        category,
                                        item.id,
                                        item.name,
                                      )
                                    }
                                    disabled={
                                      working ===
                                      `item-${item.id}`
                                    }
                                  >
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="ca-empty compact">
                    <p>
                      No items are available in this
                      category.
                    </p>
                    <Link
                      className="ca-button primary small"
                      to={`/admin/catalog/categories/${category.id}/items/new`}
                    >
                      Add First Item
                    </Link>
                  </div>
                )}
              </article>
              ))}
            </section>
          ) : (
            <section className="ca-empty">
              <h2>No matching catalogue entries</h2>
              <p>
                No categories or items match the current search
                and serial range. Adjust the filters or clear them
                to show the full catalogue.
              </p>
              <button
                className="ca-button secondary"
                type="button"
                onClick={clearFilters}
              >
                Clear Filters
              </button>
            </section>
          )
        ) : (
          <section className="ca-empty">
            <h2>No catalogue categories yet</h2>
            <p>
              Create your first category and add any
              products you want to sell.
            </p>
            <div className="ca-actions centered">

              <Link
                className="ca-button primary"
                to="/admin/catalog/categories/new"
              >
                Create First Category
              </Link>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
