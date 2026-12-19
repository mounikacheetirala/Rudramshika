import { useEffect,useState } from "react";
import { Link,useNavigate } from "react-router-dom";
import { loadAdminAccounts,type CoreAccount } from "../services/coreCommerceApi";
import "../styles/admin-ecommerce.css";
export function AdminCustomersPage(){
 const [accounts,setAccounts]=useState<CoreAccount[]>([]),[search,setSearch]=useState(""),[error,setError]=useState("");
 const navigate=useNavigate();
 useEffect(()=>{let active=true;loadAdminAccounts({role:"user"}).then(result=>{if(active)setAccounts((result.accounts||[]).filter(a=>a.role==="user"))}).catch(e=>{if(active){if(/login|unauthori[sz]ed/i.test(String(e)))navigate('/react/login?next=/admin/customers',{replace:true});else setError(String(e))}});return()=>{active=false}},[navigate]);
 const filtered=accounts.filter(x=>`${x.full_name} ${x.email} ${x.phone}`.toLowerCase().includes(search.toLowerCase()));
 return <main className="ec-react-page"><div className="ec-react-heading"><div><span className="ec-react-eyebrow">Customer accounts</span><h1>Customers</h1><p>View and manage customer accounts.</p></div><Link className="ec-react-primary ec-react-secondary" to="/admin">Back to Dashboard</Link></div><div className="ec-react-panel"><div className="ec-react-panel-title"><h2>Customer List ({accounts.length})</h2></div><div className="ec-react-filters"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name, email, or mobile" aria-label="Search customers"/></div>{error&&<div role="alert" className="ec-react-error">{error}</div>}<div className="ec-react-table-scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Account Status</th></tr></thead><tbody>{filtered.map(a=><tr key={a.id}><td>{a.full_name}</td><td>{a.email}</td><td>{a.phone}</td><td>{a.is_blocked?'Blocked':a.status}</td></tr>)}</tbody></table></div></div></main>
}
