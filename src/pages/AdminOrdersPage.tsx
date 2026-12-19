import {useCallback,useEffect,useMemo,useState} from "react";
import {Link,useNavigate} from "react-router-dom";
import {loadAdminOrders,type StoreOrder,type StoreOrderSummary} from "../services/adminOrdersApi";
import {dateKey,dayDiff,dueLabel,readableDate,statusText} from "../lib/orderDates";
import "../styles/admin-orders-queue.css";

const blank:StoreOrderSummary={total:0,new_count:0,active:0,delivered:0,cancelled:0,payment_pending:0};
const complete = (status:string) => ["delivered","cancelled"].includes(status);
const priority = (order:StoreOrder) => {
 if (complete(order.status)) return 50;
 const days=dayDiff(order.estimated_delivery_date);
 if (days !== null && days < 0) return 0;
 if (days === 0) return 1;
 if (days !== null && days <= 2) return 2;
 if (order.status === "placed") return 3;
 return 4;
};
export function AdminOrdersPage(){
 const navigate=useNavigate();
 const [orders,setOrders]=useState<StoreOrder[]>([]),[summary,setSummary]=useState<StoreOrderSummary>(blank);
 const [search,setSearch]=useState(""),[status,setStatus]=useState("all"),[due,setDue]=useState("active"),[from,setFrom]=useState(""),[to,setTo]=useState(""),[sort,setSort]=useState("priority"),[error,setError]=useState("");
 const refresh=useCallback(async()=>{try{const result=await loadAdminOrders();setOrders(result.orders);setSummary(result.summary);setError("")}catch(err){const msg=err instanceof Error?err.message:"Failed to load orders";if(/unauthorized|login|authenticat/i.test(msg))navigate("/react/login?next=/admin/orders",{replace:true});else setError(msg)}},[navigate]);
 useEffect(()=>{void refresh();const interval=window.setInterval(()=>void refresh(),20000);return()=>window.clearInterval(interval)},[refresh]);
 const rows=useMemo(()=>orders.filter(o=>{
  const created=dateKey(o.created_at),days=dayDiff(o.estimated_delivery_date);
  if(from&&(!created||created<from))return false;
  if(to&&(!created||created>to))return false;
  if(status==="new"&& (o.admin_seen_at||o.status!=="placed"))return false;
  if(status!=="all"&&status!=="new"&&o.status!==status)return false;
  if(due==="active"&&complete(o.status))return false;
  if(due==="overdue"&&(complete(o.status)||days===null||days>=0))return false;
  if(due==="today"&&(complete(o.status)||days!==0))return false;
  if(due==="soon"&&(complete(o.status)||days===null||days<0||days>2))return false;
  if(due==="unplanned"&&(complete(o.status)||days!==null))return false;
  if(due==="delivered"&&o.status!=="delivered")return false;
  if(due==="late_delivered"&&(o.status!=="delivered"||!o.delivered_at||!o.estimated_delivery_date||dateKey(o.delivered_at)<=dateKey(o.estimated_delivery_date)))return false;
  const q=search.trim().toLowerCase();return !q||`${o.order_number} ${o.customer_name} ${o.user_email} ${o.id} ${o.delivery_address?.postal_code||""}`.toLowerCase().includes(q);
 }).sort((a,b)=>{
 if(sort==="priority"){const delta=priority(a)-priority(b);if(delta)return delta;}
 if(sort==="eta")return (a.estimated_delivery_date||"9999").localeCompare(b.estimated_delivery_date||"9999");
 if(sort==="oldest")return String(a.created_at).localeCompare(String(b.created_at));
 return String(b.created_at).localeCompare(String(a.created_at));
 }),[orders,search,status,due,from,to,sort]);
 return <main className="admin-queue-page"><header className="admin-queue-heading"><div><span className="admin-queue-kicker">Admin / Order management</span><h1>Customer Orders</h1><p>One row per order. Prioritize overdue and upcoming deliveries, then open an order to manage fulfillment.</p></div><button onClick={()=>void refresh()} className="admin-queue-refresh">Refresh orders</button></header>
 <section className="admin-queue-stats">{[["New",summary.new_count],["In progress",summary.active],["Delivered",summary.delivered],["All orders",summary.total]].map(([label,value])=><div key={label}><b>{value}</b><span>{label}</span></div>)}</section>
 <section className="admin-queue-filters" aria-label="Filter orders"><label>Search<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Order, customer, phone or PIN"/></label><label>Order status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All statuses</option><option value="new">Unreviewed</option>{["placed","confirmed","processing","packed","shipped","out_for_delivery","delivered","cancelled","payment_pending"].map(x=><option value={x} key={x}>{statusText(x)}</option>)}</select></label><label>Delivery priority<select value={due} onChange={e=>setDue(e.target.value)}><option value="active">Active orders</option><option value="all">All orders</option><option value="overdue">Overdue deliveries</option><option value="today">Due today</option><option value="soon">Due within 2 days</option><option value="unplanned">Date not set</option><option value="delivered">Delivered</option><option value="late_delivered">Delivered late</option></select></label><label>Placed from<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>Placed through<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label><label>Sort<select value={sort} onChange={e=>setSort(e.target.value)}><option value="priority">Urgent first</option><option value="eta">Earliest delivery</option><option value="newest">Newest orders</option><option value="oldest">Oldest orders</option></select></label></section>
 <div className="admin-queue-filter-end"><span>{rows.length} matching orders</span><button type="button" onClick={()=>{setSearch("");setStatus("all");setDue("all");setFrom("");setTo("");setSort("priority")}}>Clear filters</button></div>
 {error&&<p role="alert" className="admin-queue-error">{error}</p>}
 <div className="admin-queue-table-wrap"><table className="admin-queue-table"><thead><tr><th>Order</th><th>Placed</th><th>Customer</th><th>Items</th><th>Total</th><th>Expected delivery</th><th>Priority</th><th>Status</th><th></th></tr></thead><tbody>{rows.map(o=><tr key={o.id} className={priority(o)===0?"admin-queue-overdue":priority(o)===1?"admin-queue-today":""}><td><Link to={`/admin/orders/${encodeURIComponent(o.id)}`} className="admin-queue-id">{o.order_number||o.id.slice(0,8)}</Link>{!o.admin_seen_at&&o.status==="placed"&&<span className="admin-queue-new">New</span>}</td><td>{readableDate(o.created_at)}</td><td><strong>{o.customer_name||"Customer"}</strong><small>{o.user_email||""}</small></td><td>{o.item_count||o.items?.length||0}</td><td><b>₹{Number(o.total||0).toLocaleString("en-IN")}</b></td><td>{readableDate(o.estimated_delivery_date)}</td><td><span className={`admin-queue-due ${priority(o)===0?"overdue":priority(o)===1?"today":""}`}>{dueLabel(o.estimated_delivery_date,o.status)}</span></td><td>{statusText(o.status)}</td><td><Link className="admin-queue-open" to={`/admin/orders/${encodeURIComponent(o.id)}`}>View details</Link></td></tr>)}</tbody></table>{!rows.length&&<p className="admin-queue-empty">No orders match these filters.</p>}</div>
 </main>;
}
