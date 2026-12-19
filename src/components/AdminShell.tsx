
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import {
  FiCreditCard,
  FiFolderPlus,
  FiGrid,
  FiMail,
  FiMapPin,
  FiMessageSquare,
  FiPackage,
  FiShoppingBag,
  FiTag,
  FiTruck,
  FiUser,
  FiUsers,
} from "react-icons/fi";

import { RiCoupon2Line } from "react-icons/ri";

import {
  JWT_AUTH_CHANGED_EVENT,
  notifyJwtAuthChanged,
} from "../lib/jwtAuth";

import { loadAdminOrders } from "../services/adminOrdersApi";

import "../styles/admin-shell.css";

const BASE = (
  import.meta.env.VITE_API_BASE_URL || ""
).replace(/\/$/, "");

const CACHE_TIME = 30_000;
const SESSION_CACHE_TIME = 10_000;

type Session = {
  authenticated?: boolean;
  user?: {
    id: string;
    full_name?: string;
    email: string;
    role: string;
  } | null;
  csrf_token?: string;
};

type SupportSummary = {
  success?: boolean;
  open_complaints?: number;
  new_enquiries?: number;
};

type NavCounts = {
  orders: number;
  complaints: number;
  enquiries: number;
};

type NavItem = {
  to: string;
  label: string;
  icon: ReactNode;
  badge?: "orders" | "complaints" | "enquiries";
  active: (path: string, search: string) => boolean;
};

// --------------------------------------------------
// SHARED SESSION CACHE
// --------------------------------------------------

let sessionCache: {
  data: Session;
  expiresAt: number;
} | null = null;

let sessionPromise: Promise<Session> | null = null;

let supportCache: {
  data: SupportSummary;
  expiresAt: number;
} | null = null;

let supportPromise: Promise<SupportSummary> | null = null;

function invalidateAdminShellCache() {
  sessionCache = null;
  sessionPromise = null;
  supportCache = null;
  supportPromise = null;
}

// --------------------------------------------------
// SESSION
// --------------------------------------------------

async function getAdminSession(
  force = false
): Promise<Session> {
  if (
    !force &&
    sessionCache &&
    sessionCache.expiresAt > Date.now()
  ) {
    return sessionCache.data;
  }

  if (!force && sessionPromise) {
    return sessionPromise;
  }

  const request = fetch(
    `${BASE}/react/api/auth/session`,
    {
      credentials: "include",
      cache: "no-store",
    }
  ).then(async (response) => {
    if (!response.ok) {
      throw new Error("Session unavailable");
    }

    return (await response.json()) as Session;
  });

  sessionPromise = request;

  try {
    const data = await request;

    if (sessionPromise === request) {
      sessionCache = {
        data,
        expiresAt: Date.now() + SESSION_CACHE_TIME,
      };
    }

    return data;
  } finally {
    if (sessionPromise === request) {
      sessionPromise = null;
    }
  }
}

// --------------------------------------------------
// SUPPORT SUMMARY
// --------------------------------------------------

export function loadAdminSupportSummary():
  Promise<SupportSummary> {
  if (
    supportCache &&
    supportCache.expiresAt > Date.now()
  ) {
    return Promise.resolve(supportCache.data);
  }

  if (supportPromise) {
    return supportPromise;
  }

  const request = fetch(
    `${BASE}/react/api/admin/support/summary`,
    {
      credentials: "include",
      cache: "no-store",
    }
  ).then(async (response) => {
    if (!response.ok) {
      throw new Error("Support summary unavailable");
    }

    return (await response.json()) as SupportSummary;
  });

  supportPromise = request;

  request.then(
    (data) => {
      if (supportPromise === request) {
        supportCache = {
          data,
          expiresAt: Date.now() + CACHE_TIME,
        };
      }
    },
    () => {
      // Do not cache failed requests.
    }
  ).finally(() => {
    if (supportPromise === request) {
      supportPromise = null;
    }
  });

  return request;
}

// --------------------------------------------------
// NAVIGATION
// --------------------------------------------------

const startsWith =
  (base: string) =>
  (path: string) =>
    path === base || path.startsWith(`${base}/`);

