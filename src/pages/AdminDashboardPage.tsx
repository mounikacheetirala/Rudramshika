
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  loadAdminCatalog,
  loadAdminDashboard,
} from "../services/coreCommerceApi";

import {
  loadAdminOrders,
  type StoreOrder,
  type StoreOrderSummary,
} from "../services/adminOrdersApi";

import {
  loadAdminSupportSummary,
} from "../components/AdminShell";

import "../styles/admin-ecommerce.css";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type DashboardNumbers = {
  products: number;
  categories: number;
  customers: number;
};

const initialTotals: DashboardNumbers = {
  products: 0,
  categories: 0,
  customers: 0,
};

const initialSummary: StoreOrderSummary = {
  total: 0,
  new_count: 0,
  active: 0,
  delivered: 0,
  cancelled: 0,
  payment_pending: 0,
};

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const rupees = (value: unknown) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const titleCase = (value: unknown) =>
  String(value || "-")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

// --------------------------------------------------
// DASHBOARD
// --------------------------------------------------

export function AdminDashboardPage() {
  const navigate = useNavigate();

  const [totals, setTotals] = useState(initialTotals);

  const [summary, setSummary] = useState(initialSummary);

  const [orders, setOrders] = useState<StoreOrder[]>([]);

  const [loading, setLoading] = useState(true);

  const [catalogLoading, setCatalogLoading] = useState(true);

  const [supportTotals, setSupportTotals] = useState({
    open_complaints: 0,
    new_enquiries: 0,
  });

  const [error, setError] = useState("");

  // ------------------------------------------------
  // LOAD DASHBOARD
  // ------------------------------------------------

  useEffect(() => {
    let active = true;
    let refreshing = false;

    // ----------------------------------------------
    // MAIN DASHBOARD DATA
    // ----------------------------------------------

    const refreshDashboard = async () => {
      if (refreshing) return;

      refreshing = true;

      try {
        const [data, orderData] = await Promise.all([
          loadAdminDashboard(),
          loadAdminOrders(),
        ]);

        if (!active) return;

        setSummary(orderData.summary);

        setOrders(orderData.orders.slice(0, 8));

        setTotals((current) => ({
          ...current,

          customers: Number(
            data.accounts?.filter(
              (x) => x.role === "user" && !x.is_deleted
            ).length ||
              data.account_summary?.users ||
              0
          ),
        }));

        setError("");

        setLoading(false);

        // ------------------------------------------
        // SUPPORT SUMMARY
        // ------------------------------------------

        void loadAdminSupportSummary()
          .then((support) => {
            if (!active || !support.success) return;

            setSupportTotals({
              open_complaints: Number(
                support.open_complaints || 0
              ),

              new_enquiries: Number(
                support.new_enquiries || 0
              ),
            });
          })
          .catch(() => {
            // Support API is optional.
          });

      } catch (err) {
        if (!active) return;

        const message =
          err instanceof Error
            ? err.message
            : "Unable to load admin dashboard";

        if (
          /login|unauthori[sz]ed|authenticat/i.test(message)
        ) {
          navigate(
            "/react/login?next=/admin",
            { replace: true }
          );
        } else {
          setError(message);
        }

        setLoading(false);
      } finally {
        refreshing = false;
      }
    };

    // ----------------------------------------------
    // LOAD CATALOG SEPARATELY
    // ----------------------------------------------

    const refreshCatalog = async () => {
      try {
        const catalogue = await loadAdminCatalog();

        if (!active) return;

        setTotals((current) => ({
          ...current,

          products: Number(
            catalogue.summary?.item_count || 0
          ),

          categories: Number(
            catalogue.summary?.category_count || 0
          ),
        }));
      } catch {
        // Do not block dashboard.
      } finally {
        if (active) {
          setCatalogLoading(false);
        }
      }
    };

    // ----------------------------------------------
    // INITIAL LOAD
    // ----------------------------------------------

    void refreshDashboard();

    void refreshCatalog();

    // ----------------------------------------------
    // AUTO REFRESH
    // ----------------------------------------------

    const timer = window.setInterval(() => {
      if (!document.hidden) {
        void refreshDashboard();
      }
    }, 60_000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [navigate]);

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <main className="ec-react-page">

      <div className="ec-react-heading">

        <div>
          <span className="ec-react-eyebrow">
            Store administration
          </span>

          <h1>Admin Dashboard</h1>

          <p>
            Manage customer orders, products, categories
            and delivery availability from one place.
          </p>
        </div>

        <Link
          className="ec-react-primary"
          to="/admin/orders"
        >
          Customer Orders

          {summary.new_count > 0 && (
            <span className="ec-react-notification">
              {summary.new_count} new
            </span>
          )}
        </Link>

      </div>

      {error && (
        <div role="alert" className="ec-react-error">
          {error}

          <button
            onClick={() => window.location.reload()}
          >
            Retry
          </button>
        </div>
      )}

      <section
        className="ec-react-stats"
        aria-label="Store summary"
      >

        {[
          ["New Orders", summary.new_count],
          ["Orders In Progress", summary.active],
          ["Delivered", summary.delivered],
          ["All Orders", summary.total],
          [
            "Active Complaints",
            supportTotals.open_complaints,
          ],
          [
            "New Enquiries",
            supportTotals.new_enquiries,
          ],
          ["Categories", totals.categories],
          ["Products", totals.products],
          ["Customers", totals.customers],
        ].map(([label, value]) => {

          const isCatalog =
            label === "Categories" ||
            label === "Products";

          const isSupport =
            label === "Active Complaints" ||
            label === "New Enquiries";

          return (
            <article key={String(label)}>
              <strong>
                {loading && !isCatalog && !isSupport
                  ? "…"
                  : isCatalog && catalogLoading
                    ? "…"
                    : value}
              </strong>

              <span>{label}</span>
            </article>
          );
        })}

      </section>

      <section className="ec-react-panel">

        <div className="ec-react-panel-title">

          <h2>Latest Customer Orders</h2>

          <Link to="/admin/orders">
            See all orders
          </Link>

        </div>

        {orders.length > 0 ? (

          <div className="ec-react-table-scroll">

            <table>

              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>

                {orders.map((order) => (
                  <tr key={order.id}>

                    <td>
                      <strong>
                        {order.order_number ||
                          order.id.slice(0, 8)}
                      </strong>

                      {!order.admin_seen_at &&
                        order.status === "placed" && (
                          <span className="ec-react-new">
                            New
                          </span>
                        )}
                    </td>

                    <td>
                      {order.customer_name ||
                        order.user_email}
                    </td>

                    <td>{rupees(order.total)}</td>

                    <td>
                      {titleCase(order.payment_status)}
                    </td>

                    <td>
                      <span className="ec-react-pill">
                        {titleCase(order.status)}
                      </span>
                    </td>

                    <td>
                      {new Date(
                        order.created_at
                      ).toLocaleString("en-IN")}
                    </td>

                    <td>
                      <Link to="/admin/orders">
                        Manage
                      </Link>
                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>

        ) : (

          <div className="ec-react-empty">
            {loading
              ? "Loading orders…"
              : "New customer orders will appear here automatically."}
          </div>

        )}

      </section>

    </main>
  );
}