const SECTIONS: {
  title: string;
  items: NavItem[];
}[] = [
  {
    title: "Overview",
    items: [
      {
        to: "/admin",
        label: "Dashboard",
        icon: <FiGrid />,
        active: (p) =>
          p === "/admin" || p === "/admin/dashboard",
      },
    ],
  },
  {
    title: "Store operations",
    items: [
      {
        to: "/admin/profile",
        label: "My Profile",
        icon: <FiUser />,
        active: startsWith("/admin/profile"),
      },
      {
        to: "/admin/orders",
        label: "Customer Orders",
        icon: <FiPackage />,
        badge: "orders",
        active: startsWith("/admin/orders"),
      },
      {
        to: "/admin/catalog",
        label: "Manage Products",
        icon: <FiShoppingBag />,
        active: (p) =>
          (p === "/admin/catalog" ||
            p.startsWith("/admin/catalog/")) &&
          p !== "/admin/catalog/categories/new" &&
          !p.startsWith("/admin/catalog/sales"),
      },
      {
        to: "/admin/catalog/categories/new",
        label: "Create Category",
        icon: <FiFolderPlus />,
        active: (p) =>
          p === "/admin/catalog/categories/new",
      },
      {
        to: "/admin/customers",
        label: "Customers",
        icon: <FiUsers />,
        active: startsWith("/admin/customers"),
      },
      {
        to: "/admin/complaints",
        label: "Complaints",
        icon: <FiMessageSquare />,
        badge: "complaints",
        active: startsWith("/admin/complaints"),
      },
      {
        to: "/admin/enquiries",
        label: "Contact Enquiries",
        icon: <FiMail />,
        badge: "enquiries",
        active: startsWith("/admin/enquiries"),
      },
    ],
  },
  {
    title: "Merchandising & logistics",
    items: [
      {
        to: "/admin/offers",
        label: "Product & Category Offers",
        icon: <FiTag />,
        active: (p, s) =>
          (p === "/admin/offers" && !/tab=coupons/.test(s)) ||
          p.startsWith("/admin/catalog/sales"),
      },
      {
        to: "/admin/offers?tab=coupons",
        label: "Coupon Management",
        icon: <RiCoupon2Line />,
        active: (p, s) =>
          p === "/admin/coupons" ||
          (p === "/admin/offers" && /tab=coupons/.test(s)),
      },
      {
        to: "/admin/service-areas",
        label: "Delivery Area Rules",
        icon: <FiMapPin />,
        active: startsWith("/admin/service-areas"),
      },
      {
        to: "/admin/delivery-pricing",
        label: "Delivery Charges",
        icon: <FiTruck />,
        active: startsWith("/admin/delivery-pricing"),
      },
      {
        to: "/admin/payment-transactions",
        label: "Payment Transactions",
        icon: <FiCreditCard />,
        active: startsWith("/admin/payment-transactions"),
      },
    ],
  },
];

const ALL_ITEMS = SECTIONS.flatMap(
  (section) => section.items
);

// --------------------------------------------------
// PAGE TITLE
// --------------------------------------------------

function pageTitle(
  path: string,
  search: string
): string {
  if (
    path === "/admin" ||
    path === "/admin/dashboard"
  ) {
    return "Admin Dashboard";
  }

  if (/^\/admin\/orders\/.+/.test(path)) {
    return "Order Details";
  }

  if (
    /^\/admin\/catalog\/categories\/[^/]+\/items\/new$/.test(path)
  ) {
    return "Add Product";
  }

  if (
    /^\/admin\/catalog\/categories\/[^/]+\/items\/[^/]+\/edit$/.test(path)
  ) {
    return "Edit Product";
  }

  if (
    /^\/admin\/catalog\/categories\/[^/]+\/edit$/.test(path)
  ) {
    return "Edit Category";
  }

  const hit = ALL_ITEMS.find(
    (item) => item.active(path, search)
  );

  return hit ? hit.label : "Admin";
}

// --------------------------------------------------
// ADMIN SHELL
// --------------------------------------------------

export default function AdminShell({
  children,
}: {
  children: ReactNode;
}) {
  const location = useLocation();
  const navigate = useNavigate();

  const [session, setSession] = useState<Session | null>(null);
  const [checked, setChecked] = useState(false);
  const [csrf, setCsrf] = useState("");

  const [counts, setCounts] = useState<NavCounts>({
    orders: 0,
    complaints: 0,
    enquiries: 0,
  });

  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  // ------------------------------------------------
  // SIDEBAR COUNTERS
  // ------------------------------------------------

  const refreshCounts = useCallback(async () => {
    const [orders, support] = await Promise.allSettled([
      loadAdminOrders(),
      loadAdminSupportSummary(),
    ]);

    setCounts((current) => ({
      orders:
        orders.status === "fulfilled"
          ? Number(
              orders.value.summary?.new_count || 0
            )
          : current.orders,

      complaints:
        support.status === "fulfilled" &&
        support.value.success
          ? Number(
              support.value.open_complaints || 0
            )
          : current.complaints,

      enquiries:
        support.status === "fulfilled" &&
        support.value.success
          ? Number(
              support.value.new_enquiries || 0
            )
          : current.enquiries,
    }));
  }, []);

  // ------------------------------------------------
  // INITIAL SESSION
  // ------------------------------------------------

  useEffect(() => {
    let live = true;

    async function refresh(force = false) {
      try {
        const data = await getAdminSession(force);

        if (!live) return;

        setSession(data);
        setCsrf(data.csrf_token || "");
        setChecked(true);

        if (
          data.authenticated &&
          data.user?.role === "admin"
        ) {
          void refreshCounts();
        }
      } catch {
        if (live) {
          setChecked(true);
        }
      }
    }

    void refresh();

    const timer = window.setInterval(() => {
      if (!document.hidden) {
        void refresh();
      }
    }, 60_000);

    const handleAuthChange = () => {
      invalidateAdminShellCache();
      void refresh(true);
    };

    window.addEventListener(
      JWT_AUTH_CHANGED_EVENT,
      handleAuthChange
    );

    return () => {
      live = false;
      window.clearInterval(timer);

      window.removeEventListener(
        JWT_AUTH_CHANGED_EVENT,
        handleAuthChange
      );
    };
  }, [refreshCounts]);

  // ------------------------------------------------
  // MOBILE SIDEBAR
  // ------------------------------------------------

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // ------------------------------------------------
  // LOGOUT
  // ------------------------------------------------

  const logout = useCallback(async () => {
    if (busy) return;

    setBusy(true);

    try {
      const response = await fetch(
        `${BASE}/react/api/auth/logout`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": csrf,
          },
          body: JSON.stringify({
            csrf_token: csrf,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Logout failed");
      }

      invalidateAdminShellCache();

      setSession(null);

      notifyJwtAuthChanged();

      navigate("/");
    } catch {
      window.location.href = "/react/login";
    } finally {
      setBusy(false);
    }
  }, [busy, csrf, navigate]);

  // ------------------------------------------------
  // AUTH CHECK
  // ------------------------------------------------

  if (
    checked &&
    !(session?.authenticated &&
      session.user?.role === "admin")
  ) {
    return (
      <main className="adm-plain">
        {children}
      </main>
    );
  }

  const path =
    location.pathname.replace(/\/+$/, "") || "/";

  const title = pageTitle(
    path,
    location.search
  );

  // ------------------------------------------------
  // RENDER
  // ------------------------------------------------

  return (
    <div
      className={`adm-shell${open ? " adm-shell--open" : ""}`}
    >
      <aside
        id="adm-sidebar"
        className="adm-sidebar"
        aria-label="Admin navigation"
      >
        <div className="adm-brand-row">
          <Link
            to="/admin"
            className="adm-brand"
            aria-label="Rudraamshika admin portal"
          >
            <strong>Rudraamshika</strong>
            <span>Admin Portal</span>
          </Link>
        </div>

        <nav className="adm-nav">
          {SECTIONS.map((section) => (
            <div
              className="adm-nav-section"
              key={section.title}
            >
              <p className="adm-nav-title">
                {section.title}
              </p>

              {section.items.map((item) => {
                const active = item.active(
                  path,
                  location.search
                );

                const badge = item.badge
                  ? counts[item.badge]
                  : 0;

                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`adm-nav-link${
                      active ? " is-active" : ""
                    }`}
                    aria-current={
                      active ? "page" : undefined
                    }
                  >
                    <span
                      className="adm-nav-icon"
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>

                    <span className="adm-nav-label">
                      {item.label}

                      {item.badge === "orders"
                        ? ""
                        : badge > 0
                          ? ` (${badge})`
                          : ""}
                    </span>

                    {item.badge === "orders" &&
                      badge > 0 && (
                        <b className="adm-nav-badge">
                          {badge}
                        </b>
                      )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      {open && (
        <button
          type="button"
          className="adm-backdrop"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="adm-main">
        <header className="adm-topbar">
          <button
            type="button"
            className="adm-menu-btn"
            aria-label={
              open ? "Close menu" : "Open menu"
            }
            aria-expanded={open}
            aria-controls="adm-sidebar"
            onClick={() =>
              setOpen((value) => !value)
            }
          >
            <span />
            <span />
            <span />
          </button>

          <h1 className="adm-topbar-title">
            {title}
          </h1>

          <div className="adm-topbar-actions">
            <Link
              to="/admin/profile"
              className="adm-top-btn"
            >
              My Profile
            </Link>

            <button
              type="button"
              className="adm-top-btn"
              disabled={busy}
              onClick={() => void logout()}
            >
              {busy ? "Signing out…" : "Logout"}
            </button>
          </div>
        </header>

        <div className="adm-content">
          {children}
        </div>
      </div>
    </div>
  );
}
